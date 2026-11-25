import { sql } from 'drizzle-orm';
import { check, integer, sqliteTable, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { projects } from '@/features/projects/projects.table';
import { tasks } from '@/features/tasks/tasks.table';
import { users } from '@/features/users/users.table';

export const userRates = sqliteTable(
  'user_rates',
  {
    id: integer('id').primaryKey(),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** `NULL` = cell "Project". */
    taskId: integer('task_id').references(() => tasks.id, { onDelete: 'cascade' }),
    hourlyRateMinor: integer('hourly_rate_minor').notNull(),
  },
  (t) => [
    // drizzle-kit 0.31 splits this expression at its comma in generated SQL; if this index ever
    // changes, check the generated migration (0006_team.sql was corrected by hand).
    uniqueIndex('user_rates_unique').on(t.projectId, t.userId, sql`ifnull(${t.taskId}, 0)`),
    check('user_rates_rate_not_negative', sql`${t.hourlyRateMinor} >= 0`),
  ],
);
