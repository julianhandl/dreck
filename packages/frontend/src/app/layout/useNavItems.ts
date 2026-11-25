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

/** Screens of the top bar and the one the current URL belongs to. */
export function useNavItems(): NavItems {
  const { messages } = useI18n();
  const { me } = useSession();
  const { pathname } = useLocation();
  const items: NavItem[] = [
    { to: '/', label: messages.nav.time, end: true },
    { to: '/expenses', label: messages.nav.expenses, end: false },
    { to: '/projects', label: messages.nav.projects, end: false },
    { to: '/reports', label: messages.nav.reports, end: false },
    { to: '/estimates', label: messages.nav.estimates, end: false },
    { to: '/invoices', label: messages.nav.invoices, end: false },
    { to: '/settings', label: messages.nav.settings, end: false },
  ];
  const account: NavItem = { to: '/account', label: me.name, end: false };
  const current = [...items, account].find((item) =>
    item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`),
  );
  return { items, account, current };
}
