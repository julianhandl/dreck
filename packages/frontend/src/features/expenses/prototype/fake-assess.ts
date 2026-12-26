// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.
// Fake of `TaxService.assess` (ticket 06): pure, no I/O. Rules are invented for the demo, not tax law.

import { applyShare, computeAmounts } from './amounts';

export type Scenario = 'none' | 'at' | 'at-ku';
export type Kind = 'expense' | 'income';

export type Option = { value: string; label: string; hint?: string };
export type FieldState = {
  state: 'hidden' | 'optional' | 'required';
  suggestion?: unknown;
  options?: Option[];
};
export type Fix = { field: string; value: unknown };
export type Issue = {
  code: string;
  severity: 'error' | 'warning';
  field?: string;
  message: string;
  resolution: string;
  fix?: Fix[];
};
export type Assessment = { fields: Record<string, FieldState>; issues: Issue[] };

/** What the form sends; amounts already computed locally. */
export type Draft = {
  kind: Kind;
  category: string;
  taxType: string;
  paymentDate: string;
  serviceDate: string;
  projectId: number | null;
  billable: boolean;
  description: string;
  /** Entered amount, gross or net per `amountMode`; the service applies its own rate. */
  amountMinor: number | null;
  amountMode: 'gross' | 'net';
  /** Tax fixed by the user, `null` = computed from the rate. */
  taxMinor: number | null;
  businessShareBasisPoints: number | null;
  deductibleBasisPoints: number | null;
  isAsset: boolean;
  assetName: string;
  assetStartDate: string;
  assetLifeYears: number | null;
  assetMethod: string;
  assetRateBasisPoints: number | null;
  receiptFiles: string[];
};

/** `live` = structural change while typing, `save` = also complain about missing required values. */
export type AssessMode = 'live' | 'save';

type CategoryRule = Option & {
  deductible?: number;
  recurring?: boolean;
  /** Allowed Steuerarten, the first one is the suggestion; all if missing. */
  taxTypes?: string[];
  shareRequired?: boolean;
};

const WITH_REVERSE_CHARGE = ['standard20', 'reverseCharge', 'exempt'];
const REDUCED_FIRST = ['reduced10', 'standard20', 'exempt'];
const NOT_TAXABLE = ['notTaxable'];

const EXPENSE_CATEGORIES: CategoryRule[] = [
  {
    value: 'office',
    label: 'Büromaterial',
    hint: 'Papier, Toner, Kleinkram',
    taxTypes: ['standard20', 'reduced10', 'reverseCharge', 'exempt'],
  },
  {
    value: 'software',
    label: 'Software/Abos',
    hint: 'Regelmäßig wiederkehrend: zählt bei Zahlung bis 15. Jänner zum Vorjahr',
    recurring: true,
    taxTypes: WITH_REVERSE_CHARGE,
  },
  {
    value: 'meals',
    label: 'Bewirtung',
    hint: 'Geschäftsessen mit Kund:innen, nur zu 50 % abzugsfähig',
    deductible: 5000,
    taxTypes: REDUCED_FIRST,
  },
  {
    value: 'phone',
    label: 'Telefon/Internet',
    hint: 'Privat genutzt? Anteil anpassen',
    shareRequired: true,
    taxTypes: WITH_REVERSE_CHARGE,
  },
  {
    value: 'gwg',
    label: 'GWG ≤ 1.000 €',
    hint: 'Geringwertiges Wirtschaftsgut, sofort absetzbar',
    taxTypes: WITH_REVERSE_CHARGE,
  },
  {
    value: 'asset',
    label: 'Anlagegut (AfA)',
    hint: 'Über 1.000 € und länger als ein Jahr genutzt, wird abgeschrieben',
    taxTypes: WITH_REVERSE_CHARGE,
  },
  {
    value: 'travel',
    label: 'Reisekosten',
    hint: 'Fahrt, Nächtigung, Diäten',
    taxTypes: REDUCED_FIRST,
  },
  {
    value: 'svs',
    label: 'SVS-Beiträge',
    hint: 'Sozialversicherung, nicht steuerbar',
    taxTypes: NOT_TAXABLE,
  },
  {
    value: 'vatPayment',
    label: 'USt-Zahlung Finanzamt',
    hint: 'Zahllast laut UVA, nicht steuerbar',
    taxTypes: NOT_TAXABLE,
  },
];

const INCOME_CATEGORIES: CategoryRule[] = [
  { value: 'revenue', label: 'Erlöse', hint: 'Bezahlte Rechnung, Honorar' },
  { value: 'otherIncome', label: 'Sonstige Einnahmen', hint: 'z. B. Verkauf eines Anlageguts' },
  {
    value: 'vatRefund',
    label: 'USt-Gutschrift',
    hint: 'Gutschrift des Finanzamts, nicht steuerbar',
    taxTypes: NOT_TAXABLE,
  },
];

