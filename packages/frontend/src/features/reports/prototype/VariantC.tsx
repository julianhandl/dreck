// PROTOTYP (wegwerfbar): Variante C, spiegelt das FinanzOnline-Formular zum Abtippen.
import { type ReactElement, useState } from 'react';
import { formatAmountInput } from '@/format/money';
import { Button } from '@/ui/Button';
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from '@/ui/icons';
import { Page } from '@/ui/Page';
import {
  evaluate,
  issuesFor,
  LIMIT_MINOR,
  money,
  periodsFor,
  profitOf,
  rowsFor,
  type Status,
  statusText,
  turnoverOf,
  YEARS,
} from './fake-evaluate';
import { CSV_HINT, date, IssueList, NoReports, SourceRows, type VariantProps } from './shared';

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

  async function handleCopy(amountMinor: number): Promise<void> {
    const text = formatAmountInput(amountMinor, 'EUR', 'de');
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${text} kopiert`);
    } catch {
      onNotify('Kopieren nicht möglich, bitte Betrag markieren');
    }
  }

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

              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <h2 className="font-semibold text-2xl">{period.label}</h2>
                  <p className="text-sm text-temp-ink-muted">
                    {!period.filing
                      ? `Interne Voranmeldung, keine Abgabe. Zahlung bis ${date(period.due)}.`
                      : period.filedAt
                        ? `Abgegeben am ${date(period.filedAt)}`
                        : `${statusText(period)} · fällig am ${date(period.due)}`}
                  </p>
                </div>
                <Button size="sm" className="sm:ml-auto" onClick={() => onNotify(CSV_HINT)}>
                  CSV exportieren
                </Button>
                {period.filing && !period.filedAt && (
                  <Button size="sm" variant="primary" onClick={() => onMark(period.key)}>
                    <CheckIcon />
                    Als abgegeben markieren
                  </Button>
                )}
              </div>

              {evaluate(period, scenario).sections.map((section) => (
                <section key={section.title}>
                  <h3 className="bg-temp-band px-3 py-2 font-semibold">{section.title}</h3>
                  <ul>
                    {section.lines.map((line) => {
                      const open = openLine === line.code;
                      return (
                        <li key={line.code} className="border-temp-divider border-b">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-3">
                            <span className="w-16 font-bold text-2xl">{line.code}</span>
                            <button
                              type="button"
                              aria-expanded={open}
                              className="flex min-h-9 min-w-0 flex-1 basis-40 items-center gap-2 text-left text-sm"
                              onClick={() => setOpenLine(open ? '' : line.code)}
                            >
                              {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
                              <span>
                                {line.label}
                                <span className="block text-temp-ink-muted">
                                  {line.sourceIds.length}{' '}
                                  {line.sourceIds.length === 1 ? 'Buchung' : 'Buchungen'}
                                  {line.value && ` · ${line.value}`}
                                </span>
                              </span>
                            </button>
                            <span className="ml-auto font-medium text-2xl whitespace-nowrap">
                              {formatAmountInput(line.amountMinor ?? 0, 'EUR', 'de')}
                            </span>
                            <Button
                              size="sm"
                              aria-label={`Betrag KZ ${line.code} kopieren`}
                              onClick={() => handleCopy(line.amountMinor ?? 0)}
                            >
                              Kopieren
                            </Button>
                          </div>
                          {open && (
                            <div className="bg-temp-band px-3 sm:pl-23">
                              <SourceRows
                                rows={rowsFor(year, scenario)}
                                sourceIds={line.sourceIds}
                              />
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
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
