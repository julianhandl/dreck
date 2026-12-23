// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.
// Variant B: receipt first. Left the Beleg with preview and totals, right one stacked sub-form per position.

import type { ReactElement } from 'react';
import { ProjectPicker } from '@/catalog/ProjectPicker';
import type { Catalog } from '@/catalog/useCatalog';
import { Button } from '@/ui/Button';
import { PlusIcon, XIcon } from '@/ui/icons';
import { AmountBlock, AssetSection, PercentField, ReceiptInput } from './PrototypeAmounts';
import { IssueList, ProtoCheckbox, ProtoSelect, ProtoTextField, SaveBar } from './PrototypeFields';
import type { PositionView, PrototypeForm } from './usePrototypeForm';

type VariantProps = {
  form: PrototypeForm;
  catalog: Catalog;
  /** Closes the prototype form. */
  onCancel: () => void;
};

/**
 * Two columns: the Beleg (upload, preview, Belegnummer, total) on the left, its positions as
 * stacked sub-forms on the right; "Weitere Position aus diesem Beleg" adds one.
 * @example <VariantB form={form} catalog={catalog} onCancel={close} />
 */
export function VariantB({ form, catalog, onCancel }: VariantProps): ReactElement {
  const first = form.positions[0];
  const { previewUrl, files } = form.receipt;
  const isPdf = files[0]?.type === 'application/pdf';
  const date = first?.values.paymentDate ?? '';

  return (
    <form
      noValidate
      aria-label={form.kind === 'expense' ? 'Ausgabe aus Beleg erfassen' : 'Einnahme erfassen'}
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSave();
      }}
      className="grid items-start gap-6 rounded-temp-card bg-temp-surface p-4 shadow-temp-card sm:p-6 lg:grid-cols-[minmax(18rem,2fr)_3fr]"
    >
      <section aria-labelledby="proto-b-receipt" className="flex flex-col gap-4 lg:sticky lg:top-4">
        <h2 id="proto-b-receipt" className="font-semibold text-xl">
          Beleg{' '}
          {form.receipt.number && (
            <span className="text-temp-ink-muted">{form.receipt.number}</span>
          )}
        </h2>
        <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-temp-control border border-temp-divider border-dashed bg-temp-band">
          {previewUrl && isPdf && (
            <object
              data={previewUrl}
              type="application/pdf"
              className="size-full"
              aria-label="Vorschau des Belegs"
            >
              PDF-Vorschau nicht verfügbar
            </object>
          )}
          {previewUrl && !isPdf && (
            <img
              src={previewUrl}
              alt={`Vorschau: ${files[0]?.name}`}
              className="size-full object-contain"
            />
          )}
          {!previewUrl && (
            <p className="p-6 text-center text-temp-ink-muted">
              Noch kein Beleg. Datei wählen – Vorschau erscheint hier.
            </p>
          )}
        </div>
        <ReceiptInput form={form} id="proto-receipt" />
        {first && (
          <ProtoTextField
            id={first.id('paymentDate')}
            label="Zahlungsdatum (für alle Positionen)"
            type="date"
            required
            value={date}
            onValueChange={(value) => {
              for (const p of form.positions) form.handleChange(p.key, 'paymentDate', value);
            }}
          />
        )}
        <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-temp-divider border-t pt-3">
          {form.positions.map((p, index) => (
            <PositionTotal key={p.key} form={form} p={p} index={index} />
          ))}
          <dt className="font-semibold">Belegsumme</dt>
          <dd className="text-right font-semibold">{form.money(form.receiptTotalMinor)}</dd>
        </dl>
      </section>

      <div className="flex flex-col gap-4">
        {form.positions.map((p, index) => (
          <PositionForm
            key={p.key}
            form={form}
            p={p}
            index={index}
            catalog={catalog}
            removable={form.positions.length > 1}
          />
        ))}
        {form.kind === 'expense' && (
          <Button className="w-fit" onClick={form.handleAddPosition}>
            <PlusIcon />
            Weitere Position aus diesem Beleg
          </Button>
        )}
        <SaveBar
          form={form}
          onCancel={onCancel}
          label={
            form.positions.length > 1
              ? `${form.positions.length} Positionen speichern`
              : 'Speichern'
          }
        />
      </div>
    </form>
  );
}

