import { index, integer, primaryKey, sqliteTable } from 'drizzle-orm/sqlite-core';
import { projects } from '@/features/projects/projects.table';
import { users } from '@/features/users/users.table';

export const assignments = sqliteTable(
  'assignments',
  {
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    projectId: integer('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.projectId] }),
    index('assignments_project_id').on(t.projectId),
  ],
);
