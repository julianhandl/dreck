import { useState } from 'react';
import { api } from '@/api/api-client';
import type { RequestStatus } from './link-request';
import { DEFAULT_START_METHOD, type StartMethod } from './log-help/start-methods';
import { useLinkRequest } from './useLinkRequest';

type ForgotPage = {
  method: StartMethod;
  setMethod: (method: StartMethod) => void;
  status: RequestStatus;
  /** The "Link anfordern" button is `aria-disabled`. */
  limited: boolean;
  /** The request went through; the page shows the answer card with the three steps. */
  sent: boolean;
  handleSubmit: (values: { email?: unknown }) => Promise<void>;
};

/** State of the forgot page: the e-mail form, then the answer with the steps. */
export function useForgotPage(): ForgotPage {
  const [method, setMethod] = useState<StartMethod>(DEFAULT_START_METHOD);
  const { status, limited, handleRequest } = useLinkRequest((email) =>
    api.post('/auth/forgot', { email }),
  );
  return {
    method,
    setMethod,
    status,
    limited,
    sent: status.kind === 'sent',
    handleSubmit: (values) => handleRequest(String(values.email ?? '').trim()),
  };
}
