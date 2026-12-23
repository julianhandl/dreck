// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.
// Question: how do live gross/net/tax/share, category, Steuerart, Project, Anlagegut and Beleg fit
// into the form; how are assess issues and "wird geprüft" shown; how does `none` and AT-KU look?

import type { ReactElement } from 'react';
import type { Catalog } from '@/catalog/useCatalog';
import { StatePanel } from './PrototypeFields';
import { PrototypeSwitcher } from './PrototypeSwitcher';
import { usePrototypeForm } from './usePrototypeForm';
import type { PrototypeParams, Variant } from './usePrototypeParams';
import { VariantA } from './VariantA';
import { VariantB } from './VariantB';
import { VariantC } from './VariantC';

type PrototypeExpenseFormProps = {
  /** Params from `usePrototypeParams`, variant set. */
  params: PrototypeParams & { variant: Variant };
  catalog: Catalog;
  today: string;
};

/**
 * The chosen prototype variant with its state panel and the floating switcher. Remounts on
 * scenario/kind change so every switch starts from a clean draft.
 * @example <PrototypeExpenseForm params={params} catalog={catalog} today={today} />
 */
export function PrototypeExpenseForm(props: PrototypeExpenseFormProps): ReactElement {
  const { params } = props;
  return (
    <>
      <PrototypeVariant key={`${params.scenario}-${params.kind}`} {...props} />
      <PrototypeSwitcher params={params} />
    </>
  );
}

function PrototypeVariant({ params, catalog, today }: PrototypeExpenseFormProps): ReactElement {
  const form = usePrototypeForm({ scenario: params.scenario, kind: params.kind, today });
  const handleCancel = (): void => params.update({ variant: null });
  const variantProps = { form, catalog, onCancel: handleCancel };
  return (
    <div className="flex flex-col gap-4 pb-24">
      {params.variant === 'A' && <VariantA {...variantProps} />}
      {params.variant === 'B' && <VariantB {...variantProps} />}
      {params.variant === 'C' && <VariantC {...variantProps} />}
      <StatePanel form={form} />
    </div>
  );
}
