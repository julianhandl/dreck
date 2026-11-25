import {
  ForgotSchema,
  LinkInfoSchema,
  LinkQuerySchema,
  LoginSchema,
  RedeemLinkSchema,
  SetupStatusSchema,
} from '@dreck/shared/api/auth';
import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import { and, eq, isNotNull, isNull } from 'drizzle-orm';
import type { Db } from '@/db/db';
import { emailEquals } from '@/features/users/users.service';
import { users } from '@/features/users/users.table';
import { ApiError } from '@/http/api-error';
import { type AppEnv, createRouter } from '@/http/router';
import { error, json, jsonBody } from '@/http/schemas';
import { assertNotThrottled } from './auth.middleware';
import {
  announceResetLink,
  announceSetupLink,
  findLink,
  isSetupRequired,
  redeemLink,
} from './links';
import type { KeyedThrottle, LoginThrottle } from './login-throttle';
import { DUMMY_HASH, verifyPassword } from './passwords';
import { clearSessionCookie, readSessionCookie, setSessionCookie } from './session-cookie';
import { createSession, deleteSession } from './sessions.service';
import { sha256 } from './tokens';

const loginRoute = createRoute({
  method: 'post',
  path: '/login',
  summary: 'Log in with email and password and receive the session cookie',
  security: [],
  request: { body: jsonBody(LoginSchema) },
  responses: {
    204: { description: 'Logged in, session cookie set' },
    401: error('unauthorized'),
    429: error('rate_limited, see Retry-After'),
  },
});

const logoutRoute = createRoute({
  method: 'post',
  path: '/logout',
  summary: 'Delete the session and the session cookie',
  security: [],
  responses: { 204: { description: 'Logged out' } },
});

const TokenParamsSchema = z.object({
  token: z.string().openapi({ param: { name: 'token', in: 'path' } }),
});

const setupRoute = createRoute({
  method: 'get',
  path: '/setup',
  summary: 'Whether the instance still needs its setup',
  security: [],
  responses: { 200: json(SetupStatusSchema, 'Setup status') },
});

const setupLinkRoute = createRoute({
  method: 'post',
  path: '/setup/link',
  summary: 'Write a new setup link to the server log',
  security: [],
  responses: {
    204: { description: 'Setup link written to the log' },
    409: error('setup_done'),
    429: error('rate_limited, see Retry-After'),
  },
});

const linkInfoRoute = createRoute({
  method: 'get',
  path: '/links/{token}',
  summary: 'Check a link and return the email of its user',
  security: [],
  request: { params: TokenParamsSchema, query: LinkQuerySchema },
  responses: {
    200: json(LinkInfoSchema, 'Link is valid'),
    404: error('link_invalid'),
    409: error('setup_done'),
  },
});

const redeemRoute = createRoute({
  method: 'post',
  path: '/links/{token}',
  summary: 'Redeem a link: set the password and receive the session cookie',
  security: [],
  request: { params: TokenParamsSchema, body: jsonBody(RedeemLinkSchema) },
  responses: {
    204: { description: 'Link redeemed, session cookie set' },
    400: error('validation_failed'),
    404: error('link_invalid'),
    409: error('email_taken or setup_done'),
  },
});

const forgotRoute = createRoute({
  method: 'post',
  path: '/forgot',
  summary: 'Write a reset link for an active Admin to the server log',
  description: 'Always 204, so the response does not reveal whether the email exists.',
  security: [],
  request: { body: jsonBody(ForgotSchema) },
  responses: {
    204: { description: 'Accepted' },
    400: error('validation_failed'),
    429: error('rate_limited, see Retry-After'),
  },
});

export type LoginThrottles = {
  perEmail: KeyedThrottle;
  global: LoginThrottle;
  /** E14: shared by `POST /auth/setup/link` and `POST /auth/forgot`; every request counts. */
  links: LoginThrottle;
};

export type AuthConfig = { publicUrl?: string; port: number; log: (line: string) => void };

export function createAuthRouter(
  db: Db,
  throttles: LoginThrottles,
  config: AuthConfig,
): OpenAPIHono<AppEnv> {
  const router = createRouter();
  const countLinkRequest = (): void => {
    assertNotThrottled(throttles.links.retryAfterSeconds());
    throttles.links.recordFailure();
  };
  router.openapi(setupRoute, (c) => c.json({ required: isSetupRequired(db) }, 200));
  router.openapi(setupLinkRoute, (c) => {
    countLinkRequest();
    if (!isSetupRequired(db)) throw new ApiError('setup_done', 'Setup is already done');
    announceSetupLink(db, config, config.log);
    return c.body(null, 204);
  });
  router.openapi(linkInfoRoute, (c) => {
    const { token } = c.req.valid('param');
    const { purpose } = c.req.valid('query');
    if (purpose === 'setup' && !isSetupRequired(db)) {
      throw new ApiError('setup_done', 'Setup is already done');
    }
    const link = findLink(db, token, purpose);
    if (!link) throw new ApiError('link_invalid', 'Link is invalid or expired');
    const user = db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, link.userId))
      .get();
    return c.json({ email: purpose === 'setup' ? null : (user?.email ?? null) }, 200);
  });
  router.openapi(redeemRoute, async (c) => {
    const { token } = c.req.valid('param');
    const { purpose, email, password } = c.req.valid('json');
    setSessionCookie(c, await redeemLink(db, { token, purpose, email, password }));
    return c.body(null, 204);
  });
  router.openapi(forgotRoute, (c) => {
    countLinkRequest();
    const { email } = c.req.valid('json');
    const admin = db
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          emailEquals(email),
          eq(users.role, 'admin'),
          isNull(users.deactivatedAt),
          isNotNull(users.passwordHash),
        ),
      )
      .get();
    if (admin) announceResetLink(db, admin.id, config, config.log);
    return c.body(null, 204);
  });
  router.openapi(loginRoute, async (c) => {
    const { email, password } = c.req.valid('json');
    const key = email.toLowerCase();
    assertNotThrottled(
      Math.max(throttles.perEmail.retryAfterSeconds(key), throttles.global.retryAfterSeconds()),
    );
    const user = db
      .select({
        id: users.id,
        passwordHash: users.passwordHash,
        deactivatedAt: users.deactivatedAt,
      })
      .from(users)
      .where(emailEquals(email))
      .get();
    // Unknown email: verify against a dummy hash so the timing matches a real check
    const matches = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user?.passwordHash || user.deactivatedAt !== null || !matches) {
      throttles.perEmail.recordFailure(key);
      throttles.global.recordFailure();
      throw new ApiError('unauthorized', 'Invalid email or password');
    }
    setSessionCookie(c, createSession(db, user.id));
    return c.body(null, 204);
  });
  router.openapi(logoutRoute, (c) => {
    const cookie = readSessionCookie(c);
    if (cookie !== undefined) deleteSession(db, sha256(cookie));
    clearSessionCookie(c);
    return c.body(null, 204);
  });
  return router;
}
