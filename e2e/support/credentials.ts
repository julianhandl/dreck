const password = process.env.E2E_ADMIN_PASSWORD;
if (!password)
  throw new Error('E2E_ADMIN_PASSWORD is not set; `playwright.config.ts` generates it per run');

/** The Admin of the e2e instance, created by `auth.setup.ts` through the setup link. */
export const ADMIN = { email: 'admin@e2e.test', password };
