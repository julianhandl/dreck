import { beforeAll, describe, expect, test } from 'bun:test';
import { assignments } from '@/features/users/assignments.table';
import { createTestApp, type Project } from '@/test/test-app';

type Role = 'admin' | 'manager' | 'member';

/** Sends a request as one Role and returns the status only (some responses are not JSON). */
type Send = (method: string, path: string, body?: unknown) => Promise<number>;

type Api = Awaited<ReturnType<typeof createTestApp>>;

/** Customers with Projects A (Member assigned) and B (foreign for the Member). */
type Fixture = {
  api: Api;
  projectA: Project;
  projectB: Project;
  send: Record<Role, Send>;
  call: Record<Role, Api['call']>;
  /** Empty Project of Customer A, the Member is assigned. */
  freshProject: () => Promise<number>;
  /** Empty Customer. */
  freshCustomer: () => Promise<number>;
  ids: Record<Role, number>;
  /** Creates a stopped Time Entry on Project A as the role and returns its id. */
  entryOf: (role: Role) => Promise<number>;
  /** Creates an Expense on Project A as the role and returns its id. */
  expenseOf: (role: Role) => Promise<number>;
};

type Row = {
  id: string;
  request: string;
  /** Expected result for admin, manager, member (a status, or a boolean for content checks) */
  expected: [number | boolean, number | boolean, number | boolean];
  run: (send: Send, f: Fixture, role: Role) => Promise<number | boolean>;
};

