import { afterEach, beforeEach, expect, setSystemTime, test } from 'bun:test';
import { ApiError } from '@/http/api-error';
import { createTestDb, insertUser } from '@/test/test-db';
import { createApiToken, listApiTokens } from './api-tokens.service';
import {
  announceResetLink,
  announceSetupLink,
  completeSetup,
  createLink,
  createSetupLink,
  findLink,
  isSetupRequired,
  linkUrl,
  redeemLink,
} from './links';
import { hashPassword, verifyPassword } from './passwords';
import { createSession, findSession } from './sessions.service';
import { sha256 } from './tokens';

const START = new Date('2026-03-02T12:00:00Z');
const PASSWORD = 'a-long-enough-password';

beforeEach(() => setSystemTime(START));
afterEach(() => setSystemTime());

const linkCount = (db: Awaited<ReturnType<typeof createTestDb>>): number =>
  (db.$client.query('SELECT count(*) AS n FROM user_links').get() as { n: number }).n;

const errorOf = async (promise: Promise<unknown>): Promise<ApiError> => {
  try {
    await promise;
  } catch (e) {
    if (e instanceof ApiError) return e;
  }
  throw new Error('expected an ApiError');
};

test('isSetupRequired: placeholder only, Admin with password, deactivated Admin', async () => {
  const db = await createTestDb();
  expect(isSetupRequired(db)).toBe(true);

  const member = insertUser(db, { email: 'm@x.at', passwordHash: 'h', role: 'member' });
  expect(isSetupRequired(db)).toBe(true);

  const admin = insertUser(db, { email: 'a@x.at', passwordHash: 'h', role: 'admin' });
  expect(isSetupRequired(db)).toBe(false);

  db.$client.run('UPDATE users SET deactivated_at = 1 WHERE id = ?', [admin]);
  expect(isSetupRequired(db)).toBe(true);
  expect(member).toBeGreaterThan(1);
});

test('E19 a new link deletes all other links of the user', async () => {
  const db = await createTestDb();
  const other = insertUser(db, { email: 'a@x.at' });
  const first = createLink(db, other, 'invite', 3600);
  const foreign = createLink(db, 1, 'setup', null);
  const second = createLink(db, other, 'reset', 3600);

  expect(findLink(db, first, 'invite')).toBeUndefined();
  expect(findLink(db, second, 'reset')).toBeDefined();
  expect(findLink(db, foreign, 'setup')).toBeDefined();
  expect(linkCount(db)).toBe(2);
});

test('stores the hash of the link token', async () => {
  const db = await createTestDb();
  const token = createLink(db, 1, 'setup', null);
  expect(db.$client.query('SELECT token_hash, expires_at FROM user_links').all()).toEqual([
    { token_hash: sha256(token), expires_at: null },
  ]);
});

test('link validity: purpose, expiry, deactivated user', async () => {
  const db = await createTestDb();
  const userId = insertUser(db, { email: 'a@x.at' });
  const token = createLink(db, userId, 'invite', 60);

  expect(findLink(db, token, 'invite')?.userId).toBe(userId);
  expect(findLink(db, token, 'reset')).toBeUndefined();
  expect(findLink(db, 'unknown', 'invite')).toBeUndefined();

  setSystemTime(new Date(START.getTime() + 61_000));
  expect(findLink(db, token, 'invite')).toBeUndefined();

  setSystemTime(START);
  db.$client.run('UPDATE users SET deactivated_at = 1 WHERE id = ?', [userId]);
  expect(findLink(db, token, 'invite')).toBeUndefined();
});

test('createSetupLink belongs to the placeholder Admin', async () => {
  const db = await createTestDb();
  const token = createSetupLink(db);
  expect(findLink(db, token, 'setup')?.userId).toBe(1);
});

test('completeSetup fills the placeholder Admin and then throws setup_done', async () => {
  const db = await createTestDb();
  const id = await completeSetup(db, { email: 'julia.beispiel@x.at', password: PASSWORD });
  expect(id).toBe(1);
  const row = db.$client
    .query('SELECT email, name, password_hash FROM users WHERE id = 1')
    .get() as {
    email: string;
    name: string;
    password_hash: string;
  };
  expect(row.email).toBe('julia.beispiel@x.at');
  expect(row.name).toBe('Julia Beispiel');
  expect(row.password_hash).not.toBe(PASSWORD);
  expect(await verifyPassword(PASSWORD, row.password_hash)).toBe(true);
  expect(isSetupRequired(db)).toBe(false);
  expect((await errorOf(completeSetup(db, { email: 'b@x.at', password: PASSWORD }))).code).toBe(
    'setup_done',
  );
});

test('redeemLink setup: Admin set up, link gone, session returned', async () => {
  const db = await createTestDb();
  const token = createSetupLink(db);
  const cookie = await redeemLink(db, {
    token,
    purpose: 'setup',
    email: 'a@x.at',
    password: PASSWORD,
  });
  expect(findSession(db, cookie)?.userId).toBe(1);
  expect(isSetupRequired(db)).toBe(false);
  expect(linkCount(db)).toBe(0);
});

