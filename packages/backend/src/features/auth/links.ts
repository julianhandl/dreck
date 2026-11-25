import type { LinkPurpose } from '@dreck/shared/api/auth';
import { and, eq, gt, isNotNull, isNull, ne, or } from 'drizzle-orm';
import { type Db, nowSeconds } from '@/db/db';
import { apiTokens } from '@/features/auth/api-tokens.table';
import { hashPassword } from '@/features/auth/passwords';
import { createSession } from '@/features/auth/sessions.service';
import { sessions } from '@/features/auth/sessions.table';
import { randomToken, sha256 } from '@/features/auth/tokens';
import { userLinks } from '@/features/auth/user-links.table';
import { emailEquals, suggestName } from '@/features/users/users.service';
import { users } from '@/features/users/users.table';
import { ApiError } from '@/http/api-error';

const RESET_TTL_SECONDS = 60 * 60;

type LinkConfig = { publicUrl?: string; port: number };

/** Stores a link for the user and returns its plaintext token. Deletes all the user's other links (E19). */
export function createLink(
  db: Db,
  userId: number,
  purpose: LinkPurpose,
  ttlSeconds: number | null,
): string {
  const token = randomToken();
  const now = nowSeconds();
  db.transaction((tx) => {
    tx.delete(userLinks).where(eq(userLinks.userId, userId)).run();
    tx.insert(userLinks)
      .values({
        tokenHash: sha256(token),
        userId,
        purpose,
        expiresAt: ttlSeconds === null ? null : now + ttlSeconds,
        createdAt: now,
      })
      .run();
  });
  return token;
}

/** The link if the hash exists, the purpose matches, it has not expired and its user is active. */
export function findLink(
  db: Db,
  token: string,
  purpose: LinkPurpose,
): { tokenHash: string; userId: number } | undefined {
  return db
    .select({ tokenHash: userLinks.tokenHash, userId: userLinks.userId })
    .from(userLinks)
    .innerJoin(users, eq(users.id, userLinks.userId))
    .where(
      and(
        eq(userLinks.tokenHash, sha256(token)),
        eq(userLinks.purpose, purpose),
        or(isNull(userLinks.expiresAt), gt(userLinks.expiresAt, nowSeconds())),
        isNull(users.deactivatedAt),
      ),
    )
    .get();
}

/** E04: setup is required while no active Admin has a password. */
export function isSetupRequired(db: Db): boolean {
  const admin = db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.role, 'admin'), isNull(users.deactivatedAt), isNotNull(users.passwordHash)))
    .get();
  return admin === undefined;
}

/** The setup link belongs to the placeholder Admin (`email IS NULL`). */
export function createSetupLink(db: Db): string {
  const placeholder = db.select({ id: users.id }).from(users).where(isNull(users.email)).get();
  if (!placeholder) throw new ApiError('setup_done', 'There is no placeholder Admin to set up');
  return createLink(db, placeholder.id, 'setup', null);
}

/** `409 email_taken` with the issue at the field `email`. */
export function emailTaken(): ApiError {
  const message = 'Email is already in use';
  return new ApiError('email_taken', message, { issues: [{ path: ['email'], message }] });
}

/** Gives the placeholder Admin email, password hash and a suggested name (E06). Returns its id. */
function applySetup(db: Db, email: string, passwordHash: string): number {
  if (!isSetupRequired(db)) throw new ApiError('setup_done', 'Setup is already done');
  const placeholder = db.select({ id: users.id }).from(users).where(isNull(users.email)).get();
  if (!placeholder) throw new ApiError('setup_done', 'There is no placeholder Admin to set up');
  const clash = db
    .select({ id: users.id })
    .from(users)
    .where(and(emailEquals(email), ne(users.id, placeholder.id)))
    .get();
  if (clash) throw emailTaken();
  db.update(users)
    .set({ email, passwordHash, name: suggestName(email) })
    .where(eq(users.id, placeholder.id))
    .run();
  return placeholder.id;
}

/** Setup without a link (seed, E85). Returns the Admin's id. */
export async function completeSetup(
  db: Db,
  input: { email: string; password: string },
): Promise<number> {
  const passwordHash = await hashPassword(input.password);
  return db.transaction((tx) => applySetup(tx, input.email, passwordHash));
}

/**
 * Redeems a link in one transaction and returns the cookie value of a new session.
 * `invite`/`reset` also delete all sessions and API tokens of the user (E81).
 */
export async function redeemLink(
  db: Db,
  input: { token: string; purpose: LinkPurpose; email?: string; password: string },
): Promise<string> {
  const { token, purpose, email, password } = input;
  const passwordHash = await hashPassword(password);
  return db.transaction((tx) => {
    if (purpose === 'setup' && !isSetupRequired(tx)) {
      throw new ApiError('setup_done', 'Setup is already done');
    }
    const link = findLink(tx, token, purpose);
    if (!link) throw new ApiError('link_invalid', 'Link is invalid or expired');

    if (purpose === 'setup') {
      if (email === undefined) throw new ApiError('link_invalid', 'Link is invalid or expired');
      applySetup(tx, email, passwordHash);
    } else {
      tx.update(users).set({ passwordHash }).where(eq(users.id, link.userId)).run();
      tx.delete(sessions).where(eq(sessions.userId, link.userId)).run();
      tx.delete(apiTokens).where(eq(apiTokens.userId, link.userId)).run();
    }
    tx.delete(userLinks).where(eq(userLinks.tokenHash, link.tokenHash)).run();
    return createSession(tx, link.userId);
  });
}

/** E17: base URL from `publicUrl`, else `http://localhost:<port>`. */
export function linkUrl(config: LinkConfig, purpose: LinkPurpose, token: string): string {
  return `${config.publicUrl ?? `http://localhost:${config.port}`}/${purpose}/${token}`;
}

/** Writes a new setup link to the log (6.4) if setup is required; otherwise nothing. */
export function announceSetupLink(db: Db, config: LinkConfig, log: (line: string) => void): void {
  if (!isSetupRequired(db)) return;
  const token = createSetupLink(db);
  log(
    'SETUP LINK - open this link in your browser to create your login. Only the newest link works:',
  );
  log(linkUrl(config, 'setup', token));
}

/** Writes a reset link (1 hour, once) for the user to the log (6.4). */
export function announceResetLink(
  db: Db,
  userId: number,
  config: LinkConfig,
  log: (line: string) => void,
): void {
  const token = createLink(db, userId, 'reset', RESET_TTL_SECONDS);
  log('RESET LINK - open this link in your browser to set a new password. Valid for 1 hour, once:');
  log(linkUrl(config, 'reset', token));
}
