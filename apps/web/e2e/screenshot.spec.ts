import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark'] as const) {
  test(`dashboard ${theme} 390x844`, async ({ page }, testInfo) => {
    await page.addInitScript((value) => localStorage.setItem('japanize.theme', value), theme);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('html')).toHaveClass(theme === 'dark' ? 'dark' : '');
    await page.screenshot({ path: testInfo.outputPath(`dashboard-${theme}.png`), animations: 'disabled' });
  });
}

test('tanpa scroll horizontal di lebar 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
