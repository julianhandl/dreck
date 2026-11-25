import { Dialog } from '@base-ui/react/dialog';
import { Form } from '@base-ui/react/form';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { FormStatus } from '@/forms/FormStatus';
import { PasswordField } from '@/forms/PasswordField';
import { TextField } from '@/forms/TextField';
import { useI18n } from '@/i18n/useI18n';
import { Button } from '@/ui/Button';
import { useLoginDialog } from './useLoginDialog';

/**
 * Login with email and password over the current page while a request got a 401; the page
 * keeps its input and the request runs again after the login. Cannot be dismissed. Links to
 * `/forgot`. Over plain HTTP on another host than localhost it only says "Nur über HTTPS nutzbar".
 * @example <LoginDialog />
 */
export function LoginDialog(): ReactElement {
  const { messages } = useI18n();
  const { open, insecure, submit } = useLoginDialog();

  return (
    <Dialog.Root open={open} disablePointerDismissal>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-temp-backdrop" />
        <Dialog.Popup className="fixed inset-x-4 top-1/2 mx-auto flex max-w-md -translate-y-1/2 max-sm:top-auto max-sm:bottom-4 max-sm:translate-y-0 flex-col gap-4 rounded-temp-card bg-temp-surface p-6 text-temp-ink">
          <Dialog.Title className="font-semibold text-xl">{messages.login.title}</Dialog.Title>
          {insecure && <Dialog.Description>{messages.login.httpsOnly}</Dialog.Description>}
          {!insecure && (
            <Form
              ref={submit.formRef}
              errors={submit.errors}
              onFormSubmit={submit.handleSubmit}
              className="flex flex-col gap-4"
            >
              <TextField
                name="email"
                label={messages.login.email}
                type="email"
                autoComplete="username"
                required
              />
              <PasswordField
                name="password"
                label={messages.login.password}
                autoComplete="current-password"
              />
              <FormStatus submit={submit} />
              <Button variant="primary" type="submit" aria-disabled={submit.pending}>
                {messages.login.submit}
              </Button>
            </Form>
          )}
          {!insecure && (
            <Link to="/forgot" className="underline">
              {messages.login.forgotLink}
            </Link>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
