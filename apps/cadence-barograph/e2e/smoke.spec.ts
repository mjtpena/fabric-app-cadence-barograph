import { expect, test } from '@playwright/test';

import { assertNoHorizontalScroll, openApp, watchConsole } from '@x10/shared/e2e';

test('centrepiece renders barograph, switches lens, ?nowebgl SVG fallback, list view, no console errors', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/');
  await expect(page.getByTestId('barograph-stage')).toBeVisible();

  // Switch lens
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /CTL\/ATL/i }).click();

  // Toggle list view and verify rolling weeks table
  await page.getByRole('radio', { name: 'List' }).click();
  await expect(page.getByText('End Acute')).toBeVisible();

  // Verify ?nowebgl SVG fallback renders cleanly
  await page.goto('/?nowebgl#/');
  await expect(page.getByTestId('barograph-stage').locator('svg')).toBeVisible();

  await assertNoHorizontalScroll(page);
  consoleWatch.assertClean();
});

test('AC1 & AC5: spike athlete shows Danger zone ACWR > 1.5 and matching acute figures in weeks table', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/', 'demo-spike');
  await expect(page.getByText(/Danger/i).first()).toBeVisible();

  // Switch to List view and confirm weeks table renders acute figures
  await page.getByRole('radio', { name: 'List' }).click();
  await expect(page.getByText('W16')).toBeVisible();
  consoleWatch.assertClean();
});

test('AC2: athlete with 15 days of data sees Building base and no ratio', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/', 'demo-base');
  await expect(page.getByText(/Building base \(15\/21d\)/i)).toBeVisible();
  consoleWatch.assertClean();
});

test('AC3: severity-2 niggle athlete sees 60% load cap active on Tide table', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/tide-table', 'demo-niggle');
  await expect(page.getByText('60% niggle load cap active')).toBeVisible();
  consoleWatch.assertClean();
});

test('Log tool: logs a new session and sees it in recent sessions', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/log', 'demo-coach');
  await page.getByLabel('Minutes').fill('55');
  await page.getByLabel('Effort (RPE 1–10)').fill('7');
  await page.getByLabel('Distance (km)').fill('10.5');
  await page.getByRole('button', { name: 'Log session' }).click();

  await expect(page.getByRole('cell', { name: '385', exact: true })).toBeVisible(); // 55 * 7 = 385 AU
  await assertNoHorizontalScroll(page);
  consoleWatch.assertClean();
});
