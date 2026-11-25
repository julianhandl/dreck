import type { Actor, Role } from '@dreck/shared/access';
import type { CreateUser, UpdateUser, User, UserLink, UserStatus } from '@dreck/shared/api/users';
import { and, eq, inArray, isNotNull, isNull, ne, sql } from 'drizzle-orm';
import { type Db, nowSeconds } from '@/db/db';
import { accessibleProjectIds } from '@/features/access/project-access';
import { requireCan } from '@/features/access/require-can';
import { apiTokens } from '@/features/auth/api-tokens.table';
import { createLink, emailTaken } from '@/features/auth/links';
import { deleteAllSessions } from '@/features/auth/sessions.service';
import { userLinks } from '@/features/auth/user-links.table';
import { projects } from '@/features/projects/projects.table';
import { getRunningTimeEntry, stop } from '@/features/time-entries/timer/timer.service';
import { assignments } from '@/features/users/assignments.table';
import { emailEquals } from '@/features/users/email';
import { users } from '@/features/users/users.table';
import { ApiError, fieldError } from '@/http/api-error';

type UserRow = typeof users.$inferSelect;

const LINK_TTL_SECONDS = 7 * 24 * 60 * 60;

/** E22: derived, no stored field. */
export function userStatus(row: Pick<UserRow, 'deactivatedAt' | 'passwordHash'>): UserStatus {
  if (row.deactivatedAt !== null) return 'deactivated';
  return row.passwordHash === null ? 'invited' : 'active';
}

function toUser(db: Db, row: UserRow): User {
  const selected =
    row.role === 'member' && !row.allProjects
      ? db
          .select({ projectId: assignments.projectId })
          .from(assignments)
          .where(eq(assignments.userId, row.id))
          .orderBy(assignments.projectId)
          .all()
          .map((r) => r.projectId)
      : [];
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: userStatus(row),
    allProjects: row.role !== 'member' || row.allProjects,
    projectIds: selected,
  };
}

function requireUser(db: Db, id: number): UserRow {
  const row = db.select().from(users).where(eq(users.id, id)).get();
  if (!row) throw new ApiError('not_found', 'User not found');
  return row;
}

/** E30: Members need `team.manageMembers`; every other Role (target or new) `team.manageAll`. */
function requireManage(db: Db, actor: Actor, ...roles: Role[]): void {
  requireCan(db, actor, 'team.manageMembers');
  if (roles.some((role) => role !== 'member')) requireCan(db, actor, 'team.manageAll');
}

/** Active = not deactivated and able to log in (E04, E29). */
function activeAdminCount(db: Db, exceptId: number): number {
  return db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.role, 'admin'),
        isNull(users.deactivatedAt),
        isNotNull(users.passwordHash),
        ne(users.id, exceptId),
      ),
    )
    .all().length;
}

/** E29: `409 last_admin` if the user is the only active Admin. */
function requireNotLastAdmin(db: Db, target: UserRow): void {
  if (
    userStatus(target) === 'active' &&
    target.role === 'admin' &&
    activeAdminCount(db, target.id) === 0
  ) {
    throw new ApiError('last_admin', 'The last active admin cannot be changed this way');
  }
}

function requireFreeEmail(db: Db, email: string, exceptId?: number): void {
  const clash = db
    .select({ id: users.id })
    .from(users)
    .where(
      exceptId === undefined ? emailEquals(email) : and(emailEquals(email), ne(users.id, exceptId)),
    )
    .get();
  if (clash) throw emailTaken();
}

function requireProjectIds(db: Db, projectIds: number[]): void {
  const found = db
    .select({ id: projects.id })
    .from(projects)
    .where(inArray(projects.id, projectIds))
    .all();
  if (new Set(projectIds).size !== found.length) throw fieldError('projectIds', 'Unknown Project');
}

function setAssignments(db: Db, userId: number, projectIds: number[]): void {
  db.delete(assignments).where(eq(assignments.userId, userId)).run();
  const unique = [...new Set(projectIds)];
  if (unique.length > 0) {
    db.insert(assignments)
      .values(unique.map((projectId) => ({ userId, projectId })))
      .run();
  }
}

/** E41: stops the user's running Timer if its Project is no longer accessible, now. */
function stopTimerWithoutAccess(db: Db, userId: number, role: Role): void {
  const running = getRunningTimeEntry(db, userId);
  if (!running) return;
  const accessible = accessibleProjectIds(db, { id: userId, role });
  if (accessible !== 'all' && !accessible.has(running.projectId)) stop(db, running, Date.now());
}

function newLink(db: Db, userId: number, purpose: 'invite' | 'reset'): UserLink {
  const token = createLink(db, userId, purpose, LINK_TTL_SECONDS);
  const expiresAt = new Date((nowSeconds() + LINK_TTL_SECONDS) * 1000).toISOString();
  return { purpose, token, expiresAt };
}

/** Active and invited by name, then deactivated by name. */
export function listUsers(db: Db): User[] {
  const rows = db
    .select()
    .from(users)
    .orderBy(sql`${users.deactivatedAt} IS NOT NULL`, sql`${users.name} COLLATE NOCASE`, users.id)
    .all();
  return rows.map((row) => toUser(db, row));
}

