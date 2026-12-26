// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.

import { type ReactElement, useContext } from 'react';
import { formatPercent } from '@/format/decimal';
import { Button } from '@/ui/Button';
import { issueIds, ProtoTextField, StableLayout } from './PrototypeFields';
import type { PositionView, PrototypeForm } from './usePrototypeForm';

type AmountBlockProps = {
  form: PrototypeForm;
  position: PositionView;
  /** Large input like today's form (variant A) or compact (B). */
  size?: 'large' | 'compact';
};

/**
 * Amount entry: Brutto/Netto toggle decides the editable amount; the other one, the tax and the
 * deductible amount follow live. The tax is editable cent-exact and then stays fixed.
 * @example <AmountBlock form={form} position={p} />
 */
export function AmountBlock({ form, position: p, size = 'large' }: AmountBlockProps): ReactElement {
  const v = p.values;
  const taxed = p.shows('taxMinor');
  const mode = taxed ? v.amountMode : 'gross';
  const { netMinor, taxMinor, grossMinor } = p.amounts;
  const expense = form.kind === 'expense';
  const large = size === 'large';

  return (
    <div className="flex flex-col gap-3">
      {taxed && (
        <fieldset className="flex w-fit gap-1 rounded-temp-pill border border-temp-border p-1">
          <legend className="sr-only">Betrag eingeben als</legend>
          {(['gross', 'net'] as const).map((m) => (
            <Button
              key={m}
              size="sm"
              variant={mode === m ? 'primary' : 'ghost'}
              aria-pressed={mode === m}
              onClick={() => form.handleAmountModeChange(p.key, m)}
            >
              {m === 'gross' ? 'Brutto' : 'Netto'}
            </Button>
          ))}
        </fieldset>
      )}
      <ProtoTextField
        id={p.id('grossMinor')}
        label={mode === 'gross' ? (taxed ? 'Brutto' : 'Betrag') : 'Netto'}
        required
        inputMode="decimal"
        prefix={<span className={`font-semibold ${large ? 'text-xl' : ''}`}>€</span>}
        value={v.amount}
        onValueChange={(value) => form.handleChange(p.key, 'amount', value)}
        onBlur={() => form.handleCommit(p.key)}
        issues={p.issuesFor('grossMinor')}
        onFix={(fix) => form.handleFix(p.key, fix)}
        inputClassName={large ? 'min-h-16 text-xl' : ''}
        description={
          form.scenario === 'at-ku' ? 'Kleinunternehmer: nur Brutto, keine Vorsteuer.' : undefined
        }
      />
      {taxed && (
        <>
          <ProtoTextField
            id={p.id('taxMinor')}
            label={`Steuer (${formatPercent(p.rateBasisPoints, 'de')})`}
            inputMode="decimal"
            prefix={<span>€</span>}
            value={v.taxInput ?? form.amountText(taxMinor)}
            onValueChange={(value) => form.handleChange(p.key, 'taxInput', value)}
            onBlur={() => form.handleCommit(p.key)}
            issues={p.issuesFor('taxMinor')}
            onFix={(fix) => form.handleFix(p.key, fix)}
            description={
              // Both texts share one cell, so the line keeps the height of the taller one
              <span className="grid *:col-start-1 *:row-start-1">
                <span className={v.taxInput === null ? '' : 'invisible'}>
                  berechnet; überschreiben, wenn der Beleg anders lautet
                </span>
                <span className={v.taxInput === null ? 'invisible' : ''}>
                  manuell fixiert ·{' '}
                  <Button
                    variant="link"
                    size="sm"
                    className="min-h-6 px-0"
                    onClick={() => form.handleTaxReset(p.key)}
                  >
                    zurücksetzen
                  </Button>
                </span>
              </span>
            }
          />
          <dl className="grid grid-cols-[auto_auto] justify-between gap-x-6 gap-y-1">
            <dt>{mode === 'gross' ? 'Netto' : 'Brutto'}</dt>
            <dd className="text-right font-semibold">
              {form.money(mode === 'gross' ? netMinor : grossMinor)}
            </dd>
            {expense && (
              <>
                <dt className="text-temp-ink-muted">Absetzbar</dt>
                <dd className="text-right text-temp-ink-muted">{form.money(p.deductibleMinor)}</dd>
              </>
            )}
          </dl>
        </>
      )}
      {!taxed && expense && form.scenario === 'at-ku' && (
        <p className="text-sm text-temp-ink-muted">
          Absetzbar: <span className="font-semibold">{form.money(p.deductibleMinor)}</span>
        </p>
      )}
    </div>
  );
}

