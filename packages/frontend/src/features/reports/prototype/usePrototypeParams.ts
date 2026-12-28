// PROTOTYP (wegwerfbar): Schalter aus der URL.
import { useSearchParams } from 'react-router';
import type { Scenario } from './fake-evaluate';

export const VARIANTS = [
  { key: 'A', name: 'Kacheln + Tabs' },
  { key: 'B', name: 'Jahres-Zeitleiste' },
  { key: 'C', name: 'Formular-Spiegel' },
  { key: 'D', name: 'Zeitleiste + Kennzahl-Liste' },
] as const;
export type Variant = (typeof VARIANTS)[number]['key'];

export const SCENARIOS: { value: Scenario; label: string }[] = [
  { value: 'at', label: 'AT regelbesteuert' },
  { value: 'at-ku', label: 'AT Kleinunternehmer' },
  { value: 'none', label: 'Ohne Steuerauswertung' },
];

export type PrototypeParams = {
  /** `null`: Prototyp aus (kein `?variant` oder Production-Build). */
  variant: Variant | null;
  scenario: Scenario;
  year: number;
  /** Setzt Suchparameter, ersetzt den History-Eintrag. */
  update: (changes: Record<string, string>) => void;
};

/** `?variant=A|B|C|D&scenario=at|at-ku|none&year=2025|2026` */
export function usePrototypeParams(): PrototypeParams {
  const [params, setParams] = useSearchParams();
  const raw = params.get('variant')?.toUpperCase();
  const variant = import.meta.env.PROD ? null : (VARIANTS.find((v) => v.key === raw)?.key ?? null);
  const scenario = SCENARIOS.find((s) => s.value === params.get('scenario'))?.value ?? 'at';
  const year = params.get('year') === '2025' ? 2025 : 2026;

  function update(changes: Record<string, string>): void {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) next.set(key, value);
    setParams(next, { replace: true });
  }

  return { variant, scenario, year, update };
}
