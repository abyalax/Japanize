import { expect, test } from '@playwright/test';

test('halaman berparameter tetap benar setelah refresh', async ({ page }) => {
  await page.goto('/words?lesson=2');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Words' })).toBeVisible();
  await expect(page.locator('dd')).toHaveText('2');
  await expect(page).toHaveURL(/\/words\?lesson=2$/);
});

test('back browser di tengah sesi minta konfirmasi, sesi tidak terbuka lagi', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quiz', exact: true }).click();
  await page.goBack();
  expect(await page.getByTestId('dialog-overlay').boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });
  await page.getByRole('button', { name: 'Keep practicing' }).click();
  await expect(page).toHaveURL(/\/quiz/);

  await page.goBack();
  await page.getByRole('button', { name: 'Leave' }).click();
  await expect(page.getByRole('navigation', { name: 'Pages' })).toBeVisible();

  await page.goForward();
  await expect(page).toHaveURL('/');
});
