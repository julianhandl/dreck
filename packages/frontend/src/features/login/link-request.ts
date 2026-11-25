import type { ApiErrorCode } from '@dreck/shared/api-errors';
import { ApiError, NetworkError } from '@/api/api-client';

/** State of a request that writes a link into the log (setup link, reset link). */
export type RequestStatus =
  | { kind: 'idle' }
  | { kind: 'sent' }
  | { kind: 'limited'; seconds: number }
  | { kind: 'limitOver' }
  | { kind: 'offline' }
  | { kind: 'error'; code: ApiErrorCode };

/** Maps a failed request to a status; `null` for errors that are not API errors. */
export function statusForError(error: unknown): RequestStatus | null {
  if (error instanceof NetworkError) return { kind: 'offline' };
  if (!(error instanceof ApiError)) return null;
  if (error.code === 'rate_limited') {
    const seconds = Number(error.details.retryAfterSeconds);
    return { kind: 'limited', seconds: Number.isFinite(seconds) && seconds > 0 ? seconds : 1 };
  }
  return { kind: 'error', code: error.code };
}

/** The button stays inactive while the server limits the requests. */
export function isLimited(status: RequestStatus): boolean {
  return status.kind === 'limited';
}
