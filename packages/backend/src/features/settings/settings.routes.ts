import { SettingsSchema, UpdateSettingsSchema } from '@dreck/shared/api/settings';
import { createRoute, type OpenAPIHono } from '@hono/zod-openapi';
import type { Db } from '@/db/db';
import { requireCan } from '@/features/access/require-can';
import { type AppEnv, createRouter } from '@/http/router';
import { error, json, jsonBody } from '@/http/schemas';
import { getSettingsResponse, updateSettings } from './settings.service';

const getRoute = createRoute({
  method: 'get',
  path: '/',
  summary: 'Read the instance settings',
  responses: { 200: json(SettingsSchema, 'The settings') },
});

const patchRoute = createRoute({
  method: 'patch',
  path: '/',
  summary: 'Change the instance settings',
  description:
    'Only `defaultTasks`: Admin and Manager; any other field: Admin only (403 forbidden). The currency is locked once a customer or an expense exists (409 currency_locked).',
  request: { body: jsonBody(UpdateSettingsSchema) },
  responses: {
    200: json(SettingsSchema, 'The changed settings'),
    400: error('Invalid input'),
    403: error('forbidden'),
    409: error('currency_locked'),
  },
});

export function createSettingsRouter(db: Db): OpenAPIHono<AppEnv> {
  const router = createRouter();
  router.openapi(getRoute, (c) => c.json(getSettingsResponse(db), 200));
  router.openapi(patchRoute, (c) => {
    const body = c.req.valid('json');
    const actor = c.get('actor');
    const onlyDefaultTasks = Object.keys(body).every((key) => key === 'defaultTasks');
    requireCan(db, actor, onlyDefaultTasks ? 'defaultTasks.write' : 'settings.write');
    return c.json(updateSettings(db, body), 200);
  });
  return router;
}
