import { expect, test } from '@playwright/test';
import {
  adminRequest,
  createCustomer,
  createProject,
  inviteUser,
  listTimeEntries,
  startTimer,
  uniqueName,
  updateUser,
} from './support/api';

// Own Member, so that the Member of `member.json` keeps seeing all Projects
test('T-E2E-12 Member with selected Projects: access loss stops the timer and locks the Project', async ({
  page,
  playwright,
  baseURL,
}) => {
  const admin = await adminRequest(playwright, baseURL ?? '');
  const customer = await createCustomer(admin, uniqueName('Kunde'), 10000);
  const nameA = uniqueName('Zugang A');
  const nameB = uniqueName('Zugang B');
  const projectA = await createProject(admin, customer.id, nameA);
  const projectB = await createProject(admin, customer.id, nameB);
  const member = await inviteUser(admin, playwright, baseURL ?? '', {
    name: 'Selma Selected',
    email: `selected-${Date.now()}@e2e.test`,
    password: crypto.randomUUID(),
    role: 'member',
    projectIds: [projectA.id],
  });

  // This page is the Member: take over the session of the invited user
  await page.context().clearCookies();
  await page.context().addCookies((await member.request.storageState()).cookies);

  await page.goto('/projects');
  await expect(page.getByRole('link', { name: nameA })).toBeVisible();
  await expect(page.getByRole('link', { name: nameB })).toHaveCount(0);

  const entry = await startTimer(member.request, projectA.id, new Date());
  await page.goto('/');
  await expect(page.getByRole('button', { name: `Timer für ${nameA} stoppen` })).toBeVisible();

  // The Admin takes Project A away while the timer runs
  await updateUser(admin, member.id, { projectIds: [] });
  const stopped = (await listTimeEntries(member.request)).find((e) => e.id === entry.id);
  expect(stopped?.runningSince).toBeNull();

  await page.reload();
  await expect(page.getByText(nameA)).toBeVisible();
  await expect(page.getByText('Kein Zugriff mehr auf dieses Project')).toBeVisible();
  await expect(page.getByRole('button', { name: `Timer für ${nameA} stoppen` })).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: `Time Entry für ${nameA} bearbeiten` }),
  ).toHaveCount(0);

  await page.goto(`/projects/${projectB.id}`);
  await expect(page.getByText('Seite nicht gefunden.')).toBeVisible();

  await member.request.dispose();
  await admin.dispose();
});
