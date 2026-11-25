import type { ReactElement, ReactNode } from 'react';
import { useI18n } from '@/i18n/useI18n';
import type { RequestStatus } from './link-request';

const CARD = 'flex flex-col gap-6 rounded-temp-card bg-temp-surface p-6 shadow-temp-card sm:p-8';

type LoginCardProps = {
  /** `wide` for the pages with steps, `narrow` for a form. */
  width?: 'wide' | 'narrow';
  children: ReactNode;
};

/**
 * Card with the Dreck wordmark in the centre of a public page.
 * @example <LoginCard width="narrow"><h1>…</h1></LoginCard>
 */
export function LoginCard({ width = 'wide', children }: LoginCardProps): ReactElement {
  return (
    <main
      className={`mx-auto w-full px-4 py-10 sm:px-8 ${width === 'wide' ? 'max-w-3xl' : 'max-w-md'}`}
    >
      <div className={CARD}>
        <span className="font-semibold text-temp-primary text-temp-wordmark tracking-tight">
          Dreck
        </span>
        {children}
      </div>
    </main>
  );
}

type StepProps = {
  /** Number in the circle. */
  number: number;
  /** Heading of the step. */
  title: string;
  children: ReactNode;
};

/**
 * One numbered step of an `<ol>`.
 * @example <ol><Step number={1} title="Wie startest du Dreck?">…</Step></ol>
 */
export function Step({ number, title, children }: StepProps): ReactElement {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-3">
      <span
        aria-hidden="true"
        className="grid size-10 place-items-center rounded-full bg-temp-primary font-semibold text-lg text-temp-on-primary"
      >
        {number}
      </span>
      <h2 className="self-center font-medium text-xl">{title}</h2>
      <div className="col-start-2 flex min-w-0 flex-col gap-4">{children}</div>
    </li>
  );
}

type RequestStatusTextProps = {
  /** State from `useLinkRequest`. */
  status: RequestStatus;
  /** Text for `sent`; nothing is shown for `sent` without it. */
  sent?: string;
};

/**
 * Live region for the answer to a link request: confirmation, `429` with the seconds from
 * the server, the free button again, or an error. The region stays in the DOM.
 * @example <RequestStatusText status={status} sent="Erledigt." />
 */
export function RequestStatusText({ status, sent }: RequestStatusTextProps): ReactElement {
  const { messages } = useI18n();
  let text = '';
  let tone = 'text-temp-ink';
  switch (status.kind) {
    case 'sent':
      text = sent ?? '';
      tone = 'text-temp-success';
      break;
    case 'limited':
      text = messages.login.limited(status.seconds);
      tone = 'text-temp-danger';
      break;
    case 'limitOver':
      text = messages.login.limitedOver;
      break;
    case 'offline':
      text = messages.connection.nothingSaved;
      tone = 'text-temp-danger';
      break;
    case 'error':
      text = messages.errors[status.code];
      tone = 'text-temp-danger';
      break;
    case 'idle':
      break;
  }
  return (
    <p role="status" className={`empty:sr-only ${tone}`}>
      {text}
    </p>
  );
}
