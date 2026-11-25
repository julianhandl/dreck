/** Password of a user of the e2e instance; `playwright.config.ts` generates them per run. */
function passwordOf(variable: string): string {
  const password = process.env[variable];
  if (!password) throw new Error(`${variable} is not set; \`playwright.config.ts\` generates it`);
  return password;
}

/** The Admin of the e2e instance, created by `auth.setup.ts` through the setup link. */
export const ADMIN = { email: 'admin@e2e.test', password: passwordOf('E2E_ADMIN_PASSWORD') };
/** Manager and Member (all Projects), invited by the Admin in `auth.setup.ts`. */
export const MANAGER = {
  name: 'Manu Manager',
  email: 'manager@e2e.test',
  password: passwordOf('E2E_MANAGER_PASSWORD'),
};
export const MEMBER = {
  name: 'Mia Member',
  email: 'member@e2e.test',
  password: passwordOf('E2E_MEMBER_PASSWORD'),
};
