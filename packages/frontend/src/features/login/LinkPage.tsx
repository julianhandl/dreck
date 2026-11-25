import { Form } from '@base-ui/react/form';
import type { LinkPurpose } from '@dreck/shared/api/auth';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { FormStatus } from '@/forms/FormStatus';
import { PasswordField } from '@/forms/PasswordField';
import { TextField } from '@/forms/TextField';
import { useI18n } from '@/i18n/useI18n';
import { Button } from '@/ui/Button';
import { OfflineNotice } from '@/ui/OfflineNotice';
import { LoginCard } from './LoginShell';
import { useLinkPage } from './useLinkPage';

type LinkPageProps = {
  /** What the link is for; decides check, texts and the redeem call. */
  purpose: LinkPurpose;
};

/**
 * Public page behind a setup, invitation or reset link: checks the token, then shows the
 * form (setup: e-mail and password, otherwise "Für <e-mail>" and password), "Link ungültig"
 * or the hint that setup is done.
 * @example <Route path="reset/:token" element={<LinkPage purpose="reset" />} />
 */
export function LinkPage({ purpose }: LinkPageProps): ReactElement {
  const { messages } = useI18n();
  const t = messages.login;
  const { view, submit } = useLinkPage(purpose);
  const copy = {
    setup: { title: t.form.title, intro: t.form.intro, submit: t.form.submit },
    invite: { title: t.invite.title, intro: t.invite.intro, submit: t.invite.submit },
    reset: { title: t.reset.title, intro: undefined, submit: t.reset.submit },
  }[purpose];
  const signInLink = (
    <div>
      <Link to="/" className="underline">
        {t.title}
      </Link>
    </div>
  );
  const invalidBody = {
    setup: t.expired.setupBody,
    invite: t.expired.inviteBody,
    reset: t.expired.resetBody,
  }[purpose];

  switch (view.kind) {
    case 'loading':
      return (
        <LoginCard width="narrow">
          <p role="status" className="text-temp-ink-muted">
            {messages.shell.loading}
          </p>
        </LoginCard>
      );
    case 'offline':
      return (
        <LoginCard width="narrow">
          <OfflineNotice message={messages.connection.offline} onRetry={view.retry} />
        </LoginCard>
      );
    case 'error':
      return (
        <LoginCard width="narrow">
          <p role="alert" className="text-temp-danger">
            {messages.errors[view.code]}
          </p>
          <div>
            <Button onClick={view.retry}>{messages.connection.retry}</Button>
          </div>
        </LoginCard>
      );
    case 'invalid':
      return (
        <LoginCard width="narrow">
          <h1 className="font-medium text-2xl tracking-tight">{t.expired.title}</h1>
          <p>{invalidBody}</p>
          {purpose === 'reset' && (
            <div>
              <Button as={Link} to="/forgot" variant="primary">
                {t.expired.requestNew}
              </Button>
            </div>
          )}
          {purpose === 'setup' && signInLink}
        </LoginCard>
      );
    case 'setupDone':
      return (
        <LoginCard width="narrow">
          <p role="status">{messages.errors.setup_done}</p>
          {signInLink}
        </LoginCard>
      );
    case 'form':
      return (
        <LoginCard width="narrow">
          <h1 className="font-medium text-2xl tracking-tight">{copy.title}</h1>
          {copy.intro && <p>{copy.intro}</p>}
          {view.email !== null && <p>{t.reset.forEmail(view.email)}</p>}
          <Form
            ref={submit.formRef}
            errors={submit.errors}
            onFormSubmit={submit.handleSubmit}
            className="flex flex-col gap-4"
          >
            {purpose === 'setup' && (
              <TextField
                name="email"
                label={t.form.email}
                description={t.form.emailHint}
                type="email"
                autoComplete="username"
                required
              />
            )}
            <PasswordField name="password" label={t.form.password} autoComplete="new-password" />
            <p className="text-sm text-temp-ink-muted">{t.form.passwordRule}</p>
            {purpose === 'reset' && (
              <p className="text-sm text-temp-ink-muted">{t.reset.sessions}</p>
            )}
            <FormStatus submit={submit} />
            <div>
              <Button variant="primary" type="submit" aria-disabled={submit.pending}>
                {copy.submit}
              </Button>
            </div>
          </Form>
        </LoginCard>
      );
  }
}
