import { join } from 'node:path';
import { openDatabase } from '@/db/db';
import { runMigrations } from '@/db/migrations/run-migrations';

export const MIGRATIONS_DIR = join(import.meta.dir, '..', '..', 'drizzle');

/** Fresh migrated `:memory:` database (only the placeholder Admin exists). */
export async function createTestDb(): Promise<ReturnType<typeof openDatabase>> {
  const db = openDatabase(':memory:');
  await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR });
  return db;
}

/** Inserts a user and returns its id. */
export function insertUser(
  db: ReturnType<typeof openDatabase>,
  values: {
    email: string;
    passwordHash?: string | null;
    role?: 'admin' | 'member';
    deactivated?: boolean;
  },
): number {
  const { lastInsertRowid } = db.$client
    .query(
      'INSERT INTO users (email, name, role, password_hash, deactivated_at, created_at) VALUES (?, ?, ?, ?, ?, 0)',
    )
    .run(
      values.email,
      'User',
      values.role ?? 'member',
      values.passwordHash ?? null,
      values.deactivated ? 1 : null,
    );
  return Number(lastInsertRowid);
}
