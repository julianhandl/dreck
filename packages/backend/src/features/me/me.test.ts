import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { users } from '@/features/users/users.table';
import { cookieOf, createTestApp, type TestUser } from '@/test/test-app';

let api: Awaited<ReturnType<typeof createTestApp>>;
let member: TestUser;
beforeEach(async () => {
  api = await createTestApp();
  member = await api.createUser({ role: 'member' });
});
afterEach(() => setSystemTime());

const login = (email: string, password: string): Promise<Response> =>
  api.raw('POST', '/auth/login', {
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
    body: JSON.stringify({ email, password }),
  });

/** Logs the user in and returns `name=value` of the session cookie. */
const sessionOf = async (user: TestUser = member): Promise<string> =>
  cookieOf(await login(user.email, user.password));

const withCookie = (
  cookie: string,
  method = 'GET',
  path = '/me',
  body?: unknown,
): Promise<Response> =>
  api.raw(method, path, {
    headers: {
      Cookie: cookie,
      Origin: 'http://localhost',
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const withToken = (secret: string, path = '/me'): Promise<Response> =>
  api.raw('GET', path, { headers: { Authorization: `Bearer ${secret}` } });

type TokenBody = { token: { id: number; lastUsedAt: string | null }; secret: string };
const createToken = async (user: TestUser = member): Promise<TokenBody> =>
  (await user.call<TokenBody>('POST', '/me/tokens', { name: 'cli' })).body;

describe('GET /me', () => {
  test('T-ME-01 role, language null, teamUi only with a second user', async () => {
    const solo = await createTestApp();
    expect((await solo.call('GET', '/me')).body).toMatchObject({
      role: 'admin',
      email: 'admin@dreck.test',
      language: null,
      teamUi: false,
    });
    expect((await member.call('GET', '/me')).body).toMatchObject({ role: 'member', teamUi: true });

    // Invited and Deactivated count as well
    const twoUsers = await createTestApp();
    twoUsers.db.insert(users).values({ name: 'Invited', role: 'member', createdAt: 1 }).run();
    expect((await twoUsers.call('GET', '/me')).body).toMatchObject({ teamUi: true });
    twoUsers.db.update(users).set({ deactivatedAt: 1 }).where(eq(users.name, 'Invited')).run();
    expect((await twoUsers.call('GET', '/me')).body).toMatchObject({ teamUi: true });
  });
});

describe('PATCH /me', () => {
  test('T-ME-02 name without password', async () => {
    const res = await member.call('PATCH', '/me', { name: 'New Name' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'New Name', email: member.email });
  });

  test('T-ME-03 new email needs the right current password; the session stays', async () => {
    const cookie = await sessionOf();
    const issues = { details: { issues: [{ path: ['currentPassword'] }] } };
    for (const body of [
      { email: 'new@dreck.test' },
      { email: 'new@dreck.test', currentPassword: 'wrong-password-123' },
    ]) {
      const res = await member.call('PATCH', '/me', body);
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ code: 'validation_failed', ...issues });
    }
    // a case-only change counts as a change
    expect((await member.call('PATCH', '/me', { email: member.email.toUpperCase() })).status).toBe(
      400,
    );

    const ok = await member.call('PATCH', '/me', {
      email: 'new@dreck.test',
      currentPassword: member.password,
    });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ email: 'new@dreck.test' });
    expect((await withCookie(cookie)).status).toBe(200);
    expect((await login('new@dreck.test', member.password)).status).toBe(204);
  });

  test('T-ME-04 email of another user is 409 email_taken at `email`', async () => {
    const other = await api.createUser({ role: 'member' });
    const res = await member.call('PATCH', '/me', {
      email: other.email.toUpperCase(),
      currentPassword: member.password,
    });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({
      code: 'email_taken',
      details: { issues: [{ path: ['email'] }] },
    });
  });

  test('T-ME-10 language en, then null', async () => {
    expect((await member.call('PATCH', '/me', { language: 'en' })).body).toMatchObject({
      language: 'en',
    });
    expect((await member.call('PATCH', '/me', { language: null })).body).toMatchObject({
      language: null,
    });
  });
});

