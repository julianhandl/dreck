import { describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { timeEntries } from '@/features/time-entries/time-entries.table';
import { assignments } from '@/features/users/assignments.table';
import { createTestApp } from '@/test/test-app';
import { accessibleProjectIds, lockedProjectIds } from './project-access';

type ListedProject = { id: number; locked?: true };

/** Member with an own Time Entry on A who then lost the Assignment: A is locked. */
async function setupLocked() {
  const ctx = await setup();
  const { api, projectA, member } = ctx;
  const created = await member.call<{ id: number }>('POST', '/time-entries', {
    projectId: projectA.id,
    date: '2026-01-05',
    durationSeconds: 3600,
  });
  api.db.delete(assignments).where(eq(assignments.userId, member.id)).run();
  return { ...ctx, entryId: created.body.id };
}

async function setup() {
  const api = await createTestApp();
  const projectA = await api.seedProject({ name: 'A' });
  const projectB = await api.seedProject({ name: 'B' });
  const member = await api.createUser({
    role: 'member',
    allProjects: false,
    projectIds: [projectA.id],
  });
  return { api, projectA, projectB, member };
}

describe('project access', () => {
  test('accessibleProjectIds: all for Admin, assigned ids for a Member', async () => {
    const { api, projectA, member } = await setup();
    expect(accessibleProjectIds(api.db, { id: 1, role: 'admin' })).toBe('all');
    expect(accessibleProjectIds(api.db, { id: member.id, role: 'member' })).toEqual(
      new Set([projectA.id]),
    );
  });

  test('T-LCK-01 Assignment removed, own Time Entry stays → Project listed as locked', async () => {
    const { api, projectA, projectB, member } = await setup();
    api.db
      .insert(timeEntries)
      .values({
        projectId: projectA.id,
        userId: member.id,
        date: '2026-01-01',
        durationSeconds: 3600,
        hourlyRateMinor: 9000,
      })
      .run();
    api.db.delete(assignments).where(eq(assignments.userId, member.id)).run();
    const { body } = await member.call<ListedProject[]>('GET', '/projects');
    expect(body.map((p) => [p.id, p.locked])).toEqual([[projectA.id, true]]);
    expect(lockedProjectIds(api.db, { id: member.id, role: 'member' })).toEqual(
      new Set([projectA.id]),
    );
    expect(body.some((p) => p.id === projectB.id)).toBe(false);
  });

  test('T-LCK-07 archiving keeps Assignments; unarchived the Member sees the Project again', async () => {
    const { api, projectA, member } = await setup();
    await api.call('PATCH', `/projects/${projectA.id}`, { archived: true });
    expect(
      api.db.select().from(assignments).where(eq(assignments.userId, member.id)).all(),
    ).toHaveLength(1);
    await api.call('PATCH', `/projects/${projectA.id}`, { archived: false });
    const { body } = await member.call<ListedProject[]>('GET', '/projects');
    expect(body.map((p) => p.id)).toEqual([projectA.id]);
  });

  test('T-LCK-02 change or delete own Time Entry on a locked Project → 403', async () => {
    const { member, entryId } = await setupLocked();
    expect(
      (await member.call('PATCH', `/time-entries/${entryId}`, { durationSeconds: 1 })).status,
    ).toBe(403);
    expect((await member.call('DELETE', `/time-entries/${entryId}`)).status).toBe(403);
    const { body } = await member.call<{ id: number }[]>('GET', '/time-entries');
    expect(body.map((e) => e.id)).toEqual([entryId]);
  });

  test('T-LCK-03 new Time Entry on a locked Project → 400 at projectId', async () => {
    const { member, projectA } = await setupLocked();
    const res = await member.call('POST', '/time-entries', {
      projectId: projectA.id,
      date: '2026-01-06',
      durationSeconds: 60,
    });
    expect(res.status).toBe(400);
    expect(res.body.details).toMatchObject({ issues: [{ path: ['projectId'] }] });
  });

  test('T-LCK-04 the Report keeps the hours on a locked Project', async () => {
    const { member, api } = await setupLocked();
    const path = '/reports?from=2026-01-01&to=2026-01-31';
    for (const call of [member.call, api.call]) {
      const { body } = await call<{ totals: { seconds: number } }>('GET', path);
      expect(body.totals.seconds).toBe(3600);
    }
  });

  test('T-LCK-05 switching "all" to "selected" without A stops the running Timer on A', async () => {
    const { api, projectA, projectB } = await setup();
    const member = await api.createUser({ role: 'member' });
    const started = await member.call<{ started: { id: number } }>('POST', '/timer/start', {
      projectId: projectA.id,
    });
    const res = await api.call('PATCH', `/users/${member.id}`, {
      allProjects: false,
      projectIds: [projectB.id],
    });
    expect(res.status).toBe(200);
    const entry = api.db
      .select()
      .from(timeEntries)
      .where(eq(timeEntries.id, started.body.started.id))
      .get();
    expect(entry?.runningSince).toBeNull();
    expect((await member.call<unknown>('GET', '/timer')).body).toBeNull();
  });

  test('T-LCK-06 one Timer per user: Admin and Member run at once, a new Timer stops only its own', async () => {
    const { api, projectA, member } = await setup();
    type Started = { started: { id: number }; stopped: { id: number } | null };
    const own = await member.call<Started>('POST', '/timer/start', { projectId: projectA.id });
    const first = await api.call<Started>('POST', '/timer/start', { projectId: projectA.id });
    expect(first.body.stopped).toBeNull();
    const second = await api.call<Started>('POST', '/timer/start', { projectId: projectA.id });
    expect(second.body.stopped?.id).toBe(first.body.started.id);
    const running = await member.call<{ id: number } | null>('GET', '/timer');
    expect(running.body?.id).toBe(own.body.started.id);
    expect((await api.call<{ id: number }>('GET', '/timer')).body.id).toBe(second.body.started.id);
  });
});
