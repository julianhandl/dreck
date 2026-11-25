import { sql } from 'drizzle-orm';
import { check, integer, primaryKey, sqliteTable } from 'drizzle-orm/sqlite-core';
import { projects } from '@/features/projects/projects.table';
import { users } from '@/features/users/users.table';

export const userBudgets = sqliteTable(
  'user_budgets',
  {
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    seconds: integer('seconds').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.userId] }),
    check('user_budgets_seconds_positive', sql`${t.seconds} > 0`),
  ],
);
