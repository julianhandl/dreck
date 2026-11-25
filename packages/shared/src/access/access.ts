export const ROLES = ['admin', 'manager', 'member'] as const;
export type Role = (typeof ROLES)[number];

/** The authenticated user of a request. */
export type Actor = { id: number; role: Role };

/** Switches in Settings „Team“ that widen what Members see. */
export type MemberFlags = { seeAmounts: boolean; seeBudget: boolean; seeProjectReport: boolean };

export type Permission =
  /** Customers, Projects, Tasks, Rates per User, User Budgets: create, change, delete */
  | 'catalog.write'
  | 'defaultTasks.write'
  /** Invoices and Estimates, every action */
  | 'documents.access'
  /** Settings „Allgemein“ and „Was Members sehen“ */
  | 'settings.write'
  /** `GET /users` */
  | 'team.read'
  /** Create, change, link, deactivate, reactivate, delete Members */
  | 'team.manageMembers'
  /** The same for all Roles, change a Role */
  | 'team.manageAll'
  | 'backup'
  /** Read, create, change, delete the Time Entries and Expenses of other Users */
  | 'entries.allUsers'
  /** Hourly Rates on Time Entries, amounts of time in the Report */
  | 'money.see'
  /** Budget of the Project (hours; the amount additionally needs `money.see`) */
  | 'budget.see'
  /** Time Entries of other Users in the Report */
  | 'report.allUsers';

const ADMIN_ONLY: Permission[] = ['settings.write', 'team.manageAll', 'backup'];

/**
 * Whether the actor may do it; Members get money, budget and report only via the flags.
 *
 * @example
 * can({ role: 'member' }, { seeAmounts: true, seeBudget: false, seeProjectReport: false }, 'money.see'); // true
 */
export function can(
  actor: Pick<Actor, 'role'>,
  flags: MemberFlags,
  permission: Permission,
): boolean {
  if (actor.role === 'admin') return true;
  if (actor.role === 'manager') return !ADMIN_ONLY.includes(permission);
  if (permission === 'money.see') return flags.seeAmounts;
  if (permission === 'budget.see') return flags.seeBudget;
  if (permission === 'report.allUsers') return flags.seeProjectReport;
  return false;
}
