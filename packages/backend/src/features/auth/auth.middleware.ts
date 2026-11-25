import { eq } from 'drizzle-orm';
import type { MiddlewareHandler } from 'hono';
import type { Db } from '@/db/db';
import { findTokenUser } from '@/features/auth/api-tokens.service';
import { isSetupRequired } from '@/features/auth/links';
import { findSession } from '@/features/auth/sessions.service';
import { users } from '@/features/users/users.table';
import { ApiError } from '@/http/api-error';
import type { AppEnv } from '@/http/router';
import { readSessionCookie } from './session-cookie';

const API_PREFIX = '/api/v1';
const PUBLIC_PATHS = new Set([
  '/auth/login',
  '/auth/logout',
  '/auth/setup',
  '/auth/setup/link',
  '/auth/forgot',
  '/openapi.json',
]);
const PUBLIC_PREFIXES = ['/auth/links/'];

/** Public paths need no credentials (6.2); `path` is the full request path. */
export function isPublicPath(path: string): boolean {
  const local = path.startsWith(API_PREFIX) ? path.slice(API_PREFIX.length) : path;
  return PUBLIC_PATHS.has(local) || PUBLIC_PREFIXES.some((prefix) => local.startsWith(prefix));
}

/** Throws `429 rate_limited` with `Retry-After` if `retryAfterSeconds` is above 0. */
export function assertNotThrottled(retryAfterSeconds: number): void {
  if (retryAfterSeconds > 0) {
    throw new ApiError(
      'rate_limited',
      'Too many failed attempts',
      { retryAfterSeconds },
      { 'Retry-After': String(retryAfterSeconds) },
    );
  }
}

/** The user id of a `Bearer dreck_…` token or a session cookie; `undefined` without valid credentials. */
function authenticate(
  db: Db,
  authorization: string | undefined,
  cookie: string | undefined,
): { userId: number; sessionId?: string } | undefined {
  if (authorization !== undefined) {
    const [scheme, token] = authorization.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token?.startsWith('dreck_')) return undefined;
    const userId = findTokenUser(db, token);
    return userId === undefined ? undefined : { userId };
  }
  const session = cookie === undefined ? undefined : findSession(db, cookie);
  return session && { userId: session.userId, sessionId: session.idHash };
}

/**
 * Accepts `Authorization: Bearer dreck_…` (not throttled, E13) or a session cookie and sets
 * `actor` and `sessionId`. While setup is required every non-public path is `401` (E04).
 */
export function requireAuth(db: Db): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    if (isPublicPath(c.req.path)) return next();
    if (isSetupRequired(db)) throw new ApiError('unauthorized', 'Setup required');
    const credentials = authenticate(db, c.req.header('authorization'), readSessionCookie(c));
    const user =
      credentials &&
      db
        .select({ id: users.id, role: users.role })
        .from(users)
        .where(eq(users.id, credentials.userId))
        .get();
    if (!credentials || !user) throw new ApiError('unauthorized', 'Authentication required');
    c.set('actor', user);
    c.set('sessionId', credentials.sessionId);
    return next();
  };
}
