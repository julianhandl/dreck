import type { LinkInfo, LinkPurpose } from '@dreck/shared/api/auth';
import type { ApiErrorCode } from '@dreck/shared/api-errors';
import type { Messages } from '@dreck/shared/i18n';
import { useParams } from 'react-router';
import { api } from '@/api/api-client';
import { type QueryState, useQuery } from '@/api/useQuery';
import { type Submit, useSubmit } from '@/forms/useSubmit';
import { useI18n } from '@/i18n/useI18n';

/** What the page shows for the check of the token. */
export type LinkView =
  | { kind: 'loading' }
  | { kind: 'offline'; retry: () => void }
  | { kind: 'invalid' }
  | { kind: 'setupDone' }
  | { kind: 'error'; code: ApiErrorCode; retry: () => void }
  | { kind: 'form'; email: string | null };

type FormValues = { email?: string; password?: string };

/** Maps the state of `GET /auth/links/:token` to the view. */
export function linkView(state: QueryState<LinkInfo>): LinkView {
  switch (state.status) {
    case 'loading':
      return { kind: 'loading' };
    case 'offline':
      return { kind: 'offline', retry: state.retry };
    case 'ready':
      return { kind: 'form', email: state.data.email };
    case 'error':
      if (state.code === 'link_invalid') return { kind: 'invalid' };
      if (state.code === 'setup_done') return { kind: 'setupDone' };
      return { kind: 'error', code: state.code, retry: state.retry };
  }
}

/** Client-side check on submit (E07): setup needs an e-mail, the password 15 to 256 characters. */
export function validateLinkForm(
  purpose: LinkPurpose,
  values: FormValues,
  t: Messages['login']['form'],
): Record<string, string> {
  const errors: Record<string, string> = {};
  const email = values.email?.trim() ?? '';
  const password = values.password ?? '';
  if (purpose === 'setup' && !/^[^@\s]+@[^@\s]+$/.test(email)) errors.email = t.errorEmail;
  if (password.length < 15) errors.password = t.errorShort;
  else if (password.length > 256) errors.password = t.errorLong;
  return errors;
}

type LinkPage = {
  view: LinkView;
  submit: Submit<FormValues>;
};

/**
 * State of the page behind a link: checks the token, validates and redeems it. After
 * success a full page load of `/` lets the `SessionProvider` check again (E11).
 */
export function useLinkPage(purpose: LinkPurpose): LinkPage {
  const { token = '' } = useParams();
  const { messages } = useI18n();
  const view = linkView(
    useQuery<LinkInfo>(`/auth/links/${encodeURIComponent(token)}`, { purpose }),
  );
  const submit = useSubmit<FormValues>(
    async (values) => {
      const email = values.email?.trim();
      await api.post(`/auth/links/${encodeURIComponent(token)}`, {
        purpose,
        ...(purpose === 'setup' ? { email } : {}),
        password: values.password,
      });
      window.location.assign('/');
    },
    {
      fields: { email_taken: 'email' },
      // The page loads `/` anew; a refetch of the used link would answer 404 or 409
      keepQueries: true,
      validate: (values) => validateLinkForm(purpose, values, messages.login.form),
    },
  );
  return { view, submit };
}
