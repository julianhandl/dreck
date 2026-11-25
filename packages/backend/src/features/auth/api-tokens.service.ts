import type { ApiToken } from '@dreck/shared/api/me';
import { and, desc, eq, isNull, lt, or } from 'drizzle-orm';
import { type Db, nowSeconds } from '@/db/db';
import { apiTokens } from '@/features/auth/api-tokens.table';
import { randomToken, sha256 } from '@/features/auth/tokens';
import { users } from '@/features/users/users.table';
import { ApiError } from '@/http/api-error';

const LAST_USED_RESOLUTION_SECONDS = 3600;

type TokenRow = typeof apiTokens.$inferSelect;

const toApiToken = (row: TokenRow): ApiToken => ({
  id: row.id,
  name: row.name,
  createdAt: new Date(row.createdAt * 1000).toISOString(),
  lastUsedAt: row.lastUsedAt === null ? null : new Date(row.lastUsedAt * 1000).toISOString(),
});

/** Creates a token; the plaintext `secret` is returned once, only its hash is stored. */
export function createApiToken(
  db: Db,
  userId: number,
  name: string,
): { token: ApiToken; secret: string } {
  const secret = `dreck_${randomToken()}`;
  const row = db
    .insert(apiTokens)
    .values({ userId, name, tokenHash: sha256(secret), createdAt: nowSeconds() })
    .returning()
    .get();
  return { token: toApiToken(row), secret };
}

export function listApiTokens(db: Db, userId: number): ApiToken[] {
  return db
    .select()
    .from(apiTokens)
    .where(eq(apiTokens.userId, userId))
    .orderBy(desc(apiTokens.createdAt), desc(apiTokens.id))
    .all()
    .map(toApiToken);
}

/** Other users' and unknown tokens both give `not_found`. */
export function deleteApiToken(db: Db, userId: number, id: number): void {
  const deleted = db
    .delete(apiTokens)
    .where(and(eq(apiTokens.id, id), eq(apiTokens.userId, userId)))
    .returning({ id: apiTokens.id })
    .all();
  if (deleted.length === 0) throw new ApiError('not_found', 'API token not found');
}

/** Owner of a token secret if the user is active; touches `last_used_at` at most once an hour. */
export function findTokenUser(db: Db, secret: string): number | undefined {
  const row = db
    .select({ id: apiTokens.id, userId: apiTokens.userId })
    .from(apiTokens)
    .innerJoin(users, eq(users.id, apiTokens.userId))
    .where(and(eq(apiTokens.tokenHash, sha256(secret)), isNull(users.deactivatedAt)))
    .get();
  if (!row) return undefined;
  const now = nowSeconds();
  db.update(apiTokens)
    .set({ lastUsedAt: now })
    .where(
      and(
        eq(apiTokens.id, row.id),
        or(
          isNull(apiTokens.lastUsedAt),
          lt(apiTokens.lastUsedAt, now - LAST_USED_RESOLUTION_SECONDS),
        ),
      ),
    )
    .run();
  return row.userId;
}
