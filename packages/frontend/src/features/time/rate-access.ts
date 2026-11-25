import type { TimeEntry } from '@dreck/shared/api/time-entries';

/** What a user may do with the Hourly Rate of a Time Entry. */
export type RateAccess = { visible: boolean; editable: boolean };

/**
 * The rate is visible when the API sent it (`money.see`, E45); correcting it needs
 * `catalog.write`, otherwise the PATCH is `403` (6.6).
 * @example rateAccess({ hourlyRateMinor: 9000 }, false) // { visible: true, editable: false }
 */
export function rateAccess(
  entry: Pick<TimeEntry, 'hourlyRateMinor'>,
  canWrite: boolean,
): RateAccess {
  const visible = entry.hourlyRateMinor !== undefined;
  return { visible, editable: visible && canWrite };
}
