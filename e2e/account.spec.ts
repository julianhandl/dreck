import { randomUUID } from 'node:crypto';
import { expect, type Page, test } from '@playwright/test';
import { inviteUser } from './support/api';
import { ADMIN } from './support/credentials';
import { resetPasswordViaLog, signIn } from './support/ui';

test.beforeEach(async ({ page }) => {
  await page.goto('/account');
  await signIn(page, ADMIN);
  await expect(page.getByRole('heading', { name: 'Mein Konto' })).toBeVisible();
});

test('T-E2E-06 Language "English" switches the UI, "Wie die Instanz" switches back (no invoice part)', async ({
  page,
}) => {
  await page.getByRole('combobox', { name: 'Sprache' }).click();
  await page.getByRole('option', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Profil speichern' }).click();
  await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible();

  await page.getByRole('combobox', { name: 'Language' }).click();
  await page.getByRole('option', { name: /^Same as the instance/ }).click();
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('heading', { name: 'Mein Konto' })).toBeVisible();
});

test('T-E2E-07 Member: email change needs the password, password change ends the second session', async ({
  page: adminPage,
  browser,
  playwright,
  baseURL,
}) => {
  // Own Member, signed in on a page of its own; the Member of `member.json` stays untouched
  const member = {
    email: `account-${Date.now()}@e2e.test`,
    password: randomUUID(),
  };
  const invited = await inviteUser(adminPage.request, playwright, baseURL ?? '', {
    ...member,
    name: 'Anna Account',
    role: 'member',
  });
  const own = await browser.newContext({
    locale: 'de-DE',
    storageState: await invited.request.storageState(),
  });
  const page = await own.newPage();
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Mein Konto' })).toBeVisible();

  const profile = page.getByRole('region', { name: 'Profil' });
  const changed = `member2-${Date.now()}@e2e.test`;
  await profile.getByLabel('E-Mail').fill(changed);
  await expect(profile.getByLabel('Aktuelles Passwort')).toBeVisible();

  // Without the password nothing is saved
  await profile.getByRole('button', { name: 'Profil speichern' }).click();
  await expect(page.getByText(/^Gespeichert\.$/)).toBeHidden();
  await expect(profile.getByLabel('Aktuelles Passwort')).toBeVisible();

  await profile.getByLabel('Aktuelles Passwort').fill(member.password);
  await profile.getByRole('button', { name: 'Profil speichern' }).click();
  await expect(profile.getByRole('status').filter({ hasText: 'Gespeichert.' })).toBeVisible();

  // Back to the original email
  await profile.getByLabel('E-Mail').fill(member.email);
  await profile.getByLabel('Aktuelles Passwort').fill(member.password);
  await profile.getByRole('button', { name: 'Profil speichern' }).click();
  await expect(profile.getByRole('status').filter({ hasText: 'Gespeichert.' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Profil' }).getByLabel('E-Mail')).toHaveValue(
    member.email,
  );

  // Second session in another browser context
  const other = await browser.newContext({ locale: 'de-DE' });
  const second = await other.newPage();
  await second.goto('/account');
  await signIn(second, member);
  await expect(second.getByRole('heading', { name: 'Mein Konto' })).toBeVisible();

  const changedPassword = randomUUID();
  const password = page.getByRole('region', { name: 'Passwort' });
  const change = async (current: string, next: string): Promise<void> => {
    await password.getByLabel('Aktuelles Passwort').fill(current);
    await password.getByLabel('Neues Passwort').fill(next);
    await password.getByRole('button', { name: 'Passwort ändern' }).click();
    await expect(password.getByRole('status').filter({ hasText: 'Gespeichert.' })).toBeVisible();
  };
  await change(member.password, changedPassword);

  // The second session is gone, this one stays
  await second.reload();
  await expect(second.getByRole('dialog', { name: 'Anmelden' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Mein Konto' })).toBeVisible();

  await change(changedPassword, member.password);
  await other.close();
  await own.close();
  await invited.request.dispose();
});

// Creates a token on the account page and returns its secret
async function createToken(page: Page, name: string): Promise<string> {
  const tokens = page.getByRole('region', { name: 'API-Tokens' });
  await tokens.getByLabel('Name des Tokens').fill(name);
  await tokens.getByRole('button', { name: 'Neuer Token' }).click();
  return (await tokens.locator('code').textContent()) ?? '';
}

test('T-E2E-08 API token works as Bearer until it is revoked', async ({ page, playwright }) => {
  const tokens = page.getByRole('region', { name: 'API-Tokens' });
  const secret = await createToken(page, 'e2e-script');
  expect(secret).not.toBe('');

  const anonymous = await playwright.request.newContext({ baseURL: page.url() });
  const bearer = { Authorization: `Bearer ${secret}` };
  expect((await anonymous.get('/api/v1/me', { headers: bearer })).status()).toBe(200);
  expect((await anonymous.get('/api/v1/me')).status()).toBe(401);

  await tokens.getByRole('button', { name: 'Widerrufen: e2e-script' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Widerrufen' }).click();
  await expect(tokens.getByText('Noch keine Tokens.')).toBeVisible();
  expect((await anonymous.get('/api/v1/me', { headers: bearer })).status()).toBe(401);
  await anonymous.dispose();
});

test('T-E2E-08 a reset link deletes the API tokens', async ({ page, playwright }) => {
  const secret = await createToken(page, 'e2e-reset');

  const anonymous = await playwright.request.newContext({ baseURL: page.url() });
  const bearer = { Authorization: `Bearer ${secret}` };
  expect((await anonymous.get('/api/v1/me', { headers: bearer })).status()).toBe(200);

  await resetPasswordViaLog(page, ADMIN.email, ADMIN.password);
  expect((await anonymous.get('/api/v1/me', { headers: bearer })).status()).toBe(401);
  await anonymous.dispose();
});
