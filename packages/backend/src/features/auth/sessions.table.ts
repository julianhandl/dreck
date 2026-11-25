import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { users } from '@/features/users/users.table';

export const sessions = sqliteTable(
  'sessions',
  {
    /** SHA-256 hex of the cookie value. */
    idHash: text('id_hash').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Unix seconds; `createdAt` + 90 days. */
    expiresAt: integer('expires_at').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('sessions_user_id').on(t.userId)],
);
