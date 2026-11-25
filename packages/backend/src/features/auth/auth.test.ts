import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { users } from '@/features/users/users.table';
import { ADMIN, cookieOf, createTestApp, type TestUser } from '@/test/test-app';
import { createApiToken } from './api-tokens.service';
import { announceSetupLink } from './links';
import { sessions } from './sessions.table';

let api: Awaited<ReturnType<typeof createTestApp>>;
let member: TestUser;
beforeEach(async () => {
  api = await createTestApp();
  member = await api.createUser({ role: 'member' });
});
afterEach(() => {
  setSystemTime();
});

const login = (email: string, password: string): Promise<Response> =>
  api.raw('POST', '/auth/login', {
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
    body: JSON.stringify({ email, password }),
  });

const loginMember = (): Promise<Response> => login(member.email, member.password);

const withCookie = (cookie: string, path = '/me', a = api): Promise<Response> =>
  a.raw('GET', path, { headers: { Cookie: cookie } });

describe('auth middleware', () => {
  test('without credentials every endpoint is 401', async () => {
    const res = await api.raw('GET', '/customers');
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: 'unauthorized' });
  });

  test('a valid bearer token is 200', async () => {
    expect((await member.call('GET', '/customers')).status).toBe(200);
  });

  test('an unknown bearer token is 401', async () => {
    for (const token of ['nope', 'dreck_nope']) {
      const res = await api.raw('GET', '/customers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(401);
    }
  });

  test('bearer tokens are not throttled (E13)', async () => {
    for (let i = 0; i < 12; i++) {
      await api.raw('GET', '/customers', { headers: { Authorization: 'Bearer dreck_nope' } });
    }
    expect((await member.call('GET', '/customers')).status).toBe(200);
  });

  test('a deactivated user is 401 with token and session', async () => {
    const cookie = cookieOf(await loginMember());
    expect((await withCookie(cookie, '/customers')).status).toBe(200);
    api.db.update(users).set({ deactivatedAt: 1 }).where(eq(users.id, member.id)).run();
    expect((await member.call('GET', '/customers')).status).toBe(401);
    expect((await withCookie(cookie, '/customers')).status).toBe(401);
  });

  test('while setup is required every non-public path is 401', async () => {
    const pending = await createTestApp({ setup: false });
    const { secret } = createApiToken(pending.db, 1, 'x');
    expect((await pending.call('GET', '/customers')).status).toBe(401);
    const res = await pending.raw('GET', '/customers', {
      headers: { Authorization: `Bearer ${secret}` },
    });
    expect(res.status).toBe(401);
    expect((await pending.raw('GET', '/openapi.json')).status).toBe(200);
  });

  test('health and openapi.json need no auth', async () => {
    expect((await api.app.request('/api/health')).status).toBe(200);
    expect((await api.raw('GET', '/openapi.json')).status).toBe(200);
  });

  test('cookie requests from a foreign origin are rejected (CSRF)', async () => {
    const cookie = cookieOf(await loginMember());
    const res = await api.raw('POST', '/customers', {
      headers: { Cookie: cookie, 'Content-Type': 'text/plain', Origin: 'https://evil.example' },
      body: JSON.stringify({ name: 'X' }),
    });
    expect(res.status).toBe(403);
  });
});

