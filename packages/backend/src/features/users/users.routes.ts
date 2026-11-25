import {
  CreateUserSchema,
  UpdateUserSchema,
  UserLinkSchema,
  UserSchema,
} from '@dreck/shared/api/users';
import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import type { Db } from '@/db/db';
import { requireCan } from '@/features/access/require-can';
import { type AppEnv, createRouter } from '@/http/router';
import { error, IdParamsSchema, json, jsonBody } from '@/http/schemas';
import {
  createUser,
  createUserLink,
  deactivateUser,
  deleteUser,
  listUsers,
  reactivateUser,
  updateUser,
} from './users.service';

const UserWithLinkSchema = z.object({ user: UserSchema, link: UserLinkSchema });

const listRoute = createRoute({
  method: 'get',
  path: '/',
  summary: 'List all users',
  description: 'Active and invited users by name, then deactivated users by name.',
  responses: { 200: json(z.array(UserSchema), 'Users'), 403: error('forbidden') },
});

const createUserRoute = createRoute({
  method: 'post',
  path: '/',
  summary: 'Create an invited user',
  description: 'Admin creates any Role, Manager only Members. The link is the invitation (7 days).',
  request: { body: jsonBody(CreateUserSchema) },
  responses: {
    201: json(UserWithLinkSchema, 'The user and its invite link'),
    400: error('Invalid input, unknown `projectIds`'),
    403: error('forbidden'),
    409: error('email_taken'),
  },
});

const updateRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  summary: 'Change a user',
  request: { params: IdParamsSchema, body: jsonBody(UpdateUserSchema) },
  responses: {
    200: json(UserSchema, 'The changed user'),
    400: error('Invalid input'),
    403: error('forbidden'),
    404: error('not_found'),
    409: error('email_taken, last_admin'),
  },
});

const linkRoute = createRoute({
  method: 'post',
  path: '/{id}/link',
  summary: 'Create an invite or reset link',
  description:
    'Purpose `invite` without a password, else `reset`, which voids password and sessions at once. Not for yourself.',
  request: { params: IdParamsSchema },
  responses: {
    201: json(UserLinkSchema, 'The link (7 days)'),
    403: error('forbidden'),
    404: error('not_found'),
    409: error('user_deactivated'),
  },
});

const deactivateRoute = createRoute({
  method: 'post',
  path: '/{id}/deactivate',
  summary: 'Deactivate a user',
  description: 'Deletes sessions, API tokens and links and stops the running Timer.',
  request: { params: IdParamsSchema },
  responses: {
    200: json(UserSchema, 'The deactivated user'),
    403: error('forbidden'),
    404: error('not_found'),
    409: error('last_admin'),
  },
});

const reactivateRoute = createRoute({
  method: 'post',
  path: '/{id}/reactivate',
  summary: 'Reactivate a user',
  description:
    'The user is Invited again; the link is `reset` if they had a password, else `invite`.',
  request: { params: IdParamsSchema },
  responses: {
    201: json(UserWithLinkSchema, 'The user and its link'),
    400: error('The user is not deactivated'),
    403: error('forbidden'),
    404: error('not_found'),
  },
});

const deleteRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  summary: 'Delete a user without Time Entries and Expenses',
  request: { params: IdParamsSchema },
  responses: {
    204: { description: 'Deleted' },
    403: error('forbidden'),
    404: error('not_found'),
    409: error('has_dependencies, last_admin'),
  },
});

export function createUsersRouter(db: Db): OpenAPIHono<AppEnv> {
  const router = createRouter();
  router.openapi(listRoute, (c) => {
    requireCan(db, c.get('actor'), 'team.read');
    return c.json(listUsers(db), 200);
  });
  router.openapi(createUserRoute, (c) =>
    c.json(createUser(db, c.get('actor'), c.req.valid('json')), 201),
  );
  router.openapi(updateRoute, (c) =>
    c.json(updateUser(db, c.get('actor'), c.req.valid('param').id, c.req.valid('json')), 200),
  );
  router.openapi(linkRoute, (c) =>
    c.json(createUserLink(db, c.get('actor'), c.req.valid('param').id), 201),
  );
  router.openapi(deactivateRoute, (c) =>
    c.json(deactivateUser(db, c.get('actor'), c.req.valid('param').id), 200),
  );
  router.openapi(reactivateRoute, (c) =>
    c.json(reactivateUser(db, c.get('actor'), c.req.valid('param').id), 201),
  );
  router.openapi(deleteRoute, (c) => {
    deleteUser(db, c.get('actor'), c.req.valid('param').id);
    return c.body(null, 204);
  });
  return router;
}
