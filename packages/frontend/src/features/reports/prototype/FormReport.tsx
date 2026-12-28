// PROTOTYP (wegwerfbar): Report-Kopf und Kennzahl-Liste zum Abtippen (Varianten C und D).
import type { ReactElement } from 'react';
import { formatAmountInput } from '@/format/money';
import { Button } from '@/ui/Button';
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from '@/ui/icons';
import { evaluate, type Period, rowsFor, statusText } from './fake-evaluate';
import { CSV_HINT, date, SourceRows, type VariantProps } from './shared';

type FormReportProps = Pick<VariantProps, 'scenario' | 'year' | 'onMark' | 'onNotify'> & {
  /** Gewählter Zeitraum. */
  period: Period;
  /** Kennzahl mit offenem Drill-down, leer: keine. */
  openLine: string;
  /** Öffnet oder schließt einen Drill-down. */
  onOpenLine: (code: string) => void;
};

/**
 * Report-Kopf mit Aktionen, darunter die Kennzahlen als Liste; rendert ohne eigenen Container.
 * @example <FormReport {...props} period={period} openLine={open} onOpenLine={setOpen} />
 */
export function FormReport({
  period,
  scenario,
  year,
  onMark,
  onNotify,
  openLine,
  onOpenLine,
}: FormReportProps): ReactElement {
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
    <>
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
                      onClick={() => onOpenLine(open ? '' : line.code)}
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
                      <SourceRows rows={rowsFor(year, scenario)} sourceIds={line.sourceIds} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
