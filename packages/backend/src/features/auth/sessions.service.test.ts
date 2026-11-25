import { afterEach, beforeEach, expect, setSystemTime, test } from 'bun:test';
import { createTestDb, insertUser } from '@/test/test-db';
import {
  createSession,
  deleteAllSessions,
  deleteOtherSessions,
  deleteSession,
  findSession,
} from './sessions.service';
import { sha256 } from './tokens';

const DAY_MS = 24 * 60 * 60 * 1000;
const START = new Date('2026-03-02T12:00:00Z');

beforeEach(() => setSystemTime(START));
afterEach(() => setSystemTime());

test('stores the hash, not the cookie value', async () => {
  const db = await createTestDb();
  const cookie = createSession(db, 1);
  const rows = db.$client.query('SELECT id_hash FROM sessions').all();
  expect(rows).toEqual([{ id_hash: sha256(cookie) }]);
  expect(findSession(db, cookie)).toEqual({ idHash: sha256(cookie), userId: 1 });
  expect(findSession(db, 'unknown')).toBeUndefined();
});

test('a session lasts 90 days fixed', async () => {
  const db = await createTestDb();
  const cookie = createSession(db, 1);
  setSystemTime(new Date(START.getTime() + 89 * DAY_MS));
  expect(findSession(db, cookie)).toBeDefined();
  setSystemTime(new Date(START.getTime() + 90 * DAY_MS + 1000));
  expect(findSession(db, cookie)).toBeUndefined();
});

test('a deactivated user has no session', async () => {
  const db = await createTestDb();
  const userId = insertUser(db, { email: 'a@x.at', deactivated: true });
  expect(findSession(db, createSession(db, userId))).toBeUndefined();
});

test('delete one, others and all sessions', async () => {
  const db = await createTestDb();
  const other = insertUser(db, { email: 'a@x.at' });
  const keep = createSession(db, 1);
  const drop = createSession(db, 1);
  const foreign = createSession(db, other);

  deleteOtherSessions(db, 1, sha256(keep));
  expect(findSession(db, keep)).toBeDefined();
  expect(findSession(db, drop)).toBeUndefined();
  expect(findSession(db, foreign)).toBeDefined();

  deleteSession(db, sha256(keep));
  expect(findSession(db, keep)).toBeUndefined();

  deleteAllSessions(db, other);
  expect(findSession(db, foreign)).toBeUndefined();
});
