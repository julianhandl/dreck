import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { users } from '@/features/users/users.table';

export const userLinks = sqliteTable(
  'user_links',
  {
    /** SHA-256 hex of the link token. */
    tokenHash: text('token_hash').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    purpose: text('purpose').$type<'setup' | 'invite' | 'reset'>().notNull(),
    /** Unix seconds; `NULL` only for `setup`. */
    expiresAt: integer('expires_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('user_links_user_id').on(t.userId),
    check('user_links_purpose', sql`${t.purpose} IN ('setup', 'invite', 'reset')`),
  ],
);