type AssetSectionProps = { form: PrototypeForm; position: PositionView };

/**
 * Fields of an Anlagegut plus the AfA preview of this year; only rendered while the toggle is on.
 * @example {p.values.isAsset && <AssetSection form={form} position={p} />}
 */
export function AssetSection({ form, position: p }: AssetSectionProps): ReactElement {
  const v = p.values;
  const change = form.handleChange;
  const fix = (f: Parameters<PrototypeForm['handleFix']>[1]): void => form.handleFix(p.key, f);
  const stable = useContext(StableLayout);
  const reset = (
    name: 'assetName' | 'assetStartDate' | 'assetLifeYears',
  ): ReactElement | undefined => {
    const offered = p.touched.includes(name) && p.hasSuggestion(name);
    return offered || stable ? (
      <Button
        variant="link"
        size="sm"
        className={`min-h-6 px-0 ${offered ? '' : 'invisible'}`}
        onClick={() => form.handleReset(p.key, name)}
      >
        Vorschlag übernehmen
      </Button>
    ) : undefined;
  };
  return (
    <fieldset className="grid gap-3 rounded-temp-control border border-temp-divider p-4 sm:grid-cols-2">
      <legend className="px-1 font-semibold">Anlagegut</legend>
      <ProtoTextField
        id={p.id('assetName')}
        label="Bezeichnung"
        required
        value={v.assetName}
        onValueChange={(value) => change(p.key, 'assetName', value)}
        onBlur={() => form.handleCommit(p.key)}
        issues={p.issuesFor('assetName')}
        onFix={fix}
        description={reset('assetName')}
      />
      <ProtoTextField
        id={p.id('assetStartDate')}
        label="Inbetriebnahme"
        type="date"
        required
        value={v.assetStartDate}
        onValueChange={(value) => change(p.key, 'assetStartDate', value)}
        issues={p.issuesFor('assetStartDate')}
        onFix={fix}
        description={reset('assetStartDate')}
      />
      <ProtoTextField
        id={p.id('assetLifeYears')}
        label="Nutzungsdauer"
        required
        inputMode="numeric"
        suffix={<span>Jahre</span>}
        value={v.assetLifeYears}
        onValueChange={(value) => change(p.key, 'assetLifeYears', value)}
        issues={p.issuesFor('assetLifeYears')}
        onFix={fix}
        description={reset('assetLifeYears')}
      />
      <fieldset className="flex flex-col gap-1">
        <legend className="font-medium">Methode *</legend>
        <div className="flex flex-wrap gap-4">
          {(p.field('assetMethod').options ?? []).map((o) => (
            <label key={o.value} className="flex min-h-11 items-center gap-2" title={o.hint}>
              <input
                type="radio"
                name={p.id('assetMethod')}
                value={o.value}
                checked={v.assetMethod === o.value}
                onChange={() => change(p.key, 'assetMethod', o.value)}
              />
              {o.label}
            </label>
          ))}
        </div>
        {p.shows('assetRate') && (
          <ProtoTextField
            id={p.id('assetRate')}
            label="Satz"
            required
            inputMode="decimal"
            suffix={<span>%</span>}
            value={v.assetRate}
            onValueChange={(value) => change(p.key, 'assetRate', value)}
            onBlur={() => form.handleCommit(p.key)}
            issues={p.issuesFor('assetRate')}
            onFix={fix}
            inputClassName="w-24"
          />
        )}
      </fieldset>
      <p className="sm:col-span-2">
        AfA dieses Jahr (Halbjahres-AfA ab Juli):{' '}
        <span className="font-semibold">{form.money(p.depreciationMinor ?? 0)}</span>
      </p>
    </fieldset>
  );
}

