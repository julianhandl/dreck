import type { MemberFlags } from '@dreck/shared/access';
import type { SetupStatus } from '@dreck/shared/api/auth';
import type { Me } from '@dreck/shared/api/me';
import type { Settings } from '@dreck/shared/api/settings';
import type { QueryState } from '@/api/useQuery';

/** What the app shows: the setup page, or the state of `GET /me` (loading, offline, ready). */
export type SessionState = { status: 'setup' } | QueryState<Me>;

/**
 * Derives the session from `GET /auth/setup` and `GET /me` (E04): until the setup check is
 * ready its state counts; setup required wins over `/me`.
 */
export function deriveSession(setup: QueryState<SetupStatus>, me: QueryState<Me>): SessionState {
  if (setup.status !== 'ready') return setup as QueryState<never>;
  return setup.data.required ? { status: 'setup' } : me;
}

/** The Members switches of the settings (E43); all off while the settings are not loaded. */
export function memberFlags(
  settings:
    | Pick<Settings, 'membersSeeAmounts' | 'membersSeeBudget' | 'membersSeeProjectReport'>
    | undefined,
): MemberFlags {
  return {
    seeAmounts: settings?.membersSeeAmounts ?? false,
    seeBudget: settings?.membersSeeBudget ?? false,
    seeProjectReport: settings?.membersSeeProjectReport ?? false,
  };
}
