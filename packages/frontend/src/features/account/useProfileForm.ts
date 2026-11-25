import type { Me, UpdateMe } from '@dreck/shared/api/me';
import type { Language } from '@dreck/shared/i18n';
import { useState } from 'react';
import { api } from '@/api/api-client';
import { useSession } from '@/features/session/useSession';
import { type Submit, useSubmit } from '@/forms/useSubmit';

/** Language choice of the select: `instance` = `null` in the API ("Wie die Instanz"). */
export type LanguageChoice = Language | 'instance';

export type ProfileDraft = { name: string; email: string; language: LanguageChoice };

/** Draft values for the fields of the logged-in user. */
export function draftOf(me: Me): ProfileDraft {
  return { name: me.name, email: me.email, language: me.language ?? 'instance' };
}

/** Whether the email differs from the saved one; letter case counts, the Backend decides so (E79). */
export function emailChanged(me: Me, draft: ProfileDraft): boolean {
  return draft.email.trim() !== me.email;
}

/** Only the changed fields for `PATCH /me`; `currentPassword` goes along with a new email. */
export function profileChanges(me: Me, draft: ProfileDraft, currentPassword?: string): UpdateMe {
  const body: UpdateMe = {};
  if (draft.name.trim() !== me.name) body.name = draft.name.trim();
  if (emailChanged(me, draft)) {
    body.email = draft.email.trim();
    body.currentPassword = currentPassword;
  }
  const language = draft.language === 'instance' ? null : draft.language;
  if (language !== me.language) body.language = language;
  return body;
}

export type ProfileForm = {
  draft: ProfileDraft;
  /** The field "Aktuelles Passwort" is only needed with a new email. */
  needsPassword: boolean;
  saved: boolean;
  submit: Submit<Record<string, unknown>>;
  handleNameChange: (value: string) => void;
  handleEmailChange: (value: string) => void;
  handleLanguageChange: (value: LanguageChoice) => void;
};

/** Form state of the profile section: name, email, language. */
export function useProfileForm(): ProfileForm {
  const { me } = useSession();
  const [draft, setDraft] = useState<ProfileDraft>(() => draftOf(me));
  const [saved, setSaved] = useState(false);

  const submit = useSubmit(
    async (values: Record<string, unknown>) => {
      const password = typeof values.currentPassword === 'string' ? values.currentPassword : '';
      const body = profileChanges(me, draft, password);
      // The submit invalidates all queries, so `/me` (name, language) loads again
      if (Object.keys(body).length > 0) await api.patch('/me', body);
      setSaved(true);
    },
    { fields: { email_taken: 'email' } },
  );

  function edit(change: Partial<ProfileDraft>): void {
    setSaved(false);
    setDraft((current) => ({ ...current, ...change }));
  }

  return {
    draft,
    needsPassword: emailChanged(me, draft),
    saved,
    submit,
    handleNameChange: (name) => edit({ name }),
    handleEmailChange: (email) => edit({ email }),
    handleLanguageChange: (language) => edit({ language }),
  };
}