async function createFixture(): Promise<Fixture> {
  const api = await createTestApp();
  const projectA = await api.seedProject({ name: 'A' });
  const projectB = await api.seedProject({ name: 'B' });
  const manager = await api.createUser({ role: 'manager' });
  const member = await api.createUser({
    role: 'member',
    allProjects: false,
    projectIds: [projectA.id],
  });
  let counter = 0;
  const nextName = (): string => {
    counter += 1;
    return `Fresh ${counter}`;
  };
  const freshCustomer = async (): Promise<number> =>
    (await api.call<{ id: number }>('POST', '/customers', { name: nextName() })).body.id;
  const freshProject = async (): Promise<number> => {
    const { body } = await api.call<{ id: number }>('POST', '/projects', {
      customerId: projectA.customerId,
      name: nextName(),
    });
    api.db.insert(assignments).values({ userId: member.id, projectId: body.id }).run();
    return body.id;
  };
  const idOf = async (call: Api['call']): Promise<number> =>
    (await call<{ id: number }>('GET', '/me')).body.id;
  const ids: Record<Role, number> = {
    admin: await idOf(api.call),
    manager: manager.id,
    member: member.id,
  };
  const calls: Record<Role, Api['call']> = {
    admin: api.call,
    manager: manager.call,
    member: member.call,
  };
  const entryOf = async (role: Role): Promise<number> =>
    (
      await calls[role]<{ id: number }>('POST', '/time-entries', {
        projectId: projectA.id,
        date: '2026-01-05',
        durationSeconds: 3600,
      })
    ).body.id;
  const expenseOf = async (role: Role): Promise<number> =>
    (
      await calls[role]<{ id: number }>('POST', '/expenses', {
        projectId: projectA.id,
        date: '2026-01-05',
        amountMinor: 1000,
        description: 'Train',
        billable: true,
      })
    ).body.id;
  const sendWith =
    (token: string): Send =>
    async (method, path, body) =>
      (
        await api.raw(method, path, {
          headers: {
            Authorization: `Bearer ${token}`,
            ...(body !== undefined && { 'Content-Type': 'application/json' }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        })
      ).status;
  return {
    api,
    projectA,
    projectB,
    freshProject,
    freshCustomer,
    ids,
    entryOf,
    expenseOf,
    call: calls,
    send: {
      admin: sendWith(api.token),
      manager: sendWith(manager.token),
      member: sendWith(member.token),
    },
  };
}

const ROWS: Row[] = [
  {
    id: 'T-MX-01',
    request: 'POST /customers',
    expected: [201, 201, 403],
    run: (send) => send('POST', '/customers', { name: `New ${Math.random()}` }),
  },
  {
    id: 'T-MX-02',
    request: 'PATCH /customers/{id}',
    expected: [200, 200, 403],
    run: (send, f) => send('PATCH', `/customers/${f.projectA.customerId}`, { archived: false }),
  },
  {
    id: 'T-MX-03',
    request: 'DELETE /customers/{id} (empty)',
    expected: [204, 204, 403],
    run: async (send, f) => send('DELETE', `/customers/${await f.freshCustomer()}`),
  },
  {
    id: 'T-MX-04',
    request: 'POST /projects',
    expected: [201, 201, 403],
    run: (send, f) =>
      send('POST', '/projects', {
        customerId: f.projectA.customerId,
        name: `New ${Math.random()}`,
      }),
  },
  {
    id: 'T-MX-05',
    request: 'PATCH /projects/{A}',
    expected: [200, 200, 403],
    run: (send, f) => send('PATCH', `/projects/${f.projectA.id}`, { archived: false }),
  },
  {
    id: 'T-MX-06',
    request: 'PATCH /projects/{B}',
    expected: [200, 200, 404],
    run: (send, f) => send('PATCH', `/projects/${f.projectB.id}`, { archived: false }),
  },
  {
    id: 'T-MX-07',
    request: 'DELETE /projects/{id} (empty)',
    expected: [204, 204, 403],
    run: async (send, f) => send('DELETE', `/projects/${await f.freshProject()}`),
  },
  {
    id: 'T-MX-08',
    request: 'GET /projects contains B',
    expected: [true, true, false],
    run: async (_send, f, role) => {
      const { body } = await f.call[role]<{ id: number }[]>('GET', '/projects');
      return body.some((p) => p.id === f.projectB.id);
    },
  },
  {
    id: 'T-MX-09',
    request: 'GET /projects: A has hourlyRateMinor',
    expected: [true, true, false],
    run: async (_send, f, role) => {
      const { body } = await f.call[role]<Record<string, unknown>[]>('GET', '/projects');
      const a = body.find((p) => p.id === f.projectA.id);
      return a !== undefined && 'hourlyRateMinor' in a;
    },
  },
  {
    id: 'T-MX-10',
    request: 'GET /customers has address',
    expected: [true, true, false],
    run: async (_send, f, role) => {
      const { body } = await f.call[role]<Record<string, unknown>[]>('GET', '/customers');
      return body.length > 0 && body.every((c) => 'address' in c);
    },
  },
  {
    id: 'T-MX-11',
    request: 'PATCH /settings { defaultTasks }',
    expected: [200, 200, 403],
    run: (send) =>
      send('PATCH', '/settings', { defaultTasks: [{ name: 'Design', billable: true }] }),
  },
  {
    id: 'T-MX-12',
    request: 'PATCH /settings { currency }',
    expected: [200, 403, 403],
    run: (send) => send('PATCH', '/settings', { currency: 'EUR' }),
  },
  {
    id: 'T-MX-13',
    request: 'PATCH /settings { membersSeeAmounts }',
    expected: [200, 403, 403],
    run: (send) => send('PATCH', '/settings', { membersSeeAmounts: true }),
  },
  {
    id: 'T-MX-14',
    request: 'GET /settings',
    expected: [200, 200, 200],
    run: (send) => send('GET', '/settings'),
  },
  {
    id: 'T-MX-15',
    request: 'GET /invoices',
    expected: [200, 200, 404],
    run: (send) => send('GET', '/invoices'),
  },
  {
    id: 'T-MX-16',
    request: 'POST /invoices',
    expected: [201, 201, 404],
    run: (send, f) =>
      send('POST', '/invoices', {
        customerId: f.projectA.customerId,
        issueDate: '2026-01-01',
        dueDate: '2026-01-15',
      }),
  },
  {
    id: 'T-MX-17',
    request: 'GET /estimates',
    expected: [200, 200, 404],
    run: (send) => send('GET', '/estimates'),
  },
  {
    id: 'T-MX-18',
    request: 'GET /backup',
    expected: [200, 403, 403],
    run: (send) => send('GET', '/backup'),
  },
  {
    id: 'T-MX-19',
    request: 'GET /users',
    expected: [200, 200, 403],
    run: (send) => send('GET', '/users'),
  },
  {
    id: 'T-MX-20',
    request: 'POST /time-entries own on A',
    expected: [201, 201, 201],
    run: (send, f) =>
      send('POST', '/time-entries', {
        projectId: f.projectA.id,
        date: '2026-01-05',
        durationSeconds: 60,
      }),
  },
  {
    id: 'T-MX-21',
    request: 'POST /time-entries own on B',
    expected: [201, 201, 400],
    run: (send, f) =>
      send('POST', '/time-entries', {
        projectId: f.projectB.id,
        date: '2026-01-05',
        durationSeconds: 60,
      }),
  },
  {
    id: 'T-MX-26',
    request: 'PATCH foreign stopped time entry',
    expected: [200, 200, 404],
    // The Member's entry for Admin/Manager, the Admin's entry for the Member
    run: async (send, f, role) =>
      send('PATCH', `/time-entries/${await f.entryOf(role === 'member' ? 'admin' : 'member')}`, {
        durationSeconds: 120,
      }),
  },
  {
    id: 'T-MX-29',
    request: 'PATCH own time entry { hourlyRateMinor }',
    expected: [200, 200, 403],
    run: async (send, f, role) =>
      send('PATCH', `/time-entries/${await f.entryOf(role)}`, { hourlyRateMinor: 5000 }),
  },
  {
    id: 'T-MX-30',
    request: 'GET /time-entries without userId has entries of several users',
    expected: [true, true, false],
    run: async (_send, f, role) => {
      await f.entryOf('admin');
      await f.entryOf('member');
      const { body } = await f.call[role]<{ userId: number }[]>('GET', '/time-entries');
      return new Set(body.map((e) => e.userId)).size > 1;
    },
  },
  {
    id: 'T-MX-31',
    request: 'GET /time-entries?userId=other',
    expected: [200, 200, 403],
    run: (send, f, role) =>
      send('GET', `/time-entries?userId=${role === 'member' ? f.ids.admin : f.ids.member}`),
  },
  {
    id: 'T-MX-34',
    request: 'GET /expenses without userId has expenses of several users',
    expected: [true, true, false],
    run: async (_send, f, role) => {
      await f.expenseOf('admin');
      await f.expenseOf('member');
      const { body } = await f.call[role]<{ userId: number }[]>('GET', '/expenses');
      return new Set(body.map((e) => e.userId)).size > 1;
    },
  },
  {
    id: 'T-MX-35',
    request: 'PATCH foreign expense',
    expected: [200, 200, 404],
    run: async (send, f, role) =>
      send('PATCH', `/expenses/${await f.expenseOf(role === 'member' ? 'admin' : 'member')}`, {
        description: 'Changed',
      }),
  },
  {
    id: 'T-MX-43',
    request: 'POST /timer/start { timeEntryId: foreign }',
    expected: [403, 403, 403],
    run: async (send, f, role) =>
      send('POST', '/timer/start', {
        timeEntryId: await f.entryOf(role === 'member' ? 'admin' : 'member'),
      }),
  },
  {
    id: 'T-MX-44',
    request: 'POST /timer/start on B',
    expected: [200, 200, 400],
    run: (send, f) => send('POST', '/timer/start', { projectId: f.projectB.id }),
  },
];

describe('rights matrix', () => {
  let f: Fixture;
  beforeAll(async () => {
    f = await createFixture();
  });

  for (const row of ROWS) {
    const cases: [Role, number | boolean][] = [
      ['admin', row.expected[0]],
      ['manager', row.expected[1]],
      ['member', row.expected[2]],
    ];
    test.each(cases)(`${row.id} ${row.request} as %s → %p`, async (role, expected) => {
      expect(await row.run(f.send[role], f, role)).toBe(expected);
    });
  }
});

describe('rights matrix: amounts and reports', () => {
  async function setup(flags: Record<string, boolean> = {}) {
    const f = await createFixture();
    await f.api.call('PATCH', '/settings', flags);
    await f.entryOf('admin');
    await f.entryOf('member');
    await f.expenseOf('admin');
    await f.expenseOf('member');
    return f;
  }
  const query = '/reports?from=2026-01-01&to=2026-01-31';
  type Sums = { seconds: number; amountMinor?: number; billableExpensesMinor: number };
  type ReportBody = { totals: Sums; customers: (Sums & { projects: Sums[] })[] };

  test.each([
    ['T-MX-32 flag off', false, false],
    ['T-MX-32 flag on', true, true],
  ])('%s: Member sees hourlyRateMinor on own time entries → %p', async (_id, flag, expected) => {
    const f = await setup({ membersSeeAmounts: flag });
    const { body } = await f.call.member<Record<string, unknown>[]>('GET', '/time-entries');
    expect(body.length).toBeGreaterThan(0);
    expect(body.every((e) => 'hourlyRateMinor' in e && 'hourlyRateOverridden' in e)).toBe(expected);
    const admin = await f.call.admin<Record<string, unknown>[]>('GET', '/time-entries');
    expect(admin.body.every((e) => 'hourlyRateMinor' in e)).toBe(true);
  });

  test('T-MX-36 Member without flag: only own lines in the Report', async () => {
    const f = await setup();
    const member = (await f.call.member<ReportBody>('GET', query)).body;
    expect(member.totals.seconds).toBe(3600);
    expect(member.totals.billableExpensesMinor).toBe(1000);
    const admin = (await f.call.admin<ReportBody>('GET', query)).body;
    expect(admin.totals.seconds).toBe(7200);
    expect(admin.totals.billableExpensesMinor).toBe(2000);
  });

  test('T-MX-37 Report userId of another user: Member 403 without flag, 200 with', async () => {
    const off = await setup();
    expect((await off.call.member('GET', `${query}&userId=${off.ids.admin}`)).status).toBe(403);
    expect((await off.call.admin('GET', `${query}&userId=${off.ids.member}`)).status).toBe(200);
    expect((await off.call.manager('GET', `${query}&userId=${off.ids.member}`)).status).toBe(200);
    const on = await setup({ membersSeeProjectReport: true });
    expect((await on.call.member('GET', `${query}&userId=${on.ids.admin}`)).status).toBe(200);
  });

  test('T-MX-38 Report sums have amountMinor only with money.see', async () => {
    const off = await setup();
    const hidden = (await off.call.member<ReportBody>('GET', query)).body;
    expect('amountMinor' in hidden.totals).toBe(false);
    expect('amountMinor' in (hidden.customers[0] ?? {})).toBe(false);
    expect('amountMinor' in (hidden.customers[0]?.projects[0] ?? {})).toBe(false);
    expect((await off.call.manager<ReportBody>('GET', query)).body.totals.amountMinor).toBe(18000);
    const on = await setup({ membersSeeAmounts: true });
    expect((await on.call.member<ReportBody>('GET', query)).body.totals.amountMinor).toBe(9000);
  });

  test('T-MX-39 Report with seeProjectReport: foreign Expenses are missing', async () => {
    const f = await setup({ membersSeeProjectReport: true });
    const { totals } = (await f.call.member<ReportBody>('GET', query)).body;
    expect(totals.seconds).toBe(7200);
    expect(totals.billableExpensesMinor).toBe(1000);
  });

  test('CSV without money.see does not crash', async () => {
    const f = await setup();
    expect(await f.send.member('GET', `${query}&format=csv`)).toBe(200);
  });
});
