// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.
// All form state of the prototype: positions sharing one Beleg, touched fields, the fake assess roundtrip.

import { useEffect, useRef, useState } from 'react';
import { formatPercentInput, parsePercent } from '@/format/decimal';
import { formatAmountInput, parseAmount } from '@/format/money';
import { useI18n } from '@/i18n/useI18n';
import { useSettings } from '@/settings/useSettings';
import {
  type AmountMode,
  type Amounts,
  applyShare,
  computeAmounts,
  depreciationFirstYear,
} from './amounts';
import {
  type AssessMode,
  type Assessment,
  type Draft,
  type FieldState,
  type Fix,
  fakeAssess,
  type Issue,
  type Kind,
  type Scenario,
} from './fake-assess';

export type Values = {
  category: string;
  taxType: string;
  paymentDate: string;
  serviceDate: string;
  projectId: number | null;
  billable: boolean;
  description: string;
  amountMode: AmountMode;
  /** The editable amount: gross or net, see `amountMode`. */
  amount: string;
  /** `null` = computed from the rate; text = fixed by the user. */
  taxInput: string | null;
  /** Percent text. */
  businessShare: string;
  /** Percent text. */
  deductible: string;
  isAsset: boolean;
  assetName: string;
  assetStartDate: string;
  assetLifeYears: string;
  assetMethod: string;
  /** Percent text, degressive only. */
  assetRate: string;
};
type ValueField = keyof Values;

type Position = {
  key: number;
  values: Values;
  /** Field names the user changed; suggestions never overwrite them. */
  touched: string[];
  assessment: Assessment;
  pending: boolean;
};

export type PositionView = Position & {
  amounts: Amounts;
  rateBasisPoints: number;
  /** Net (gross for a Kleinunternehmer) × Betrieblicher Anteil × Abzugsfähigkeit. */
  deductibleMinor: number;
  /** AfA in the first year, `null` without Anlagegut. */
  depreciationMinor: number | null;
  /** Id of the control of a field, for labels and focus. */
  id: (field: string) => string;
  field: (name: string) => FieldState;
  /** Visible = not `hidden`. */
  shows: (name: string) => boolean;
  issuesFor: (name: string) => Issue[];
  /** Issues without a field or on a field that is not shown. */
  otherIssues: Issue[];
  hasSuggestion: (name: string) => boolean;
};

export type Receipt = { files: File[]; number: string | null; previewUrl: string | null };

export type PrototypeForm = {
  scenario: Scenario;
  kind: Kind;
  positions: PositionView[];
  receipt: Receipt;
  receiptTotalMinor: number;
  /** Any position waits for assess. */
  pending: boolean;
  saving: boolean;
  /** Body of the would-be POST after a successful save. */
  payload: unknown[] | null;
  /** Result of the last save attempt, for a live region. */
  saveMessage: string;
  money: (minor: number) => string;
  /** Minor units as editable text, e.g. `12,50`. */
  amountText: (minor: number) => string;
  handleChange: <F extends ValueField>(key: number, field: F, value: Values[F]) => void;
  /** Blur of an amount or percent: commits the typed value, then assess. */
  handleCommit: (key: number) => void;
  handleAmountModeChange: (key: number, mode: AmountMode) => void;
  handleTaxReset: (key: number) => void;
  /** Re-applies the suggestion of a field. */
  handleReset: (key: number, field: ValueField) => void;
  handleFix: (key: number, fix: Fix[]) => void;
  handleAddPosition: () => void;
  handleRemovePosition: (key: number) => void;
  handleFilesChange: (files: File[]) => void;
  handleSave: () => void;
};

const STRUCTURAL: ValueField[] = [
  'category',
  'taxType',
  'projectId',
  'isAsset',
  'assetMethod',
  'billable',
];
const DEBOUNCED: ValueField[] = ['paymentDate', 'serviceDate', 'assetStartDate'];
const ASSESS_DELAY = 400;
const DATE_DEBOUNCE = 350;

type Options = { scenario: Scenario; kind: Kind; today: string };

