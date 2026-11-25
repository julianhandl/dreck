import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Role } from '@dreck/shared/access';
import { createApp } from '@/app';
import { nowSeconds, type openDatabase } from '@/db/db';
import { createApiToken } from '@/features/auth/api-tokens.service';
import { completeSetup } from '@/features/auth/links';
import { hashPassword } from '@/features/auth/passwords';
import { assignments } from '@/features/users/assignments.table';
import { users } from '@/features/users/users.table';
import { createTestDb } from '@/test/test-db';

export const ADMIN = { email: 'admin@dreck.test', password: 'dreck-test-password' };
export const USER_PASSWORD = 'user-test-password';

/** `name=value` part of the Set-Cookie header. */
export const cookieOf = (res: Response): string =>
  res.headers.get('set-cookie')?.split(';')[0] ?? '';

type ApiResponse<T> = { status: number; body: T; headers: Headers };

type Call = <T = Record<string, unknown>>(
  method: string,
  path: string,
  body?: unknown,
) => Promise<ApiResponse<T>>;

export type TestUser = {
  id: number;
  email: string;
  password: string;
  /** API token (Bearer) */
  token: string;
  call: Call;
};

type Api = {
  app: ReturnType<typeof createApp>;
  db: ReturnType<typeof openDatabase>;
  dataDir: string;
  /** Every line the server logs (links). */
  logs: string[];
  /** Bearer token of the Admin; empty while setup is required. */
  token: string;
  /** Calls `/api/v1<path>` as the Admin (Bearer token) and parses JSON. */
  call: Call;
  as: (user: TestUser) => Call;
  createUser: (input: {
    role: Role;
    name?: string;
    allProjects?: boolean;
    projectIds?: number[];
  }) => Promise<TestUser>;
  /** Creates a Customer with one Project and returns the Project. */
  seedProject: (input?: { rate?: number; customer?: string; name?: string }) => Promise<Project>;
  /** Request to `/api/v1<path>` without authentication. */
  raw: (method: string, path: string, init?: RequestInit) => Promise<Response>;
};

export type Project = {
  id: number;
  customerId: number;
  name: string;
  hourlyRateMinor: number;
  budget: unknown;
};

/**
 * App with a fresh, migrated `:memory:` database and a temp data dir. With `setup: false` the
 * instance still needs its setup (no Admin password, `call` is unauthenticated).
 */
export async function createTestApp({
  setup = true,
  publicUrl,
}: {
  setup?: boolean;
  publicUrl?: string;
} = {}): Promise<Api> {
  const db = await createTestDb();
  const dataDir = await mkdtemp(join(tmpdir(), 'dreck-test-'));
  const logs: string[] = [];
  const app = createApp({ db, dataDir, publicUrl, port: 3000, log: (line) => logs.push(line) });

  const raw: Api['raw'] = (method, path, init) =>
    Promise.resolve(app.request(`/api/v1${path}`, { ...init, method }));

  const callWith =
    (secret?: string): Call =>
    async (method, path, body) => {
      const res = await raw(method, path, {
        headers: {
          ...(secret && { Authorization: `Bearer ${secret}` }),
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
    };

  let token = '';
  if (setup) {
    const adminId = await completeSetup(db, ADMIN);
    token = createApiToken(db, adminId, 'test').secret;
  }
  const call = callWith(token || undefined);

  let created = 0;
  const createUser: Api['createUser'] = async ({
    role,
    name,
    allProjects = true,
    projectIds = [],
  }) => {
    created += 1;
    const email = `user${created}@dreck.test`;
    const row = db
      .insert(users)
      .values({
        email,
        name: name ?? `User ${created}`,
        role,
        passwordHash: await hashPassword(USER_PASSWORD),
        allProjects,
        createdAt: nowSeconds(),
      })
      .returning({ id: users.id })
      .get();
    if (projectIds.length > 0) {
      db.insert(assignments)
        .values(projectIds.map((projectId) => ({ userId: row.id, projectId })))
        .run();
    }
    const { secret } = createApiToken(db, row.id, 'test');
    return { id: row.id, email, password: USER_PASSWORD, token: secret, call: callWith(secret) };
  };

  let seeded = 0;
  const seedProject: Api['seedProject'] = async ({ rate = 9000, customer, name = 'Web' } = {}) => {
    seeded += 1;
    const c = await call<{ id: number }>('POST', '/customers', {
      name: customer ?? `Customer ${seeded}`,
      hourlyRateMinor: rate,
    });
    const p = await call<Project>('POST', '/projects', { customerId: c.body.id, name });
    return p.body;
  };

  return {
    app,
    db,
    dataDir,
    logs,
    token,
    call,
    as: (user) => user.call,
    createUser,
    seedProject,
    raw,
  };
}
