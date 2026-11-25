import { type SQL, sql } from 'drizzle-orm';
import { users } from '@/features/users/users.table';

/** Case-insensitive email match, same folding as the `users_email_unique` index. */
export const emailEquals = (email: string): SQL => sql`lower(${users.email}) = lower(${email})`;

/** Name proposal from the local part of an email: split at `.`, `_`, `-`, `+`, capitalize; empty → `Admin`. */
export function suggestName(email: string): string {
  const local = email.split('@')[0] ?? '';
  const name = local
    .split(/[._+-]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
  return name || 'Admin';
}
