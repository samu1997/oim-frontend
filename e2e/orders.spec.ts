import { expect, test } from '@playwright/test';

function createMockJwt(expSecondsFromNow = 3600): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      id: 'user-1',
      email: 'test@example.com',
      role: 'employee',
      exp: Math.floor(Date.now() / 1000) + expSecondsFromNow,
    }),
  ).toString('base64url');
  return `${header}.${payload}.signature`;
}

test('orders page alignment and layout', async ({ page }) => {
  const token = createMockJwt();
  const user = {
    _id: 'user-1',
    id: 'user-1',
    name: 'Test User',
    email: 'test@example.com',
    role: 'employee',
  };

  await page.addInitScript(
    ({ authToken, authUser }) => {
      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(authUser));
      localStorage.setItem('expiresAt', String(Date.now() + 3600_000));
    },
    { authToken: token, authUser: user },
  );

  const mockOrders = [
    {
      _id: '675801234567890abcdef123',
      status: 'delivered',
      totalItems: 3,
      comments: 'Deliver to Floor 4',
      createdAt: '2026-12-08T10:00:00.000Z',
      updatedAt: '2026-12-09T15:30:00.000Z',
      items: [
        { name: 'Mechanical Keyboard', quantity: 1, unit: 'pcs' },
        { name: 'USB-C Hub', quantity: 2, unit: 'pcs' },
      ],
    },
  ];

  await page.route('http://localhost:4201/**', async route => {
    const url = route.request().url();
    if (url.includes('/orders')) {
      await route.fulfill({ json: mockOrders });
      return;
    }
    if (url.includes('/notifications')) {
      await route.fulfill({ json: { notifications: [], unreadCount: 0 } });
      return;
    }
    await route.fulfill({ json: {} });
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/dashboard/orders');

  await expect(page.locator('.order-head-actions')).toBeVisible();

  // 1. Gap between status chip and "Order Again" button
  const chipBox = await page.locator('.order-head-actions .oim-chip').boundingBox();
  const orderAgainBox = await page.locator('.order-head-actions button').boundingBox();
  expect(chipBox).not.toBeNull();
  expect(orderAgainBox).not.toBeNull();
  expect(orderAgainBox!.x - (chipBox!.x + chipBox!.width)).toBeGreaterThanOrEqual(8);

  // 2. Bottom pagination alignment inside .server-pagination
  const layoutBox = await page.locator('.order-tracking-layout').boundingBox();
  const paginationBox = await page.locator('.server-pagination').boundingBox();
  const prevBox = await page
    .locator('.server-pagination button', { hasText: 'Previous' })
    .boundingBox();
  const nextBox = await page
    .locator('.server-pagination button', { hasText: 'Next' })
    .boundingBox();
  expect(paginationBox!.y - (layoutBox!.y + layoutBox!.height)).toBeGreaterThanOrEqual(16);
  expect(prevBox!.x - paginationBox!.x).toBeGreaterThanOrEqual(16);
  expect(
    paginationBox!.x + paginationBox!.width - (nextBox!.x + nextBox!.width),
  ).toBeGreaterThanOrEqual(16);

  // 3. Order status stepper shows only relevant steps and aligns icons vertically
  const stepLabels = await page.locator('.status-timeline .mat-step-text-label').allTextContents();
  expect(stepLabels.map(t => t.trim())).toEqual(['Pending', 'Approved', 'Delivered']);

  const iconBoxes = await page
    .locator('.status-timeline .mat-step-icon')
    .evaluateAll(els => els.map(el => el.getBoundingClientRect().x));
  expect(Math.max(...iconBoxes) - Math.min(...iconBoxes)).toBeLessThan(2);

  await page.screenshot({ path: 'test-results/orders-after.png', fullPage: true });
});
