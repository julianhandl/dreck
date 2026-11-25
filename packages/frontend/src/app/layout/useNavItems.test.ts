import { describe, expect, test } from 'bun:test';
import { can, type MemberFlags, type Role } from '@dreck/shared/access';
import { messages } from '@dreck/shared/i18n';
import { buildNavItems } from './useNavItems';

const flags: MemberFlags = { seeAmounts: false, seeBudget: false, seeProjectReport: false };
const nav = (role: Role): string[] =>
  buildNavItems(messages.de.nav, (p) => can({ role }, flags, p)).map((i) => i.to);

describe('useNavItems', () => {
  test('T-H-13 member has no invoices, estimates, settings', () => {
    expect(nav('member')).toEqual(['/', '/expenses', '/projects', '/reports']);
  });

  test('T-H-13 manager and admin see every screen', () => {
    const all = ['/', '/expenses', '/projects', '/reports', '/estimates', '/invoices', '/settings'];
    expect(nav('manager')).toEqual(all);
    expect(nav('admin')).toEqual(all);
  });
});
