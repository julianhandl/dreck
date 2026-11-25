import { afterEach, beforeEach, expect, setSystemTime, test } from 'bun:test';
import { ApiError } from '@/http/api-error';
import { createTestDb, insertUser } from '@/test/test-db';
import { createApiToken, deleteApiToken, findTokenUser, listApiTokens } from './api-tokens.service';
import { sha256 } from './tokens';

const START = new Date('2026-03-02T12:00:00Z');

beforeEach(() => setSystemTime(START));
afterEach(() => setSystemTime());

test('the secret is returned once and only its hash is stored', async () => {
  const db = await createTestDb();
  const { token, secret } = createApiToken(db, 1, 'CI');
  expect(secret).toStartWith('dreck_');
  expect(token).toEqual({
    id: expect.any(Number),
    name: 'CI',
    createdAt: START.toISOString(),
    lastUsedAt: null,
  });
  expect(db.$client.query('SELECT token_hash FROM api_tokens').all()).toEqual([
    { token_hash: sha256(secret) },
  ]);
  expect(findTokenUser(db, secret)).toBe(1);
  expect(findTokenUser(db, 'dreck_unknown')).toBeUndefined();
});

test('lists the newest first', async () => {
  const db = await createTestDb();
  createApiToken(db, 1, 'old');
  setSystemTime(new Date(START.getTime() + 5000));
  createApiToken(db, 1, 'new');
  expect(listApiTokens(db, 1).map((t) => t.name)).toEqual(['new', 'old']);
});

test('deleting an unknown or foreign token is not_found', async () => {
  const db = await createTestDb();
  const other = insertUser(db, { email: 'a@x.at' });
  const { token } = createApiToken(db, other, 'theirs');
  expect(() => deleteApiToken(db, 1, token.id)).toThrow(ApiError);
  expect(() => deleteApiToken(db, 1, 999)).toThrow('not found');
  deleteApiToken(db, other, token.id);
  expect(listApiTokens(db, other)).toEqual([]);
});

test('a deactivated user cannot use a token', async () => {
  const db = await createTestDb();
  const userId = insertUser(db, { email: 'a@x.at', deactivated: true });
  expect(findTokenUser(db, createApiToken(db, userId, 'x').secret)).toBeUndefined();
});

test('last_used_at is updated at most once an hour', async () => {
  const db = await createTestDb();
  const { token, secret } = createApiToken(db, 1, 'CI');
  const lastUsed = (): string | null => listApiTokens(db, 1)[0]?.lastUsedAt ?? null;

  findTokenUser(db, secret);
  expect(lastUsed()).toBe(START.toISOString());

  setSystemTime(new Date(START.getTime() + 59 * 60_000));
  findTokenUser(db, secret);
  expect(lastUsed()).toBe(START.toISOString());

  const later = new Date(START.getTime() + 61 * 60_000);
  setSystemTime(later);
  findTokenUser(db, secret);
  expect(lastUsed()).toBe(later.toISOString());
  expect(token.id).toBeGreaterThan(0);
});
