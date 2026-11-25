import { beforeEach, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { nowSeconds } from '@/db/db';
import { apiTokens } from '@/features/auth/api-tokens.table';
import { sessions } from '@/features/auth/sessions.table';
import { userLinks } from '@/features/auth/user-links.table';
import { userBudgets } from '@/features/projects/user-budgets.table';
import { userRates } from '@/features/projects/user-rates.table';
import { timeEntries } from '@/features/time-entries/time-entries.table';
import { assignments } from '@/features/users/assignments.table';
import { cookieOf, createTestApp } from '@/test/test-app';

type Api = Awaited<ReturnType<typeof createTestApp>>;
type UserRes = {
  id: number;
  name: string;
  email: string | null;
  role: string;
  status: string;
  allProjects: boolean;
  projectIds: number[];
};
type LinkRes = { purpose: string; token: string; expiresAt: string };
type Created = { user: UserRes; link: LinkRes };

let api: Api;
beforeEach(async () => {
  api = await createTestApp();
});

const login = (email: string, password: string): Promise<Response> =>
  api.raw('POST', '/auth/login', {
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
    body: JSON.stringify({ email, password }),
  });

const redeem = (link: LinkRes, password: string): Promise<Response> =>
  api.raw('POST', `/auth/links/${link.token}`, {
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
    body: JSON.stringify({ purpose: link.purpose, password }),
  });

const invite = async (
  body: Record<string, unknown>,
  call: Api['call'] = api.call,
): Promise<{ status: number; body: Created }> =>
  call<Created>('POST', '/users', {
    email: 'new@dreck.test',
    name: 'New',
    role: 'member',
    ...body,
  });

/** Starts a Timer for the user's row, 10 minutes ago. */
function runningTimer(userId: number, projectId: number): number {
  return api.db
    .insert(timeEntries)
    .values({
      projectId,
      userId,
      date: '2026-01-05',
      durationSeconds: 0,
      runningSince: nowSeconds() - 600,
      hourlyRateMinor: 9000,
    })
    .returning({ id: timeEntries.id })
    .get().id;
}

describe('users', () => {
  test('T-USR-01 Admin creates a Member → 201, invited, invite link of 7 days', async () => {
    const before = nowSeconds();
    const { status, body } = await invite({ email: 'Anna@Dreck.test', name: 'Anna' });
    expect(status).toBe(201);
    expect(body.user).toMatchObject({
      name: 'Anna',
      email: 'Anna@Dreck.test',
      role: 'member',
      status: 'invited',
      allProjects: true,
      projectIds: [],
    });
    expect(body.link.purpose).toBe('invite');
    const expires = Date.parse(body.link.expiresAt) / 1000;
    expect(expires).toBeGreaterThanOrEqual(before + 7 * 86400);
    expect(expires).toBeLessThanOrEqual(nowSeconds() + 7 * 86400);
  });

  test('T-USR-01 Member with selected Projects stores the Assignments, unknown ids → 400', async () => {
    const project = await api.seedProject();
    const ok = await invite({ allProjects: false, projectIds: [project.id] });
    expect(ok.body.user).toMatchObject({ allProjects: false, projectIds: [project.id] });
    const bad = await invite({ email: 'b@dreck.test', allProjects: false, projectIds: [999] });
    expect(bad.status).toBe(400);
    expect(bad.body).toMatchObject({ details: { issues: [{ path: ['projectIds'] }] } });
  });

  test('T-USR-02 redeem the invite → active, login works', async () => {
    const { body } = await invite({});
    const password = 'a-long-enough-password';
    expect((await redeem(body.link, password)).status).toBe(204);
    const list = await api.call<UserRes[]>('GET', '/users');
    expect(list.body.find((u) => u.id === body.user.id)?.status).toBe('active');
    expect((await login('new@dreck.test', password)).status).toBe(204);
  });

  test('T-USR-03 a new link invalidates the old one', async () => {
    const { body } = await invite({});
    const fresh = await api.call<LinkRes>('POST', `/users/${body.user.id}/link`);
    expect(fresh.status).toBe(201);
    expect(fresh.body.purpose).toBe('invite');
    expect((await redeem(body.link, 'a-long-enough-password')).status).toBe(404);
    expect((await redeem(fresh.body, 'a-long-enough-password')).status).toBe(204);
  });

  test('T-USR-04 reset link for an active user: password void, sessions gone, invited', async () => {
    const member = await api.createUser({ role: 'member' });
    const cookie = cookieOf(await login(member.email, member.password));
    const res = await api.call<LinkRes>('POST', `/users/${member.id}/link`);
    expect(res.status).toBe(201);
    expect(res.body.purpose).toBe('reset');
    expect((await login(member.email, member.password)).status).toBe(401);
    const me = await api.raw('GET', '/me', { headers: { Cookie: cookie } });
    expect(me.status).toBe(401);
    expect(api.db.select().from(sessions).where(eq(sessions.userId, member.id)).all()).toEqual([]);
    const list = await api.call<UserRes[]>('GET', '/users');
    expect(list.body.find((u) => u.id === member.id)?.status).toBe('invited');
  });

  test('T-USR-05 own reset link → 403', async () => {
    const adminId = (await api.call<UserRes>('GET', '/me')).body.id;
    const res = await api.call('POST', `/users/${adminId}/link`);
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ code: 'forbidden' });
  });

  test('T-USR-06 deactivate: sessions, tokens, links gone, Timer stopped, login 401', async () => {
    const project = await api.seedProject();
    const member = await api.createUser({ role: 'member' });
    await login(member.email, member.password);
    await api.call('POST', `/users/${member.id}/link`);
    const entryId = runningTimer(member.id, project.id);
    const res = await api.call<UserRes>('POST', `/users/${member.id}/deactivate`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('deactivated');
    expect(api.db.select().from(sessions).where(eq(sessions.userId, member.id)).all()).toEqual([]);
    expect(api.db.select().from(apiTokens).where(eq(apiTokens.userId, member.id)).all()).toEqual(
      [],
    );
    expect(api.db.select().from(userLinks).where(eq(userLinks.userId, member.id)).all()).toEqual(
      [],
    );
    const entry = api.db.select().from(timeEntries).where(eq(timeEntries.id, entryId)).get();
    expect(entry?.runningSince).toBeNull();
    expect(entry?.durationSeconds).toBeGreaterThanOrEqual(600);
    expect(entry?.durationSeconds).toBeLessThan(700);
    expect((await login(member.email, member.password)).status).toBe(401);
    expect((await member.call('GET', '/customers')).status).toBe(401);
  });

  test('T-USR-07 link for a deactivated user → 409 user_deactivated', async () => {
    const member = await api.createUser({ role: 'member' });
    await api.call('POST', `/users/${member.id}/deactivate`);
    const res = await api.call('POST', `/users/${member.id}/link`);
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'user_deactivated' });
  });

  test('T-USR-08 reactivate: reset for a user with password, invite for a never invited one', async () => {
    const member = await api.createUser({ role: 'member' });
    await api.call('POST', `/users/${member.id}/deactivate`);
    const res = await api.call<Created>('POST', `/users/${member.id}/reactivate`);
    expect(res.status).toBe(201);
    expect(res.body.link.purpose).toBe('reset');
    expect(res.body.user.status).toBe('invited');
    expect((await login(member.email, member.password)).status).toBe(401);

    const fresh = await invite({});
    await api.call('POST', `/users/${fresh.body.user.id}/deactivate`);
    const again = await api.call<Created>('POST', `/users/${fresh.body.user.id}/reactivate`);
    expect(again.body.link.purpose).toBe('invite');
    expect(again.body.user.status).toBe('invited');
  });

  test('T-USR-09 last admin: deactivate, demote, delete → 409 last_admin, also for oneself', async () => {
    const adminId = (await api.call<UserRes>('GET', '/me')).body.id;
    const codes = [
      await api.call('POST', `/users/${adminId}/deactivate`),
      await api.call('PATCH', `/users/${adminId}`, { role: 'manager' }),
      await api.call('DELETE', `/users/${adminId}`),
    ];
    for (const res of codes) {
      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ code: 'last_admin' });
    }
  });

  test('T-USR-09 with a second admin it works', async () => {
    const second = await api.createUser({ role: 'admin' });
    const adminId = (await api.call<UserRes>('GET', '/me')).body.id;
    expect((await api.call('PATCH', `/users/${adminId}`, { role: 'manager' })).status).toBe(200);
    expect((await second.call('POST', `/users/${adminId}/deactivate`)).status).toBe(200);
    expect((await second.call('DELETE', `/users/${adminId}`)).status).toBe(204);
  });

  test('T-USR-10 delete with a Time Entry → 409, without → 204 and the rest cascades', async () => {
    const project = await api.seedProject();
    const busy = await api.createUser({ role: 'member' });
    api.db
      .insert(timeEntries)
      .values({
        projectId: project.id,
        userId: busy.id,
        date: '2026-01-05',
        durationSeconds: 60,
        hourlyRateMinor: 9000,
      })
      .run();
    const res = await api.call('DELETE', `/users/${busy.id}`);
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'has_dependencies' });

    const free = await api.createUser({
      role: 'member',
      allProjects: false,
      projectIds: [project.id],
    });
    api.db
      .insert(userRates)
      .values({ projectId: project.id, userId: free.id, hourlyRateMinor: 1 })
      .run();
    api.db
      .insert(userBudgets)
      .values({ projectId: project.id, userId: free.id, seconds: 60 })
      .run();
    expect((await api.call('DELETE', `/users/${free.id}`)).status).toBe(204);
    expect(api.db.select().from(assignments).where(eq(assignments.userId, free.id)).all()).toEqual(
      [],
    );
    expect(api.db.select().from(userRates).where(eq(userRates.userId, free.id)).all()).toEqual([]);
    expect(api.db.select().from(userBudgets).where(eq(userBudgets.userId, free.id)).all()).toEqual(
      [],
    );
    expect((await api.call('DELETE', `/users/${free.id}`)).status).toBe(404);
  });

  test('T-USR-11 Manager manages Members only', async () => {
    const manager = await api.createUser({ role: 'manager' });
    const member = await api.createUser({ role: 'member' });
    const otherManager = await api.createUser({ role: 'manager' });
    const admin = (await api.call<UserRes>('GET', '/me')).body;

    expect((await invite({}, manager.call)).status).toBe(201);
    expect((await invite({ email: 'm@dreck.test', role: 'manager' }, manager.call)).status).toBe(
      403,
    );
    expect((await invite({ email: 'a@dreck.test', role: 'admin' }, manager.call)).status).toBe(403);
    expect((await manager.call('PATCH', `/users/${member.id}`, { role: 'manager' })).status).toBe(
      403,
    );
    expect((await manager.call('PATCH', `/users/${member.id}`, { name: 'Renamed' })).status).toBe(
      200,
    );
    expect((await manager.call('PATCH', `/users/${otherManager.id}`, { name: 'X' })).status).toBe(
      403,
    );
    expect((await manager.call('POST', `/users/${admin.id}/deactivate`)).status).toBe(403);
    expect((await manager.call('POST', `/users/${member.id}/link`)).status).toBe(201);
    expect((await manager.call('POST', `/users/${member.id}/deactivate`)).status).toBe(200);
    expect((await manager.call('POST', `/users/${member.id}/reactivate`)).status).toBe(201);
    expect((await manager.call('DELETE', `/users/${member.id}`)).status).toBe(204);
    expect((await manager.call('DELETE', `/users/${otherManager.id}`)).status).toBe(403);
  });

  test('T-USR-12 demote to Member → allProjects; promote Member → Assignments gone', async () => {
    const project = await api.seedProject();
    const manager = await api.createUser({ role: 'manager' });
    const demoted = await api.call<UserRes>('PATCH', `/users/${manager.id}`, { role: 'member' });
    expect(demoted.body).toMatchObject({ role: 'member', allProjects: true, projectIds: [] });

    const member = await api.createUser({
      role: 'member',
      allProjects: false,
      projectIds: [project.id],
    });
    const promoted = await api.call<UserRes>('PATCH', `/users/${member.id}`, { role: 'manager' });
    expect(promoted.body).toMatchObject({ role: 'manager', allProjects: true, projectIds: [] });
    expect(
      api.db.select().from(assignments).where(eq(assignments.userId, member.id)).all(),
    ).toEqual([]);
  });

  test('T-USR-12 a role change may set the Assignments in the same PATCH', async () => {
    const project = await api.seedProject();
    const manager = await api.createUser({ role: 'manager' });
    const res = await api.call<UserRes>('PATCH', `/users/${manager.id}`, {
      role: 'member',
      allProjects: false,
      projectIds: [project.id],
    });
    expect(res.body).toMatchObject({ allProjects: false, projectIds: [project.id] });
  });

  test('T-USR-13 allProjects or projectIds for Admin or Manager → 400 at allProjects', async () => {
    const manager = await api.createUser({ role: 'manager' });
    const second = await api.createUser({ role: 'admin' });
    for (const id of [manager.id, second.id]) {
      for (const body of [{ allProjects: false }, { projectIds: [1] }]) {
        const res = await api.call('PATCH', `/users/${id}`, body);
        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({ details: { issues: [{ path: ['allProjects'] }] } });
      }
    }
  });

  test('T-USR-14 removing the Assignment stops the running Timer of the Member', async () => {
    const a = await api.seedProject({ name: 'A' });
    const b = await api.seedProject({ name: 'B' });
    const member = await api.createUser({
      role: 'member',
      allProjects: false,
      projectIds: [a.id, b.id],
    });
    const entryId = runningTimer(member.id, a.id);
    const keep = await api.call('PATCH', `/users/${member.id}`, { projectIds: [a.id] });
    expect(keep.status).toBe(200);
    expect(
      api.db.select().from(timeEntries).where(eq(timeEntries.id, entryId)).get()?.runningSince,
    ).not.toBeNull();
    const res = await api.call<UserRes>('PATCH', `/users/${member.id}`, { projectIds: [b.id] });
    expect(res.body.projectIds).toEqual([b.id]);
    const entry = api.db.select().from(timeEntries).where(eq(timeEntries.id, entryId)).get();
    expect(entry?.runningSince).toBeNull();
    expect(entry?.durationSeconds).toBeGreaterThanOrEqual(600);
  });

  test('T-USR-15 GET /users: active and invited by name, then deactivated; Member → 403', async () => {
    const zed = await api.createUser({ role: 'member', name: 'Zed' });
    await api.createUser({ role: 'manager', name: 'bob' });
    const gone = await api.createUser({ role: 'member', name: 'Aaron' });
    await api.call('POST', `/users/${gone.id}/deactivate`);
    await invite({ email: 'c@dreck.test', name: 'Carl' });
    const { status, body } = await api.call<UserRes[]>('GET', '/users');
    expect(status).toBe(200);
    expect(body.map((u) => [u.name, u.status])).toEqual([
      ['Admin', 'active'],
      ['bob', 'active'],
      ['Carl', 'invited'],
      ['Zed', 'active'],
      ['Aaron', 'deactivated'],
    ]);
    expect((await zed.call('GET', '/users')).status).toBe(403);
    const manager = await api.createUser({ role: 'manager' });
    expect((await manager.call('GET', '/users')).status).toBe(200);
  });

  test('T-USR-16 duplicate email in another spelling → 409 email_taken at email', async () => {
    const member = await api.createUser({ role: 'member' });
    const res = await invite({ email: member.email.toUpperCase() });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({
      code: 'email_taken',
      details: { issues: [{ path: ['email'] }] },
    });
    const other = await api.createUser({ role: 'member' });
    const patch = await api.call('PATCH', `/users/${other.id}`, {
      email: member.email.toUpperCase(),
    });
    expect(patch.status).toBe(409);
  });
});
