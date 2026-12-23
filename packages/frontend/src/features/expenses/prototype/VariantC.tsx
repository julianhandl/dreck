// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.
// Variant C: the Beleg as header, its expenses as compact receipt lines; details open per line.

import type { ReactElement } from 'react';
import { ProjectPicker } from '@/catalog/ProjectPicker';
import type { Catalog } from '@/catalog/useCatalog';
import { Button } from '@/ui/Button';
import { PlusIcon, XIcon } from '@/ui/icons';
import { AssetSection, PercentField, ReceiptInput } from './PrototypeAmounts';
import { IssueList, ProtoCheckbox, ProtoSelect, ProtoTextField, SaveBar } from './PrototypeFields';
import type { PositionView, PrototypeForm } from './usePrototypeForm';

type VariantProps = {
  form: PrototypeForm;
  catalog: Catalog;
  /** Closes the prototype form. */
  onCancel: () => void;
};

/**
 * Beleg header (date, file, Belegnummer, description) above a table-like list of lines with
 * Kategorie, Steuerart, Netto, Steuer, Brutto, Anteil; each line opens its details.
 * @example <VariantC form={form} catalog={catalog} onCancel={close} />
 */
export function VariantC({ form, catalog, onCancel }: VariantProps): ReactElement {
  const first = form.positions[0];
  if (!first) return <p>Keine Position</p>;
  const taxed = first.shows('taxMinor');
  const categorised = first.shows('category');
  const expense = form.kind === 'expense';
  const mode = taxed ? first.values.amountMode : 'gross';
  const columns = [
    categorised && 'Kategorie',
    taxed && 'Steuerart',
    taxed && 'Netto',
    taxed && 'Steuer',
    taxed ? 'Brutto' : 'Betrag',
    expense && categorised && 'Anteil',
  ].filter((c): c is string => typeof c === 'string');
  const grid = GRIDS[columns.length] ?? '';
  const totals = form.positions.reduce(
    (sum, p) => ({
      net: sum.net + p.amounts.netMinor,
      tax: sum.tax + p.amounts.taxMinor,
      deductible: sum.deductible + p.deductibleMinor,
    }),
    { net: 0, tax: 0, deductible: 0 },
  );

  return (
    <form
      noValidate
      aria-label="Beleg erfassen"
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSave();
      }}
      className="flex flex-col rounded-temp-card bg-temp-surface shadow-temp-card"
    >
      <header className="grid gap-4 border-temp-divider border-b bg-temp-band p-4 sm:p-6 md:grid-cols-[11rem_1fr_1fr]">
        <ProtoTextField
          id={first.id('paymentDate')}
          label="Zahlungsdatum"
          type="date"
          required
          value={first.values.paymentDate}
          onValueChange={(value) => {
            for (const p of form.positions) form.handleChange(p.key, 'paymentDate', value);
          }}
        />
        <ProtoTextField
          id={first.id('description')}
          label="Beschreibung des Belegs"
          required={first.field('description').state === 'required'}
          value={first.values.description}
          onValueChange={(value) => {
            for (const p of form.positions) form.handleChange(p.key, 'description', value);
          }}
          issues={first.issuesFor('description')}
        />
        <ReceiptInput form={form} id="proto-receipt" />
        {taxed && (
          <fieldset className="flex flex-wrap items-center gap-3 md:col-span-3">
            <legend className="sr-only">Beträge eingeben als</legend>
            <span aria-hidden="true">Beträge eingeben als</span>
            {(['gross', 'net'] as const).map((m) => (
              <Button
                key={m}
                size="sm"
                variant={mode === m ? 'primary' : 'secondary'}
                aria-pressed={mode === m}
                onClick={() => {
                  for (const p of form.positions) form.handleAmountModeChange(p.key, m);
                }}
              >
                {m === 'gross' ? 'Brutto' : 'Netto'}
              </Button>
            ))}
          </fieldset>
        )}
      </header>

      <div
        aria-hidden="true"
        className={`hidden gap-3 border-temp-divider border-b px-4 py-3 text-temp-ink-muted md:grid ${grid}`}
      >
        <span />
        {columns.map((c) => (
          <span key={c} className={NUMERIC.has(c) ? 'text-right' : ''}>
            {c}
          </span>
        ))}
      </div>
      <ol aria-label="Positionen des Belegs">
        {form.positions.map((p, index) => (
          <Line
            key={p.key}
            form={form}
            p={p}
            index={index}
            catalog={catalog}
            grid={grid}
            removable={form.positions.length > 1}
          />
        ))}
      </ol>

      <div className="flex flex-wrap items-start justify-between gap-6 p-4 sm:p-6">
        <div className="flex flex-col gap-3">
          {expense && (
            <Button className="w-fit" onClick={form.handleAddPosition}>
              <PlusIcon />
              Zeile hinzufügen
            </Button>
          )}
          <SaveBar form={form} onCancel={onCancel} />
        </div>
        <dl className="ml-auto grid grid-cols-[auto_auto] gap-x-8 gap-y-1 text-right">
          {taxed && (
            <>
              <dt>Netto</dt>
              <dd>{form.money(totals.net)}</dd>
              <dt>Steuer</dt>
              <dd>{form.money(totals.tax)}</dd>
            </>
          )}
          <dt className="font-semibold">Belegsumme</dt>
          <dd className="font-semibold">{form.money(form.receiptTotalMinor)}</dd>
          {expense && form.scenario !== 'none' && (
            <>
              <dt className="text-temp-ink-muted">Absetzbar</dt>
              <dd className="text-temp-ink-muted">{form.money(totals.deductible)}</dd>
            </>
          )}
        </dl>
      </div>
    </form>
  );
}

