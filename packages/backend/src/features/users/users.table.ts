import type { Role } from '@dreck/shared/access';
import type { Language } from '@dreck/shared/i18n';
import { sql } from 'drizzle-orm';
import { check, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable(
  'users',
  {
    id: integer('id').primaryKey(),
    /** `NULL` only for the placeholder Admin created by the migration. */
    email: text('email'),
    name: text('name').notNull(),
    role: text('role').$type<Role>().notNull(),
    /** `NULL` = Invited. */
    passwordHash: text('password_hash'),
    language: text('language').$type<Language>(),
    /** Only relevant for Members. */
    allProjects: integer('all_projects', { mode: 'boolean' }).notNull().default(true),
    /** Unix seconds; set = Deactivated. */
    deactivatedAt: integer('deactivated_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('users_email_unique').on(sql`lower(${t.email})`),
    check('users_name_not_blank', sql`length(trim(${t.name})) > 0`),
    check('users_role', sql`${t.role} IN ('admin', 'manager', 'member')`),
    check('users_language', sql`${t.language} IS NULL OR ${t.language} IN ('de', 'en')`),
  ],
);

export type User = typeof users.$inferSelect;
