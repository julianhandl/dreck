import type { ReactElement } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AccountPage } from '@/features/account/AccountPage';
import { EstimateDetailPage } from '@/features/estimates/EstimateDetailPage';
import { EstimateFormPage } from '@/features/estimates/EstimateFormPage';
import { EstimatesPage } from '@/features/estimates/EstimatesPage';
import { NewEstimatePage } from '@/features/estimates/NewEstimatePage';
import { ExpensesPage } from '@/features/expenses/ExpensesPage';
import { InvoiceDetailPage } from '@/features/invoices/InvoiceDetailPage';
import { InvoiceFormPage } from '@/features/invoices/InvoiceFormPage';
import { InvoicesPage } from '@/features/invoices/InvoicesPage';
import { NewInvoicePage } from '@/features/invoices/NewInvoicePage';
import { ForgotPage } from '@/features/login/ForgotPage';
import { LinkPage } from '@/features/login/LinkPage';
import { LoginDialog } from '@/features/login/LoginDialog';
import { CustomerFormPage } from '@/features/projects/CustomerFormPage';
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage';
import { ProjectFormPage } from '@/features/projects/ProjectFormPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SessionProvider } from '@/features/session/SessionProvider';
import { DefaultTasksPage } from '@/features/settings/DefaultTasksPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { TimePage } from '@/features/time/TimePage';
import { I18nProvider } from '@/i18n/I18nProvider';
import { SettingsProvider } from '@/settings/SettingsProvider';
import { AppLayout } from './layout/AppLayout';
import { NotFoundPage } from './NotFoundPage';
import { RequirePermission } from './RequirePermission';

/**
 * Root of the SPA: public link pages (browser language, no auth), otherwise session,
 * settings, i18n, login dialog, routing and the page frame.
 * @example <App />
 */
export function App(): ReactElement {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="setup/:token" element={<PublicPage page={<LinkPage purpose="setup" />} />} />
        <Route path="invite/:token" element={<PublicPage page={<LinkPage purpose="invite" />} />} />
        <Route path="reset/:token" element={<PublicPage page={<LinkPage purpose="reset" />} />} />
        <Route path="forgot" element={<PublicPage page={<ForgotPage />} />} />
        <Route path="*" element={<ProtectedApp />} />
      </Routes>
    </BrowserRouter>
  );
}

type PublicPageProps = {
  /** The page; it loads nothing with auth. */
  page: ReactElement;
};

/** A page outside session and settings: browser language, no request with auth. */
function PublicPage({ page }: PublicPageProps): ReactElement {
  return <I18nProvider>{page}</I18nProvider>;
}

/** Everything behind the login: session, settings, i18n, login dialog and the page frame. */
function ProtectedApp(): ReactElement {
  return (
    <SessionProvider>
      <SettingsProvider>
        <I18nProvider>
          <LoginDialog />
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<TimePage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="projects/:projectId" element={<ProjectDetailPage />} />
              <Route element={<RequirePermission permission="catalog.write" />}>
                <Route path="projects/new" element={<ProjectFormPage />} />
                <Route path="projects/:projectId/edit" element={<ProjectFormPage />} />
                <Route path="projects/customers/new" element={<CustomerFormPage />} />
                <Route path="projects/customers/:customerId/edit" element={<CustomerFormPage />} />
              </Route>
              <Route path="reports" element={<ReportsPage />} />
              <Route element={<RequirePermission permission="documents.access" />}>
                <Route path="estimates" element={<EstimatesPage />} />
                <Route path="estimates/new" element={<NewEstimatePage />} />
                <Route path="estimates/:estimateId" element={<EstimateDetailPage />} />
                <Route path="estimates/:estimateId/edit" element={<EstimateFormPage />} />
                <Route path="invoices" element={<InvoicesPage />} />
                <Route path="invoices/new" element={<NewInvoicePage />} />
                <Route path="invoices/:invoiceId" element={<InvoiceDetailPage />} />
                <Route path="invoices/:invoiceId/edit" element={<InvoiceFormPage />} />
              </Route>
              <Route path="account" element={<AccountPage />} />
              <Route
                path="settings"
                element={
                  <RequirePermission
                    permission="settings.write"
                    fallback={
                      <RequirePermission permission="defaultTasks.write">
                        <Navigate to="/settings/tasks" replace />
                      </RequirePermission>
                    }
                  >
                    <SettingsPage />
                  </RequirePermission>
                }
              />
              <Route
                path="settings/tasks"
                element={
                  <RequirePermission permission="defaultTasks.write">
                    <DefaultTasksPage />
                  </RequirePermission>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </I18nProvider>
      </SettingsProvider>
    </SessionProvider>
  );
}