const NUMERIC = new Set(['Netto', 'Steuer', 'Brutto', 'Betrag', 'Anteil']);

// Static class names so Tailwind finds them; the column sets differ in length per scenario/kind
const GRIDS: Record<number, string> = {
  1: 'md:grid-cols-[2.75rem_10rem]',
  2: 'md:grid-cols-[2.75rem_1fr_10rem]',
  3: 'md:grid-cols-[2.75rem_1fr_10rem_7rem]',
  5: 'md:grid-cols-[2.75rem_1fr_1fr_8rem_8rem_8rem]',
  6: 'md:grid-cols-[2.75rem_1fr_1fr_8rem_8rem_8rem_7rem]',
};

type LineProps = {
  form: PrototypeForm;
  p: PositionView;
  index: number;
  catalog: Catalog;
  grid: string;
  removable: boolean;
};

function Line({ form, p, index, catalog, grid, removable }: LineProps): ReactElement {
  const v = p.values;
  const n = index + 1;
  const fix = (f: Parameters<PrototypeForm['handleFix']>[1]): void => form.handleFix(p.key, f);
  const taxed = p.shows('taxMinor');
  const mode = taxed ? v.amountMode : 'gross';
  const expense = form.kind === 'expense';
  // Issues at fields that live in the line itself; the rest goes below the line
  const inline = ['category', 'taxType', 'grossMinor', 'taxMinor', 'businessShare'];
  const lineIssues = p.assessment.issues.filter((i) => !i.field || !inline.includes(i.field));
  const detailNames = ['serviceDate', 'deductible', 'isAsset', 'projectId'].filter((f) =>
    p.shows(f),
  );
  const detailsOpen =
    p.field('serviceDate').state === 'required' ||
    v.isAsset ||
    lineIssues.some((i) => i.field && detailNames.includes(i.field));
  const amountInput = (
    <ProtoTextField
      id={p.id('grossMinor')}
      label={`${mode === 'gross' ? (taxed ? 'Brutto' : 'Betrag') : 'Netto'} Zeile ${n}`}
      hideLabel
      required
      inputMode="decimal"
      value={v.amount}
      onValueChange={(value) => form.handleChange(p.key, 'amount', value)}
      onBlur={() => form.handleCommit(p.key)}
      issues={p.issuesFor('grossMinor')}
      onFix={fix}
      inputClassName="text-right"
    />
  );
  const computed = (minor: number): ReactElement => (
    <span className="pt-2.5 text-right">{form.money(minor)}</span>
  );

  return (
    <li className="border-temp-divider border-b">
      <div className={`grid grid-cols-[2.75rem_1fr] items-start gap-3 p-4 ${grid}`}>
        <Button
          size="icon"
          aria-label={`Zeile ${n} entfernen`}
          aria-disabled={!removable}
          onClick={() => removable && form.handleRemovePosition(p.key)}
        >
          <XIcon />
        </Button>
        {p.shows('category') && (
          <ProtoSelect
            id={p.id('category')}
            label={`Kategorie Zeile ${n}`}
            hideLabel
            required
            showHint={false}
            value={v.category}
            options={p.field('category').options ?? []}
            onValueChange={(value) => form.handleChange(p.key, 'category', value)}
            issues={p.issuesFor('category')}
            onFix={fix}
          />
        )}
        {taxed && (
          <ProtoSelect
            id={p.id('taxType')}
            label={`Steuerart Zeile ${n}`}
            hideLabel
            required
            showHint={false}
            value={v.taxType}
            options={p.field('taxType').options ?? []}
            onValueChange={(value) => form.handleChange(p.key, 'taxType', value)}
            issues={p.issuesFor('taxType')}
            onFix={fix}
          />
        )}
        {taxed && (mode === 'net' ? amountInput : computed(p.amounts.netMinor))}
        {taxed && (
          <ProtoTextField
            id={p.id('taxMinor')}
            label={`Steuer Zeile ${n}`}
            hideLabel
            inputMode="decimal"
            value={v.taxInput ?? form.amountText(p.amounts.taxMinor)}
            onValueChange={(value) => form.handleChange(p.key, 'taxInput', value)}
            onBlur={() => form.handleCommit(p.key)}
            issues={p.issuesFor('taxMinor')}
            onFix={fix}
            inputClassName="text-right"
            description={
              v.taxInput !== null ? (
                <button
                  type="button"
                  className="text-temp-link underline underline-offset-2"
                  onClick={() => form.handleTaxReset(p.key)}
                >
                  zurücksetzen
                </button>
              ) : undefined
            }
          />
        )}
        {mode === 'gross' ? amountInput : computed(p.amounts.grossMinor)}
        {expense && p.shows('category') && (
          <PercentField
            form={form}
            p={p}
            name="businessShare"
            label={`Betrieblicher Anteil Zeile ${n}`}
            hideLabel
          />
        )}
      </div>
      {(lineIssues.length > 0 || detailNames.length > 0) && (
        <div className="flex flex-col gap-2 px-4 pb-4 md:pl-18">
          <IssueList
            issues={lineIssues.filter((i) => !i.field || !detailNames.includes(i.field))}
            onFix={fix}
            id={index === 0 ? 'proto-issues' : undefined}
          />
          {detailNames.length > 0 && (
            <details
              open={detailsOpen || undefined}
              className="rounded-temp-control border border-temp-divider p-3"
            >
              <summary className="cursor-pointer text-sm font-medium">
                Details Zeile {n}: {detailNames.map((d) => DETAIL_LABELS[d]).join(', ')}
                {lineIssues.some((i) => i.field && detailNames.includes(i.field)) &&
                  ' · hat Hinweise'}
              </summary>
              <div className="mt-3 flex flex-col gap-3">
                <div className="flex flex-wrap gap-4">
                  {p.shows('serviceDate') && (
                    <ProtoTextField
                      id={p.id('serviceDate')}
                      label="Leistungsdatum"
                      type="date"
                      required={p.field('serviceDate').state === 'required'}
                      value={v.serviceDate}
                      onValueChange={(value) => form.handleChange(p.key, 'serviceDate', value)}
                      issues={p.issuesFor('serviceDate')}
                      onFix={fix}
                    />
                  )}
                  {p.shows('deductible') && (
                    <PercentField form={form} p={p} name="deductible" label="Abzugsfähigkeit" />
                  )}
                </div>
                {p.shows('projectId') && (
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:gap-4">
                    <div className="sm:min-w-72">
                      <ProjectPicker
                        name={p.id('projectId')}
                        label="Project (optional)"
                        catalog={catalog}
                        value={v.projectId}
                        onValueChange={(id) => form.handleChange(p.key, 'projectId', id)}
                      />
                    </div>
                    <ProtoCheckbox
                      id={p.id('billable')}
                      label="Billable"
                      checked={v.billable}
                      onCheckedChange={(value) => form.handleChange(p.key, 'billable', value)}
                      issues={p.issuesFor('billable')}
                      onFix={fix}
                    />
                  </div>
                )}
                {p.shows('isAsset') && (
                  <ProtoCheckbox
                    id={p.id('isAsset')}
                    label="Anlagegut (über Jahre abschreiben)"
                    checked={v.isAsset}
                    onCheckedChange={(value) => form.handleChange(p.key, 'isAsset', value)}
                    issues={p.issuesFor('isAsset')}
                    onFix={fix}
                  />
                )}
                {v.isAsset && p.shows('isAsset') && <AssetSection form={form} position={p} />}
              </div>
            </details>
          )}
        </div>
      )}
    </li>
  );
}

const DETAIL_LABELS: Record<string, string> = {
  serviceDate: 'Leistungsdatum',
  deductible: 'Abzugsfähigkeit',
  isAsset: 'Anlagegut',
  projectId: 'Project',
};
