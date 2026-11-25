import { type Actor, can, type Permission } from '@dreck/shared/access';
import type { Db } from '@/db/db';
import { memberFlags } from '@/features/settings/settings.service';
import { ApiError } from '@/http/api-error';

/** Throws `403 forbidden` unless the actor holds the permission (spec 5). */
export function requireCan(db: Db, actor: Actor, permission: Permission): void {
  if (!can(actor, memberFlags(db), permission)) {
    throw new ApiError('forbidden', 'Not allowed for your role');
  }
}