/** State of the prototype expense/income form; one Beleg with 1..n positions. */
export function usePrototypeForm({ scenario, kind, today }: Options): PrototypeForm {
  const { language } = useI18n();
  const { currency } = useSettings();
  const nextKey = useRef(1);
  const requestIds = useRef(new Map<number, number>());
  const debounces = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const [files, setFiles] = useState<File[]>([]);
  // Read by delayed assess calls, which run with the closure of an older render
  const filesRef = useRef<File[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [payload, setPayload] = useState<unknown[] | null>(null);
  const [saveMessage, setSaveMessage] = useState('');

  const ctx = { scenario, kind, currency, language };
  const createPosition = (base?: Values): Position => {
    const values: Values = {
      category: '',
      taxType: 'standard20',
      paymentDate: base?.paymentDate ?? today,
      serviceDate: '',
      projectId: base?.projectId ?? null,
      billable: false,
      description: '',
      amountMode: 'gross',
      amount: '',
      taxInput: null,
      businessShare: '100',
      deductible: '100',
      isAsset: false,
      assetName: '',
      assetStartDate: '',
      assetLifeYears: '',
      assetMethod: 'linear',
      assetRate: '',
    };
    const key = nextKey.current++;
    const assessment = fakeAssess(toDraft(values, [], ctx), scenario, 'live');
    return withSuggestions({ key, values, touched: [], assessment, pending: false }, language);
  };

  const [positions, setPositionsState] = useState<Position[]>(() => [createPosition()]);
  const positionsRef = useRef(positions);
  const setPositions = (next: Position[]): void => {
    positionsRef.current = next;
    setPositionsState(next);
  };
  const update = (key: number, change: (p: Position) => Position): void =>
    setPositions(positionsRef.current.map((p) => (p.key === key ? change(p) : p)));

  // Object URL for the preview of the first file; revoked when the files change
  useEffect(() => {
    const first = files[0];
    if (!first) return setPreviewUrl(null);
    const url = URL.createObjectURL(first);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [files]);

  function requestAssess(key: number, mode: AssessMode = 'live'): Promise<Position | undefined> {
    const id = (requestIds.current.get(key) ?? 0) + 1;
    requestIds.current.set(key, id);
    const current = positionsRef.current.find((p) => p.key === key);
    if (!current) return Promise.resolve(undefined);
    const draft = toDraft(
      current.values,
      filesRef.current.map((f) => f.name),
      ctx,
    );
    update(key, (p) => ({ ...p, pending: true }));
    return new Promise((resolve) => {
      setTimeout(() => {
        // A newer request for this position wins; drop the stale response
        if (requestIds.current.get(key) !== id) return resolve(undefined);
        const assessment = fakeAssess(draft, scenario, mode);
        let result: Position | undefined;
        let notice = '';
        update(key, (p) => {
          result = withSuggestions({ ...p, assessment, pending: false }, language);
          if (result.values.taxType !== p.values.taxType) {
            notice = taxTypeNotice(p, result);
            // Another Steuerart means another rate and other issues: commit matching ones right away
            const names = filesRef.current.map((f) => f.name);
            result.assessment = fakeAssess(toDraft(result.values, names, ctx), scenario, mode);
          }
          return result;
        });
        if (notice) {
          const index = positionsRef.current.findIndex((p) => p.key === key);
          const prefix = positionsRef.current.length > 1 ? `Position ${index + 1}: ` : '';
          setSaveMessage(prefix + notice);
        }
        // A suggestion changed another structural field (e.g. Anlagegut): assess again
        if (
          result &&
          STRUCTURAL.some((f) => f !== 'taxType' && result?.values[f] !== current.values[f])
        ) {
          if (mode === 'live') void requestAssess(key);
        }
        resolve(positionsRef.current.find((p) => p.key === key));
      }, ASSESS_DELAY);
    });
  }

  function scheduleAssess(key: number, debounce: boolean): void {
    clearTimeout(debounces.current.get(key));
    if (!debounce) return void requestAssess(key);
    // Show "wird geprüft" right away; the request follows when typing in the date pauses
    requestIds.current.set(key, (requestIds.current.get(key) ?? 0) + 1);
    update(key, (p) => ({ ...p, pending: true }));
    debounces.current.set(
      key,
      setTimeout(() => void requestAssess(key), DATE_DEBOUNCE),
    );
  }

  function handleChange<F extends ValueField>(key: number, field: F, value: Values[F]): void {
    setPayload(null);
    if (field === 'category') setSaveMessage('');
    update(key, (p) => {
      const values = { ...p.values, [field]: value };
      const touched = p.touched.includes(field) ? p.touched : [...p.touched, field];
      // Abzugsfähigkeit follows the category again (ticket 05)
      return {
        ...p,
        values,
        touched: field === 'category' ? touched.filter((t) => t !== 'deductible') : touched,
      };
    });
    if (STRUCTURAL.includes(field)) scheduleAssess(key, false);
    if (DEBOUNCED.includes(field)) scheduleAssess(key, true);
  }

  function handleFix(key: number, fix: Fix[]): void {
    setPayload(null);
    update(key, (p) => {
      const values = { ...p.values };
      const touched = new Set(p.touched);
      for (const { field, value } of fix) {
        if (field === 'taxMinor')
          values.taxInput = formatAmountInput(Number(value), currency, language);
        else if (field === 'deductible' || field === 'businessShare' || field === 'assetRate')
          values[field] = formatPercentInput(Number(value), language);
        else if (field === 'isAsset' || field === 'billable') values[field] = Boolean(value);
        else if (field === 'category' || field === 'taxType' || field === 'assetMethod')
          values[field] = String(value);
        touched.add(field === 'taxMinor' ? 'taxInput' : field);
        if (field === 'category') touched.delete('deductible');
      }
      return { ...p, values, touched: [...touched] };
    });
    scheduleAssess(key, false);
  }

  function handleReset(key: number, field: ValueField): void {
    update(key, (p) =>
      withSuggestions({ ...p, touched: p.touched.filter((t) => t !== field) }, language),
    );
    scheduleAssess(key, false);
  }

  function handleAmountModeChange(key: number, mode: AmountMode): void {
    const view = positions.map((p) => viewOf(p, ctx)).find((p) => p.key === key);
    if (!view || view.values.amountMode === mode) return;
    const minor = mode === 'gross' ? view.amounts.grossMinor : view.amounts.netMinor;
    update(key, (p) => ({
      ...p,
      values: {
        ...p.values,
        amountMode: mode,
        amount: p.values.amount === '' ? '' : formatAmountInput(minor, currency, language),
      },
    }));
  }

  function handleAddPosition(): void {
    const first = positionsRef.current[0];
    setPositions([...positionsRef.current, createPosition(first?.values)]);
  }

  async function handleSave(): Promise<void> {
    for (const timer of debounces.current.values()) clearTimeout(timer);
    setSaving(true);
    setSaveMessage('');
    const results = await Promise.all(
      positionsRef.current.map((p) => requestAssess(p.key, 'save')),
    );
    setSaving(false);
    const checked = results.filter((p): p is Position => p !== undefined);
    const errors = checked.flatMap((p) =>
      p.assessment.issues
        .filter((i) => i.severity === 'error')
        .map((issue) => ({ key: p.key, issue })),
    );
    if (errors.length > 0) {
      setPayload(null);
      setSaveMessage(`Nicht gespeichert: ${errors.length} Fehler. Bitte beheben.`);
      const first = errors[0];
      // Focus the first invalid field once React has rendered the issues
      setTimeout(() => {
        const id = first?.issue.field ? fieldId(first.key, first.issue.field) : 'proto-issues';
        const target =
          document.querySelector<HTMLElement>('form [aria-invalid="true"]') ??
          document.getElementById(id);
        target?.focus();
      });
      return;
    }
    const warnings = checked.flatMap((p) =>
      p.assessment.issues.filter((i) => i.severity === 'warning'),
    );
    setPayload(
      checked.map((p) =>
        toPayload(
          viewOf(p, ctx),
          files.map((f) => f.name),
          receiptNumber,
        ),
      ),
    );
    setSaveMessage(
      `Würde gespeichert (Prototyp, nichts gesendet)${warnings.length > 0 ? `, ${warnings.length} Warnung(en)` : ''}.`,
    );
  }

  const earliest = positions.map((p) => p.values.paymentDate).sort()[0] ?? today;
  const receiptNumber =
    files.length > 0 ? `${earliest.slice(2, 4)}-${earliest.slice(5, 7)}-007` : null;
  const views = positions.map((p) => viewOf(p, ctx));

  return {
    scenario,
    kind,
    positions: views,
    receipt: { files, number: receiptNumber, previewUrl },
    receiptTotalMinor: views.reduce((sum, p) => sum + p.amounts.grossMinor, 0),
    pending: views.some((p) => p.pending),
    saving,
    payload,
    saveMessage,
    money: (minor) =>
      new Intl.NumberFormat(language, { style: 'currency', currency }).format(minor / 100),
    amountText: (minor) => formatAmountInput(minor, currency, language),
    handleChange,
    handleCommit: (key) => scheduleAssess(key, false),
    handleAmountModeChange,
    handleTaxReset: (key) => {
      update(key, (p) => ({
        ...p,
        values: { ...p.values, taxInput: null },
        touched: p.touched.filter((t) => t !== 'taxInput'),
      }));
      scheduleAssess(key, false);
    },
    handleReset,
    handleFix,
    handleAddPosition,
    handleRemovePosition: (key) => setPositions(positionsRef.current.filter((p) => p.key !== key)),
    handleFilesChange: (next) => {
      filesRef.current = next;
      setFiles(next);
      // Duplicate check is part of assess; re-check every position with the new file names
      setTimeout(() => {
        for (const p of positionsRef.current) void requestAssess(p.key);
      });
    },
    handleSave: () => void handleSave(),
  };
}

type Ctx = {
  scenario: Scenario;
  kind: Kind;
  currency: string;
  language: Parameters<typeof formatPercentInput>[1];
};

function fieldId(key: number, field: string): string {
  return `proto-${key}-${field}`;
}

function viewOf(p: Position, ctx: Ctx): PositionView {
  const fields = p.assessment.fields;
  const field = (name: string): FieldState => fields[name] ?? { state: 'hidden' };
  const shows = (name: string): boolean => field(name).state !== 'hidden';
  const rateBasisPoints = Number(fields.rate?.suggestion ?? 0);
  const amounts = amountsOf(p.values, rateBasisPoints, ctx);
  const taxed = shows('taxMinor');
  const share = shows('businessShare') ? (parsePercent(p.values.businessShare) ?? 10000) : 10000;
  const deductible = shows('deductible') ? (parsePercent(p.values.deductible) ?? 10000) : 10000;
  const base = taxed ? amounts.netMinor : amounts.grossMinor;
  const life = Number(p.values.assetLifeYears) || 1;
  const depreciationMinor =
    p.values.isAsset && shows('isAsset')
      ? depreciationFirstYear(
          applyShare(base, share),
          p.values.assetStartDate || p.values.paymentDate,
          life,
          p.values.assetMethod === 'degressiv' ? 'degressiv' : 'linear',
          parsePercent(p.values.assetRate) ?? 3000,
        )
      : null;
  return {
    ...p,
    amounts,
    rateBasisPoints,
    deductibleMinor: applyShare(applyShare(base, share), deductible),
    depreciationMinor,
    id: (name) => fieldId(p.key, name),
    field,
    shows,
    issuesFor: (name) => p.assessment.issues.filter((i) => i.field === name),
    otherIssues: p.assessment.issues.filter((i) => !i.field || !shows(i.field)),
    hasSuggestion: (name) => field(name).suggestion !== undefined,
  };
}

function amountsOf(values: Values, rate: number, ctx: Ctx): Amounts {
  const base = parseAmount(values.amount, ctx.currency) ?? 0;
  const manual = values.taxInput === null ? null : parseAmount(values.taxInput, ctx.currency);
  // Kleinunternehmer and generic service: only the gross amount
  if (ctx.scenario !== 'at') return computeAmounts('gross', base, 0, null);
  return computeAmounts(values.amountMode, base, rate, manual);
}

function toDraft(values: Values, receiptFiles: string[], ctx: Ctx): Draft {
  return {
    kind: ctx.kind,
    category: values.category,
    taxType: values.taxType,
    paymentDate: values.paymentDate,
    serviceDate: values.serviceDate,
    projectId: values.projectId,
    billable: values.billable,
    description: values.description,
    amountMinor: parseAmount(values.amount, ctx.currency),
    amountMode: values.amountMode,
    taxMinor: values.taxInput === null ? null : parseAmount(values.taxInput, ctx.currency),
    businessShareBasisPoints: parsePercent(values.businessShare),
    deductibleBasisPoints: parsePercent(values.deductible),
    isAsset: values.isAsset,
    assetName: values.assetName,
    assetStartDate: values.assetStartDate,
    assetLifeYears: Number(values.assetLifeYears) || null,
    assetMethod: values.assetMethod,
    assetRateBasisPoints: parsePercent(values.assetRate),
    receiptFiles,
  };
}

function withSuggestions(p: Position, language: Ctx['language']): Position {
  const values = { ...p.values };
  // A Steuerart that assess no longer offers gives way to the suggestion, even if chosen by hand
  const offered = p.assessment.fields.taxType?.options;
  const dropped = offered !== undefined && !offered.some((o) => o.value === values.taxType);
  const touched = dropped ? p.touched.filter((t) => t !== 'taxType') : p.touched;
  const untouched = (name: string): boolean => !touched.includes(name);
  const suggestion = (name: string): unknown => p.assessment.fields[name]?.suggestion;
  const text = (name: 'taxType' | 'assetName' | 'assetStartDate' | 'assetMethod'): void => {
    const s = suggestion(name);
    if (typeof s === 'string' && untouched(name)) values[name] = s;
  };
  const percent = (name: 'businessShare' | 'deductible' | 'assetRate'): void => {
    const s = suggestion(name);
    if (typeof s === 'number' && untouched(name)) values[name] = formatPercentInput(s, language);
  };
  text('taxType');
  text('assetName');
  text('assetStartDate');
  text('assetMethod');
  percent('businessShare');
  percent('deductible');
  percent('assetRate');
  const life = suggestion('assetLifeYears');
  if (typeof life === 'number' && untouched('assetLifeYears')) values.assetLifeYears = String(life);
  const asset = suggestion('isAsset');
  if (typeof asset === 'boolean' && untouched('isAsset') && asset) values.isAsset = true;
  return { ...p, values, touched };
}

/** Announcement if `after` replaced a Steuerart that is not offered any more, else `''`. */
function taxTypeNotice(before: Position, after: Position): string {
  const offered = after.assessment.fields.taxType?.options ?? [];
  const old = before.assessment.fields.taxType?.options?.find(
    (o) => o.value === before.values.taxType,
  );
  if (!old || offered.some((o) => o.value === old.value)) return '';
  const next = offered.find((o) => o.value === after.values.taxType)?.label;
  const category = after.assessment.fields.category?.options?.find(
    (o) => o.value === after.values.category,
  )?.label;
  const short = old.label.startsWith('Steuerpflichtig ')
    ? old.label.replace('Steuerpflichtig ', '')
    : `„${old.label}“`;
  return `Steuerart auf „${next}“ geändert, weil ${short} bei ${category} nicht möglich ist.`;
}

function toPayload(p: PositionView, receiptFiles: string[], receiptNumber: string | null): unknown {
  const v = p.values;
  const percent = (name: 'businessShare' | 'deductible'): number | null =>
    p.shows(name) ? parsePercent(v[name]) : null;
  return {
    category: p.shows('category') ? v.category : null,
    taxType:
      p.field('taxType').state === 'hidden' ? (p.field('taxType').suggestion ?? null) : v.taxType,
    rateBasisPoints: p.rateBasisPoints,
    grossMinor: p.amounts.grossMinor,
    taxMinor: p.amounts.taxMinor,
    businessShareBasisPoints: percent('businessShare'),
    deductibleBasisPoints: percent('deductible'),
    paymentDate: v.paymentDate,
    serviceDate: p.shows('serviceDate') && v.serviceDate !== '' ? v.serviceDate : null,
    projectId: p.shows('projectId') ? v.projectId : null,
    billable: p.shows('billable') ? v.billable : null,
    description: v.description.trim(),
    receipt: receiptNumber ? { number: receiptNumber, files: receiptFiles } : null,
    asset:
      v.isAsset && p.shows('isAsset')
        ? {
            name: v.assetName,
            startDate: v.assetStartDate,
            lifeYears: Number(v.assetLifeYears) || null,
            method: v.assetMethod,
            rateBasisPoints: v.assetMethod === 'degressiv' ? parsePercent(v.assetRate) : null,
          }
        : null,
  };
}