describe('login', () => {
  test('T-AUTH-06 right credentials: 204 and a cookie that opens GET /me', async () => {
    const res = await loginMember();
    expect(res.status).toBe(204);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Strict');
    expect(setCookie).toContain(`Max-Age=${90 * 24 * 3600}`);
    expect(setCookie).not.toContain('Secure');
    expect((await withCookie(cookieOf(res), '/customers')).status).toBe(200);
  });

  test('the cookie is Secure on other hosts than localhost', async () => {
    const res = await api.app.request('http://dreck.example.com/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://dreck.example.com' },
      body: JSON.stringify({ email: member.email, password: member.password }),
    });
    expect(res.headers.get('set-cookie')).toContain('Secure');
  });

  test('T-AUTH-07 wrong password, unknown email, invited, deactivated: same 401', async () => {
    const invited = await api.createUser({ role: 'member' });
    api.db.update(users).set({ passwordHash: null }).where(eq(users.id, invited.id)).run();
    const deactivated = await api.createUser({ role: 'member' });
    api.db.update(users).set({ deactivatedAt: 1 }).where(eq(users.id, deactivated.id)).run();

    const responses = [
      await login(member.email, 'wrong-password-123'),
      await login('nobody@dreck.test', 'wrong-password-123'),
      await login(invited.email, invited.password),
      await login(deactivated.email, deactivated.password),
    ];
    const bodies = (await Promise.all(responses.map((r) => r.json()))) as { message: string }[];
    for (const res of responses) expect(res.status).toBe(401);
    for (const body of bodies) {
      expect(body).toMatchObject({ code: 'unauthorized', message: bodies[0]?.message });
    }
  });

  test('T-AUTH-08 email in another spelling logs in', async () => {
    expect((await login(member.email.toUpperCase(), member.password)).status).toBe(204);
  });

  test('T-AUTH-09 10 failures of an email: the 11th is 429 with Retry-After, other emails stay 401', async () => {
    setSystemTime(new Date('2026-03-02T09:00:00Z'));
    for (let i = 0; i < 10; i++) expect((await login(member.email, 'wrong')).status).toBe(401);

    const blocked = await loginMember();
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(await blocked.json()).toMatchObject({ code: 'rate_limited' });
    expect((await login('other@dreck.test', 'wrong')).status).toBe(401);

    setSystemTime(new Date('2026-03-02T09:16:00Z'));
    expect((await loginMember()).status).toBe(204);
  });

  test('9 failures do not block', async () => {
    for (let i = 0; i < 9; i++) await login(member.email, 'wrong');
    expect((await loginMember()).status).toBe(204);
  });

  test('100 failures per minute block every login (E12)', async () => {
    setSystemTime(new Date('2026-03-02T09:00:00Z'));
    for (let i = 0; i < 100; i++) await login(`nobody${i}@dreck.test`, 'wrong');
    expect((await loginMember()).status).toBe(429);
    setSystemTime(new Date('2026-03-02T09:01:01Z'));
    expect((await loginMember()).status).toBe(204);
  });
});

describe('session', () => {
  test('T-AUTH-10 logout deletes the session: the old cookie is 401', async () => {
    const cookie = cookieOf(await loginMember());
    expect((await withCookie(cookie, '/customers')).status).toBe(200);

    const res = await api.raw('POST', '/auth/logout', {
      headers: { Cookie: cookie, Origin: 'http://localhost' },
    });
    expect(res.status).toBe(204);
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(api.db.select().from(sessions).all()).toHaveLength(0);
    expect((await withCookie(cookie, '/customers')).status).toBe(401);
  });

  test('logout without a cookie is 204', async () => {
    const res = await api.raw('POST', '/auth/logout', { headers: { Origin: 'http://localhost' } });
    expect(res.status).toBe(204);
  });

  test('T-AUTH-11 an expired session is 401', async () => {
    const cookie = cookieOf(await loginMember());
    api.db
      .update(sessions)
      .set({ expiresAt: Math.floor(Date.now() / 1000) - 1 })
      .run();
    expect((await withCookie(cookie, '/customers')).status).toBe(401);
  });
});

const post = (path: string, body: unknown, a = api): Promise<Response> =>
  a.raw('POST', path, {
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
    body: JSON.stringify(body),
  });

/** The newest link token in the log. */
const lastToken = (logs: string[]): string => {
  const token = [...logs]
    .reverse()
    .map((l) => /(setup|reset)\/([A-Za-z0-9_-]+)/.exec(l)?.[2])
    .find((t) => t !== undefined);
  if (!token) throw new Error('no link in the log');
  return token;
};

const SETUP_PASSWORD = 'a-long-enough-pass';

