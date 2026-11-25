import { describe, expect, test } from 'bun:test';
import { resolveLanguage } from './resolve-language';

describe('resolveLanguage', () => {
  test('own language wins', () => {
    expect(resolveLanguage({ language: 'en' }, { language: 'de' }, 'de')).toBe('en');
  });
  test('null = like the instance', () => {
    expect(resolveLanguage({ language: null }, { language: 'de' }, 'en')).toBe('de');
  });
  test('before login: browser', () => {
    expect(resolveLanguage(null, null, 'en')).toBe('en');
  });
});
