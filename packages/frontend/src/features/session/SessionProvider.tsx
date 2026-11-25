import type { SetupStatus } from '@dreck/shared/api/auth';
import type { Me } from '@dreck/shared/api/me';
import type { ReactElement, ReactNode } from 'react';
import { useQuery } from '@/api/useQuery';
import { SetupPage } from '@/features/login/SetupPage';
import { I18nProvider } from '@/i18n/I18nProvider';
import { Page } from '@/ui/Page';
import { QueryView } from '@/ui/QueryView';
import { SessionContext } from './session-context';
import { deriveSession } from './session-state';

type SessionProviderProps = {
  /** The protected app, rendered once no setup is needed. */
  children: ReactNode;
};

/**
 * Asks `GET /auth/setup` first: setup needed shows `SetupPage` instead of the app (E04),
 * otherwise loads `GET /me` and provides it via `useSession`. A 401 on `/me` opens the login
 * dialog inside `children`; the children mount only after the public setup check, so no
 * authenticated request runs during setup.
 * @example <SessionProvider><SettingsProvider>…</SettingsProvider></SessionProvider>
 */
export function SessionProvider({ children }: SessionProviderProps): ReactElement {
  const setup = useQuery<SetupStatus>('/auth/setup');
  const noSetup = setup.status === 'ready' && !setup.data.required;
  const me = useQuery<Me>('/me', undefined, noSetup);
  const session = deriveSession(setup, me);

  if (session.status === 'setup') {
    return (
      <I18nProvider>
        <SetupPage />
      </I18nProvider>
    );
  }
  if (!noSetup) {
    return (
      <I18nProvider>
        <Page>
          <QueryView state={setup}>{() => null}</QueryView>
        </Page>
      </I18nProvider>
    );
  }
  return <SessionContext value={session}>{children}</SessionContext>;
}
