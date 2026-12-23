// PROTOTYPE – throwaway, branch prototype/ausgaben-formular. Three variants of the expense form, switchable via ?variant=, on /expenses.
// Small parts shared by the variants: fields with issues, issue lists, "wird geprüft", state panel.

import { Field } from '@base-ui/react/field';
import { Select as BaseSelect } from '@base-ui/react/select';
import type { HTMLAttributes, ReactElement, ReactNode } from 'react';
import { Button } from '@/ui/Button';
import { CheckIcon, ChevronDownIcon } from '@/ui/icons';
import type { FieldState, Fix, Issue, Option } from './fake-assess';
import type { PositionView, PrototypeForm } from './usePrototypeForm';

const INPUT =
  'min-h-11 w-full rounded-temp-control border border-temp-border bg-temp-surface px-3 placeholder:text-temp-ink-muted data-invalid:border-temp-danger';

type IssueNoteProps = {
  /** The issue to show. */
  issue: Issue;
  /** Called with the fix when the user clicks "Übernehmen". */
  onFix: (fix: Fix[]) => void;
};

/**
 * One issue: severity as text (not colour only), message, resolution and an optional "Übernehmen".
 * @example <IssueNote issue={issue} onFix={(fix) => form.handleFix(key, fix)} />
 */
export function IssueNote({ issue, onFix }: IssueNoteProps): ReactElement {
  const error = issue.severity === 'error';
  return (
    <span
      className={`flex flex-wrap items-baseline gap-x-2 border-l-4 py-0.5 pl-2 text-sm ${error ? 'border-temp-danger' : 'border-temp-warning'}`}
    >
      <span className={`font-semibold ${error ? 'text-temp-danger' : 'text-temp-warning'}`}>
        {error ? 'Fehler:' : 'Hinweis:'}
      </span>
      <span>{issue.message}</span>
      <span className="text-temp-ink-muted">{issue.resolution}</span>
      {issue.fix && (
        <Button
          variant="link"
          size="sm"
          className="min-h-6 px-0"
          onClick={() => onFix(issue.fix ?? [])}
        >
          Übernehmen
        </Button>
      )}
    </span>
  );
}

type IssuesProps = {
  /** Issues of one field. */
  issues: Issue[];
  /** Called with the fix of an issue. */
  onFix: (fix: Fix[]) => void;
};

/**
 * Issues below a field, inside `Field.Description` so the control is described by them.
 * @example <FieldIssues issues={p.issuesFor('taxMinor')} onFix={fix} />
 */
function FieldIssues({ issues, onFix }: IssuesProps): ReactElement | null {
  if (issues.length === 0) return null;
  return (
    <Field.Description render={<span />} className="flex flex-col gap-1">
      {issues.map((issue) => (
        <IssueNote key={issue.code} issue={issue} onFix={onFix} />
      ))}
    </Field.Description>
  );
}

type ProtoTextFieldProps = {
  /** Control id, also the focus target of an issue. */
  id: string;
  label: string;
  /** Label only for screen readers, e.g. in a table row. */
  hideLabel?: boolean;
  /** Required by the service, marked with `*`. */
  required?: boolean;
  type?: 'text' | 'date';
  multiline?: boolean;
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  value: string;
  onValueChange: (value: string) => void;
  /** Blur, e.g. to assess after a typed amount. */
  onBlur?: () => void;
  /** Text before the input, e.g. `€`. */
  prefix?: ReactNode;
  /** Text after the input, e.g. `%`. */
  suffix?: ReactNode;
  /** Hint below the input, e.g. the computed amount or "zurücksetzen". */
  description?: ReactNode;
  /** Issues of this field. */
  issues?: Issue[];
  /** Called with the fix of an issue. */
  onFix?: (fix: Fix[]) => void;
  inputClassName?: string;
};

/**
 * Labelled input with its issues linked via `aria-describedby` and `aria-invalid` on errors.
 * @example <ProtoTextField id={p.id('description')} label="Beschreibung" value={v} onValueChange={set} />
 */
export function ProtoTextField({
  id,
  label,
  hideLabel = false,
  required = false,
  type = 'text',
  multiline = false,
  inputMode,
  value,
  onValueChange,
  onBlur,
  prefix,
  suffix,
  description,
  issues = [],
  onFix = () => {},
  inputClassName = '',
}: ProtoTextFieldProps): ReactElement {
  return (
    <Field.Root
      invalid={issues.some((i) => i.severity === 'error')}
      className="flex flex-col gap-1"
    >
      <Field.Label className={hideLabel ? 'sr-only' : 'font-medium'}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </Field.Label>
      <span className="flex items-center gap-2">
        {prefix}
        <Field.Control
          id={id}
          type={multiline ? undefined : type}
          aria-required={required || undefined}
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          onValueChange={onValueChange}
          onBlur={onBlur}
          render={multiline ? <textarea rows={2} /> : undefined}
          className={`${INPUT} ${multiline ? 'py-2' : ''} ${inputClassName}`}
        />
        {suffix}
      </span>
      {description && (
        <Field.Description render={<span />} className="text-sm text-temp-ink-muted">
          {description}
        </Field.Description>
      )}
      <FieldIssues issues={issues} onFix={onFix} />
    </Field.Root>
  );
}

