import { expect, test } from '@playwright/test';

test('setelah load pertama, aplikasi tetap jalan tanpa jaringan', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);

  // halaman yang belum pernah dibuka: chunk dan datanya harus datang dari precache
  await page.goto('/kanji');
  await expect(page.locator('.font-jp').first()).toBeVisible();
  await page.goto('/quiz?session=1');
  await expect(page.getByRole('progressbar', { name: 'Quiz progress' })).toBeVisible();
});
