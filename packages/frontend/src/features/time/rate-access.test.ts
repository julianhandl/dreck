import { describe, expect, test } from 'bun:test';
import { rateAccess } from './rate-access';

describe('rateAccess', () => {
  test('T-FE-RATE-01 without money.see the rate is neither shown nor editable', () => {
    expect(rateAccess({}, true)).toEqual({ visible: false, editable: false });
  });

  test('T-FE-RATE-02 with money.see but without catalog.write it is read-only', () => {
    expect(rateAccess({ hourlyRateMinor: 9000 }, false)).toEqual({
      visible: true,
      editable: false,
    });
  });

  test('T-FE-RATE-03 with both it is editable', () => {
    expect(rateAccess({ hourlyRateMinor: 9000 }, true)).toEqual({ visible: true, editable: true });
  });
});
