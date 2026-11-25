import { and, eq, gt, isNull, ne } from 'drizzle-orm';
import { type Db, nowSeconds } from '@/db/db';
import { sessions } from '@/features/auth/sessions.table';
import { randomToken, sha256 } from '@/features/auth/tokens';
import { users } from '@/features/users/users.table';

const SESSION_SECONDS = 90 * 24 * 60 * 60;

/** Stores a session (hash only, 90 days fixed) and returns the cookie value. */
export function createSession(db: Db, userId: number): string {
  const cookie = randomToken();
  const now = nowSeconds();
  db.insert(sessions)
    .values({ idHash: sha256(cookie), userId, createdAt: now, expiresAt: now + SESSION_SECONDS })
    .run();
  return cookie;
}

/** The session of a cookie value; `undefined` if unknown, expired or the user is deactivated. */
export function findSession(
  db: Db,
  cookie: string,
): { idHash: string; userId: number } | undefined {
  const idHash = sha256(cookie);
  return db
    .select({ idHash: sessions.idHash, userId: sessions.userId })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.idHash, idHash),
        gt(sessions.expiresAt, nowSeconds()),
        isNull(users.deactivatedAt),
      ),
    )
    .get();
}

export function deleteSession(db: Db, idHash: string): void {
  db.delete(sessions).where(eq(sessions.idHash, idHash)).run();
}

/** Deletes all sessions of the user except `keepIdHash`; without it (Bearer request) all of them. */
export function deleteOtherSessions(db: Db, userId: number, keepIdHash?: string): void {
  db.delete(sessions)
    .where(
      keepIdHash === undefined
        ? eq(sessions.userId, userId)
        : and(eq(sessions.userId, userId), ne(sessions.idHash, keepIdHash)),
    )
    .run();
}

export function deleteAllSessions(db: Db, userId: number): void {
  db.delete(sessions).where(eq(sessions.userId, userId)).run();
}
