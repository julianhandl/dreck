/** argon2id with Bun defaults (E08). */
export const hashPassword = (password: string): Promise<string> => Bun.password.hash(password);

/** Any error (e.g. malformed hash) counts as a mismatch. */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await Bun.password.verify(password, hash);
  } catch {
    return false;
  }
}

/**
 * Hash of a random password, created once at module load (top-level await, i.e. at server start).
 * Verifying against it for unknown emails keeps the login timing equal to a real check.
 */
export const DUMMY_HASH: string = await hashPassword(crypto.randomUUID());
