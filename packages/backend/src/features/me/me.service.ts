import type { Me, UpdateMe } from '@dreck/shared/api/me';
import { and, count, eq, ne } from 'drizzle-orm';
import type { Db } from '@/db/db';
import { emailTaken } from '@/features/auth/links';
import { hashPassword, verifyPassword } from '@/features/auth/passwords';
import { emailEquals } from '@/features/users/users.service';
import { users } from '@/features/users/users.table';
import { ApiError, fieldError } from '@/http/api-error';

function loadUser(db: Db, id: number): typeof users.$inferSelect {
  const user = db.select().from(users).where(eq(users.id, id)).get();
  if (!user) throw new ApiError('not_found', 'User not found');
  return user;
}

function toMe(db: Db, user: typeof users.$inferSelect): Me {
  const total = db.select({ n: count() }).from(users).get()?.n ?? 0;
  return {
    id: user.id,
    name: user.name,
    email: user.email ?? '',
    role: user.role,
    language: user.language,
    teamUi: total > 1,
  };
}

/** Wrong or missing password is a `400` at `currentPassword`, never `401` (E79). */
async function requirePassword(
  user: typeof users.$inferSelect,
  currentPassword: string | undefined,
): Promise<void> {
  if (!currentPassword) throw fieldError('currentPassword', 'Current password is required');
  if (!(await verifyPassword(currentPassword, user.passwordHash ?? ''))) {
    throw fieldError('currentPassword', 'Current password is wrong');
  }
}

export function getMe(db: Db, userId: number): Me {
  return toMe(db, loadUser(db, userId));
}

/** Changing the email, even only its letter case, needs the current password. */
export async function updateMe(db: Db, userId: number, input: UpdateMe): Promise<Me> {
  const user = loadUser(db, userId);
  const { currentPassword, ...changes } = input;
  if (changes.email !== undefined && changes.email !== user.email) {
    await requirePassword(user, currentPassword);
    const clash = db
      .select({ id: users.id })
      .from(users)
      .where(and(emailEquals(changes.email), ne(users.id, userId)))
      .get();
    if (clash) throw emailTaken();
  } else {
    delete changes.email;
  }
  if (Object.keys(changes).length > 0) {
    db.update(users).set(changes).where(eq(users.id, userId)).run();
  }
  return getMe(db, userId);
}

/** Checks the current password and stores the new hash. */
export async function changePassword(
  db: Db,
  userId: number,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await requirePassword(loadUser(db, userId), currentPassword);
  db.update(users)
    .set({ passwordHash: await hashPassword(newPassword) })
    .where(eq(users.id, userId))
    .run();
}
