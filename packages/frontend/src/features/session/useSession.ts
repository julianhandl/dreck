import type { Me } from '@dreck/shared/api/me';
import { useContext } from 'react';
import { invalidateQueries, type QueryState } from '@/api/useQuery';
import { SessionContext } from './session-context';

export type Session = {
  /** The logged-in user. */
  me: Me;
  /** Loads `/me` and every other mounted query again, e.g. after a profile change. */
  reload: () => void;
};

/** Loading state of `/me` from the nearest `SessionProvider`, or null on public pages. */
export function useSessionState(): QueryState<Me> | null {
  return useContext(SessionContext);
}

/** The logged-in user; pages render only once `/me` is loaded. */
export function useSession(): Session {
  const state = useContext(SessionContext);
  if (!state) throw new Error('useSession must be used inside SessionProvider');
  if (state.status !== 'ready') throw new Error('useSession needs a loaded session');
  return { me: state.data, reload: invalidateQueries };
}
