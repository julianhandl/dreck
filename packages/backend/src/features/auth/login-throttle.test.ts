import { afterEach, beforeEach, expect, setSystemTime, test } from 'bun:test';
import { createKeyedThrottle, createLoginThrottle } from './login-throttle';

const START = new Date('2026-03-02T12:00:00Z');

beforeEach(() => setSystemTime(START));
afterEach(() => setSystemTime());

test('global throttle defaults to 10 failures per minute', () => {
  const throttle = createLoginThrottle();
  for (let i = 0; i < 9; i++) throttle.recordFailure();
  expect(throttle.retryAfterSeconds()).toBe(0);
  throttle.recordFailure();
  expect(throttle.retryAfterSeconds()).toBe(60);
  setSystemTime(new Date(START.getTime() + 61_000));
  expect(throttle.retryAfterSeconds()).toBe(0);
});

test('global throttle takes max and window', () => {
  const throttle = createLoginThrottle({ max: 2, windowMs: 10_000 });
  throttle.recordFailure();
  throttle.recordFailure();
  expect(throttle.retryAfterSeconds()).toBe(10);
});

test('keyed throttle blocks per key and expires', () => {
  const throttle = createKeyedThrottle({ max: 2, windowMs: 15 * 60_000 });
  throttle.recordFailure('a@x.at');
  expect(throttle.retryAfterSeconds('a@x.at')).toBe(0);
  throttle.recordFailure('a@x.at');
  expect(throttle.retryAfterSeconds('a@x.at')).toBe(900);
  expect(throttle.retryAfterSeconds('b@x.at')).toBe(0);
  setSystemTime(new Date(START.getTime() + 16 * 60_000));
  expect(throttle.retryAfterSeconds('a@x.at')).toBe(0);
});

test('keyed throttle forgets expired keys', () => {
  const throttle = createKeyedThrottle({ max: 1, windowMs: 1000 });
  throttle.recordFailure('old');
  setSystemTime(new Date(START.getTime() + 2000));
  throttle.recordFailure('new');
  expect(throttle.retryAfterSeconds('old')).toBe(0);
  expect(throttle.retryAfterSeconds('new')).toBe(1);
});
