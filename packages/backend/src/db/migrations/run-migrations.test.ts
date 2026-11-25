import { describe, expect, test } from 'bun:test';
import { cp, mkdtemp, readdir, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '@/db/db';
import { isSetupRequired } from '@/features/auth/links';
import { MIGRATIONS_DIR } from '@/test/test-db';
import { runMigrations } from './run-migrations';

type Journal = { entries: { tag: string }[] };

const tempDir = (): Promise<string> => mkdtemp(join(tmpdir(), 'dreck-migrations-'));

/** Copy of the migrations folder with only the first `count` migrations in the journal. */
async function migrationsUpTo(count: number): Promise<string> {
  const dir = await tempDir();
  await cp(MIGRATIONS_DIR, dir, { recursive: true });
  const journal: Journal = await Bun.file(join(MIGRATIONS_DIR, 'meta/_journal.json')).json();
  journal.entries = journal.entries.slice(0, count);
  await writeFile(join(dir, 'meta/_journal.json'), JSON.stringify(journal));
  return dir;
}

const backups = async (dir: string): Promise<string[]> =>
  (await readdir(dir)).filter((n) => n.startsWith('backup-before-')).sort();

describe('runMigrations', () => {
  test('a fresh database gets all migrations without a backup', async () => {
    const dir = await tempDir();
    const db = openDatabase(join(dir, 'dreck.db'));
    const applied = await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR, backupDir: dir });
    expect(applied).toEqual([
      '0000_init',
      '0001_seed-settings',
      '0002_invoices',
      '0003_tasks',
      '0004_estimates',
      '0005_budgets',
      '0006_team',
    ]);
    expect(await backups(dir)).toEqual([]);
    expect(await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR, backupDir: dir })).toEqual(
      [],
    );
  });

  test('pending migrations write a backup named after the last applied one first', async () => {
    const dir = await tempDir();
    const db = openDatabase(join(dir, 'dreck.db'));
    await runMigrations(db, { migrationsFolder: await migrationsUpTo(1), backupDir: dir });

    const applied = await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR, backupDir: dir });
    expect(applied).toEqual([
      '0001_seed-settings',
      '0002_invoices',
      '0003_tasks',
      '0004_estimates',
      '0005_budgets',
      '0006_team',
    ]);
    expect(await backups(dir)).toEqual(['backup-before-0000_init.db']);

    // The backup holds the state before the migration
    const backup = openDatabase(join(dir, 'backup-before-0000_init.db'));
    expect(backup.$client.query('SELECT count(*) AS n FROM settings').get()).toEqual({ n: 0 });
  });

  test('keeps only the last 3 backups', async () => {
    const dir = await tempDir();
    for (const [i, name] of ['a', 'b', 'c'].entries()) {
      const file = join(dir, `backup-before-${name}.db`);
      await writeFile(file, '');
      await utimes(file, new Date(2020, 0, i + 1), new Date(2020, 0, i + 1));
    }
    const db = openDatabase(join(dir, 'dreck.db'));
    await runMigrations(db, { migrationsFolder: await migrationsUpTo(1), backupDir: dir });
    await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR, backupDir: dir });
    expect(await backups(dir)).toEqual([
      'backup-before-0000_init.db',
      'backup-before-b.db',
      'backup-before-c.db',
    ]);
  });

  test('aborts without changes when the database is newer than this build', async () => {
    const dir = await tempDir();
    const db = openDatabase(join(dir, 'dreck.db'));
    await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR, backupDir: dir });

    const older = await migrationsUpTo(1);
    await expect(runMigrations(db, { migrationsFolder: older, backupDir: dir })).rejects.toThrow(
      'newer version',
    );
    expect(await backups(dir)).toEqual([]);
  });

  test('T-MIG-01 a fresh database has exactly the placeholder Admin', async () => {
    const db = openDatabase(join(await tempDir(), 'dreck.db'));
    await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR });
    expect(isSetupRequired(db)).toBe(true);
    expect(db.$client.query('SELECT * FROM users').all()).toEqual([
      {
        id: 1,
        email: null,
        name: 'Admin',
        role: 'admin',
        password_hash: null,
        language: null,
        all_projects: 1,
        deactivated_at: null,
        created_at: expect.any(Number),
      },
    ]);
  });

  test('T-MIG-02 existing Time Entries and Expenses move to user 1', async () => {
    const dir = await tempDir();
    const db = openDatabase(join(dir, 'dreck.db'));
    await runMigrations(db, { migrationsFolder: await migrationsUpTo(6), backupDir: dir });
    const sqlite = db.$client;
    sqlite.run("INSERT INTO customers (id, name, hourly_rate_minor) VALUES (1, 'Acme', 9000)");
    sqlite.run(
      "INSERT INTO projects (id, customer_id, name, hourly_rate_minor) VALUES (1, 1, 'Site', 9000)",
    );
    sqlite.run(
      "INSERT INTO time_entries (id, project_id, date, duration_seconds, running_since, hourly_rate_minor) VALUES (1, 1, '2026-03-02', 1800, NULL, 9000), (2, 1, '2026-03-03', 0, 1000, 9000)",
    );
    sqlite.run(
      "INSERT INTO expenses (id, project_id, date, amount_minor, description, billable) VALUES (1, 1, '2026-03-02', 500, 'Train', 1)",
    );

    expect(await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR, backupDir: dir })).toEqual([
      '0006_team',
    ]);
    expect(
      sqlite.query('SELECT id, user_id, duration_seconds FROM time_entries ORDER BY id').all(),
    ).toEqual([
      { id: 1, user_id: 1, duration_seconds: 1800 },
      { id: 2, user_id: 1, duration_seconds: 0 },
    ]);
    expect(sqlite.query('SELECT id, user_id, description FROM expenses').all()).toEqual([
      { id: 1, user_id: 1, description: 'Train' },
    ]);
    expect(sqlite.query('PRAGMA foreign_key_check').all()).toEqual([]);
  });

  test('T-MIG-03 one running Timer per user', async () => {
    const db = openDatabase(join(await tempDir(), 'dreck.db'));
    await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR });
    const sqlite = db.$client;
    sqlite.run("INSERT INTO customers (id, name, hourly_rate_minor) VALUES (1, 'Acme', 9000)");
    sqlite.run(
      "INSERT INTO projects (id, customer_id, name, hourly_rate_minor) VALUES (1, 1, 'Site', 9000)",
    );
    sqlite.run(
      "INSERT INTO users (id, email, name, role, created_at) VALUES (2, 'b@example.com', 'B', 'member', 0)",
    );
    const timer = (userId: number): unknown =>
      sqlite.run(
        `INSERT INTO time_entries (user_id, project_id, date, duration_seconds, running_since, hourly_rate_minor) VALUES (${userId}, 1, '2026-03-02', 0, 1000, 9000)`,
      );
    timer(1);
    timer(2);
    expect(() => timer(2)).toThrow('UNIQUE');
  });

  test('T-MIG-04 backups are readable by the owner only', async () => {
    const dir = await tempDir();
    const db = openDatabase(join(dir, 'dreck.db'));
    await runMigrations(db, { migrationsFolder: await migrationsUpTo(6), backupDir: dir });
    await runMigrations(db, { migrationsFolder: MIGRATIONS_DIR, backupDir: dir });
    const { mode } = await stat(join(dir, 'backup-before-0005_budgets.db'));
    expect(mode & 0o777).toBe(0o600);
  });
});
