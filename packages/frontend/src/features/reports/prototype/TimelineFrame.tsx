// PROTOTYP (wegwerfbar): Kopf, Randwerte und Jahres-Zeitleiste (Varianten B und D).
import type { ReactElement, ReactNode } from 'react';
import { Button } from '@/ui/Button';
import { ArrowLeftIcon, ArrowRightIcon } from '@/ui/icons';
import { Page, PageTitle } from '@/ui/Page';
import {
  issuesFor,
  LIMIT_MINOR,
  money,
  periodsFor,
  profitOf,
  turnoverOf,
  YEARS,
} from './fake-evaluate';
import { date, IssueList, NoReports, StatusPill, type VariantProps } from './shared';

const MONTHS = ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const DOT = {
  filed: 'border-temp-success bg-temp-success',
  overdue: 'border-temp-danger bg-temp-danger',
  open: 'border-temp-accent bg-temp-surface',
  running: 'border-temp-border bg-temp-surface',
};

type TimelineFrameProps = Omit<VariantProps, 'onMark'> & {
  /** Key des gewählten Zeitraums. */
  selected: string;
  /** Wählt einen Zeitraum in der Zeitleiste. */
  onSelect: (key: string) => void;
  /** Der gewählte Report, unter den Issues. */
  children: ReactNode;
};

/**
 * Wirtschaftsjahr als Zeitleiste mit Meldungen als Meilensteinen.
 * @example <TimelineFrame {...props} selected={key} onSelect={setKey}>{report}</TimelineFrame>
 */
export function TimelineFrame({
  scenario,
  year,
  marked,
  onYearChange,
  onNotify,
  selected,
  onSelect,
  children,
}: TimelineFrameProps): ReactElement {
  const periods = periodsFor(year, scenario, marked);
  const quarters = periods.filter((p) => p.report === 'u30');
  const annual = periods.filter((p) => p.report !== 'u30');
  const max = Math.max(1, ...quarters.map((p) => Math.abs(p.payableMinor ?? 0)));
  const ku = scenario === 'at-ku';
  const turnover = turnoverOf(year, scenario);
  const next = quarters.find((p) => p.status !== 'filed');

  return (
    <Page>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle>Wirtschaftsjahr {year}</PageTitle>
        <div className="flex gap-1">
          <Button
            size="icon"
            aria-label="Vorheriges Jahr"
            disabled={year === YEARS.at(-1)}
            onClick={() => onYearChange(year - 1)}
          >
            <ArrowLeftIcon />
          </Button>
          <Button
            size="icon"
            aria-label="Nächstes Jahr"
            disabled={year === YEARS[0]}
            onClick={() => onYearChange(year + 1)}
          >
            <ArrowRightIcon />
          </Button>
        </div>
      </div>
      {scenario === 'none' ? (
        <NoReports year={year} onNotify={onNotify} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <aside aria-label="Stand des Jahres" className="flex flex-col gap-5">
            <Figure
              label={ku ? 'Nächste Steuerschuld' : 'Nächste UVA'}
              value={next ? money(next.payableMinor ?? 0) : '–'}
              hint={next ? `Q${next.quarter} · fällig ${date(next.due)}` : 'alle Quartale erledigt'}
            />
            <Figure
              label={year === 2026 ? 'Gewinn bisher' : 'Gewinn'}
              value={money(profitOf(year, scenario).profit)}
              hint="Einnahmen − Ausgaben laut E1a"
            />
            {ku ? (
              <div>
                <Figure
                  label="Kleinunternehmergrenze"
                  value={money(turnover)}
                  hint={`von ${money(LIMIT_MINOR)}`}
                />
                <progress
                  className="h-3 w-full appearance-none [&::-moz-progress-bar]:bg-temp-warning [&::-webkit-progress-bar]:bg-temp-band [&::-webkit-progress-value]:bg-temp-warning"
                  max={LIMIT_MINOR}
                  value={turnover}
                  aria-label="Stand Kleinunternehmergrenze"
                />
              </div>
            ) : (
              <p className="text-sm text-temp-ink-muted">
                Regelbesteuert, keine Kleinunternehmergrenze.
              </p>
            )}
          </aside>

          <div className="flex min-w-0 flex-col gap-6">
            <section aria-label="Zeitleiste" className="relative overflow-x-auto pb-2">
              <div className="grid min-w-2xl grid-cols-[repeat(4,minmax(0,1fr))_9rem] gap-x-1">
                {quarters.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={selected === p.key}
                    className="flex flex-col items-stretch gap-2 rounded-temp-control border border-transparent p-2 hover:bg-temp-band aria-pressed:border-temp-accent aria-pressed:bg-temp-accent-soft"
                    onClick={() => onSelect(p.key)}
                  >
                    <span className="flex h-28 flex-col items-center justify-end gap-1">
                      <span className="font-semibold">{money(p.payableMinor ?? 0)}</span>
                      <span
                        aria-hidden="true"
                        className={`w-10 rounded-t-temp-option ${(p.payableMinor ?? 0) < 0 ? 'bg-temp-success' : 'bg-temp-chart'} h-(--bar)`}
                        style={
                          {
                            '--bar': `${(Math.abs(p.payableMinor ?? 0) / max) * 4.5}rem`,
                          } as React.CSSProperties
                        }
                      />
                    </span>
                    <span className="flex justify-around border-temp-ink border-t-2 pt-1 text-temp-ink-muted text-xs">
                      {MONTHS.slice(((p.quarter ?? 1) - 1) * 3, (p.quarter ?? 1) * 3).map((m) => (
                        <span key={m}>{m}</span>
                      ))}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`mx-auto size-4 rounded-temp-pill border-2 ${DOT[p.status]}`}
                    />
                    <span className="font-medium">
                      {ku ? `Q${p.quarter}` : `U30 Q${p.quarter}`}
                    </span>
                    <span>
                      <StatusPill period={p} />
                    </span>
                    <span className="text-temp-ink-muted text-xs">bis {date(p.due)}</span>
                  </button>
                ))}
                <div className="flex flex-col justify-end gap-2 border-temp-ink border-l-2 pl-3">
                  <p className="text-sm text-temp-ink-muted">Jahresende</p>
                  {annual.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      aria-pressed={selected === p.key}
                      className="flex flex-col items-start gap-1 rounded-temp-control border border-temp-divider bg-temp-surface p-2 aria-pressed:border-temp-accent aria-pressed:bg-temp-accent-soft"
                      onClick={() => onSelect(p.key)}
                    >
                      <span className="font-medium">{p.report === 'u1' ? 'U1' : 'E1a'}</span>
                      <StatusPill period={p} />
                      <span className="text-temp-ink-muted text-xs">bis {date(p.due)}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <IssueList issues={issuesFor(year, scenario)} onNotify={onNotify} />

            {children}
          </div>
        </div>
      )}
    </Page>
  );
}

/** Eine Zahl am Rand der Zeitleiste. */
function Figure({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="border-temp-accent border-l-4 pl-3">
      <p className="text-sm">{label}</p>
      <p className="font-medium text-3xl text-temp-primary">{value}</p>
      <p className="text-sm text-temp-ink-muted">{hint}</p>
    </div>
  );
}