/** Creates an invited user with an invite link (E24). */
export function createUser(
  db: Db,
  actor: Actor,
  input: CreateUser,
): { user: User; link: UserLink } {
  requireManage(db, actor, input.role);
  const allProjects = input.allProjects ?? true;
  if (
    input.role !== 'member' &&
    (input.allProjects !== undefined || input.projectIds !== undefined)
  ) {
    throw fieldError('allProjects', 'Only Members have a Project selection');
  }
  if (input.projectIds) requireProjectIds(db, input.projectIds);
  return db.transaction((tx) => {
    requireFreeEmail(tx, input.email);
    const row = tx
      .insert(users)
      .values({
        email: input.email,
        name: input.name,
        role: input.role,
        allProjects,
        createdAt: nowSeconds(),
      })
      .returning()
      .get();
    if (!allProjects) setAssignments(tx, row.id, input.projectIds ?? []);
    return { user: toUser(tx, row), link: newLink(tx, row.id, 'invite') };
  });
}

/** Changes a user (6.5): Role switches reset the Project selection (E34); access loss stops the Timer (E41). */
export function updateUser(db: Db, actor: Actor, id: number, input: UpdateUser): User {
  return db.transaction((tx) => {
    requireManage(tx, actor);
    const target = requireUser(tx, id);
    const role = input.role ?? target.role;
    requireManage(tx, actor, target.role, role);
    const selects = input.allProjects !== undefined || input.projectIds !== undefined;
    if (role !== 'member' && selects) {
      throw fieldError('allProjects', 'Only Members have a Project selection');
    }
    if (role !== 'admin') requireNotLastAdmin(tx, target);
    if (input.email !== undefined) requireFreeEmail(tx, input.email, id);
    if (input.projectIds) requireProjectIds(tx, input.projectIds);

    const roleChanged = role !== target.role;
    let allProjects = target.allProjects;
    if (roleChanged) {
      allProjects = true;
      setAssignments(tx, id, []);
    }
    if (role === 'member') {
      allProjects = input.allProjects ?? allProjects;
      if (allProjects) setAssignments(tx, id, []);
      else if (input.projectIds) setAssignments(tx, id, input.projectIds);
    } else {
      allProjects = true;
    }
    const row = tx
      .update(users)
      .set({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.email !== undefined && { email: input.email }),
        role,
        allProjects,
      })
      .where(eq(users.id, id))
      .returning()
      .get();
    stopTimerWithoutAccess(tx, id, role);
    return toUser(tx, row ?? target);
  });
}

/** Invite link (no password yet) or reset link (E24); a reset voids password and sessions at once (E23). */
export function createUserLink(db: Db, actor: Actor, id: number): UserLink {
  return db.transaction((tx) => {
    requireManage(tx, actor);
    const target = requireUser(tx, id);
    requireManage(tx, actor, target.role);
    if (id === actor.id) throw new ApiError('forbidden', 'Change your own password in My account');
    if (target.deactivatedAt !== null)
      throw new ApiError('user_deactivated', 'User is deactivated');
    const purpose = target.passwordHash === null ? 'invite' : 'reset';
    if (purpose === 'reset') {
      tx.update(users).set({ passwordHash: null }).where(eq(users.id, id)).run();
      deleteAllSessions(tx, id);
    }
    return newLink(tx, id, purpose);
  });
}

/** E26: deletes sessions, tokens and links, stops the running Timer now. */
export function deactivateUser(db: Db, actor: Actor, id: number): User {
  return db.transaction((tx) => {
    requireManage(tx, actor);
    const target = requireUser(tx, id);
    requireManage(tx, actor, target.role);
    requireNotLastAdmin(tx, target);
    const row = tx
      .update(users)
      .set({ deactivatedAt: target.deactivatedAt ?? nowSeconds() })
      .where(eq(users.id, id))
      .returning()
      .get();
    deleteAllSessions(tx, id);
    tx.delete(apiTokens).where(eq(apiTokens.userId, id)).run();
    tx.delete(userLinks).where(eq(userLinks.userId, id)).run();
    const running = getRunningTimeEntry(tx, id);
    if (running) stop(tx, running, Date.now());
    return toUser(tx, row ?? target);
  });
}

/** E27: back as Invited; the old password and sessions are void, the link purpose follows the old state. */
export function reactivateUser(db: Db, actor: Actor, id: number): { user: User; link: UserLink } {
  return db.transaction((tx) => {
    requireManage(tx, actor);
    const target = requireUser(tx, id);
    requireManage(tx, actor, target.role);
    if (target.deactivatedAt === null) throw fieldError('id', 'User is not deactivated');
    const purpose = target.passwordHash === null ? 'invite' : 'reset';
    const row = tx
      .update(users)
      .set({ deactivatedAt: null, passwordHash: null })
      .where(eq(users.id, id))
      .returning()
      .get();
    deleteAllSessions(tx, id);
    return { user: toUser(tx, row ?? target), link: newLink(tx, id, purpose) };
  });
}

/** Deletes a user without Time Entries or Expenses; otherwise `409 has_dependencies` (E28). */
export function deleteUser(db: Db, actor: Actor, id: number): void {
  db.transaction((tx) => {
    requireManage(tx, actor);
    const target = requireUser(tx, id);
    requireManage(tx, actor, target.role);
    requireNotLastAdmin(tx, target);
    tx.delete(users).where(eq(users.id, id)).run();
  });
}
