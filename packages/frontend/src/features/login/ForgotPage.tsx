import { Form } from '@base-ui/react/form';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { TextField } from '@/forms/TextField';
import { useI18n } from '@/i18n/useI18n';
import { Button } from '@/ui/Button';
import { LoginCard, RequestStatusText } from './LoginShell';
import { LogSteps } from './LogSteps';
import { useForgotPage } from './useForgotPage';

/**
 * Public page to request a reset link: e-mail form, then the answer card with three steps
 * to find the link in the log (marker RESET LINK). The answer is the same for every e-mail.
 * @example <Route path="forgot" element={<ForgotPage />} />
 */
export function ForgotPage(): ReactElement {
  const t = useI18n().messages.login.forgot;
  const { method, setMethod, status, limited, sent, handleSubmit } = useForgotPage();
  const back = (
    <Link to="/" className="underline">
      {t.back}
    </Link>
  );

  if (sent) {
    return (
      <LoginCard>
        <h1 className="font-medium text-temp-page-title leading-tight tracking-tight">
          {t.sentTitle}
        </h1>
        <p role="status" className="text-lg">
          {t.sent}
        </p>
        <p>{t.sentDetails}</p>
        <LogSteps method={method} onMethodChange={setMethod} kind="reset" />
        <div>{back}</div>
      </LoginCard>
    );
  }
  return (
    <LoginCard width="narrow">
      <h1 className="font-medium text-2xl tracking-tight">{t.title}</h1>
      <p>{t.intro}</p>
      <Form onFormSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField name="email" label={t.email} type="email" autoComplete="username" required />
        <RequestStatusText status={status} />
        <div>
          <Button variant="primary" type="submit" aria-disabled={limited}>
            {t.submit}
          </Button>
        </div>
      </Form>
      <div>{back}</div>
    </LoginCard>
  );
}