const TAX_TYPES: (Option & { rate: number })[] = [
  { value: 'standard20', label: 'Steuerpflichtig 20 %', hint: 'Normalsteuersatz', rate: 2000 },
  {
    value: 'reduced13',
    label: 'Steuerpflichtig 13 %',
    hint: 'z. B. Kunst, Kultur',
    rate: 1300,
  },
  {
    value: 'reduced10',
    label: 'Steuerpflichtig 10 %',
    hint: 'z. B. Lebensmittel, Bücher, Nächtigung, Bahn',
    rate: 1000,
  },
  {
    value: 'reverseCharge',
    label: 'Reverse Charge',
    hint: 'Ausländischer Unternehmer, Steuer schuldest du; Beleg ohne USt',
    rate: 0,
  },
  {
    value: 'notTaxable',
    label: 'Nicht steuerbar',
    hint: 'z. B. Gebühren, SVS, Versicherung',
    rate: 0,
  },
  { value: 'exempt', label: 'Steuerfrei', hint: 'z. B. Bankspesen, Porto', rate: 0 },
];

/** An expense without Vorsteuer is not "steuerfrei" for the buyer. */
const EXEMPT_EXPENSE = {
  label: 'Ohne Vorsteuer',
  hint: 'z. B. Lieferant ist Kleinunternehmer, ausländische USt, Bankspesen',
};

const OPTIONAL: FieldState = { state: 'optional' };
const HIDDEN: FieldState = { state: 'hidden' };
const REQUIRED: FieldState = { state: 'required' };

