// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.

import { useSearchParams } from 'react-router';
import type { Kind, Scenario } from './fake-assess';

export const VARIANTS = [
  { key: 'A', name: 'Ein Panel, schrittweise' },
  { key: 'B', name: 'Beleg zuerst, zwei Spalten' },
  { key: 'C', name: 'Positionen als Belegzeilen' },
] as const;
export type Variant = (typeof VARIANTS)[number]['key'];

export const SCENARIOS: { value: Scenario; label: string }[] = [
  { value: 'none', label: 'Generisch (nur Betrag)' },
  { value: 'at', label: 'AT regelbesteuert' },
  { value: 'at-ku', label: 'AT Kleinunternehmer' },
];

export type PrototypeParams = {
  /** `null` when the prototype is off (no `?variant`, or a production build). */
  variant: Variant | null;
  scenario: Scenario;
  kind: Kind;
  /** Sets or removes search params, replacing the history entry. */
  update: (changes: Record<string, string | null>) => void;
};

/** Prototype switches from the URL: `?variant=A|B|C&scenario=none|at|at-ku&kind=expense|income`. */
export function usePrototypeParams(): PrototypeParams {
  const [params, setParams] = useSearchParams();
  const raw = params.get('variant');
  const variant = import.meta.env.PROD
    ? null
    : (VARIANTS.find((v) => v.key === raw?.toUpperCase())?.key ?? null);
  const scenario = SCENARIOS.find((s) => s.value === params.get('scenario'))?.value ?? 'at';
  const kind: Kind = params.get('kind') === 'income' ? 'income' : 'expense';

  function update(changes: Record<string, string | null>): void {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  }

  return { variant, scenario, kind, update };
}
