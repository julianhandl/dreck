import { expect, test } from 'bun:test';
import { DUMMY_HASH, hashPassword, verifyPassword } from './passwords';

test('hash verifies only the right password', async () => {
  const hash = await hashPassword('correct horse battery');
  expect(hash).toStartWith('$argon2id$');
  expect(await verifyPassword('correct horse battery', hash)).toBe(true);
  expect(await verifyPassword('wrong', hash)).toBe(false);
});

test('verifyPassword treats a malformed hash as a mismatch', async () => {
  expect(await verifyPassword('x', 'not-a-hash')).toBe(false);
});

test('DUMMY_HASH is a valid argon2id hash', () => {
  expect(DUMMY_HASH).toStartWith('$argon2id$');
});
