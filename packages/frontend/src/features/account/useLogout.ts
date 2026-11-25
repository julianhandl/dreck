import { api } from '@/api/api-client';
import { type Submit, useSubmit } from '@/forms/useSubmit';

/** Ends the session and reloads the app, which then shows the login. */
export function useLogout(): Submit<null> {
  return useSubmit(async () => {
    await api.post('/auth/logout');
    window.location.reload();
  });
}
