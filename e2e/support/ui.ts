import { expect, type Locator, type Page } from '@playwright/test';
import { readLink } from './log';

/** Key figure card ("Gesamtstunden", "Betrag Zeit", …) of the Project screen or the Report. */
export function statCard(
  page: Page,
  title: string,
): { value: Locator; row: (label: string) => Locator } {
  const card = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) });
  return {
    value: card.locator('p').first(),
    row: (label) => card.locator('div').filter({ hasText: label }).getByRole('definition'),
  };
}

/** Fills the login dialog (visible after the first 401) and waits until it is gone. */
export async function signIn(
  page: Page,
  credentials: { email: string; password: string },
): Promise<void> {
  const login = page.getByRole('dialog', { name: 'Anmelden' });
  await login.getByLabel('E-Mail').fill(credentials.email);
  await login.getByLabel(PASSWORD).fill(credentials.password);
  await login.getByRole('button', { name: 'Anmelden' }).click();
  await expect(login).toBeHidden();
}

/**
 * Asks for a reset link on `/forgot`, opens it from the server log and sets `password`; the
 * redeeming signs the page in. Ends all other sessions and tokens of the Admin.
 */
export async function resetPasswordViaLog(
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await page.goto('/forgot');
  await page.getByLabel('E-Mail').fill(email);
  await page.getByRole('button', { name: 'Link anfordern' }).click();
  await expect(page.getByRole('heading', { name: 'Schau in den Log' })).toBeVisible();

  await page.goto(await readLink('reset'));
  await expect(page.getByRole('heading', { name: 'Neues Passwort festlegen' })).toBeVisible();
  await page.getByLabel(PASSWORD).fill(password);
  await page.getByRole('button', { name: 'Passwort speichern und anmelden' }).click();
  await page.waitForURL('/');
  await expect(page.getByRole('link', { name: 'Zeit', exact: true }).first()).toBeVisible();
}

/** Label of the password field; the required marker is part of the label text. */
export const PASSWORD = /^Passwort \*$/;

/**
 * Scope that contains the screens of the main navigation: on a phone they are a list in a
 * popover behind the menu button (opened here), on a desktop the navigation bar.
 */
export async function openNav(page: Page): Promise<Page | Locator> {
  const menu = page.getByRole('button', { name: /^Menü:/ });
  if (await menu.isVisible()) {
    await menu.click();
    return page;
  }
  return page.getByRole('navigation', { name: 'Hauptnavigation' });
}