/** Fake `assess` for an Expense or Income draft in a scenario; see the rules in the brief. */
export function fakeAssess(draft: Draft, scenario: Scenario, mode: AssessMode): Assessment {
  const fields: Record<string, FieldState> = {};
  const issues: Issue[] = [];
  const expense = draft.kind === 'expense';
  const taxed = scenario === 'at';

  fields.paymentDate = REQUIRED;
  fields.grossMinor = REQUIRED;
  fields.description = expense ? REQUIRED : OPTIONAL;
  fields.projectId = expense ? OPTIONAL : HIDDEN;
  fields.billable = expense ? OPTIONAL : HIDDEN;
  fields.receipt = OPTIONAL;

  if (mode === 'save' && (draft.amountMinor === null || draft.amountMinor <= 0)) {
    issues.push({
      code: 'amount_required',
      severity: 'error',
      field: 'grossMinor',
      message: 'Betrag fehlt oder ist ungültig.',
      resolution: 'Betrag größer als 0 eingeben, z. B. 12,50.',
    });
  }
  if (mode === 'save' && expense && draft.description.trim() === '') {
    issues.push({
      code: 'description_required',
      severity: 'error',
      field: 'description',
      message: 'Beschreibung fehlt.',
      resolution: 'Kurz beschreiben, wofür die Ausgabe war, z. B. „Toner Drucker“.',
    });
  }
  if (draft.billable && draft.projectId === null && expense) {
    issues.push({
      code: 'billable_without_project',
      severity: 'error',
      field: 'billable',
      message: 'Billable geht nur mit Project.',
      resolution: 'Project wählen oder „Billable“ abwählen.',
      fix: [{ field: 'billable', value: false }],
    });
  }
  if (draft.receiptFiles.some((name) => name.toLowerCase().includes('dup'))) {
    issues.push({
      code: 'receipt_duplicate',
      severity: 'warning',
      field: 'receipt',
      message: 'Diese Datei gibt es schon als Beleg 26-11-004.',
      resolution: 'Prüfen, ob die Ausgabe schon erfasst ist; sonst ignorieren.',
    });
  }

  // Generic service: amount only
  if (scenario === 'none') {
    for (const name of [
      'category',
      'taxType',
      'taxMinor',
      'netMinor',
      'serviceDate',
      'businessShare',
      'deductible',
      'isAsset',
    ]) {
      fields[name] = HIDDEN;
    }
    fields.rate = { state: 'hidden', suggestion: 0 };
    fields.businessShare = { state: 'hidden', suggestion: 10000 };
    fields.deductible = { state: 'hidden', suggestion: 10000 };
    return { fields, issues };
  }

  const categories = expense ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const category = categories.find((c) => c.value === draft.category);
  fields.category = {
    state: 'required',
    options: categories.map(({ value, label, hint }) => ({ value, label, hint })),
  };
  if (draft.category !== '' && !category) {
    issues.push({
      code: 'category_wrong_kind',
      severity: 'error',
      field: 'category',
      message: 'Diese Kategorie passt nicht zu einer Einnahme bzw. Ausgabe.',
      resolution: 'Eine Kategorie aus der Liste wählen.',
      fix: [{ field: 'category', value: categories[0]?.value }],
    });
  }
  if (mode === 'save' && draft.category === '') {
    issues.push({
      code: 'category_required',
      severity: 'error',
      field: 'category',
      message: 'Kategorie fehlt.',
      resolution: 'Kategorie wählen; sie bestimmt die Kennzahl in der E1a.',
    });
  }

  // Tax type and rate
  const allTaxTypes = TAX_TYPES.map((t) =>
    expense && t.value === 'exempt' ? { ...t, ...EXEMPT_EXPENSE } : t,
  );
  const allowed = category?.taxTypes ?? allTaxTypes.map((t) => t.value);
  const taxTypes = allowed.flatMap((value) => allTaxTypes.filter((t) => t.value === value));
  const suggested = allowed[0] ?? 'standard20';
  const taxType = allTaxTypes.find((t) => t.value === draft.taxType);
  const rate = taxed ? (taxType?.rate ?? 2000) : 0;
  if (taxed) {
    fields.taxType = {
      state: 'required',
      suggestion: suggested,
      options: taxTypes.map(({ value, label, hint }) => ({ value, label, hint })),
    };
    fields.rate = { state: 'hidden', suggestion: rate };
    fields.taxMinor = rate === 0 ? { state: 'optional', suggestion: 0 } : OPTIONAL;
    fields.netMinor = OPTIONAL;
  } else {
    // Kleinunternehmer: no Vorsteuer, gross only
    fields.taxType = { state: 'hidden', suggestion: expense ? 'noInputTax' : 'smallBusiness' };
    fields.rate = { state: 'hidden', suggestion: 0 };
    fields.taxMinor = HIDDEN;
    fields.netMinor = HIDDEN;
  }
  if (taxed && !allowed.includes(draft.taxType)) {
    issues.push({
      code: 'tax_type_not_allowed',
      severity: 'error',
      field: 'taxType',
      message: `„${taxType?.label ?? draft.taxType}“ ist bei ${category?.label ?? 'dieser Buchung'} nicht möglich.`,
      resolution: 'Eine Steuerart aus der Liste wählen.',
      fix: [{ field: 'taxType', value: suggested }],
    });
  }

  const amounts = computeAmounts(
    taxed ? draft.amountMode : 'gross',
    draft.amountMinor ?? 0,
    rate,
    taxed ? draft.taxMinor : null,
  );
  const gross = amounts.grossMinor;
  const tax = amounts.taxMinor;
  const computedTax = amounts.computedTaxMinor;
  if (taxed && draft.taxType === 'reverseCharge' && tax > 0) {
    issues.push({
      code: 'reverse_charge_tax',
      severity: 'error',
      field: 'taxMinor',
      message: 'Bei Reverse Charge steht keine USt auf dem Beleg.',
      resolution: 'Steuerbetrag auf 0 setzen; die USt meldest du selbst in der UVA.',
      fix: [{ field: 'taxMinor', value: 0 }],
    });
  } else if (taxed && draft.taxMinor !== null && Math.abs(draft.taxMinor - computedTax) > 1) {
    issues.push({
      code: 'tax_mismatch',
      severity: 'warning',
      field: 'taxMinor',
      message: `Steuerbetrag passt nicht zum Satz (erwartet ${formatCents(computedTax)}).`,
      resolution: 'Wenn der Beleg so lautet, so lassen; sonst Steuerbetrag zurücksetzen.',
      fix: [{ field: 'taxMinor', value: computedTax }],
    });
  }

  // Service date: Reverse Charge, or recurring payment in the first 15 days of January
  const day = draft.paymentDate.slice(5);
  const earlyJanuary = day >= '01-01' && day <= '01-15';
  const serviceDateNeeded =
    (taxed && draft.taxType === 'reverseCharge') || (category?.recurring === true && earlyJanuary);
  fields.serviceDate = serviceDateNeeded ? REQUIRED : OPTIONAL;
  if (serviceDateNeeded && draft.serviceDate === '' && mode === 'save') {
    issues.push({
      code: 'service_date_required',
      severity: 'error',
      field: 'serviceDate',
      message:
        draft.taxType === 'reverseCharge'
          ? 'Reverse Charge braucht das Leistungsdatum.'
          : 'Wiederkehrende Zahlung Anfang Jänner: Leistungsdatum fehlt.',
      resolution:
        draft.taxType === 'reverseCharge'
          ? 'Datum der Leistung vom Beleg übernehmen; es bestimmt den UVA-Zeitraum.'
          : 'Leistungsdatum eintragen; liegt es im Vorjahr, zählt die Zahlung zum Vorjahr (15-Tage-Regel).',
    });
  }

  if (!expense) return { fields, issues };

  // Business share and deductibility
  fields.businessShare = {
    state: category?.shareRequired ? 'required' : 'optional',
    suggestion: 10000,
  };
  fields.deductible = { state: 'optional', suggestion: category?.deductible ?? 10000 };
  const share = draft.businessShareBasisPoints ?? 10000;
  if (category?.value === 'phone' && share === 10000) {
    issues.push({
      code: 'phone_full_share',
      severity: 'warning',
      field: 'businessShare',
      message: 'Telefon/Internet zu 100 % betrieblich?',
      resolution: 'Bei privater Mitnutzung den Anteil schätzen (z. B. 80 %) und eintragen.',
    });
  }
  if (taxed && share < 1000) {
    issues.push({
      code: 'share_below_10',
      severity: 'warning',
      field: 'businessShare',
      message: 'Unter 10 % betrieblich: kein Vorsteuerabzug.',
      resolution: 'Prüfen, ob der Anteil stimmt; sonst zählt nur der Betrag ohne Vorsteuer.',
    });
  }
  if (
    category?.value === 'meals' &&
    draft.deductibleBasisPoints !== null &&
    draft.deductibleBasisPoints !== 5000
  ) {
    issues.push({
      code: 'meals_deductible',
      severity: 'warning',
      field: 'deductible',
      message: 'Bewirtung ist in der Regel nur zu 50 % abzugsfähig.',
      resolution: 'Abzugsfähigkeit auf 50 % stellen, außer es ist Werbeaufwand.',
      fix: [{ field: 'deductible', value: 5000 }],
    });
  }

  // Fixed asset
  fields.isAsset = { state: 'optional', suggestion: category?.value === 'asset' };
  if (category?.value === 'gwg' && gross > 100000 && !draft.isAsset) {
    issues.push({
      code: 'gwg_over_limit',
      severity: 'warning',
      field: 'category',
      message: 'Über 1.000 € ist es kein GWG mehr – als Anlagegut erfassen?',
      resolution: 'Als Anlagegut erfassen; es wird dann über die Nutzungsdauer abgeschrieben.',
      fix: [
        { field: 'category', value: 'asset' },
        { field: 'isAsset', value: true },
      ],
    });
  }
  if (draft.isAsset) {
    const net = taxed ? amounts.netMinor : gross;
    fields.assetName = { state: 'required', suggestion: draft.description.trim() || undefined };
    fields.assetStartDate = { state: 'required', suggestion: draft.paymentDate };
    fields.assetLifeYears = {
      state: 'required',
      suggestion: lifeYears(`${draft.assetName} ${draft.description}`),
    };
    fields.assetMethod = {
      state: 'required',
      suggestion: 'linear',
      options: [
        { value: 'linear', label: 'Linear', hint: 'Gleich viel pro Jahr' },
        { value: 'degressiv', label: 'Degressiv', hint: 'Fester Satz vom Restwert, max. 30 %' },
      ],
    };
    fields.assetRate =
      draft.assetMethod === 'degressiv' ? { state: 'required', suggestion: 3000 } : HIDDEN;
    if (draft.assetMethod === 'degressiv' && (draft.assetRateBasisPoints ?? 0) > 3000) {
      issues.push({
        code: 'degressive_rate',
        severity: 'error',
        field: 'assetRate',
        message: 'Degressiv sind höchstens 30 % erlaubt.',
        resolution: 'Satz auf 30 % oder weniger setzen.',
        fix: [{ field: 'assetRate', value: 3000 }],
      });
    }
    if (applyShare(net, share) <= 100000 && gross > 0) {
      issues.push({
        code: 'asset_is_gwg',
        severity: 'warning',
        field: 'isAsset',
        message: 'Bis 1.000 € netto ist das ein GWG und sofort absetzbar.',
        resolution: 'Als GWG erfassen statt abschreiben – das spart dir die AfA über Jahre.',
        fix: [
          { field: 'isAsset', value: false },
          { field: 'category', value: 'gwg' },
        ],
      });
    }
    if (mode === 'save' && draft.assetName.trim() === '') {
      issues.push({
        code: 'asset_name_required',
        severity: 'error',
        field: 'assetName',
        message: 'Bezeichnung des Anlageguts fehlt.',
        resolution: 'Bezeichnung eintragen, z. B. „MacBook Pro 14“.',
      });
    }
  } else {
    for (const name of [
      'assetName',
      'assetStartDate',
      'assetLifeYears',
      'assetMethod',
      'assetRate',
    ])
      fields[name] = HIDDEN;
  }
  return { fields, issues };
}

function lifeYears(text: string): number {
  const t = text.toLowerCase();
  if (/laptop|notebook|computer|macbook|pc|handy|smartphone/.test(t)) return 3;
  if (/auto|pkw/.test(t)) return 8;
  if (/möbel|schreibtisch|stuhl/.test(t)) return 10;
  return 5;
}

function formatCents(minor: number): string {
  return new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' }).format(minor / 100);
}
