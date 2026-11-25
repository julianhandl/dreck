export const ROLES = ['admin', 'manager', 'member'] as const;
export type Role = (typeof ROLES)[number];

/** The authenticated user of a request. */
export type Actor = { id: number; role: Role };
