import type { ReactElement } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { CopyButton } from '@/ui/CopyButton';
import { LOG_COMMANDS, type StartMethod } from './start-methods';

type LogHelpProps = {
  /** How Dreck is started; decides the steps to open the log. */
  method: StartMethod;
  /** Marker line of the link in the log; picks the example. */
  marker: 'SETUP LINK' | 'RESET LINK';
};

function Command({ command }: { command: string }): ReactElement {
  const t = useI18n().messages.login.logHelp;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="min-h-9 max-w-full break-all rounded-temp-control bg-temp-band px-3 py-1.5 font-mono text-sm select-all">
        {command}
      </code>
      <CopyButton text={command} label={t.copy} />
    </div>
  );
}

/**
 * Steps to open the log for one way of starting Dreck, with copy buttons, and an example of
 * the log lines with the link.
 * @example <LogHelp method="run" marker="SETUP LINK" />
 */
export function LogHelp({ method, marker }: LogHelpProps): ReactElement {
  const { messages } = useI18n();
  const t = messages.login;
  const commands = LOG_COMMANDS[method];
  const example = t.logExample[marker === 'SETUP LINK' ? 'setup' : 'reset'];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <p>{t.logHelp[method].body}</p>
        {commands && <Command command={commands.command} />}
        {commands?.otherNameCommand && (
          <>
            <p className="text-sm text-temp-ink-muted">{t.logHelp.run.otherName}</p>
            <Command command={commands.otherNameCommand} />
          </>
        )}
      </div>
      <figure className="flex flex-col gap-2">
        <figcaption className="flex flex-col gap-1">
          <span className="font-medium">{t.setup.lookLike}</span>
          <span className="text-sm text-temp-ink-muted">{t.setup.lookLikeHint}</span>
        </figcaption>
        <pre
          role="log"
          aria-label={t.setup.lookLike}
          className="overflow-x-auto rounded-temp-control bg-[oklch(20%_0.02_258)] p-4 font-mono text-[oklch(92%_0.01_90)] text-xs leading-relaxed"
        >
          {example.map((line, index) => (
            <div key={line} className={index === 0 ? 'font-bold text-[oklch(85%_0.12_90)]' : ''}>
              {line}
            </div>
          ))}
        </pre>
      </figure>
    </div>
  );
}
