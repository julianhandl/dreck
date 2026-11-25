import { describe, expect, test } from 'bun:test';
import { PasswordSchema, RedeemLinkSchema } from './auth';

const pw = 'x'.repeat(15);

describe('auth schemas', () => {
  test('PasswordSchema Grenzen 14/15/256/257', () => {
    expect(PasswordSchema.safeParse('x'.repeat(14)).success).toBe(false);
    expect(PasswordSchema.safeParse('x'.repeat(15)).success).toBe(true);
    expect(PasswordSchema.safeParse('x'.repeat(256)).success).toBe(true);
    expect(PasswordSchema.safeParse('x'.repeat(257)).success).toBe(false);
  });

  test('RedeemLinkSchema verlangt email genau bei setup', () => {
    const email = 'a@b.at';
    expect(RedeemLinkSchema.safeParse({ purpose: 'setup', password: pw }).success).toBe(false);
    expect(RedeemLinkSchema.safeParse({ purpose: 'setup', email, password: pw }).success).toBe(
      true,
    );
    expect(RedeemLinkSchema.safeParse({ purpose: 'invite', password: pw }).success).toBe(true);
    expect(RedeemLinkSchema.safeParse({ purpose: 'reset', email, password: pw }).success).toBe(
      false,
    );
    const r = RedeemLinkSchema.safeParse({ purpose: 'setup', password: pw });
    expect(r.error?.issues[0]?.path).toEqual(['email']);
  });
});
