// PROTOTYP (wegwerfbar): Variante B, das Wirtschaftsjahr als Zeitleiste.
import { type ReactElement, useState } from 'react';
import { Button } from '@/ui/Button';
import { evaluate, money, periodsFor, rowsFor } from './fake-evaluate';
import { CSV_HINT, date, SourceRows, type VariantProps } from './shared';
import { TimelineFrame } from './TimelineFrame';

/**
 * Variante B: Jahres-Zeitleiste mit Meldungen als Meilensteinen, Report inline darunter.
 * @example <VariantB {...props} />
 */
export function VariantB(props: VariantProps): ReactElement {
  const { scenario, year, marked, onNotify } = props;
  const [selected, setSelected] = useState(`u30-${year}-${year === 2026 ? 3 : 4}`);
  const [openLine, setOpenLine] = useState('');
  const period = periodsFor(year, scenario, marked).find((p) => p.key === selected);

  function handleSelect(key: string): void {
    setSelected(key);
    setOpenLine('');
  }

  return (
    <TimelineFrame {...props} selected={selected} onSelect={handleSelect}>
      {period && (
        <section
          aria-labelledby="report-heading"
          className="rounded-temp-card bg-temp-surface p-4 shadow-temp-card sm:p-6"
        >
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="report-heading" className="font-semibold text-2xl">
              {period.label}
            </h2>
            <span className="text-sm text-temp-ink-muted">
              {!period.filing
                ? 'intern, keine Abgabe'
                : period.filedAt
                  ? `abgegeben am ${date(period.filedAt)}`
                  : `fällig am ${date(period.due)}`}
            </span>
            <Button size="sm" className="sm:ml-auto" onClick={() => onNotify(CSV_HINT)}>
              CSV exportieren
            </Button>
          </div>
          {evaluate(period, scenario).sections.map((section) => (
            <div key={section.title} className="mt-5">
              <h3 className="mb-2 font-semibold">{section.title}</h3>
              <ul className="grid items-start gap-2 md:grid-cols-2">
                {section.lines.map((line) => {
                  const open = openLine === line.code;
                  return (
                    <li
                      key={line.code}
                      className={`rounded-temp-control border border-temp-divider ${open ? 'md:col-span-2' : ''}`}
                    >
                      <button
                        type="button"
                        aria-expanded={open}
                        className="flex w-full items-center gap-3 p-3 text-left hover:bg-temp-band"
                        onClick={() => setOpenLine(open ? '' : line.code)}
                      >
                        <span className="font-semibold">{line.code}</span>
                        <span className="min-w-0 flex-1 text-sm">{line.label}</span>
                        <span className="font-semibold whitespace-nowrap">
                          {money(line.amountMinor ?? 0)}
                        </span>
                      </button>
                      {open && (
                        <div className="border-temp-divider border-t px-3">
                          <SourceRows rows={rowsFor(year, scenario)} sourceIds={line.sourceIds} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      )}
    </TimelineFrame>
  );
}
