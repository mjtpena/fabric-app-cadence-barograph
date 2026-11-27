/**
 * High-signal redesign screenshots (not a test).
 * Run: SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts --project=desktop
 */
import { mkdirSync } from 'node:fs';
import { test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const OUT = 'docs/redesign';

test.describe('screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');

  test('capture 6 high-signal screenshots', async ({ browser }) => {
    mkdirSync(OUT, { recursive: true });

    // 1. Desktop light stage (spike athlete shows dramatic ACWR danger band!)
    const dLight = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
    const p1 = await dLight.newPage();
    await openApp(p1, '/', 'demo-spike');
    await p1.waitForTimeout(400);
    await p1.screenshot({ path: `${OUT}/desktop-light-stage.png` });

    // 2. Desktop lens (Coach view showing shared zones only)
    await p1.getByRole('radio', { name: 'Coach' }).click();
    await p1.waitForTimeout(300);
    await p1.screenshot({ path: `${OUT}/desktop-lens.png` });

    // 3. Desktop tool (Tide table with 60% niggle cap)
    await openApp(p1, '/tide-table', 'demo-niggle');
    await p1.waitForTimeout(300);
    await p1.screenshot({ path: `${OUT}/desktop-tool.png` });
    await dLight.close();

    // 4. Desktop dark stage
    const dDark = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark' });
    const p2 = await dDark.newPage();
    await openApp(p2, '/', 'demo-spike');
    await p2.waitForTimeout(400);
    await p2.screenshot({ path: `${OUT}/desktop-dark-stage.png` });
    await dDark.close();

    // 5. Phone light stage
    const mLight = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    const p3 = await mLight.newPage();
    await openApp(p3, '/', 'demo-spike');
    await p3.waitForTimeout(400);
    await p3.screenshot({ path: `${OUT}/phone-light-stage.png` });
    await mLight.close();

    // 6. Phone dark stage
    const mDark = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    const p4 = await mDark.newPage();
    await openApp(p4, '/', 'demo-spike');
    await p4.waitForTimeout(400);
    await p4.screenshot({ path: `${OUT}/phone-dark-stage.png` });
    await mDark.close();
  });
});
