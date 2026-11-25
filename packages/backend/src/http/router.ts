import type { Actor } from '@dreck/shared/access';
import { OpenAPIHono } from '@hono/zod-openapi';
import { ApiError } from './api-error';

/** Variables the auth middleware sets on the context. */
export type AppEnv = { Variables: { actor: Actor; sessionId?: string } };

/** OpenAPIHono instance whose request validation fails with `400 validation_failed`. */
export function createRouter(): OpenAPIHono<AppEnv> {
  return new OpenAPIHono<AppEnv>({
    defaultHook: (result) => {
      if (!result.success) {
        throw new ApiError('validation_failed', 'Invalid request', {
          issues: result.error.issues,
        });
      }
    },
  });
}
