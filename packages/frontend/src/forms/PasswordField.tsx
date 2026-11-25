import { Field } from '@base-ui/react/field';
import type { ReactElement } from 'react';
import { CheckboxField } from '@/forms/CheckboxField';
import { usePasswordVisibility } from '@/forms/usePasswordVisibility';
import { useI18n } from '@/i18n/useI18n';

type PasswordFieldProps = {
  /** Visible label. */
  label: string;
  /** Field name; key in the form values and in `<Form errors>`. */
  name: string;
  /** `new-password` lets password managers offer a generated one (WCAG 1.3.5). */
  autoComplete: 'new-password' | 'current-password';
};

const INPUT =
  'min-h-11 w-full rounded-temp-control border border-temp-border bg-temp-surface px-3 data-invalid:border-temp-danger';

/**
 * Required password input of a Base UI `Form` with a "Passwort anzeigen" checkbox; errors
 * show below the input, linked via `aria-describedby`.
 * @example <PasswordField name="password" label="Passwort" autoComplete="current-password" />
 */
export function PasswordField({ label, name, autoComplete }: PasswordFieldProps): ReactElement {
  const { messages } = useI18n();
  const { visible, setVisible } = usePasswordVisibility();
  return (
    <Field.Root name={name} className="flex flex-col gap-1">
      <Field.Label className="font-medium">
        {label}
        <span aria-hidden="true"> *</span>
      </Field.Label>
      <Field.Control
        type={visible ? 'text' : 'password'}
        required
        autoComplete={autoComplete}
        className={INPUT}
      />
      <CheckboxField
        label={messages.login.form.showPassword}
        checked={visible}
        onCheckedChange={setVisible}
      />
      <Field.Error className="text-sm text-temp-danger" />
    </Field.Root>
  );
}