type ReceiptInputProps = {
  form: PrototypeForm;
  /** Input id, also the label target. */
  id: string;
};

/**
 * File input for the Beleg (PDF, JPEG, PNG) with chosen names and the fake Belegnummer.
 * @example <ReceiptInput form={form} id="proto-receipt" />
 */
export function ReceiptInput({ form, id }: ReceiptInputProps): ReactElement {
  const { files, number } = form.receipt;
  const first = form.positions[0];
  const issues = first?.issuesFor('receipt') ?? [];
  const stable = useContext(StableLayout);
  const listed = stable && first ? issueIds(first.id('receipt'), issues) : undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        Beleg
      </label>
      <input
        id={id}
        type="file"
        multiple
        accept="application/pdf,image/jpeg,image/png"
        aria-describedby={listed ? `${id}-info ${listed}` : `${id}-info`}
        className="text-sm file:mr-3 file:min-h-11 file:rounded-temp-button file:border file:border-temp-divider file:bg-temp-surface file:px-4 file:text-temp-ink"
        onChange={(event) => form.handleFilesChange([...(event.target.files ?? [])])}
      />
      <span id={`${id}-info`} className="flex flex-col gap-1 text-sm text-temp-ink-muted">
        {files.length === 0 ? (
          'PDF, JPEG oder PNG, max. 20 MB'
        ) : (
          <span>
            Belegnummer <span className="font-semibold text-temp-ink">{number}</span> ·{' '}
            {files.map((f, i) => `${f.name} (-${i + 1})`).join(', ')}
          </span>
        )}
      </span>
      {!stable && issues.length > 0 && (
        <span className="flex flex-col gap-1">
          {issues.map((issue) => (
            <span key={issue.code} className="text-sm">
              <span className="font-semibold text-temp-warning">Hinweis:</span> {issue.message}{' '}
              <span className="text-temp-ink-muted">{issue.resolution}</span>
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

/**
 * Percent input with "Vorschlag übernehmen" once touched and different from the suggestion.
 * @example <PercentField form={form} p={p} name="deductible" label="Abzugsfähigkeit" />
 */
export function PercentField({
  form,
  p,
  name,
  label,
  hideLabel = false,
}: {
  form: PrototypeForm;
  p: PositionView;
  name: 'businessShare' | 'deductible';
  label: string;
  hideLabel?: boolean;
}): ReactElement {
  const suggestion = p.field(name).suggestion;
  const stable = useContext(StableLayout);
  const differs =
    p.touched.includes(name) &&
    typeof suggestion === 'number' &&
    p.values[name] !== String(suggestion / 100).replace('.', ',');
  return (
    <ProtoTextField
      id={p.id(name)}
      label={label}
      hideLabel={hideLabel}
      required={p.field(name).state === 'required'}
      inputMode="decimal"
      suffix={<span>%</span>}
      value={p.values[name]}
      onValueChange={(value) => form.handleChange(p.key, name, value)}
      onBlur={() => form.handleCommit(p.key)}
      issues={p.issuesFor(name)}
      onFix={(f) => form.handleFix(p.key, f)}
      inputClassName="w-24 text-right"
      description={
        differs || stable ? (
          <button
            type="button"
            className={`text-temp-link underline underline-offset-2 ${differs ? '' : 'invisible'}`}
            onClick={() => form.handleReset(p.key, name)}
          >
            zurücksetzen auf {Number(suggestion ?? 10000) / 100} %
          </button>
        ) : undefined
      }
    />
  );
}
