import { type Actor, can } from '@dreck/shared/access';
import { eq } from 'drizzle-orm';
import type { Db } from '@/db/db';
import { expenses } from '@/features/expenses/expenses.table';
import { requireProject } from '@/features/projects/projects.service';
import { type Project, projects } from '@/features/projects/projects.table';
import { memberFlags } from '@/features/settings/settings.service';
import { timeEntries } from '@/features/time-entries/time-entries.table';
import { assignments } from '@/features/users/assignments.table';
import { users } from '@/features/users/users.table';
import { ApiError, fieldError } from '@/http/api-error';

/** 'all' for Admin, Manager and Members with all_projects; else the assigned Project ids. */
export function accessibleProjectIds(db: Db, actor: Actor): 'all' | Set<number> {
  if (actor.role !== 'member') return 'all';
  const user = db
    .select({ allProjects: users.allProjects })
    .from(users)
    .where(eq(users.id, actor.id))
    .get();
  if (user?.allProjects) return 'all';
  const rows = db
    .select({ projectId: assignments.projectId })
    .from(assignments)
    .where(eq(assignments.userId, actor.id))
    .all();
  return new Set(rows.map((r) => r.projectId));
}

/** Projects without access where the Member owns Time Entries or Expenses (E40). */
export function lockedProjectIds(db: Db, actor: Actor): Set<number> {
  const accessible = accessibleProjectIds(db, actor);
  if (accessible === 'all') return new Set();
  const owned = [
    ...db
      .selectDistinct({ projectId: timeEntries.projectId })
      .from(timeEntries)
      .where(eq(timeEntries.userId, actor.id))
      .all(),
    ...db
      .selectDistinct({ projectId: expenses.projectId })
      .from(expenses)
      .where(eq(expenses.userId, actor.id))
      .all(),
  ];
  return new Set(owned.map((r) => r.projectId).filter((id) => !accessible.has(id)));
}

/** Project ids the actor sees: accessible plus locked; 'all' for Admin/Manager/all_projects. */
export function visibleProjectIds(db: Db, actor: Actor): 'all' | Set<number> {
  const accessible = accessibleProjectIds(db, actor);
  return accessible === 'all' ? 'all' : new Set([...accessible, ...lockedProjectIds(db, actor)]);
}

/** Customer ids with at least one visible Project; 'all' for Admin, Manager and all_projects. */
export function visibleCustomerIds(db: Db, actor: Actor): 'all' | Set<number> {
  const visible = visibleProjectIds(db, actor);
  if (visible === 'all') return 'all';
  const rows = db.select({ id: projects.id, customerId: projects.customerId }).from(projects).all();
  return new Set(rows.filter((p) => visible.has(p.id)).map((p) => p.customerId));
}

/** 400 at `projectId` unless the user may book on it: the Project exists and the user has access (E40). */
export function requireBookableProject(db: Db, userId: number, projectId: number): Project {
  const project = requireProject(db, projectId);
  const user = db.select({ role: users.role }).from(users).where(eq(users.id, userId)).get();
  const accessible = accessibleProjectIds(db, { id: userId, role: user?.role ?? 'member' });
  if (accessible !== 'all' && !accessible.has(projectId)) {
    throw fieldError('projectId', 'Project not found');
  }
  return project;
}

/**
 * Checks before a change or delete of a Time Entry or Expense, in spec order (6.6): another
 * owner without `entries.allUsers` → 404, a locked Project → 403. Not-found and invoiced are the
 * caller's.
 */
export function requireEditableEntry(
  db: Db,
  actor: Actor,
  entry: { userId: number; projectId: number },
): void {
  if (entry.userId !== actor.id && !can(actor, memberFlags(db), 'entries.allUsers')) {
    throw new ApiError('not_found', 'Entry not found');
  }
  if (lockedProjectIds(db, actor).has(entry.projectId)) {
    throw new ApiError('forbidden', 'The Project is locked for you');
  }
}

/** `userId` filter of a list: Members may only ask for themselves (403), others default to all. */
export function resolveUserFilter(
  db: Db,
  actor: Actor,
  userId: number | undefined,
): number | undefined {
  if (can(actor, memberFlags(db), 'entries.allUsers')) return userId;
  if (userId !== undefined && userId !== actor.id) {
    throw new ApiError('forbidden', 'Not allowed for your role');
  }
  return actor.id;
}
