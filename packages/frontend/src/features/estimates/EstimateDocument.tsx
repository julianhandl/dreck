import type { Estimate } from '@dreck/shared/api/estimates';
import { messages as allMessages } from '@dreck/shared/i18n';
import type { ReactElement } from 'react';
import { DocumentView } from '@/features/documents/DocumentView';
import { formatDate } from '@/format/date';
import { useSettings } from '@/settings/useSettings';

type EstimateDocumentProps = {
  /** The Estimate to show and print. */
  estimate: Estimate;
};

/**
 * The Estimate as the Customer gets it, always in the instance language (E76): number, estimate date and validity around the shared
 * document. It is the only part of the page that prints.
 * @example <EstimateDocument estimate={estimate} />
 */
export function EstimateDocument({ estimate }: EstimateDocumentProps): ReactElement {
  const { language } = useSettings();
  const t = allMessages[language].estimates.document;

  return (
    <DocumentView
      {...estimate}
      title={t.title}
      numberLabel={t.number}
      dates={[
        { label: t.issueDate, value: formatDate(estimate.issueDate, language) },
        ...(estimate.validUntil
          ? [{ label: t.validUntil, value: formatDate(estimate.validUntil, language) }]
          : []),
      ]}
    />
  );
}
