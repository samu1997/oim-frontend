import { expect, test } from '@playwright/test';

test('loads application root without uncaught page errors', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));

  await page.goto('/');

  await expect(page.locator('app-root')).toBeAttached();
  expect(pageErrors).toEqual([]);
});
