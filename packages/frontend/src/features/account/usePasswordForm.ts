import { useState } from 'react';
import { api } from '@/api/api-client';
import { type Submit, useSubmit } from '@/forms/useSubmit';

export type PasswordForm = {
  saved: boolean;
  submit: Submit<Record<string, unknown>>;
};

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Form state of the password section; the form is emptied after saving. */
export function usePasswordForm(): PasswordForm {
  const [saved, setSaved] = useState(false);
  const submit = useSubmit(async (values: Record<string, unknown>) => {
    setSaved(false);
    await api.post('/me/password', {
      currentPassword: text(values.currentPassword),
      newPassword: text(values.newPassword),
    });
    submit.formRef.current?.reset();
    setSaved(true);
  });
  return { saved, submit };
}
