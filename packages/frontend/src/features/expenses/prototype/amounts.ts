// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.
// Local amount arithmetic, mimics the future `@dreck/shared/tax-amounts`. All integers in minor units, half-up.

export type AmountMode = 'gross' | 'net';

export type Amounts = {
  netMinor: number;
  taxMinor: number;
  grossMinor: number;
  /** Tax as the rate gives it; differs from `taxMinor` only when the tax is fixed manually. */
  computedTaxMinor: number;
};

/** Tax on a net amount, half-up (`taxFromNet(1000, 2000)` → 200). */
export function taxFromNet(netMinor: number, rateBasisPoints: number): number {
  return Math.floor((2 * netMinor * rateBasisPoints + 10000) / 20000);
}

/** Net part of a gross amount, half-up (`netFromGross(1200, 2000)` → 1000). */
export function netFromGross(grossMinor: number, rateBasisPoints: number): number {
  const divisor = 10000 + rateBasisPoints;
  return Math.floor((2 * grossMinor * 10000 + divisor) / (2 * divisor));
}

/** Share in basis points of an amount, half-up. */
export function applyShare(minor: number, basisPoints: number): number {
  return Math.floor((2 * minor * basisPoints + 10000) / 20000);
}

/**
 * Net, tax and gross from the editable amount (gross or net, see `mode`) and the rate. A manual tax
 * stays cent-exact; the other amount is then derived from it.
 */
export function computeAmounts(
  mode: AmountMode,
  baseMinor: number,
  rateBasisPoints: number,
  manualTaxMinor: number | null,
): Amounts {
  if (mode === 'gross') {
    const computedTaxMinor = baseMinor - netFromGross(baseMinor, rateBasisPoints);
    const taxMinor = manualTaxMinor ?? computedTaxMinor;
    return { grossMinor: baseMinor, taxMinor, netMinor: baseMinor - taxMinor, computedTaxMinor };
  }
  const computedTaxMinor = taxFromNet(baseMinor, rateBasisPoints);
  const taxMinor = manualTaxMinor ?? computedTaxMinor;
  return { netMinor: baseMinor, taxMinor, grossMinor: baseMinor + taxMinor, computedTaxMinor };
}

/**
 * Depreciation (AfA) in the year of first use: linear = basis / life, degressive = basis × rate;
 * half of it when first used after 30 June (Halbjahres-AfA).
 */
export function depreciationFirstYear(
  basisMinor: number,
  startDate: string,
  lifeYears: number,
  method: 'linear' | 'degressiv',
  rateBasisPoints: number,
): number {
  const annual =
    method === 'linear'
      ? Math.round(basisMinor / lifeYears)
      : applyShare(basisMinor, rateBasisPoints);
  const month = Number(startDate.slice(5, 7));
  return month >= 7 ? Math.round(annual / 2) : annual;
}
