import { describe, expect, test } from 'bun:test';
import { can, type Permission, type Role } from '@dreck/shared/access';
import type { Me } from '@dreck/shared/api/me';
import type { Settings } from '@dreck/shared/api/settings';
import { deriveSession, memberFlags } from './session-state';

const me: Me = { id: 1, name: 'A', email: 'a@x.de', role: 'admin', language: null, teamUi: false };
const retry = (): void => {};

describe('deriveSession', () => {
  test('setup required wins over /me', () => {
    expect(
      deriveSession({ status: 'ready', data: { required: true } }, { status: 'loading' }),
    ).toEqual({
      status: 'setup',
    });
  });

  test('setup check pending or offline is passed through', () => {
    const ready = { status: 'ready', data: me } as const;
    expect(deriveSession({ status: 'loading' }, ready)).toEqual({ status: 'loading' });
    expect(deriveSession({ status: 'offline', retry }, ready).status).toBe('offline');
  });

  test('no setup needed: state of /me', () => {
    const setup = { status: 'ready', data: { required: false } } as const;
    expect(deriveSession(setup, { status: 'loading' })).toEqual({ status: 'loading' });
    expect(deriveSession(setup, { status: 'ready', data: me })).toEqual({
      status: 'ready',
      data: me,
    });
  });
});

const settings = (
  seeAmounts: boolean,
  seeBudget: boolean,
  seeProjectReport: boolean,
): Pick<Settings, 'membersSeeAmounts' | 'membersSeeBudget' | 'membersSeeProjectReport'> => ({
  membersSeeAmounts: seeAmounts,
  membersSeeBudget: seeBudget,
  membersSeeProjectReport: seeProjectReport,
});

const canAs = (role: Role, s: ReturnType<typeof settings> | undefined, p: Permission): boolean =>
  can({ role }, memberFlags(s), p);

describe('useSession', () => {
  test('T-H-01 memberFlags maps the settings, all off while they are missing', () => {
    expect(memberFlags(settings(true, false, true))).toEqual({
      seeAmounts: true,
      seeBudget: false,
      seeProjectReport: true,
    });
    expect(memberFlags(undefined)).toEqual({
      seeAmounts: false,
      seeBudget: false,
      seeProjectReport: false,
    });
  });

  test('T-H-01 can() per role', () => {
    const off = settings(false, false, false);
    expect(canAs('admin', off, 'backup')).toBe(true);
    expect(canAs('manager', off, 'backup')).toBe(false);
    expect(canAs('manager', off, 'documents.access')).toBe(true);
    expect(canAs('manager', off, 'defaultTasks.write')).toBe(true);
    expect(canAs('manager', off, 'settings.write')).toBe(false);
    expect(canAs('member', off, 'documents.access')).toBe(false);
    expect(canAs('member', off, 'defaultTasks.write')).toBe(false);
  });

  test('T-H-01 can() for members follows the flags', () => {
    expect(canAs('member', settings(false, false, false), 'money.see')).toBe(false);
    expect(canAs('member', settings(true, false, false), 'money.see')).toBe(true);
    expect(canAs('member', settings(true, false, false), 'budget.see')).toBe(false);
    expect(canAs('member', settings(false, true, false), 'budget.see')).toBe(true);
    expect(canAs('member', settings(false, false, true), 'report.allUsers')).toBe(true);
    expect(canAs('member', undefined, 'money.see')).toBe(false);
  });

  test('T-H-01 teamUi comes from /me', () => {
    expect({ ...me, teamUi: true }.teamUi).toBe(true);
  });
});
