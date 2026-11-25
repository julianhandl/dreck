import { can } from '@dreck/shared/access';
import { ReportQuerySchema, ReportSchema } from '@dreck/shared/api/reports';
import { createRoute, type OpenAPIHono, z } from '@hono/zod-openapi';
import type { Db } from '@/db/db';
import { redactReport } from '@/features/access/redact';
import { getSettings, memberFlags } from '@/features/settings/settings.service';
import { ApiError } from '@/http/api-error';
import { type AppEnv, createRouter } from '@/http/router';
import { error } from '@/http/schemas';
import { reportCsv } from './csv/report-csv';
import { buildReport, loadReportLines } from './reports.service';

const reportRoute = createRoute({
  method: 'get',
  path: '/',
  summary: 'Report for a period, grouped by customer and project',
  description:
    'Archived customers and projects are included, a running timer counts until now. ' +
    'Amount per time entry = round(hourlyRateMinor × rounded seconds / 3600); sums add these.',
  request: { query: ReportQuerySchema },
  responses: {
    200: {
      content: {
        'application/json': { schema: ReportSchema },
        'text/csv': {
          schema: z.string().openapi({ description: 'One row per time entry and expense' }),
        },
      },
      description: 'The report',
    },
    400: error('Invalid filter'),
    403: error('Members without `report.allUsers`: `userId` of another user'),
  },
});

export function createReportsRouter(db: Db): OpenAPIHono<AppEnv> {
  const router = createRouter();
  router.openapi(reportRoute, (c) => {
    const actor = c.get('actor');
    const flags = memberFlags(db);
    const { format, ...query } = c.req.valid('query');
    const allUsers = can(actor, flags, 'report.allUsers');
    if (!allUsers && query.userId !== undefined && query.userId !== actor.id) {
      throw new ApiError('forbidden', 'Not allowed for your role');
    }
    const filter = allUsers ? query : { ...query, userId: actor.id };
    const wantsCsv = format === 'csv' || (!format && c.req.header('accept') === 'text/csv');
    if (!wantsCsv) return c.json(redactReport(buildReport(db, filter, actor), actor, flags), 200);

    const settings = getSettings(db);
    const lines = loadReportLines(db, filter, settings, actor);
    // Stopgap until the CSV rules of E59 (Etappe 4): no rates and amounts of time without `money.see`
    const shown = can(actor, flags, 'money.see')
      ? lines
      : lines.map((l) =>
          l.type === 'timeEntry' ? { ...l, hourlyRateMinor: null, amountMinor: 0 } : l,
        );
    return c.body(reportCsv(shown, settings), 200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="dreck-report_${filter.from}_${filter.to}.csv"`,
    });
  });
  return router;
}