test('redeemLink setup rejects a wrong purpose and a taken email without side effects', async () => {
  const db = await createTestDb();
  insertUser(db, { email: 'A@X.at', role: 'member' });
  const token = createSetupLink(db);

  expect(
    (await errorOf(redeemLink(db, { token, purpose: 'invite', password: PASSWORD }))).code,
  ).toBe('link_invalid');
  const taken = await errorOf(
    redeemLink(db, { token, purpose: 'setup', email: 'a@x.at', password: PASSWORD }),
  );
  expect(taken.code).toBe('email_taken');
  expect(taken.details).toEqual({
    issues: [{ path: ['email'], message: expect.any(String) }],
  });
  expect(isSetupRequired(db)).toBe(true);
  expect(linkCount(db)).toBe(1);
});

test('redeemLink setup after setup is done is setup_done', async () => {
  const db = await createTestDb();
  const token = createSetupLink(db);
  await completeSetup(db, { email: 'a@x.at', password: PASSWORD });
  expect(
    (
      await errorOf(
        redeemLink(db, { token, purpose: 'setup', email: 'b@x.at', password: PASSWORD }),
      )
    ).code,
  ).toBe('setup_done');
});

for (const purpose of ['invite', 'reset'] as const) {
  test(`E81 redeemLink ${purpose} sets the password and deletes sessions and tokens`, async () => {
    const db = await createTestDb();
    await completeSetup(db, { email: 'admin@x.at', password: PASSWORD });
    const userId = insertUser(db, {
      email: 'u@x.at',
      passwordHash: await hashPassword('old-password-long-enough'),
    });
    const oldSession = createSession(db, userId);
    createApiToken(db, userId, 'CI');
    const token = createLink(db, userId, purpose, 3600);

    const cookie = await redeemLink(db, { token, purpose, password: PASSWORD });

    expect(findSession(db, oldSession)).toBeUndefined();
    expect(findSession(db, cookie)?.userId).toBe(userId);
    expect(listApiTokens(db, userId)).toEqual([]);
    expect(linkCount(db)).toBe(0);
    const row = db.$client.query('SELECT password_hash FROM users WHERE id = ?').get(userId) as {
      password_hash: string;
    };
    expect(await verifyPassword(PASSWORD, row.password_hash)).toBe(true);
    expect((await errorOf(redeemLink(db, { token, purpose, password: PASSWORD }))).code).toBe(
      'link_invalid',
    );
  });
}

test('linkUrl uses publicUrl or localhost with the port', () => {
  expect(linkUrl({ port: 3000 }, 'setup', 'tok')).toBe('http://localhost:3000/setup/tok');
  expect(linkUrl({ publicUrl: 'https://dreck.example.com', port: 3000 }, 'invite', 'tok')).toBe(
    'https://dreck.example.com/invite/tok',
  );
  expect(linkUrl({ port: 1 }, 'reset', 'tok')).toBe('http://localhost:1/reset/tok');
});

test('announceSetupLink logs the text and the link in two lines', async () => {
  const db = await createTestDb();
  const lines: string[] = [];
  announceSetupLink(db, { port: 3000 }, (l) => lines.push(l));
  expect(lines).toHaveLength(2);
  expect(lines[0]).toBe(
    'SETUP LINK - open this link in your browser to create your login. Only the newest link works:',
  );
  const token = lines[1]?.replace('http://localhost:3000/setup/', '') ?? '';
  expect(findLink(db, token, 'setup')?.userId).toBe(1);

  announceSetupLink(db, { port: 3000 }, (l) => lines.push(l));
  expect(linkCount(db)).toBe(1);
  expect(findLink(db, token, 'setup')).toBeUndefined();
});

test('announceSetupLink writes nothing when setup is not required', async () => {
  const db = await createTestDb();
  await completeSetup(db, { email: 'a@x.at', password: PASSWORD });
  const lines: string[] = [];
  announceSetupLink(db, { port: 3000 }, (l) => lines.push(l));
  expect(lines).toEqual([]);
  expect(linkCount(db)).toBe(0);
});

test('announceResetLink logs the text and a 1 hour reset link', async () => {
  const db = await createTestDb();
  const lines: string[] = [];
  announceResetLink(db, 1, { publicUrl: 'https://d.example', port: 3000 }, (l) => lines.push(l));
  expect(lines[0]).toBe(
    'RESET LINK - open this link in your browser to set a new password. Valid for 1 hour, once:',
  );
  const token = lines[1]?.replace('https://d.example/reset/', '') ?? '';
  expect(findLink(db, token, 'reset')?.userId).toBe(1);
  setSystemTime(new Date(START.getTime() + 3601_000));
  expect(findLink(db, token, 'reset')).toBeUndefined();
});
