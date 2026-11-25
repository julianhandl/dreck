import { OpenAPIHono } from '@hono/zod-openapi';
import { version } from '@root/package.json';
import { serveStatic } from 'hono/bun';
import { csrf } from 'hono/csrf';
import type { Db } from '@/db/db';
import { requireAuth } from '@/features/auth/auth.middleware';
import { createAuthRouter } from '@/features/auth/auth.routes';
import { createKeyedThrottle, createLoginThrottle } from '@/features/auth/login-throttle';
import { createBackupRouter } from '@/features/backup/backup.routes';
import { createCustomersRouter } from '@/features/customers/customers.routes';
import { createEstimatesRouter } from '@/features/estimates/estimates.routes';
import { createExpensesRouter } from '@/features/expenses/expenses.routes';
import { createInvoicesRouter } from '@/features/invoices/invoices.routes';
import { createMeRouter } from '@/features/me/me.routes';
import { createProjectsRouter } from '@/features/projects/projects.routes';
import { createReportsRouter } from '@/features/reports/reports.routes';
import { createSettingsRouter } from '@/features/settings/settings.routes';
import { createTimeEntriesRouter } from '@/features/time-entries/time-entries.routes';
import { createTimerRouter } from '@/features/time-entries/timer/timer.routes';
import { createUsersRouter } from '@/features/users/users.routes';
import { handleError } from '@/http/error-handler';
import { createRouter } from '@/http/router';

type AppConfig = {
  db: Db;
  /** Directory for temporary backup files. */
  dataDir: string;
  /** Built SPA; without it only the API is served. */
  staticDir?: string;
  /** `DRECK_PUBLIC_URL`, base of the links in the log. */
  publicUrl?: string;
  port: number;
  /** Receives log lines (links); defaults to `console.log`. */
  log?: (line: string) => void;
};

/** The whole HTTP app: API under `/api/v1`, health check, and the SPA. */
export function createApp({
  db,
  dataDir,
  staticDir,
  publicUrl,
  port,
  log = console.log,
}: AppConfig): OpenAPIHono {
  const app = new OpenAPIHono();
  app.onError(handleError);
  app.get('/api/health', (c) => c.json({ ok: true }));

  // E12: failed passwords per email and globally
  const throttles = {
    perEmail: createKeyedThrottle({ max: 10, windowMs: 15 * 60_000 }),
    global: createLoginThrottle({ max: 100, windowMs: 60_000 }),
    // E14: setup-link and recovery requests
    links: createLoginThrottle({ max: 10, windowMs: 60_000 }),
  };
  const api = createRouter();
  // CSRF only concerns the session cookie; Bearer clients (CLI) send no Origin
  const checkOrigin = csrf();
  api.use((c, next) => (c.req.header('authorization') ? next() : checkOrigin(c, next)));
  api.use(requireAuth(db));

  api.route('/auth', createAuthRouter(db, throttles, { publicUrl, port, log }));
  api.route('/me', createMeRouter(db));
  api.route('/users', createUsersRouter(db));
  api.route('/settings', createSettingsRouter(db));
  api.route('/customers', createCustomersRouter(db));
  api.route('/projects', createProjectsRouter(db));
  api.route('/time-entries', createTimeEntriesRouter(db));
  api.route('/timer', createTimerRouter(db));
  api.route('/expenses', createExpensesRouter(db));
  api.route('/reports', createReportsRouter(db));
  api.route('/invoices', createInvoicesRouter(db));
  api.route('/estimates', createEstimatesRouter(db));
  api.route('/backup', createBackupRouter(db, dataDir));

  api.openAPIRegistry.registerComponent('securitySchemes', 'Bearer', {
    type: 'http',
    scheme: 'bearer',
    description: 'Personal API token (dreck_…), created on the page “My account”',
  });
  api.openAPIRegistry.registerComponent('securitySchemes', 'Session', {
    type: 'apiKey',
    in: 'cookie',
    name: 'dreck_session',
  });
  api.doc31('/openapi.json', {
    openapi: '3.1.0',
    info: { title: 'Dreck API', version },
    servers: [{ url: '/api/v1' }],
    security: [{ Bearer: [] }, { Session: [] }],
  });

  app.route('/api/v1', api);
  app.all('/api/*', (c) => c.json({ code: 'not_found', message: 'Not found' }, 404));

  if (staticDir) {
    app.use('*', serveStatic({ root: staticDir }));
    app.get('*', serveStatic({ root: staticDir, path: 'index.html' }));
  }
  return app;
}
