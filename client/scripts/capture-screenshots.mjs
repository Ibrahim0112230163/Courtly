import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Run against the seeded local demo with both services running.
// Only demo accounts are used; the script does not create bookings or payments.
const baseURL = process.env.SCREENSHOT_BASE_URL || 'http://localhost:3000';
const output = fileURLToPath(new URL('../../docs/screenshots/', import.meta.url));
await mkdir(output, { recursive: true });
const browser = await chromium.launch();

async function capture(page, name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images).map(image => image.decode().catch(() => {})));
  });
  await page.screenshot({ path: `${output}/${name}.png`, animations: 'disabled' });
  console.log(`Saved ${name}.png`);
}

try {
  const publicContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const page = await publicContext.newPage();
  await page.goto(baseURL);
  await page.locator('.court-card').first().waitFor();
  await capture(page, 'home-desktop');

  await page.goto(`${baseURL}/courts`);
  await page.locator('.court-card').first().waitFor();
  await capture(page, 'court-explorer');

  await page.goto(`${baseURL}/courts?search=Greenline`);
  await page.locator('.court-card').first().click();
  await page.locator('.time-slot:not([disabled])').first().click();
  await capture(page, 'court-details');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseURL);
  await page.locator('.court-card').first().waitFor();
  await capture(page, 'home-mobile');
  await publicContext.close();

  for (const role of ['player', 'owner', 'admin']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
    const dashboard = await context.newPage();
    await dashboard.goto(`${baseURL}/login`);
    await dashboard.getByRole('button', { name: role, exact: true }).click();
    await dashboard.getByRole('button', { name: 'Let’s play', exact: true }).click();
    await dashboard.waitForURL(`**/dashboard/${role}`);
    await dashboard.locator('.metric').first().waitFor();
    if (role === 'owner') {
      await dashboard.getByRole('link', { name: 'My courts', exact: true }).click();
      await dashboard.locator('.owner-court').first().waitFor();
    }
    if (role === 'admin') {
      await dashboard.getByRole('link', { name: 'People & roles' }).click();
      await dashboard.locator('tbody tr').first().waitFor();
    }
    await capture(dashboard, `${role}-dashboard`);
    await context.close();
  }
} finally {
  await browser.close();
}
