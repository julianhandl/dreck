import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { ADMIN } from './support/credentials';
import { PASSWORD, resetPasswordViaLog, signIn } from './support/ui';

test('T-E2E-02 Logout on "Mein Konto", then login with email and password', async ({ page }) => {
  await page.goto('/');
  await signIn(page, ADMIN);

  await page.goto('/account');
  await page.getByRole('button', { name: 'Abmelden' }).click();
  const login = page.getByRole('dialog', { name: 'Anmelden' });
  await expect(login).toBeVisible();

  await login.getByLabel('E-Mail').fill(ADMIN.email);
  await login.getByLabel(PASSWORD).fill(randomUUID());
  await login.getByRole('button', { name: 'Anmelden' }).click();
  await expect(login.getByText('E-Mail oder Passwort stimmt nicht.')).toBeVisible();

  await login.getByLabel(PASSWORD).fill(ADMIN.password);
  await login.getByRole('button', { name: 'Anmelden' }).click();
  await expect(login).toBeHidden();
});

test('T-E2E-03 "Passwort vergessen?" leads to the reset link in the log and a new password', async ({
  page,
}) => {
  await page.goto('/');
  const login = page.getByRole('dialog', { name: 'Anmelden' });
  await login.getByRole('link', { name: 'Passwort vergessen?' }).click();
  await expect(page.getByRole('heading', { name: 'Passwort vergessen?' })).toBeVisible();

  await page.getByLabel('E-Mail').fill(ADMIN.email);
  await page.getByRole('button', { name: 'Link anfordern' }).click();
  await expect(page.getByRole('heading', { name: 'Schau in den Log' })).toBeVisible();
  await expect(page.getByText('RESET LINK').first()).toBeVisible();

  // New password, signed in afterwards
  const changed = randomUUID();
  await resetPasswordViaLog(page, ADMIN.email, changed);
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Mein Konto' })).toBeVisible();

  // Leave the Admin password as the other tests expect it
  await resetPasswordViaLog(page, ADMIN.email, ADMIN.password);
});
