import { useState } from 'react';
import { api } from '@/api/api-client';
import type { RequestStatus } from './link-request';
import { DEFAULT_START_METHOD, type StartMethod } from './log-help/start-methods';
import { useLinkRequest } from './useLinkRequest';

type SetupPage = {
  method: StartMethod;
  setMethod: (method: StartMethod) => void;
  status: RequestStatus;
  /** The "Neuen Link in den Log schreiben" button is `aria-disabled`. */
  limited: boolean;
  handleWriteLink: () => Promise<void>;
};

/** State of the setup page: way of starting Dreck and the request for a new setup link. */
export function useSetupPage(): SetupPage {
  const [method, setMethod] = useState<StartMethod>(DEFAULT_START_METHOD);
  const { status, limited, handleRequest } = useLinkRequest(() => api.post('/auth/setup/link'));
  return { method, setMethod, status, limited, handleWriteLink: () => handleRequest() };
}
