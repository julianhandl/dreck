import {
  ApiTokenSchema,
  ChangePasswordSchema,
  CreateApiTokenSchema,
  CreatedApiTokenSchema,
  MeSchema,
  UpdateMeSchema,
} from '@dreck/shared/api/me';
import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import type { Db } from '@/db/db';
import { createApiToken, deleteApiToken, listApiTokens } from '@/features/auth/api-tokens.service';
import { deleteOtherSessions } from '@/features/auth/sessions.service';
import { type AppEnv, createRouter } from '@/http/router';
import { error, IdParamsSchema, json, jsonBody } from '@/http/schemas';
import { changePassword, getMe, updateMe } from './me.service';

const getRoute = createRoute({
  method: 'get',
  path: '/',
  summary: 'The logged-in user',
  responses: { 200: json(MeSchema, 'The logged-in user'), 401: error('unauthorized') },
});

const updateRoute = createRoute({
  method: 'patch',
  path: '/',
  summary: 'Change the own profile; a new email needs `currentPassword`',
  request: { body: jsonBody(UpdateMeSchema) },
  responses: {
    200: json(MeSchema, 'The changed user'),
    400: error('Invalid input, missing or wrong `currentPassword`'),
    409: error('email_taken'),
  },
});

const passwordRoute = createRoute({
  method: 'post',
  path: '/password',
  summary: 'Change the own password; all other sessions are deleted, tokens stay',
  request: { body: jsonBody(ChangePasswordSchema) },
  responses: {
    204: { description: 'Changed' },
    400: error('Invalid input or wrong `currentPassword`'),
  },
});

const listTokensRoute = createRoute({
  method: 'get',
  path: '/tokens',
  summary: 'List the own API tokens, newest first',
  responses: { 200: json(z.array(ApiTokenSchema), 'API tokens without secrets') },
});

const createTokenRoute = createRoute({
  method: 'post',
  path: '/tokens',
  summary: 'Create an API token; the secret is shown once',
  request: { body: jsonBody(CreateApiTokenSchema) },
  responses: {
    201: json(CreatedApiTokenSchema, 'The token and its secret'),
    400: error('Invalid input'),
  },
});

const deleteTokenRoute = createRoute({
  method: 'delete',
  path: '/tokens/{id}',
  summary: 'Revoke an own API token',
  request: { params: IdParamsSchema },
  responses: { 204: { description: 'Revoked' }, 404: error('not_found') },
});

export function createMeRouter(db: Db): OpenAPIHono<AppEnv> {
  const router = createRouter();
  router.openapi(getRoute, (c) => c.json(getMe(db, c.get('actor').id), 200));
  router.openapi(updateRoute, async (c) =>
    c.json(await updateMe(db, c.get('actor').id, c.req.valid('json')), 200),
  );
  router.openapi(passwordRoute, async (c) => {
    const { currentPassword, newPassword } = c.req.valid('json');
    const { id } = c.get('actor');
    await changePassword(db, id, currentPassword, newPassword);
    deleteOtherSessions(db, id, c.get('sessionId'));
    return c.body(null, 204);
  });
  router.openapi(listTokensRoute, (c) => c.json(listApiTokens(db, c.get('actor').id), 200));
  router.openapi(createTokenRoute, (c) =>
    c.json(createApiToken(db, c.get('actor').id, c.req.valid('json').name), 201),
  );
  router.openapi(deleteTokenRoute, (c) => {
    deleteApiToken(db, c.get('actor').id, c.req.valid('param').id);
    return c.body(null, 204);
  });
  return router;
}
