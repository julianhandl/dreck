import { describe, expect, test } from 'bun:test';
import type { Me } from '@dreck/shared/api/me';
import { draftOf, emailChanged, profileChanges } from './useProfileForm';

const me: Me = {
  id: 1,
  name: 'Ada',
  email: 'ada@example.com',
  role: 'admin',
  language: null,
  teamUi: false,
};

describe('useProfileForm', () => {
  test('T-H-05 password field appears only with a changed email', () => {
    const draft = draftOf(me);
    expect(emailChanged(me, draft)).toBe(false);
    expect(emailChanged(me, { ...draft, name: 'Other' })).toBe(false);
    expect(emailChanged(me, { ...draft, email: 'new@example.com' })).toBe(true);
  });

  test('T-H-05 a change of letter case only counts as a change', () => {
    expect(emailChanged(me, { ...draftOf(me), email: 'Ada@example.com' })).toBe(true);
  });

  test('T-H-05 only changed fields go to the API, the password with a new email', () => {
    const draft = draftOf(me);
    expect(profileChanges(me, draft)).toEqual({});
    expect(profileChanges(me, { ...draft, name: ' Bob ', language: 'de' })).toEqual({
      name: 'Bob',
      language: 'de',
    });
    expect(profileChanges(me, { ...draft, email: 'n@x.de' }, 'secret')).toEqual({
      email: 'n@x.de',
      currentPassword: 'secret',
    });
    expect(profileChanges({ ...me, language: 'en' }, { ...draft, language: 'instance' })).toEqual({
      language: null,
    });
  });
});
