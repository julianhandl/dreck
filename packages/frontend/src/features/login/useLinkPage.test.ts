import { describe, expect, test } from 'bun:test';
import { messages } from '@dreck/shared/i18n';
import { linkView, validateLinkForm } from './useLinkPage';

const t = messages.de.login.form;
const retry = (): void => {};

describe('useLinkPage', () => {
  test('T-H-03 valid link shows the form, with the e-mail for invite and reset', () => {
    expect(linkView({ status: 'ready', data: { email: null } })).toEqual({
      kind: 'form',
      email: null,
    });
    expect(linkView({ status: 'ready', data: { email: 'a@b.at' } })).toEqual({
      kind: 'form',
      email: 'a@b.at',
    });
  });

  test('T-H-03 invalid link and finished setup', () => {
    expect(linkView({ status: 'error', code: 'link_invalid', retry })).toEqual({ kind: 'invalid' });
    expect(linkView({ status: 'error', code: 'setup_done', retry })).toEqual({
      kind: 'setupDone',
    });
  });

  test('T-H-03 setup without e-mail is a field error', () => {
    expect(validateLinkForm('setup', { password: 'x'.repeat(15) }, t)).toEqual({
      email: t.errorEmail,
    });
    expect(validateLinkForm('reset', { password: 'x'.repeat(15) }, t)).toEqual({});
    expect(validateLinkForm('invite', { password: 'x'.repeat(15) }, t)).toEqual({});
    expect(validateLinkForm('invite', { password: 'x'.repeat(14) }, t)).toEqual({
      password: t.errorShort,
    });
  });

  test('T-H-03 password shorter than 15 or longer than 256 is a field error', () => {
    expect(validateLinkForm('reset', { password: 'x'.repeat(14) }, t)).toEqual({
      password: t.errorShort,
    });
    expect(validateLinkForm('reset', { password: 'x'.repeat(257) }, t)).toEqual({
      password: t.errorLong,
    });
    expect(validateLinkForm('setup', { email: 'a@b.at', password: 'x'.repeat(256) }, t)).toEqual(
      {},
    );
  });
});
