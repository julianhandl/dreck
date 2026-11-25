import { describe, expect, test } from 'bun:test';
import { ApiError } from '@/api/api-client';
import { statusForError } from './link-request';

describe('useForgotPage', () => {
  test('T-H-04 429 without seconds still limits for one second', () => {
    const error = new ApiError({ code: 'rate_limited', message: 'x' });
    expect(statusForError(error)).toEqual({ kind: 'limited', seconds: 1 });
  });

  test('T-H-04 a bad e-mail form is an error status, the form stays', () => {
    const error = new ApiError({ code: 'validation_failed', message: 'x' });
    expect(statusForError(error)).toEqual({ kind: 'error', code: 'validation_failed' });
  });
});