describe('setup', () => {
  let pending: Awaited<ReturnType<typeof createTestApp>>;
  beforeEach(async () => {
    pending = await createTestApp({ setup: false });
  });
  const postP = (path: string, body?: unknown): Promise<Response> => post(path, body, pending);

  test('T-AUTH-01 setup required: GET /customers is 401, GET /auth/setup is required', async () => {
    expect((await pending.raw('GET', '/customers')).status).toBe(401);
    const res = await pending.raw('GET', '/auth/setup');
    expect(await res.json()).toEqual({ required: true });
  });

  test('T-AUTH-02 announceSetupLink and POST /auth/setup/link write SETUP LINK, the old link dies', async () => {
    announceSetupLink(pending.db, { port: 3000 }, (l) => pending.logs.push(l));
    expect(pending.logs[0]).toStartWith('SETUP LINK - open this link in your browser');
    expect(pending.logs[1]).toMatch(/^http:\/\/localhost:3000\/setup\/[A-Za-z0-9_-]+$/);
    const old = lastToken(pending.logs);

    expect((await postP('/auth/setup/link')).status).toBe(204);
    expect(pending.logs).toHaveLength(4);
    expect(lastToken(pending.logs)).not.toBe(old);

    const info = await pending.raw('GET', `/auth/links/${old}?purpose=setup`);
    expect(info.status).toBe(404);
    expect(await info.json()).toMatchObject({ code: 'link_invalid' });
    const redeem = await postP(`/auth/links/${old}`, {
      purpose: 'setup',
      email: 'a@dreck.test',
      password: SETUP_PASSWORD,
    });
    expect(redeem.status).toBe(404);
  });

  test('announceSetupLink writes nothing when setup is not required', () => {
    announceSetupLink(api.db, { port: 3000 }, (l) => api.logs.push(l));
    expect(api.logs).toEqual([]);
  });

  test('T-AUTH-03 redeeming setup: 204, cookie, name suggestion, setup done', async () => {
    announceSetupLink(pending.db, { port: 3000 }, (l) => pending.logs.push(l));
    const token = lastToken(pending.logs);
    const info = await pending.raw('GET', `/auth/links/${token}?purpose=setup`);
    expect(await info.json()).toEqual({ email: null });

    const res = await postP(`/auth/links/${token}`, {
      purpose: 'setup',
      email: 'julia.beispiel@x.at',
      password: SETUP_PASSWORD,
    });
    expect(res.status).toBe(204);
    const cookie = cookieOf(res);
    expect(cookie).toStartWith('dreck_session=');
    const admin = pending.db.select().from(users).where(eq(users.id, 1)).get();
    expect(admin).toMatchObject({ email: 'julia.beispiel@x.at', name: 'Julia Beispiel' });
    expect(await withCookie(cookie, '/customers', pending).then((r) => r.status)).toBe(200);
    expect(await (await pending.raw('GET', '/auth/setup')).json()).toEqual({ required: false });

    expect((await pending.raw('GET', `/auth/links/${token}?purpose=setup`)).status).toBe(409);
    const again = await postP(`/auth/links/${token}`, {
      purpose: 'setup',
      email: 'b@dreck.test',
      password: SETUP_PASSWORD,
    });
    expect(again.status).toBe(409);
    expect(await again.json()).toMatchObject({ code: 'setup_done' });
    expect((await postP('/auth/setup/link')).status).toBe(409);
  });

  test('T-AUTH-04 a setup token under the invite purpose is 404 link_invalid', async () => {
    announceSetupLink(pending.db, { port: 3000 }, (l) => pending.logs.push(l));
    const token = lastToken(pending.logs);
    const info = await pending.raw('GET', `/auth/links/${token}?purpose=invite`);
    expect(info.status).toBe(404);
    const res = await postP(`/auth/links/${token}`, {
      purpose: 'invite',
      password: SETUP_PASSWORD,
    });
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: 'link_invalid' });
  });

  test('T-AUTH-05 password length: 14 and 257 are 400 at password, 15 is ok', async () => {
    announceSetupLink(pending.db, { port: 3000 }, (l) => pending.logs.push(l));
    const token = lastToken(pending.logs);
    const attempt = (password: string): Promise<Response> =>
      postP(`/auth/links/${token}`, { purpose: 'setup', email: 'a@dreck.test', password });
    for (const password of ['x'.repeat(14), 'x'.repeat(257)]) {
      const res = await attempt(password);
      expect(res.status).toBe(400);
      expect(JSON.stringify(await res.json())).toContain('password');
    }
    expect((await attempt('x'.repeat(15))).status).toBe(204);
  });
});

