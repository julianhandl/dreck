// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.

import { type ReactElement, useEffect } from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from '@/ui/icons';
import type { Kind, Scenario } from './fake-assess';
import { type PrototypeParams, SCENARIOS, VARIANTS, type Variant } from './usePrototypeParams';

type PrototypeSwitcherProps = {
  /** Params from `usePrototypeParams`; current variant must be set. */
  params: PrototypeParams & { variant: Variant };
};

/**
 * Floating dark bar bottom-centre: ← variant →, scenario select, Ausgabe/Einnahme toggle.
 * ←/→ keys cycle unless an input is focused. Hidden in production builds.
 * @example <PrototypeSwitcher params={params} />
 */
export function PrototypeSwitcher({ params }: PrototypeSwitcherProps): ReactElement | null {
  const index = VARIANTS.findIndex((v) => v.key === params.variant);
  const current = VARIANTS[index];
  const step = (delta: number): void => {
    const next = VARIANTS[(index + delta + VARIANTS.length) % VARIANTS.length];
    if (next) params.update({ variant: next.key });
  };
  useArrowKeys(step);

  if (import.meta.env.PROD) return null;
  const control =
    'inline-flex min-h-9 items-center justify-center rounded-temp-pill px-3 hover:bg-temp-ink-muted';
  return (
    <aside
      aria-label="Prototyp-Umschalter"
      className="fixed bottom-4 left-1/2 z-30 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-2 rounded-temp-pill bg-temp-ink px-3 py-2 text-temp-surface text-sm shadow-temp-float"
    >
      <button
        type="button"
        className={control}
        aria-label="Vorherige Variante"
        onClick={() => step(-1)}
      >
        <ArrowLeftIcon aria-hidden="true" />
      </button>
      <span aria-live="polite" className="min-w-52 text-center font-semibold">
        {current?.key} ({current?.name})
      </span>
      <button
        type="button"
        className={control}
        aria-label="Nächste Variante"
        onClick={() => step(1)}
      >
        <ArrowRightIcon aria-hidden="true" />
      </button>
      <label className="flex items-center gap-2 border-temp-ink-muted border-l pl-3">
        Szenario
        <select
          className="min-h-9 rounded-temp-control bg-temp-surface px-2 text-temp-ink"
          value={params.scenario}
          onChange={(event) => params.update({ scenario: event.target.value as Scenario })}
        >
          {SCENARIOS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="flex items-center gap-1 border-temp-ink-muted border-l pl-3">
        <legend className="sr-only">Art</legend>
        {(['expense', 'income'] as Kind[]).map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={params.kind === kind}
            className={`${control} ${params.kind === kind ? 'bg-temp-surface text-temp-ink hover:bg-temp-surface' : ''}`}
            onClick={() => params.update({ kind })}
          >
            {kind === 'expense' ? 'Ausgabe' : 'Einnahme'}
          </button>
        ))}
      </fieldset>
    </aside>
  );
}

/** ←/→ on the page cycle the variant, except while typing in a field. */
function useArrowKeys(step: (delta: number) => void): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, [contenteditable], [role="listbox"], [role="combobox"]',
        )
      )
        return;
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step]);
}
