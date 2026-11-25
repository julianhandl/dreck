import {
  CreateProjectSchema,
  type Project,
  ProjectSchema,
  UpdateProjectSchema,
} from '@dreck/shared/api/projects';
import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import type { Context } from 'hono';
import type { Db } from '@/db/db';
import { lockedProjectIds, visibleProjectIds } from '@/features/access/project-access';
import { toProjectResponse } from '@/features/access/redact';
import { requireCan } from '@/features/access/require-can';
import { memberFlags } from '@/features/settings/settings.service';
import { ApiError } from '@/http/api-error';
import { type AppEnv, createRouter } from '@/http/router';
import { error, IdParamsSchema, json, jsonBody } from '@/http/schemas';
import { createProject, deleteProject, listProjects, updateProject } from './projects.service';

const listRoute = createRoute({
  method: 'get',
  path: '/',
  summary: 'List all projects, including archived ones',
  description: 'Members get their accessible and locked Projects only.',
  responses: { 200: json(z.array(ProjectSchema), 'Projects sorted by name') },
});

const createProjectRoute = createRoute({
  method: 'post',
  path: '/',
  summary: 'Create a project',
  request: { body: jsonBody(CreateProjectSchema) },
  responses: {
    201: json(ProjectSchema, 'The created project'),
    400: error('Invalid input'),
    403: error('forbidden'),
    409: error('name_taken'),
  },
});

const updateRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  summary: 'Change a project',
  request: { params: IdParamsSchema, body: jsonBody(UpdateProjectSchema) },
  responses: {
    200: json(ProjectSchema, 'The changed project'),
    400: error('Invalid input'),
    404: error('not_found'),
    409: error('name_taken'),
  },
});

const deleteRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  summary: 'Delete a project without time entries or expenses',
  request: { params: IdParamsSchema },
  responses: {
    204: { description: 'Deleted' },
    403: error('forbidden'),
    404: error('not_found'),
    409: error('has_dependencies'),
  },
});

export function createProjectsRouter(db: Db): OpenAPIHono<AppEnv> {
  const router = createRouter();
  const respond = (c: Context<AppEnv>, project: Project, locked = false): Project =>
    toProjectResponse(project, c.get('actor'), memberFlags(db), locked);
  /** Invisible Projects do not exist for the actor (404) before missing rights (403). */
  const requireWrite = (c: Context<AppEnv>, id: number): void => {
    const actor = c.get('actor');
    const visible = visibleProjectIds(db, actor);
    if (visible !== 'all' && !visible.has(id)) throw new ApiError('not_found', 'Project not found');
    requireCan(db, actor, 'catalog.write');
  };
  router.openapi(listRoute, (c) => {
    const actor = c.get('actor');
    const visible = visibleProjectIds(db, actor);
    const locked = lockedProjectIds(db, actor);
    return c.json(
      listProjects(db)
        .filter((p) => visible === 'all' || visible.has(p.id))
        .map((p) => respond(c, p, locked.has(p.id))),
      200,
    );
  });
  router.openapi(createProjectRoute, (c) => {
    requireCan(db, c.get('actor'), 'catalog.write');
    return c.json(respond(c, createProject(db, c.req.valid('json'))), 201);
  });
  router.openapi(updateRoute, (c) => {
    const { id } = c.req.valid('param');
    requireWrite(c, id);
    return c.json(respond(c, updateProject(db, id, c.req.valid('json'))), 200);
  });
  router.openapi(deleteRoute, (c) => {
    const { id } = c.req.valid('param');
    requireWrite(c, id);
    deleteProject(db, id);
    return c.body(null, 204);
  });
  return router;
}
