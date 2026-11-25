import { expect, test } from 'bun:test';
import { randomToken, sha256 } from './tokens';

test('randomToken is 32 bytes base64url and unique', () => {
  const token = randomToken();
  expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(randomToken()).not.toBe(token);
});

test('sha256 is lowercase hex', () => {
  expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});
