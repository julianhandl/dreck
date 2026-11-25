import { expect, test as setup } from '@playwright/test';
import { ADMIN } from './support/credentials';
import { readLink } from './support/log';
import { PASSWORD } from './support/ui';

const AUTH_FILE = 'e2e/.auth/admin.json';

// Settings every other test relies on: EUR, Default Hourly Rate 80,00 €, Rounding 15 minutes
setup('Login, Onboarding und Einstellungen', async ({ page }) => {
  // No login yet: the app shows the setup page with the way to the link in the server log
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Willkommen bei Dreck', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Wie startest du Dreck?' })).toBeVisible();
  await expect(page.getByText('SETUP LINK').first()).toBeVisible();

  await page.goto(await readLink('setup'));
  await page.getByLabel('E-Mail').fill(ADMIN.email);
  await page.getByLabel(PASSWORD).fill(ADMIN.password);
  await page.getByRole('button', { name: 'Login anlegen und loslegen' }).click();

  // A fresh instance without Customer starts with the onboarding
  await expect(page.getByRole('heading', { name: 'Willkommen bei Dreck' })).toBeVisible();
  await page.getByLabel('Für wen arbeitest du?').fill('Intern');
  await page.getByLabel('Woran?').fill('Verwaltung');
  await page.getByLabel('Währung').fill('EUR');
  await page.getByLabel('Default Hourly Rate').fill('80,00');
  await page.getByText('Sprache und Zeitzone').click();
  // Prefilled from the browser
  await expect(page.getByLabel('Zeitzone')).toHaveValue('Europe/Vienna');
  await page.getByRole('button', { name: 'Loslegen' }).click();

  // Time screen with the only Project prefilled
  await page.getByRole('button', { name: 'Zeit erfassen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('combobox', { name: 'Project' })).toHaveText(/Verwaltung/);
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();

  await page.goto('/settings');
  await expect(page.getByLabel('Währung')).toBeDisabled();
  await page.getByRole('combobox', { name: 'Rounding' }).click();
  await page.getByRole('option', { name: '15 Minuten' }).click();
  await page.getByRole('button', { name: 'Einstellungen speichern' }).click();
  await expect(page.getByText('Gespeichert.')).toBeVisible();

  // Stored on the server: still there after a reload
  await page.reload();
  await expect(page.getByLabel('Default Hourly Rate')).toHaveValue('80,00');
  await expect(page.getByRole('combobox', { name: 'Rounding' })).toHaveText(/15 Minuten/);

  await page.context().storageState({ path: AUTH_FILE });
});
