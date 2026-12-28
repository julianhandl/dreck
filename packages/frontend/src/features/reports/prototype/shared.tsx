// PROTOTYP (wegwerfbar): kleine gemeinsame Helfer, bewusst ohne Layout.
import type { ReactElement } from 'react';
import { formatDate } from '@/format/date';
import { Button } from '@/ui/Button';
import { Pill } from '@/ui/Pill';
import {
  categoryLabel,
  type Issue,
  money,
  type Period,
  type Row,
  type Scenario,
  statusText,
  taxLabel,
} from './fake-evaluate';

export type VariantProps = {
  scenario: Scenario;
  year: number;
  /** Lokal als abgegeben markierte Zeiträume (Key → Datum). */
  marked: Record<string, string>;
  onYearChange: (year: number) => void;
  /** Markiert einen Zeitraum als abgegeben (nur im Speicher). */
  onMark: (key: string) => void;
  /** Zeigt eine Statusmeldung. */
  onNotify: (message: string) => void;
};

export const CSV_HINT = 'CSV: siehe Ticket 18';

export const date = (value: string): string =>
  formatDate(value, 'de', { day: '2-digit', month: '2-digit', year: 'numeric' });

const TONES = { filed: 'success', overdue: 'danger', open: 'accent', running: 'default' } as const;

/**
 * Status einer Meldung als Pill.
 * @example <StatusPill period={period} />
 */
export function StatusPill({
  period,
}: {
  /** Zeitraum mit Status. */
  period: Period;
}): ReactElement {
  return <Pill tone={TONES[period.status]}>{statusText(period)}</Pill>;
}

type IssueListProps = {
  /** Issues aus `evaluate`. */
  issues: Issue[];
  /** Meldet den Stub-Klick auf „Übernehmen“. */
  onNotify: (message: string) => void;
};

/**
 * Issues mit Lösung; „Übernehmen“ ist ein Stub.
 * @example <IssueList issues={issues} onNotify={notify} />
 */
export function IssueList({ issues, onNotify }: IssueListProps): ReactElement | null {
  if (issues.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {issues.map((issue) => (
        <li
          key={issue.code}
          className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-temp-control border-l-4 bg-temp-surface px-4 py-3 shadow-temp-card ${issue.severity === 'error' ? 'border-temp-danger' : 'border-temp-warning'}`}
        >
          <div className="min-w-0 flex-1 basis-56">
            <p className="font-semibold">
              <span className="sr-only">
                {issue.severity === 'error' ? 'Fehler: ' : 'Warnung: '}
              </span>
              {issue.message}
            </p>
            <p className="text-sm text-temp-ink-muted">{issue.resolution}</p>
          </div>
          {issue.fix && (
            <Button
              size="sm"
              onClick={() => onNotify('Übernehmen: Stub im Prototyp, nichts gespeichert')}
            >
              Übernehmen
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Rohzeilen hinter einer Kennzahl.
 * @example <SourceRows rows={rows} sourceIds={line.sourceIds} />
 */
export function SourceRows({
  rows,
  sourceIds,
}: {
  /** Alle Rohzeilen des Jahres. */
  rows: Row[];
  /** Ids aus der Kennzahl. */
  sourceIds: string[];
}): ReactElement {
  const ids = new Set(sourceIds);
  const sources = rows.filter((r) => ids.has(r.id));
  if (sources.length === 0) return <p className="text-temp-ink-muted">Keine Buchungen.</p>;
  return (
    <ul className="flex flex-col divide-y divide-temp-divider">
      {sources.map((r) => (
        <li key={r.id} className="flex justify-between gap-4 py-2">
          <div className="min-w-0">
            <p>{r.description}</p>
            <p className="text-sm text-temp-ink-muted">
              {r.receipt} · {date(r.date)} · {categoryLabel(r.category)} · {taxLabel(r.tax)}
            </p>
          </div>
          <div className="text-right whitespace-nowrap">
            <p className="font-semibold">
              {r.kind === 'expense' ? '−' : ''}
              {money(r.grossMinor)}
            </p>
            <p className="text-sm text-temp-ink-muted">
              {r.debtMinor > 0 ? `Schuld ${money(r.debtMinor)}` : `Steuer ${money(r.taxMinor)}`}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Leerer Zustand für das Land `none`.
 * @example <NoReports year={2026} onNotify={notify} />
 */
export function NoReports({
  year,
  onNotify,
}: {
  /** Wirtschaftsjahr. */
  year: number;
  /** Meldet den Stub-Klick. */
  onNotify: (message: string) => void;
}): ReactElement {
  return (
    <section className="flex flex-col items-center gap-3 rounded-temp-card bg-temp-band px-6 py-12 text-center">
      <h2 className="font-semibold text-2xl">Keine Steuerauswertung für {year}</h2>
      <p className="max-w-xl text-temp-ink-muted">
        Für dieses Wirtschaftsjahr ist „Ohne Steuerauswertung“ eingestellt. Es gibt keine Reports
        und keine Meldungen. Stell das Land im Wirtschaftsjahr auf Österreich, um E1a, U30 und U1 zu
        sehen.
      </p>
      <Button
        variant="primary"
        onClick={() => onNotify('Stub: führt später zu den Wirtschaftsjahr-Einstellungen')}
      >
        Land im Wirtschaftsjahr ändern
      </Button>
    </section>
  );
}
