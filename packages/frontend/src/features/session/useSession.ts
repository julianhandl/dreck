import { can, type Permission } from '@dreck/shared/access';
import type { Me } from '@dreck/shared/api/me';
import { useContext } from 'react';
import { invalidateQueries, type QueryState } from '@/api/useQuery';
import { useSettingsState } from '@/settings/useSettings';
import { SessionContext } from './session-context';
import { memberFlags } from './session-state';

export type Session = {
  /** The logged-in user. */
  me: Me;
  /** Whether the role of the user, with the Members switches of the settings, grants it (E42). */
  can: (permission: Permission) => boolean;
  /** Loads `/me` and every other mounted query again, e.g. after a profile change. */
  reload: () => void;
};

/** Loading state of `/me` from the nearest `SessionProvider`, or null on public pages. */
export function useSessionState(): QueryState<Me> | null {
  return useContext(SessionContext);
}

/** The logged-in user and what the role allows; pages render only once `/me` is loaded. */
export function useSession(): Session {
  const state = useContext(SessionContext);
  if (!state) throw new Error('useSession must be used inside SessionProvider');
  if (state.status !== 'ready') throw new Error('useSession needs a loaded session');
  const settings = useSettingsState();
  const flags = memberFlags(settings.status === 'ready' ? settings.settings : undefined);
  return {
    me: state.data,
    can: (permission) => can(state.data, flags, permission),
    reload: invalidateQueries,
  };
}
