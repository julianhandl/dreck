import { describe, expect, test } from 'bun:test';
import { can, type MemberFlags, type Permission, type Role } from './access';

const OFF: MemberFlags = { seeAmounts: false, seeBudget: false, seeProjectReport: false };
const ALL_ON: MemberFlags = { seeAmounts: true, seeBudget: true, seeProjectReport: true };

/** Spec 5: admin, manager; Members only via flag. */
const TABLE: [Permission, boolean, boolean, keyof MemberFlags | null][] = [
  ['catalog.write', true, true, null],
  ['defaultTasks.write', true, true, null],
  ['documents.access', true, true, null],
  ['settings.write', true, false, null],
  ['team.read', true, true, null],
  ['team.manageMembers', true, true, null],
  ['team.manageAll', true, false, null],
  ['backup', true, false, null],
  ['entries.allUsers', true, true, null],
  ['money.see', true, true, 'seeAmounts'],
  ['budget.see', true, true, 'seeBudget'],
  ['report.allUsers', true, true, 'seeProjectReport'],
];

describe('T-ACC-01 can()', () => {
  for (const [permission, admin, manager, flag] of TABLE) {
    test(`T-ACC-01 ${permission}`, () => {
      const roleCan = (role: Role, flags: MemberFlags): boolean => can({ role }, flags, permission);
      for (const flags of [OFF, ALL_ON]) {
        expect(roleCan('admin', flags)).toBe(admin);
        expect(roleCan('manager', flags)).toBe(manager);
      }
      expect(roleCan('member', OFF)).toBe(false);
      expect(roleCan('member', ALL_ON)).toBe(flag !== null);
      for (const key of Object.keys(OFF) as (keyof MemberFlags)[]) {
        expect(roleCan('member', { ...OFF, [key]: true })).toBe(key === flag);
      }
    });
  }
});
