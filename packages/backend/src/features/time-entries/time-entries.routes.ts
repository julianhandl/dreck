import { DateRangeFilterSchema } from '@dreck/shared/api/common';
import {
  CreateTimeEntrySchema,
  TimeEntrySchema,
  UpdateTimeEntrySchema,
} from '@dreck/shared/api/time-entries';
import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import type { Db } from '@/db/db';
import { toTimeEntryResponse } from '@/features/access/redact';
import { memberFlags } from '@/features/settings/settings.service';
import { type AppEnv, createRouter } from '@/http/router';
import { error, IdParamsSchema, json, jsonBody } from '@/http/schemas';
import {
  createTimeEntry,
  deleteTimeEntry,
  listTimeEntries,
  updateTimeEntry,
} from './time-entries.service';

const listRoute = createRoute({
  method: 'get',
  path: '/',
  summary: 'List time entries',
  description: 'Sorted by date descending, within a day by creation. Filters combine with AND.',
  request: { query: DateRangeFilterSchema },
  responses: {
    200: json(z.array(TimeEntrySchema), 'Time entries'),
    400: error('Invalid filter'),
    403: error('Members: `userId` of another user'),
  },
});

const createTimeEntryRoute = createRoute({
  method: 'post',
  path: '/',
  summary: 'Create a stopped time entry',
  description: 'A running time entry only comes from the timer.',
  request: { body: jsonBody(CreateTimeEntrySchema) },
  responses: {
    201: json(TimeEntrySchema, 'The created time entry'),
    400: error('Invalid input'),
  },
});

const updateRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  summary: 'Change a time entry',
  request: { params: IdParamsSchema, body: jsonBody(UpdateTimeEntrySchema) },
  responses: {
    200: json(TimeEntrySchema, 'The changed time entry'),
    400: error('Invalid input'),
    403: error('Locked Project, or `hourlyRateMinor` without `catalog.write`'),
    404: error('not_found'),
  },
});

const deleteRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  summary: 'Delete a time entry',
  request: { params: IdParamsSchema },
  responses: { 204: { description: 'Deleted' }, 404: error('not_found') },
});

export function createTimeEntriesRouter(db: Db): OpenAPIHono<AppEnv> {
  const router = createRouter();
  router.openapi(listRoute, (c) => {
    const actor = c.get('actor');
    const flags = memberFlags(db);
    return c.json(
      listTimeEntries(db, actor, c.req.valid('query')).map((e) =>
        toTimeEntryResponse(e, actor, flags),
      ),
      200,
    );
  });
  router.openapi(createTimeEntryRoute, (c) => {
    const actor = c.get('actor');
    const entry = createTimeEntry(db, actor, c.req.valid('json'));
    return c.json(toTimeEntryResponse(entry, actor, memberFlags(db)), 201);
  });
  router.openapi(updateRoute, (c) => {
    const actor = c.get('actor');
    const entry = updateTimeEntry(db, actor, c.req.valid('param').id, c.req.valid('json'));
    return c.json(toTimeEntryResponse(entry, actor, memberFlags(db)), 200);
  });
  router.openapi(deleteRoute, (c) => {
    deleteTimeEntry(db, c.get('actor'), c.req.valid('param').id);
    return c.body(null, 204);
  });
  return router;
}
