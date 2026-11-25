import { expect, test } from 'bun:test';
import { suggestName } from './users.service';

test('T-NAME-01 suggestName', () => {
  expect(suggestName('julia.beispiel@x')).toBe('Julia Beispiel');
  expect(suggestName('max_mustermann+dreck@x')).toBe('Max Mustermann Dreck');
  expect(suggestName('anna-lena@x.at')).toBe('Anna Lena');
  expect(suggestName('@x')).toBe('Admin');
});