type PositionProps = { form: PrototypeForm; p: PositionView; index: number };

function PositionTotal({ form, p, index }: PositionProps): ReactElement {
  const category = p.field('category').options?.find((o) => o.value === p.values.category)?.label;
  return (
    <>
      <dt>
        Position {index + 1}
        {category && <span className="text-temp-ink-muted"> · {category}</span>}
      </dt>
      <dd className="text-right">{form.money(p.amounts.grossMinor)}</dd>
    </>
  );
}

function PositionForm({
  form,
  p,
  index,
  catalog,
  removable,
}: PositionProps & { catalog: Catalog; removable: boolean }): ReactElement {
  const v = p.values;
  const fix = (f: Parameters<PrototypeForm['handleFix']>[1]): void => form.handleFix(p.key, f);
  const heading = `Position ${index + 1}`;
  return (
    <fieldset className="grid gap-4 rounded-temp-control border border-temp-highlight-border bg-temp-highlight p-4 md:grid-cols-2">
      <legend className="flex items-center gap-3 px-1 font-semibold">
        {heading}
        <span className="font-normal text-temp-ink-muted">{form.money(p.amounts.grossMinor)}</span>
        {removable && (
          <Button
            size="sm"
            variant="ghost"
            aria-label={`${heading} entfernen`}
            onClick={() => form.handleRemovePosition(p.key)}
          >
            <XIcon />
          </Button>
        )}
      </legend>
      <div className="flex flex-col gap-3">
        {p.shows('category') && (
          <ProtoSelect
            id={p.id('category')}
            label="Kategorie"
            required
            value={v.category}
            options={p.field('category').options ?? []}
            onValueChange={(value) => form.handleChange(p.key, 'category', value)}
            issues={p.issuesFor('category')}
            onFix={fix}
          />
        )}
        {p.shows('taxType') && (
          <ProtoSelect
            id={p.id('taxType')}
            label="Steuerart"
            required
            value={v.taxType}
            options={p.field('taxType').options ?? []}
            onValueChange={(value) => form.handleChange(p.key, 'taxType', value)}
            issues={p.issuesFor('taxType')}
            onFix={fix}
          />
        )}
        <ProtoTextField
          id={p.id('description')}
          label="Beschreibung"
          required={p.field('description').state === 'required'}
          value={v.description}
          onValueChange={(value) => form.handleChange(p.key, 'description', value)}
          issues={p.issuesFor('description')}
          onFix={fix}
        />
        {p.shows('serviceDate') && p.field('serviceDate').state === 'required' && (
          <ProtoTextField
            id={p.id('serviceDate')}
            label="Leistungsdatum"
            type="date"
            required
            value={v.serviceDate}
            onValueChange={(value) => form.handleChange(p.key, 'serviceDate', value)}
            issues={p.issuesFor('serviceDate')}
            onFix={fix}
          />
        )}
      </div>
      <AmountBlock form={form} position={p} size="compact" />
      {(p.shows('businessShare') || p.shows('deductible')) && (
        <div className="flex flex-wrap gap-4 md:col-span-2">
          {p.shows('businessShare') && (
            <PercentField form={form} p={p} name="businessShare" label="Betrieblicher Anteil" />
          )}
          {p.shows('deductible') && (
            <PercentField form={form} p={p} name="deductible" label="Abzugsfähigkeit" />
          )}
        </div>
      )}
      {p.shows('projectId') && (
        <div className="flex flex-col gap-1 md:col-span-2 md:flex-row md:items-end md:gap-4">
          <div className="md:flex-1">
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
        <div className="md:col-span-2">
          <ProtoCheckbox
            id={p.id('isAsset')}
            label="Anlagegut (über Jahre abschreiben)"
            checked={v.isAsset}
            onCheckedChange={(value) => form.handleChange(p.key, 'isAsset', value)}
            issues={p.issuesFor('isAsset')}
            onFix={fix}
          />
        </div>
      )}
      {v.isAsset && p.shows('isAsset') && (
        <div className="md:col-span-2">
          <AssetSection form={form} position={p} />
        </div>
      )}
      <div className="md:col-span-2">
        <IssueList
          id={index === 0 ? 'proto-issues' : undefined}
          issues={p.otherIssues}
          onFix={fix}
        />
      </div>
    </fieldset>
  );
}
