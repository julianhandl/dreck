import { type Actor, can, type MemberFlags } from '@dreck/shared/access';
import type { Customer as CustomerResponse } from '@dreck/shared/api/customers';
import type { Project as ProjectResponse } from '@dreck/shared/api/projects';
import type { Report } from '@dreck/shared/api/reports';
import type { TimeEntry as TimeEntryResponse } from '@dreck/shared/api/time-entries';
import type { TimeEntry } from '@/features/time-entries/time-entries.table';

/** Customer as the actor may read it: Members get `id`, `name`, `archived` only (E45). */
export function toCustomerResponse(customer: CustomerResponse, actor: Actor): CustomerResponse {
  if (actor.role !== 'member') return customer;
  const { id, name, archived } = customer;
  return { id, name, archived };
}

/**
 * Project without the fields the actor lacks rights for (they are absent, never `null`);
 * `locked` marks a Project without access that holds the Member's own entries (E40).
 */
export function toProjectResponse(
  project: ProjectResponse,
  actor: Actor,
  flags: MemberFlags,
  locked = false,
): ProjectResponse {
  const { hourlyRateMinor, budget, tasks, ...rest } = project;
  const writes = can(actor, flags, 'catalog.write');
  const seesBudget =
    can(actor, flags, 'budget.see') &&
    (budget?.type !== 'amount' || can(actor, flags, 'money.see'));
  return {
    ...rest,
    ...(writes && { hourlyRateMinor }),
    ...(seesBudget && { budget }),
    ...(locked && actor.role === 'member' && { locked: true as const }),
    tasks: writes ? tasks : tasks.map(({ hourlyRateMinor: _rate, ...task }) => task),
  };
}

/**
 * API shape of a Time Entry: `runningSince` as ISO 8601 in UTC; the rate fields are absent
 * without `money.see` (E45).
 */
export function toTimeEntryResponse(
  entry: TimeEntry,
  actor: Actor,
  flags: MemberFlags,
): TimeEntryResponse {
  const { runningSince, hourlyRateMinor, hourlyRateOverridden, ...rest } = entry;
  return {
    ...rest,
    runningSince: runningSince === null ? null : new Date(runningSince * 1000).toISOString(),
    ...(can(actor, flags, 'money.see') && { hourlyRateMinor, hourlyRateOverridden }),
  };
}

/** Report without the amounts of time the actor lacks `money.see` for. */
export function redactReport<R extends Pick<Report, 'totals' | 'customers'>>(
  report: R,
  actor: Actor,
  flags: MemberFlags,
): R {
  if (can(actor, flags, 'money.see')) return report;
  const strip = <S extends { amountMinor?: number }>(sums: S): Omit<S, 'amountMinor'> => {
    const { amountMinor: _amount, ...rest } = sums;
    return rest;
  };
  return {
    ...report,
    totals: strip(report.totals),
    customers: report.customers.map((customer) => ({
      ...strip(customer),
      projects: customer.projects.map(strip),
    })),
  };
}
