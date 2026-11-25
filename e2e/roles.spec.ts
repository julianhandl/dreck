import { expect, test } from '@playwright/test';
import { adminRequest, createCustomer, createProject, uniqueName } from './support/api';
import { openNav } from './support/ui';

test.use({ storageState: 'e2e/.auth/member.json' });

test('T-E2E-09 Member: no Settings, Invoices, Estimates; Projects without Rates', async ({
  page,
  playwright,
  baseURL,
}) => {
  const admin = await adminRequest(playwright, baseURL ?? '');
  const customer = await createCustomer(admin, uniqueName('Kunde'), 12300);
  const name = uniqueName('Sichtbar');
  await createProject(admin, customer.id, name);
  await admin.dispose();

  await page.goto('/');
  const nav = await openNav(page);
  await expect(nav.getByRole('link', { name: 'Projects' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Reports' })).toBeVisible();
  for (const hidden of ['Einstellungen', 'Rechnungen', 'Angebote']) {
    await expect(nav.getByRole('link', { name: hidden })).toHaveCount(0);
  }

  await page.goto('/invoices');
  await expect(page.getByText('Seite nicht gefunden.')).toBeVisible();

  await page.goto('/projects');
  await expect(page.getByRole('link', { name })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Hourly Rate' })).toHaveCount(0);
  await expect(page.getByText('123,00 €')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Neues Project' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Neuer Customer' })).toHaveCount(0);

  await page.goto('/reports');
  await expect(page.getByRole('heading', { name: 'Report', level: 1 })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Project' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'User' })).toHaveCount(0);
});
