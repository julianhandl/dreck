import type { Actor } from '@dreck/shared/access';
import { desc, eq } from 'drizzle-orm';
import type { Db } from '@/db/db';
import {
  requireBookableProject,
  requireEditableEntry,
  resolveUserFilter,
} from '@/features/access/project-access';
import { type EntryFilter, entryFilter } from '@/features/entry-filter';
import { requireNotInvoiced } from '@/features/time-entries/time-entries.service';
import { ApiError } from '@/http/api-error';
import { type Expense, expenses } from './expenses.table';

type ExpenseInput = Omit<Expense, 'id' | 'invoiceItemId' | 'userId'>;

/**
 * Expenses by `date` descending, newest first within a day. Members get their own only; a
 * foreign `userId` is `403`.
 */
export function listExpenses(db: Db, actor: Actor, filter: EntryFilter): Expense[] {
  const userId = resolveUserFilter(db, actor, filter.userId);
  return db
    .select()
    .from(expenses)
    .where(entryFilter(db, expenses, { ...filter, userId }))
    .orderBy(desc(expenses.date), desc(expenses.id))
    .all();
}

export function createExpense(db: Db, actor: Actor, input: ExpenseInput): Expense {
  requireBookableProject(db, actor.id, input.projectId);
  return db
    .insert(expenses)
    .values({ ...input, userId: actor.id })
    .returning()
    .get();
}

/** Changes an Expense; `409 invoiced` while it is part of an Invoice. */
export function updateExpense(
  db: Db,
  actor: Actor,
  id: number,
  changes: Partial<ExpenseInput>,
): Expense {
  return db.transaction((tx) => {
    const current = requireExpense(tx, id);
    requireEditableEntry(tx, actor, current);
    requireNotInvoiced(current);
    if (changes.projectId !== undefined && changes.projectId !== current.projectId) {
      requireBookableProject(tx, current.userId, changes.projectId);
    }
    const updated = tx.update(expenses).set(changes).where(eq(expenses.id, id)).returning().get();
    if (!updated) throw new ApiError('not_found', 'Expense not found');
    return updated;
  });
}

/** Deletes an Expense; `409 invoiced` while it is part of an Invoice. */
export function deleteExpense(db: Db, actor: Actor, id: number): void {
  db.transaction((tx) => {
    const expense = requireExpense(tx, id);
    requireEditableEntry(tx, actor, expense);
    requireNotInvoiced(expense);
    tx.delete(expenses).where(eq(expenses.id, id)).run();
  });
}

function requireExpense(db: Db, id: number): Expense {
  const expense = db.select().from(expenses).where(eq(expenses.id, id)).get();
  if (!expense) throw new ApiError('not_found', 'Expense not found');
  return expense;
}
