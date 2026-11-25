import { describe, expect, test } from 'bun:test';
import type { ApiToken } from '@dreck/shared/api/me';
import { INITIAL_TOKEN_STATE, lastUsedLabel, tokenReducer, visibleTokens } from './useApiTokens';

const token = (id: number): ApiToken => ({
  id,
  name: `t${id}`,
  createdAt: '2026-01-01T00:00:00Z',
  lastUsedAt: null,
});

describe('useApiTokens', () => {
  test('T-H-06 creating shows the secret once', () => {
    const created = tokenReducer(INITIAL_TOKEN_STATE, {
      type: 'created',
      name: 'CI',
      secret: 'dreck_abc',
    });
    expect(created.secret).toEqual({ name: 'CI', value: 'dreck_abc' });
    expect(tokenReducer(created, { type: 'dismissSecret' }).secret).toBeNull();
  });

  test('T-H-06 revoking removes the row and closes the confirmation', () => {
    const asked = tokenReducer(INITIAL_TOKEN_STATE, { type: 'askRevoke', token: token(2) });
    expect(asked.revoking?.id).toBe(2);
    const done = tokenReducer(asked, { type: 'revoked', id: 2 });
    expect(done.revoking).toBeNull();
    expect(visibleTokens([token(1), token(2)], done.hidden).map((t) => t.id)).toEqual([1]);
    expect(tokenReducer(asked, { type: 'cancelRevoke' }).hidden).toEqual([]);
  });

  test('last use reads never, today or n days ago', () => {
    const t = { never: 'nie', today: 'heute', daysAgo: (n: number) => `vor ${n} Tagen` };
    const now = Date.parse('2026-05-10T12:00:00Z');
    expect(lastUsedLabel(null, now, t)).toBe('nie');
    expect(lastUsedLabel('2026-05-10T08:00:00Z', now, t)).toBe('heute');
    expect(lastUsedLabel('2026-05-07T08:00:00Z', now, t)).toBe('vor 3 Tagen');
  });
});
