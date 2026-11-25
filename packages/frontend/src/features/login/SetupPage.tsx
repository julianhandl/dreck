import type { ReactElement } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { Button } from '@/ui/Button';
import { PageTitle } from '@/ui/Page';
import { LoginCard, RequestStatusText } from './LoginShell';
import { LogSteps } from './LogSteps';
import { useSetupPage } from './useSetupPage';

/**
 * First-start setup page: three steps to find the setup link in the log, and a button that
 * writes a new link into the log.
 * @example <SetupPage />
 */
export function SetupPage(): ReactElement {
  const t = useI18n().messages.login.setup;
  const { method, setMethod, status, limited, handleWriteLink } = useSetupPage();
  return (
    <LoginCard>
      <PageTitle>{t.title}</PageTitle>
      <p className="text-lg">{t.intro}</p>
      <LogSteps method={method} onMethodChange={setMethod} kind="setup" />
      <section aria-labelledby="setup-no-link" className="flex flex-col gap-3">
        <h2 id="setup-no-link" className="font-medium text-xl">
          {t.noLink}
        </h2>
        <p className="text-temp-ink-muted">
          {t.noLinkProxy[0]}
          <code className="rounded-temp-control bg-temp-band px-1.5 py-0.5 font-mono text-sm">
            DRECK_PUBLIC_URL
          </code>
          {t.noLinkProxy[1]}
        </p>
        <div>
          <Button variant="primary" onClick={handleWriteLink} aria-disabled={limited}>
            {t.writeLink}
          </Button>
        </div>
        <RequestStatusText status={status} sent={t.linkWritten} />
      </section>
    </LoginCard>
  );
}
