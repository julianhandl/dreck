import type { SetupStatus } from '@dreck/shared/api/auth';
import type { Me } from '@dreck/shared/api/me';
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
