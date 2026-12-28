// PROTOTYP (wegwerfbar): Variante C, spiegelt das FinanzOnline-Formular zum Abtippen.
import { type ReactElement, useState } from 'react';
import { ChevronDownIcon, ChevronRightIcon } from '@/ui/icons';
import { Page } from '@/ui/Page';
import { FormReport } from './FormReport';
import {
  issuesFor,
  LIMIT_MINOR,
  money,
  periodsFor,
  profitOf,
  type Status,
  statusText,
  turnoverOf,
  YEARS,
} from './fake-evaluate';
import { date, IssueList, NoReports, type VariantProps } from './shared';

const ICONS: Record<Status, [symbol: string, className: string]> = {
  filed: ['✓', 'text-temp-success'],
  overdue: ['!', 'text-temp-danger font-bold'],
  open: ['○', 'text-temp-accent'],
  running: ['…', 'text-temp-ink-muted'],
};

/**
 * Variante C: Zeiträume als Baum links, rechts das Formular mit großen Kennzahlen.
 * @example <VariantC {...props} />
 */
export function VariantC({
  scenario,
  year,
  marked,
  onYearChange,
  onMark,
  onNotify,
}: VariantProps): ReactElement {
  const [selected, setSelected] = useState(`u30-${year}-${year === 2026 ? 3 : 4}`);
  const [openLine, setOpenLine] = useState('');
  const periods = periodsFor(year, scenario, marked);
  const period = periods.find((p) => p.key === selected);
  const ku = scenario === 'at-ku';
  const next = periods.find((p) => p.report === 'u30' && p.status !== 'filed');

  return (
    <Page>
      <h1 className="sr-only">Reports {year}</h1>
      <div className="grid gap-6 md:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Zeiträume" className="flex flex-col gap-4">
          {YEARS.map((y) => (
            <div key={y}>
              <button
                type="button"
                aria-expanded={y === year}
                className="flex min-h-9 items-center gap-1 font-semibold text-lg"
                onClick={() => onYearChange(y)}
              >
                {y === year ? <ChevronDownIcon /> : <ChevronRightIcon />}
                {y}
              </button>
              {y === year && (
                <ul className="border-temp-divider border-l pl-2 max-md:flex max-md:flex-wrap max-md:gap-1">
                  {periods.map((p) => (
                    <li key={p.key}>
                      <button
                        type="button"
                        aria-current={selected === p.key ? 'page' : undefined}
                        className="flex min-h-10 w-full items-center gap-2 rounded-temp-control px-3 text-left hover:bg-temp-band aria-[current=page]:bg-temp-selected aria-[current=page]:text-temp-on-selected"
                        onClick={() => {
                          setSelected(p.key);
                          setOpenLine('');
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className={`inline-flex size-5 items-center justify-center rounded-temp-pill bg-temp-surface ${ICONS[p.status][1]}`}
                        >
                          {ICONS[p.status][0]}
                        </span>
                        {p.filing ? p.label.split(/[ /]20/)[0] : `Schuld Q${p.quarter}`}
                        <span className="sr-only">, {statusText(p)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </nav>

        <div className="flex min-w-0 flex-col gap-4">
          {!period ? (
            <NoReports year={year} onNotify={onNotify} />
          ) : (
            <>
              <dl className="flex flex-wrap gap-x-8 gap-y-1 border-temp-divider border-b pb-3 text-sm">
                <Fact
                  label={ku ? 'Steuerschuld' : 'Zahllast'}
                  value={
                    next ? `${money(next.payableMinor ?? 0)} bis ${date(next.due)}` : 'nichts offen'
                  }
                />
                <Fact label="Gewinn" value={money(profitOf(year, scenario).profit)} />
                <Fact
                  label="KU-Grenze"
                  value={
                    ku
                      ? `${money(turnoverOf(year, scenario))} / ${money(LIMIT_MINOR)}`
                      : 'regelbesteuert'
                  }
                />
                <Fact
                  label="Offene Meldungen"
                  value={String(periods.filter((p) => p.filing && p.status !== 'filed').length)}
                />
              </dl>
              <IssueList issues={issuesFor(year, scenario)} onNotify={onNotify} />

              <FormReport
                period={period}
                scenario={scenario}
                year={year}
                onMark={onMark}
                onNotify={onNotify}
                openLine={openLine}
                onOpenLine={setOpenLine}
              />
            </>
          )}
        </div>
      </div>
    </Page>
  );
}

/** Ein Wert der kompakten Kopfzeile. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="text-temp-ink-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
