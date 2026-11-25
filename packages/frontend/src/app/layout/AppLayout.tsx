import type { ReactElement } from 'react';
import { useSessionState } from '@/features/session/useSession';
import { MainNav } from './MainNav';
import { PageOutlet } from './PageOutlet';
import { useSwipeNavigation } from './useSwipeNavigation';

/**
 * Page frame: top bar with the navigation, below it the current page; on touch screens a
 * sideways swipe switches the screen. The navigation shows the user's name, so until the
 * session is loaded (or while the login dialog is open) only the page area shows.
 * @example <Route element={<AppLayout />}>…</Route>
 */
export function AppLayout(): ReactElement {
  const session = useSessionState();
  return session?.status === 'ready' ? <NavigableLayout /> : <Frame nav={false} />;
}

/** Frame with navigation and swipe; needs a loaded session. */
function NavigableLayout(): ReactElement {
  useSwipeNavigation();
  return <Frame nav />;
}

function Frame({ nav }: { nav: boolean }): ReactElement {
  return (
    <div className="isolate flex min-h-dvh flex-col">
      {nav && <MainNav />}
      <main className="flex-1 pb-16 print:pb-0">
        <PageOutlet />
      </main>
    </div>
  );
}
