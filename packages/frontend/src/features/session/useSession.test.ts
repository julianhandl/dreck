import { describe, expect, test } from 'bun:test';
import type { Me } from '@dreck/shared/api/me';
import { deriveSession } from './session-state';

const me: Me = { id: 1, name: 'A', email: 'a@x.de', role: 'admin', language: null, teamUi: false };
const retry = (): void => {};

describe('deriveSession', () => {
  test('setup required wins over /me', () => {
    expect(
      deriveSession({ status: 'ready', data: { required: true } }, { status: 'loading' }),
    ).toEqual({
      status: 'setup',
    });
  });

  test('setup check pending or offline is passed through', () => {
    const ready = { status: 'ready', data: me } as const;
    expect(deriveSession({ status: 'loading' }, ready)).toEqual({ status: 'loading' });
    expect(deriveSession({ status: 'offline', retry }, ready).status).toBe('offline');
  });

  test('no setup needed: state of /me', () => {
    const setup = { status: 'ready', data: { required: false } } as const;
    expect(deriveSession(setup, { status: 'loading' })).toEqual({ status: 'loading' });
    expect(deriveSession(setup, { status: 'ready', data: me })).toEqual({
      status: 'ready',
      data: me,
    });
  });
});
