import { useEffect, useState } from 'react';
import { ApiError } from '@/api/api-client';
import { isLimited, type RequestStatus, statusForError } from './link-request';

type LinkRequest = {
  status: RequestStatus;
  /** True while the server limits the requests (`429`); the button is `aria-disabled`. */
  limited: boolean;
  handleRequest: (email?: string) => Promise<void>;
};

/**
 * Runs a request that writes a link into the log. `429` shows the seconds from the server
 * (no countdown) and frees the button after that time; `setup_done` reloads the page, so the
 * session check shows the app.
 */
export function useLinkRequest(send: (email?: string) => Promise<void>): LinkRequest {
  const [status, setStatus] = useState<RequestStatus>({ kind: 'idle' });
  const limited = isLimited(status);

  useEffect(() => {
    if (status.kind !== 'limited') return;
    const timer = window.setTimeout(() => setStatus({ kind: 'limitOver' }), status.seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function handleRequest(email?: string): Promise<void> {
    if (limited) return;
    try {
      await send(email);
      setStatus({ kind: 'sent' });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'setup_done') {
        window.location.reload();
        return;
      }
      const next = statusForError(error);
      if (next === null) throw error;
      setStatus(next);
    }
  }

  return { status, limited, handleRequest };
}
