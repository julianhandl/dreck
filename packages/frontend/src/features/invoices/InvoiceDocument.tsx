import type { Invoice } from '@dreck/shared/api/invoices';
import { messages as allMessages } from '@dreck/shared/i18n';
import type { ReactElement } from 'react';
import { DocumentView } from '@/features/documents/DocumentView';
import { formatDate, formatDateRange } from '@/format/date';
import { useSettings } from '@/settings/useSettings';

type InvoiceDocumentProps = {
  /** The Invoice to show and print. */
  invoice: Invoice;
};

/**
 * The Invoice as the Customer gets it, always in the instance language (E76): number, dates, due date and service period around the
 * shared document. It is the only part of the page that prints.
 * @example <InvoiceDocument invoice={invoice} />
 */
export function InvoiceDocument({ invoice }: InvoiceDocumentProps): ReactElement {
  const { language } = useSettings();
  const t = allMessages[language].invoices.document;
  const date = (d: string): string => formatDate(d, language);
  const { periodFrom, periodTo } = invoice;
  let period: string | null = null;
  if (periodFrom && periodTo) period = formatDateRange(periodFrom, periodTo, language);
  else if (periodFrom ?? periodTo) period = date(periodFrom ?? periodTo ?? '');

  return (
    <DocumentView
      {...invoice}
      title={t.title}
      numberLabel={t.number}
      dates={[
        { label: t.issueDate, value: date(invoice.issueDate) },
        {
          label: t.dueDate,
          value: invoice.dueDate === invoice.issueDate ? t.uponReceipt : date(invoice.dueDate),
        },
        ...(period ? [{ label: t.period, value: period }] : []),
      ]}
    />
  );
}