type ProtoSelectProps = {
  id: string;
  label: string;
  hideLabel?: boolean;
  required?: boolean;
  /** `''` = nothing chosen yet. */
  value: string;
  /** Options from assess, with their `hint`. */
  options: Option[];
  onValueChange: (value: string) => void;
  issues?: Issue[];
  onFix?: (fix: Fix[]) => void;
  /** Shows the hint of the chosen option below the trigger. */
  showHint?: boolean;
  className?: string;
};

/**
 * Dropdown (Base UI Select) with option hints in the popup and the chosen hint below.
 * @example <ProtoSelect id={p.id('category')} label="Kategorie" value={v} options={opts} onValueChange={set} />
 */
export function ProtoSelect({
  id,
  label,
  hideLabel = false,
  required = false,
  value,
  options,
  onValueChange,
  issues = [],
  onFix = () => {},
  showHint = true,
  className = '',
}: ProtoSelectProps): ReactElement {
  const items = value === '' ? [{ value: '', label: 'Bitte wählen …' }, ...options] : options;
  const hint = options.find((o) => o.value === value)?.hint;
  return (
    <Field.Root
      invalid={issues.some((i) => i.severity === 'error')}
      className="flex flex-col gap-1"
    >
      <BaseSelect.Root
        items={items}
        value={value}
        onValueChange={(next) => next !== null && next !== '' && onValueChange(next)}
      >
        <BaseSelect.Label className={hideLabel ? 'sr-only' : 'font-medium'}>
          {label}
          {required && <span aria-hidden="true"> *</span>}
        </BaseSelect.Label>
        <BaseSelect.Trigger
          id={id}
          className={`flex min-h-11 w-full min-w-40 items-center justify-between gap-3 rounded-temp-control border border-temp-border bg-temp-surface px-3 text-left hover:bg-temp-band data-invalid:border-temp-danger ${className}`}
        >
          <BaseSelect.Value />
          <BaseSelect.Icon>
            <ChevronDownIcon />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner
            className="z-20 outline-hidden"
            sideOffset={4}
            alignItemWithTrigger={false}
          >
            <BaseSelect.Popup className="max-w-md min-w-(--anchor-width) rounded-temp-control border border-temp-divider bg-temp-surface p-1 text-temp-ink shadow-lg">
              <BaseSelect.List className="max-h-(--available-height) overflow-y-auto">
                {options.map((option) => (
                  <BaseSelect.Item
                    key={option.value}
                    value={option.value}
                    className="group grid cursor-default grid-cols-[1.25rem_1fr] items-center gap-x-2 rounded-temp-option py-2 pr-4 pl-3 outline-hidden select-none data-highlighted:bg-temp-selected data-highlighted:text-temp-on-selected"
                  >
                    <BaseSelect.ItemIndicator className="col-start-1">
                      <CheckIcon />
                    </BaseSelect.ItemIndicator>
                    <BaseSelect.ItemText className="col-start-2">
                      {option.label}
                    </BaseSelect.ItemText>
                    {option.hint && (
                      <span className="col-start-2 text-sm text-temp-ink-muted group-data-highlighted:text-temp-on-selected">
                        {option.hint}
                      </span>
                    )}
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
      {showHint && hint && (
        <Field.Description render={<span />} className="text-sm text-temp-ink-muted">
          {hint}
        </Field.Description>
      )}
      <FieldIssues issues={issues} onFix={onFix} />
    </Field.Root>
  );
}

type ProtoCheckboxProps = {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  issues?: Issue[];
  onFix?: (fix: Fix[]) => void;
};

/**
 * Native checkbox with its issues linked via `aria-describedby`.
 * @example <ProtoCheckbox id={p.id('isAsset')} label="Anlagegut" checked={v} onCheckedChange={set} />
 */
export function ProtoCheckbox({
  id,
  label,
  checked,
  onCheckedChange,
  issues = [],
  onFix = () => {},
}: ProtoCheckboxProps): ReactElement {
  return (
    <span className="flex flex-col gap-1">
      <label className="flex min-h-11 w-fit items-center gap-3">
        <input
          id={id}
          type="checkbox"
          className="size-5"
          checked={checked}
          aria-describedby={issues.length > 0 ? `${id}-issues` : undefined}
          aria-invalid={issues.some((i) => i.severity === 'error') || undefined}
          onChange={(event) => onCheckedChange(event.target.checked)}
        />
        {label}
      </label>
      {issues.length > 0 && (
        <span id={`${id}-issues`} className="flex flex-col gap-1">
          {issues.map((issue) => (
            <IssueNote key={issue.code} issue={issue} onFix={onFix} />
          ))}
        </span>
      )}
    </span>
  );
}

type IssueListProps = {
  /** Issues without a (visible) field. */
  issues: Issue[];
  onFix: (fix: Fix[]) => void;
  /** Focus target when save fails on such an issue. */
  id?: string;
};

/**
 * Issues that belong to no visible field, as a list above or below the form.
 * @example <IssueList issues={p.otherIssues} onFix={fix} />
 */
export function IssueList({ issues, onFix, id }: IssueListProps): ReactElement | null {
  if (issues.length === 0) return null;
  return (
    <ul id={id} tabIndex={-1} className="flex flex-col gap-1" aria-label="Weitere Hinweise">
      {issues.map((issue) => (
        <li key={issue.code}>
          <IssueNote issue={issue} onFix={onFix} />
        </li>
      ))}
    </ul>
  );
}

type PendingStatusProps = {
  /** Assess is running. */
  pending: boolean;
};

/**
 * Subtle "wird geprüft …" in a polite live region that is always in the DOM.
 * @example <PendingStatus pending={form.pending} />
 */
export function PendingStatus({ pending }: PendingStatusProps): ReactElement {
  return (
    <span role="status" className="min-h-5 text-sm text-temp-ink-muted">
      {pending ? 'wird geprüft …' : ''}
    </span>
  );
}

type SaveBarProps = {
  form: PrototypeForm;
  /** Closes the form; the prototype just drops `?variant`. */
  onCancel: () => void;
  /** Label of the save button. */
  label?: string;
};

/**
 * Save and cancel buttons with the save result in a live region.
 * @example <SaveBar form={form} onCancel={close} />
 */
export function SaveBar({ form, onCancel, label = 'Speichern' }: SaveBarProps): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary" type="submit" aria-disabled={form.saving}>
        {form.saving ? 'Prüfe …' : label}
      </Button>
      <Button onClick={onCancel}>Abbrechen</Button>
      <PendingStatus pending={form.pending && !form.saving} />
      <p role="status" className="text-sm empty:sr-only">
        {form.saveMessage}
      </p>
    </div>
  );
}

/** Text of a field state for the state panel. */
function stateText([name, field]: [string, FieldState]): string {
  const extra = [
    field.suggestion !== undefined ? `Vorschlag ${JSON.stringify(field.suggestion)}` : '',
    field.options ? `${field.options.length} Optionen` : '',
  ].filter(Boolean);
  return `${name}: ${field.state}${extra.length > 0 ? ` (${extra.join(', ')})` : ''}`;
}

type StatePanelProps = { form: PrototypeForm };

/**
 * Collapsible "Prototyp-Zustand": scenario, last assessment, touched fields, would-be payload.
 * @example <StatePanel form={form} />
 */
export function StatePanel({ form }: StatePanelProps): ReactElement {
  return (
    <details className="rounded-temp-control border border-temp-divider border-dashed bg-temp-surface p-4 text-sm">
      <summary className="cursor-pointer font-semibold">Prototyp-Zustand</summary>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[10rem_1fr]">
        <dt className="font-medium">Szenario</dt>
        <dd>
          {form.scenario} · {form.kind}
        </dd>
        {form.positions.map((p: PositionView, index) => (
          <PositionState key={p.key} position={p} index={index} />
        ))}
        <dt className="font-medium">Payload (POST)</dt>
        <dd>
          <pre className="overflow-x-auto whitespace-pre-wrap">
            {form.payload
              ? JSON.stringify(form.payload, null, 2)
              : '– erst nach „Speichern“ ohne Fehler –'}
          </pre>
        </dd>
      </dl>
    </details>
  );
}

function PositionState({
  position: p,
  index,
}: {
  position: PositionView;
  index: number;
}): ReactElement {
  return (
    <>
      <dt className="font-medium">Position {index + 1}</dt>
      <dd className="flex flex-col gap-1">
        <span>Touched: {p.touched.join(', ') || '–'}</span>
        <span>
          Beträge: netto {p.amounts.netMinor}, Steuer {p.amounts.taxMinor} (berechnet{' '}
          {p.amounts.computedTaxMinor}), brutto {p.amounts.grossMinor}, Satz {p.rateBasisPoints} bp
        </span>
        <span>Felder: {Object.entries(p.assessment.fields).map(stateText).join(' · ')}</span>
        <span>
          Issues:{' '}
          {p.assessment.issues
            .map((i) => `${i.severity} ${i.code} → ${i.field ?? '–'}`)
            .join(' · ') || '–'}
        </span>
      </dd>
    </>
  );
}
