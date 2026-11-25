import type { Permission } from '@dreck/shared/access';
import type { Messages } from '@dreck/shared/i18n';
import { useLocation } from 'react-router';
import { useSession } from '@/features/session/useSession';
import { useI18n } from '@/i18n/useI18n';

export type NavItem = {
  to: string;
  label: string;
  /** Only the exact path is active (`/` would match every page). */
  end: boolean;
};

export type NavItems = {
  /** The screens in navigation order; also the swipe order on mobile. */
  items: NavItem[];
  /** The name of the user, linking to the account page; not a swipe target. */
  account: NavItem;
  /** Screen of the current URL, `undefined` e.g. on "Seite nicht gefunden". */
  current: NavItem | undefined;
};

/** The screens a user may open (E49): Members get no Estimates, Invoices and Settings. */
export function buildNavItems(
  nav: Messages['nav'],
  can: (permission: Permission) => boolean,
): NavItem[] {
  const documents = can('documents.access');
  return [
    { to: '/', label: nav.time, end: true },
    { to: '/expenses', label: nav.expenses, end: false },
    { to: '/projects', label: nav.projects, end: false },
    { to: '/reports', label: nav.reports, end: false },
    ...(documents
      ? [
          { to: '/estimates', label: nav.estimates, end: false },
          { to: '/invoices', label: nav.invoices, end: false },
        ]
      : []),
    ...(can('defaultTasks.write') ? [{ to: '/settings', label: nav.settings, end: false }] : []),
  ];
}

/** Screens of the top bar and the one the current URL belongs to. */
export function useNavItems(): NavItems {
  const { messages } = useI18n();
  const { pathname } = useLocation();
  const { me, can } = useSession();
  const items = buildNavItems(messages.nav, can);
  const account: NavItem = { to: '/account', label: me.name, end: false };
  const current = [...items, account].find((item) =>
    item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`),
  );
  return { items, account, current };
}
