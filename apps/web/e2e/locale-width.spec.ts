import { expect, test } from '@playwright/test';

// P6: layout mobile (360px) tidak boleh melebar, baik dengan teks Indonesia maupun Inggris.
// Locale browser menentukan bahasa default (DEFAULT_SETTINGS mengikuti navigator.languages).
const ROUTES = ['/', '/words?lesson=1', '/stats', '/learn', '/grammar', '/settings', '/help'];

for (const locale of ['en-US', 'id-ID'] as const) {
  test.describe(`mobile 360px, locale ${locale}`, () => {
    test.use({ locale, viewport: { width: 360, height: 780 } });

    for (const route of ROUTES) {
      test(`tanpa scroll horizontal di ${route}`, async ({ page }) => {
        await page.goto(route);
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator('main, [role="main"]').first()).toBeVisible();
        // pastikan locale benar-benar dipakai (bukan jatuh ke bahasa default)
        if (route.startsWith('/words')) {
          const title = locale === 'en-US' ? 'Words' : 'Kosakata';
          await expect(page.getByRole('heading', { name: title })).toBeVisible();
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }
  });
}
