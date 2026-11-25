import { describe, expect, test } from 'bun:test';
import { ApiError, NetworkError } from '@/api/api-client';
import { isLimited, statusForError } from './link-request';
import { DEFAULT_START_METHOD } from './log-help/start-methods';

describe('useSetupPage', () => {
  test('T-H-02 the start method defaults to Docker Desktop', () => {
    expect(DEFAULT_START_METHOD).toBe('desktop');
  });

  test('T-H-02 429 gives the seconds from the server and disables the button', () => {
    const error = new ApiError({
      code: 'rate_limited',
      message: 'x',
      details: { retryAfterSeconds: 42 },
    });
    const status = statusForError(error);
    expect(status).toEqual({ kind: 'limited', seconds: 42 });
    expect(status && isLimited(status)).toBe(true);
  });

  test('T-H-02 after the limit the button is active again', () => {
    expect(isLimited({ kind: 'limitOver' })).toBe(false);
    expect(isLimited({ kind: 'sent' })).toBe(false);
  });

  test('T-H-02 no connection and other API errors become a status, unknown errors do not', () => {
    expect(statusForError(new NetworkError('x'))).toEqual({ kind: 'offline' });
    expect(statusForError(new ApiError({ code: 'setup_done', message: 'x' }))).toEqual({
      kind: 'error',
      code: 'setup_done',
    });
    expect(statusForError(new Error('boom'))).toBeNull();
  });
});