describe('reset', () => {
  const forgot = (email: string): Promise<Response> => post('/auth/forgot', { email });
  const adminEmail = ADMIN.email;

  test('T-AUTH-12 forgot for an active Admin logs a RESET LINK without the email; Member and unknown log nothing', async () => {
    expect((await forgot(adminEmail.toUpperCase())).status).toBe(204);
    expect(api.logs[0]).toStartWith('RESET LINK - open this link in your browser');
    expect(api.logs[1]).toMatch(/^http:\/\/localhost:3000\/reset\/[A-Za-z0-9_-]+$/);
    expect(api.logs.join('\n').toLowerCase()).not.toContain('dreck.test');

    const before = api.logs.length;
    expect((await forgot(member.email)).status).toBe(204);
    expect((await forgot('nobody@dreck.test')).status).toBe(204);
    expect(api.logs).toHaveLength(before);
    expect((await forgot('no-email')).status).toBe(400);
  });

  test('T-AUTH-13 a reset link expires after 1 hour and works once', async () => {
    await forgot(adminEmail);
    const token = lastToken(api.logs);
    setSystemTime(new Date(Date.now() + 3600_000 + 2000));
    const expired = await api.raw('GET', `/auth/links/${token}?purpose=reset`);
    expect(expired.status).toBe(404);
    setSystemTime();

    await forgot(adminEmail);
    const fresh = lastToken(api.logs);
    const info = await api.raw('GET', `/auth/links/${fresh}?purpose=reset`);
    expect(await info.json()).toEqual({ email: adminEmail });
    const redeem = (): Promise<Response> =>
      post(`/auth/links/${fresh}`, { purpose: 'reset', password: SETUP_PASSWORD });
    expect((await redeem()).status).toBe(204);
    const second = await redeem();
    expect(second.status).toBe(404);
    expect(await second.json()).toMatchObject({ code: 'link_invalid' });
  });

  test('T-AUTH-14 the old password works after forgot until the link is redeemed', async () => {
    await forgot(adminEmail);
    expect((await login(adminEmail, ADMIN.password)).status).toBe(204);
    await post(`/auth/links/${lastToken(api.logs)}`, {
      purpose: 'reset',
      password: SETUP_PASSWORD,
    });
    expect((await login(adminEmail, ADMIN.password)).status).toBe(401);
    expect((await login(adminEmail, SETUP_PASSWORD)).status).toBe(204);
  });

  test('T-AUTH-15 the 11th forgot/setup-link request within a minute is 429 with Retry-After', async () => {
    for (let i = 0; i < 5; i++) expect((await forgot('nobody@dreck.test')).status).toBe(204);
    for (let i = 0; i < 5; i++) {
      // shared brake: setup is done, so these are 409 but still count
      expect((await post('/auth/setup/link', undefined)).status).toBe(409);
    }
    const res = await forgot('nobody@dreck.test');
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    expect((await post('/auth/setup/link', undefined)).status).toBe(429);
  });

  test('T-AUTH-16 redeeming a reset deletes all sessions and tokens of the user', async () => {
    const cookie = cookieOf(await login(adminEmail, ADMIN.password));
    const { secret } = createApiToken(api.db, 1, 'cli');
    await forgot(adminEmail);
    const res = await post(`/auth/links/${lastToken(api.logs)}`, {
      purpose: 'reset',
      password: SETUP_PASSWORD,
    });
    expect(res.status).toBe(204);
    expect((await withCookie(cookie, '/customers')).status).toBe(401);
    const old = await api.raw('GET', '/customers', {
      headers: { Authorization: `Bearer ${secret}` },
    });
    expect(old.status).toBe(401);
    expect((await api.call('GET', '/customers')).status).toBe(401);
    expect((await withCookie(cookieOf(res), '/customers')).status).toBe(200);
  });

  test('T-AUTH-17 DRECK_PUBLIC_URL as publicUrl is the base of the link', async () => {
    const custom = await createTestApp({ publicUrl: 'https://dreck.example' });
    await post('/auth/forgot', { email: ADMIN.email }, custom);
    expect(custom.logs[1]).toStartWith('https://dreck.example/reset/');
  });
});
