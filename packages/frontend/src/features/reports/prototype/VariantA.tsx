// PROTOTYP Ticket 13: drei Varianten der E/A-Reports auf /reports, wählbar per ?variant=.
import { Dialog } from '@base-ui/react/dialog';
import { Tabs } from '@base-ui/react/tabs';
import { type ReactElement, useState } from 'react';
import { Button } from '@/ui/Button';
import { ArrowLeftIcon, ArrowRightIcon, XIcon } from '@/ui/icons';
import { Page, PageTitle } from '@/ui/Page';
import { Select } from '@/ui/Select';
import { StatCard } from '@/ui/StatCard';
import {
  evaluate,
  issuesFor,
  LIMIT_MINOR,
  type Line,
  money,
  periodsFor,
  profitOf,
  type Quarter,
  type ReportCode,
  rowsFor,
  statusText,
  turnoverOf,
  YEARS,
} from './fake-evaluate';
import {
  CSV_HINT,
  date,
  IssueList,
  NoReports,
  SourceRows,
  StatusPill,
  type VariantProps,
} from './shared';

const TABS: { value: ReportCode; label: string }[] = [
  { value: 'e1a', label: 'E1a' },
  { value: 'u30', label: 'U30' },
  { value: 'u1', label: 'U1' },
];

/**
 * Variante A: Kennzahl-Kacheln oben, Reports in Tabs, Drill-down in einer Seitenleiste.
 * @example <VariantA {...props} />
 */
