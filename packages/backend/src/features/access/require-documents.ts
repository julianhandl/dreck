import { can } from '@dreck/shared/access';
import type { MiddlewareHandler } from 'hono';
import type { Db } from '@/db/db';
import { memberFlags } from '@/features/settings/settings.service';
import { ApiError } from '@/http/api-error';
import type { AppEnv } from '@/http/router';

/** Router middleware: Invoices and Estimates do not exist for actors without `documents.access` (E44). */
export function requireDocumentsAccess(db: Db): MiddlewareHandler<AppEnv> {
  return (c, next) => {
    if (!can(c.get('actor'), memberFlags(db), 'documents.access')) {
      throw new ApiError('not_found', 'Not found');
    }
    return next();
  };
}
