// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.
// Variant A: today's single panel; extra fields appear only when assess asks for them, the rest under "Mehr".

import type { ReactElement } from 'react';
import { ProjectPicker } from '@/catalog/ProjectPicker';
import type { Catalog } from '@/catalog/useCatalog';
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
 * Single highlighted panel like today's form; Leistungsdatum, Anteil and Abzugsfähigkeit show up
 * when assess requires or suggests them, otherwise under "Mehr".
 * @example <VariantA form={form} catalog={catalog} onCancel={close} />
 */
export function VariantA({ form, catalog, onCancel }: VariantProps): ReactElement {
  const p = form.positions[0];
  if (!p) return <p>Keine Position</p>;
  const v = p.values;
  const fix = (f: Parameters<PrototypeForm['handleFix']>[1]): void => form.handleFix(p.key, f);
  const promoted = (name: string): boolean => prominent(p, name);
  const extras = ['serviceDate', 'businessShare', 'deductible'].filter((n) => p.shows(n));
  const hiddenExtras = extras.filter((n) => !promoted(n));

  return (
    <form
      noValidate
      aria-label={form.kind === 'expense' ? 'Ausgabe erfassen' : 'Einnahme erfassen'}
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSave();
      }}
      className="grid gap-4 border border-temp-highlight-border bg-temp-highlight p-4 sm:p-6 md:grid-cols-[11rem_1fr_16rem]"
    >
      <div className="flex flex-col gap-3">
        <ProtoTextField
          id={p.id('paymentDate')}
          label="Zahlungsdatum"
          type="date"
          required
          value={v.paymentDate}
          onValueChange={(value) => form.handleChange(p.key, 'paymentDate', value)}
          issues={p.issuesFor('paymentDate')}
          onFix={fix}
        />
        {promoted('serviceDate') && <ServiceDate form={form} p={p} />}
      </div>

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
        {p.shows('projectId') && (
          <ProjectPicker
            name={p.id('projectId')}
            label="Project (optional)"
            catalog={catalog}
            value={v.projectId}
            onValueChange={(id) => form.handleChange(p.key, 'projectId', id)}
          />
        )}
        <ProtoTextField
          id={p.id('description')}
          label="Beschreibung"
          required={p.field('description').state === 'required'}
          multiline
          value={v.description}
          onValueChange={(value) => form.handleChange(p.key, 'description', value)}
          issues={p.issuesFor('description')}
          onFix={fix}
        />
        <ReceiptInput form={form} id="proto-receipt" />
      </div>

      <AmountBlock form={form} position={p} />

      <div className="flex flex-col gap-3 md:col-span-2 md:col-start-2">
        {(promoted('businessShare') || promoted('deductible')) && (
          <div className="flex flex-wrap gap-4">
            {promoted('businessShare') && <Share form={form} p={p} />}
            {promoted('deductible') && <Deductible form={form} p={p} />}
          </div>
        )}
        {hiddenExtras.length > 0 && (
          <details className="rounded-temp-control border border-temp-divider bg-temp-surface p-3">
            <summary className="cursor-pointer font-medium">
              Mehr: {hiddenExtras.map((n) => LABELS[n]).join(', ')}
            </summary>
            <div className="mt-3 flex flex-wrap gap-4">
              {hiddenExtras.includes('serviceDate') && <ServiceDate form={form} p={p} />}
              {hiddenExtras.includes('businessShare') && <Share form={form} p={p} />}
              {hiddenExtras.includes('deductible') && <Deductible form={form} p={p} />}
            </div>
          </details>
        )}
        <div className="flex flex-wrap gap-x-6">
          {p.shows('billable') && (
            <ProtoCheckbox
              id={p.id('billable')}
              label="Billable"
              checked={v.billable}
              onCheckedChange={(value) => form.handleChange(p.key, 'billable', value)}
              issues={p.issuesFor('billable')}
              onFix={fix}
            />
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
        </div>
        {v.isAsset && p.shows('isAsset') && <AssetSection form={form} position={p} />}
        <IssueList id="proto-issues" issues={p.otherIssues} onFix={fix} />
        <SaveBar form={form} onCancel={onCancel} />
      </div>
    </form>
  );
}

const LABELS: Record<string, string> = {
  serviceDate: 'Leistungsdatum',
  businessShare: 'Betrieblicher Anteil',
  deductible: 'Abzugsfähigkeit',
};

/** Shown outside "Mehr": required, has issues, touched, or suggested away from 100 %. */
function prominent(p: PositionView, name: string): boolean {
  if (!p.shows(name)) return false;
  if (p.field(name).state === 'required') return true;
  if (p.issuesFor(name).length > 0 || p.touched.includes(name)) return true;
  const s = p.field(name).suggestion;
  return typeof s === 'number' && s !== 10000;
}

type PartProps = { form: PrototypeForm; p: PositionView };

function ServiceDate({ form, p }: PartProps): ReactElement {
  return (
    <ProtoTextField
      id={p.id('serviceDate')}
      label="Leistungsdatum"
      type="date"
      required={p.field('serviceDate').state === 'required'}
      value={p.values.serviceDate}
      onValueChange={(value) => form.handleChange(p.key, 'serviceDate', value)}
      issues={p.issuesFor('serviceDate')}
      onFix={(f) => form.handleFix(p.key, f)}
    />
  );
}

function Share(props: PartProps): ReactElement {
  return <PercentField {...props} name="businessShare" label="Betrieblicher Anteil" />;
}

function Deductible(props: PartProps): ReactElement {
  return <PercentField {...props} name="deductible" label="Abzugsfähigkeit" />;
}