export function VariantA({
  scenario,
  year,
  marked,
  onYearChange,
  onNotify,
}: VariantProps): ReactElement {
  const [tab, setTab] = useState<ReportCode>('u30');
  const [quarter, setQuarter] = useState<Quarter>(year === 2026 ? 3 : 4);
  const [drill, setDrill] = useState<Line | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const periods = periodsFor(year, scenario, marked);
  const ku = scenario === 'at-ku';
  const period = periods.find((p) => p.report === tab && (tab !== 'u30' || p.quarter === quarter));
  const result = period && evaluate(period, scenario);
  const unpaid = periods.filter((p) => p.report === 'u30' && p.status !== 'filed');
  const pending = periods.filter((p) => p.filing && p.status !== 'filed');
  const { income, expense, profit } = profitOf(year, scenario);
  const turnover = turnoverOf(year, scenario);

  function handleShift(step: number): void {
    const next = quarter + step;
    if (next >= 1 && next <= 4) setQuarter(next as Quarter);
    else {
      const nextYear = year + (next < 1 ? -1 : 1);
      if (YEARS.some((y) => y === nextYear)) onYearChange(nextYear);
    }
  }

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle>Reports</PageTitle>
        <Select
          label="Wirtschaftsjahr"
          hideLabel
          value={String(year)}
          options={YEARS.map((y) => ({ value: String(y), label: `Wirtschaftsjahr ${y}` }))}
          onValueChange={(v) => onYearChange(Number(v))}
        />
      </div>
      {scenario === 'none' ? (
        <NoReports year={year} onNotify={onNotify} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title={ku ? 'Offene Steuerschuld' : 'Offene USt-Zahllast'}
              value={money(unpaid.reduce((t, p) => t + (p.payableMinor ?? 0), 0))}
              rows={unpaid.map((p) => [
                `Q${p.quarter} bis ${date(p.due)}`,
                money(p.payableMinor ?? 0),
              ])}
            />
            <StatCard
              title={year === 2026 ? 'Gewinn bisher' : 'Gewinn'}
              value={money(profit)}
              tone="success"
              rows={[
                ['Einnahmen', money(income)],
                ['Ausgaben', money(expense)],
              ]}
            />
            <StatCard
              title="Kleinunternehmergrenze"
              value={ku ? `${Math.round((turnover / LIMIT_MINOR) * 100)} %` : '–'}
              rows={
                ku
                  ? [
                      ['Umsatz', money(turnover)],
                      ['noch frei', money(LIMIT_MINOR - turnover)],
                    ]
                  : [['Status', 'regelbesteuert']]
              }
            />
            <StatCard
              title="Offene Meldungen"
              value={String(pending.length)}
              rows={pending.map((p) => [p.label, statusText(p)])}
            />
          </div>
          <IssueList issues={issuesFor(year, scenario)} onNotify={onNotify} />

          <Tabs.Root value={tab} onValueChange={(v) => setTab(v as ReportCode)}>
            <Tabs.List className="flex gap-1 border-temp-divider border-b">
              {TABS.map((t) => (
                <Tabs.Tab
                  key={t.value}
                  value={t.value}
                  className="min-h-11 border-transparent border-b-2 px-5 font-medium data-active:border-temp-accent data-active:text-temp-accent"
                >
                  {t.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            {period && result && (
              <Tabs.Panel value={tab} className="flex flex-col gap-4 pt-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="icon"
                    aria-label="Vorheriger Zeitraum"
                    onClick={() => (tab === 'u30' ? handleShift(-1) : onYearChange(2025))}
                  >
                    <ArrowLeftIcon />
                  </Button>
                  <Button
                    size="icon"
                    aria-label="Nächster Zeitraum"
                    onClick={() => (tab === 'u30' ? handleShift(1) : onYearChange(2026))}
                  >
                    <ArrowRightIcon />
                  </Button>
                  <h2 aria-live="polite" className="font-semibold text-2xl">
                    {period.label}
                  </h2>
                  {period.filing ? (
                    <>
                      <StatusPill period={period} />
                      <span className="text-sm text-temp-ink-muted">
                        {period.filedAt
                          ? `abgegeben am ${date(period.filedAt)}`
                          : `fällig am ${date(period.due)}`}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm text-temp-ink-muted">
                      intern, keine Abgabe · Zahlung bis {date(period.due)}
                    </span>
                  )}
                  <Button className="sm:ml-auto" onClick={() => onNotify(CSV_HINT)}>
                    CSV exportieren
                  </Button>
                </div>
                <table className="w-full border-collapse">
                  <thead className="bg-temp-band text-left text-temp-ink-muted">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-normal">
                        KZ
                      </th>
                      <th scope="col" className="px-3 py-2 font-normal">
                        Kennzahl
                      </th>
                      <th scope="col" className="px-3 py-2 text-right font-normal">
                        Betrag
                      </th>
                    </tr>
                  </thead>
                  {result.sections.map((section) => (
                    <tbody key={section.title}>
                      <tr>
                        <th
                          colSpan={3}
                          scope="rowgroup"
                          className="px-3 pt-4 pb-1 text-left font-semibold"
                        >
                          {section.title}
                        </th>
                      </tr>
                      {section.lines.map((line) => (
                        <tr
                          key={line.code}
                          className="relative border-temp-divider border-b hover:bg-temp-band"
                        >
                          <td className="px-3 py-3 font-semibold">{line.code}</td>
                          <td className="px-3 py-3">
                            {/* Button über die ganze Zeile gezogen */}
                            <button
                              type="button"
                              className="text-left after:absolute after:inset-0"
                              onClick={() => {
                                setDrill(line);
                                setDrawerOpen(true);
                              }}
                            >
                              {line.label}
                            </button>
                            {line.value && (
                              <span className="block text-sm text-temp-ink-muted">
                                {line.value}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            {money(line.amountMinor ?? 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  ))}
                </table>
              </Tabs.Panel>
            )}
          </Tabs.Root>
        </>
      )}

      <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-10 bg-temp-backdrop" />
          <Dialog.Popup className="fixed inset-y-0 right-0 z-10 flex w-full max-w-lg flex-col gap-4 overflow-y-auto bg-temp-surface p-6 pb-32 text-temp-ink shadow-temp-float">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="font-semibold text-xl">
                  KZ {drill?.code} · {money(drill?.amountMinor ?? 0)}
                </Dialog.Title>
                <Dialog.Description className="text-temp-ink-muted">
                  {drill?.label} · {period?.label}
                </Dialog.Description>
              </div>
              <Dialog.Close
                render={<Button size="icon" variant="ghost" aria-label="Seitenleiste schließen" />}
              >
                <XIcon />
              </Dialog.Close>
            </div>
            <SourceRows rows={rowsFor(year, scenario)} sourceIds={drill?.sourceIds ?? []} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </Page>
  );
}
