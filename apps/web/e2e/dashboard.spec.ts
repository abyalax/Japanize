import { expect, test } from '@playwright/test';

/** Jalan di browser: baca settings.count langsung dari IndexedDB. */
const storedCount = () =>
  new Promise<string | undefined>((resolve, reject) => {
    const open = indexedDB.open('japanize');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const request = open.result.transaction('settings').objectStore('settings').get('count');
      request.onsuccess = () => {
        open.result.close();
        resolve((request.result as { value: string } | undefined)?.value);
      };
    };
  });

test('data bawaan dimuat di IndexedDB, pilihan dibawa ke quiz dan bertahan setelah reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Lesson 3/ }).click();
  await page.getByRole('button', { name: '15 Questions' }).click();
  // penyimpanan async: tunggu sampai tertulis sebelum reload
  await expect.poll(() => page.evaluate(storedCount)).toBe('15');
  await page.reload();
  await expect(page.getByRole('button', { name: /Lesson 3/ })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Start Quiz' }).click();
  await expect(page).toHaveURL(/\/quiz\?session=\d+&lesson=3&count=15$/);
});
