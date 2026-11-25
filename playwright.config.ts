import { randomUUID } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';
import { DATA_DIR } from './e2e/support/data-dir';

// One password per user and run: workers inherit the environment of this main process
process.env.E2E_ADMIN_PASSWORD ??= randomUUID();
process.env.E2E_MANAGER_PASSWORD ??= randomUUID();
process.env.E2E_MEMBER_PASSWORD ??= randomUUID();

const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;
const AUTH_FILE = 'e2e/.auth/admin.json';
// Tests that end sessions (logout, password change, reset link) run last, in their own project
const AUTH_FLOWS = /(login|account)\.spec\.ts/;
// Delay per action in ms, e.g. for `bun run test:e2e:headed`
const SLOW_MO = Number(process.env.E2E_SLOW_MO ?? 0);

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  // Slowed down runs need more time per test
  timeout: SLOW_MO > 0 ? 120_000 : 30_000,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  // No retries: flakiness stays visible
  retries: 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    // Before the login the app speaks the browser language; afterwards the instance language (de)
    locale: 'de-DE',
    timezoneId: 'Europe/Vienna',
    trace: 'retain-on-failure',
    launchOptions: { slowMo: SLOW_MO },
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], storageState: AUTH_FILE },
      testIgnore: AUTH_FLOWS,
      dependencies: ['setup'],
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], storageState: AUTH_FILE },
      testIgnore: AUTH_FLOWS,
      dependencies: ['setup'],
    },
    {
      // Signs in by itself; leaves the Admin password as it found it
      name: 'auth-flows',
      testMatch: AUTH_FLOWS,
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['desktop', 'mobile'],
    },
  ],
  webServer: {
    // The server log goes through `tee`: the tests read the setup and reset links from it
    command: `bun run build && rm -rf ${DATA_DIR} && mkdir -p ${DATA_DIR} && bun packages/backend/dist/server.js --data-dir ${DATA_DIR} --port ${PORT} 2>&1 | tee ${DATA_DIR}/server.log`,
    url: `${BASE_URL}/api/health`,
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