describe('POST /me/password', () => {
  const NEW_PASSWORD = 'a-brand-new-password';

  test('T-ME-05 other sessions end, the current one and tokens stay', async () => {
    const current = await sessionOf();
    const other = await sessionOf();
    const { secret } = await createToken();

    const res = await withCookie(current, 'POST', '/me/password', {
      currentPassword: member.password,
      newPassword: NEW_PASSWORD,
    });
    expect(res.status).toBe(204);
    expect((await withCookie(other)).status).toBe(401);
    expect((await withCookie(current)).status).toBe(200);
    expect((await withToken(secret)).status).toBe(200);
    expect((await login(member.email, NEW_PASSWORD)).status).toBe(204);
  });

  test('a Bearer request deletes all sessions', async () => {
    const cookie = await sessionOf();
    const res = await member.call('POST', '/me/password', {
      currentPassword: member.password,
      newPassword: NEW_PASSWORD,
    });
    expect(res.status).toBe(204);
    expect((await withCookie(cookie)).status).toBe(401);
  });

  test('wrong current or too short new password is 400 at the field', async () => {
    const wrong = await member.call('POST', '/me/password', {
      currentPassword: 'wrong-password-123',
      newPassword: NEW_PASSWORD,
    });
    expect(wrong.status).toBe(400);
    expect(wrong.body).toMatchObject({ details: { issues: [{ path: ['currentPassword'] }] } });
    const short = await member.call('POST', '/me/password', {
      currentPassword: member.password,
      newPassword: 'short',
    });
    expect(short.status).toBe(400);
    expect(short.body).toMatchObject({ details: { issues: [{ path: ['newPassword'] }] } });
  });
});

describe('API tokens', () => {
  test('T-ME-06 the secret comes once; the list has none', async () => {
    const res = await member.call<TokenBody>('POST', '/me/tokens', { name: 'cli' });
    expect(res.status).toBe(201);
    expect(res.body.secret).toStartWith('dreck_');
    const list = await member.call<Record<string, unknown>[]>('GET', '/me/tokens');
    expect(list.body.map((t) => t.name)).toEqual(['cli', 'test']);
    expect(JSON.stringify(list.body)).not.toContain(res.body.secret);
    expect(list.body.every((t) => !('secret' in t))).toBe(true);
    expect((await member.call('POST', '/me/tokens', { name: '' })).status).toBe(400);
  });

  test('T-ME-07 use sets lastUsedAt; a second use within an hour keeps it', async () => {
    const start = new Date('2026-03-02T12:00:00Z');
    setSystemTime(start);
    const { secret } = await createToken();
    const lastUsed = async (): Promise<string | null | undefined> =>
      (
        await member.call<{ id: number; name: string; lastUsedAt: string | null }[]>(
          'GET',
          '/me/tokens',
        )
      ).body.find((t) => t.name === 'cli')?.lastUsedAt;

    expect(await lastUsed()).toBeNull();
    expect((await withToken(secret)).status).toBe(200);
    expect(await lastUsed()).toBe(start.toISOString());
    setSystemTime(new Date(start.getTime() + 30 * 60_000));
    expect((await withToken(secret)).status).toBe(200);
    expect(await lastUsed()).toBe(start.toISOString());
  });

  test('T-ME-08 revoked token is 401; a foreign token is 404', async () => {
    const { token, secret } = await createToken();
    const other = await api.createUser({ role: 'member' });
    expect((await other.call('DELETE', `/me/tokens/${token.id}`)).status).toBe(404);
    expect((await withToken(secret)).status).toBe(200);
    expect((await member.call('DELETE', `/me/tokens/${token.id}`)).status).toBe(204);
    expect((await withToken(secret)).status).toBe(401);
  });

  test('T-ME-09 a token has the rights of its user: Member token on /invoices → 404', async () => {
    const { secret } = await createToken();
    expect((await withToken(secret, '/invoices')).status).toBe(404);
  });
});
