import type { ReactElement } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { Step } from './LoginShell';
import { BrowserMock } from './log-help/BrowserMock';
import { LogHelp } from './log-help/LogHelp';
import { StartMethodPicker } from './log-help/StartMethodPicker';
import type { StartMethod } from './log-help/start-methods';

type LogStepsProps = {
  /** Way of starting Dreck, state of the calling hook. */
  method: StartMethod;
  /** Called with the picked way. */
  onMethodChange: (method: StartMethod) => void;
  /** Which link the user looks for. */
  kind: 'setup' | 'reset';
};

/**
 * The three steps: how Dreck was started, how to open the log (with example), open the link
 * in the browser.
 * @example <LogSteps method={method} onMethodChange={setMethod} kind="setup" />
 */
export function LogSteps({ method, onMethodChange, kind }: LogStepsProps): ReactElement {
  const t = useI18n().messages.login.setup;
  return (
    <ol className="flex flex-col gap-8">
      <Step number={1} title={t.stepWhere}>
        <StartMethodPicker value={method} onChange={onMethodChange} legend={t.stepWhere} />
      </Step>
      <Step number={2} title={t.stepOpen}>
        <LogHelp method={method} marker={kind === 'setup' ? 'SETUP LINK' : 'RESET LINK'} />
        {kind === 'setup' && <p>{t.whatIsLog}</p>}
        <p className="text-temp-ink-muted">{t.newestBottom}</p>
      </Step>
      <Step number={3} title={t.stepBrowser}>
        <p>{t.stepBrowserBody}</p>
        <BrowserMock kind={kind} />
      </Step>
    </ol>
  );
}
