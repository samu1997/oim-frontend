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

test('switches navigation tabs smoothly without horizontal layout shift', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));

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

  // Stub backend API requests so all tabs render cleanly offline.
  await page.route('http://localhost:4201/**', async route => {
    const url = route.request().url();
    if (url.includes('/inventory')) {
      const items = Array.from({ length: 30 }, (_, index) => ({
        _id: `item-${index + 1}`,
        name: `Supply Item ${index + 1}`,
        category: 'Office',
        quantity: 25,
        status: 'available',
        description: 'Standard office supply item',
      }));
      await route.fulfill({ json: { items, total: items.length, data: items } });
      return;
    }
    if (url.includes('/notifications')) {
      await route.fulfill({ json: { notifications: [], unreadCount: 0 } });
      return;
    }
    if (url.includes('/orders')) {
      await route.fulfill({ json: { orders: [], data: [] } });
      return;
    }
    await route.fulfill({ json: {} });
  });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/dashboard');

  const headerInner = page.locator('.header-inner');
  const indicator = page.locator('.nav-active-indicator');

  await expect(headerInner).toBeVisible();
  await expect(indicator).toHaveClass(/visible/);
  await expect(indicator).toHaveClass(/ready/);

  const initialHeaderBox = await headerInner.boundingBox();
  const initialClientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  const dashboardIndicatorBox = await indicator.boundingBox();

  expect(initialHeaderBox).not.toBeNull();
  expect(dashboardIndicatorBox).not.toBeNull();

  // Switch to Inventory (tall list -> forces vertical scrollbar on Windows/desktop)
  await page.locator('.desktop-nav').getByRole('button', { name: 'Inventory' }).click();
  await expect(page).toHaveURL(/\/inventory/);
  await expect(page.locator('.desktop-nav .nav-btn.active')).toContainText('Inventory');

  // Wait for indicator transition to settle
  await expect
    .poll(async () => {
      const box = await indicator.boundingBox();
      const activeBox = await page.locator('.desktop-nav .nav-btn.active').boundingBox();
      if (!box || !activeBox) return 999;
      return Math.abs(box.x - activeBox.x);
    })
    .toBeLessThan(2);

  const inventoryHeaderBox = await headerInner.boundingBox();
  const inventoryClientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  const inventoryIndicatorBox = await indicator.boundingBox();

  expect(inventoryHeaderBox?.x).toBe(initialHeaderBox?.x);
  expect(inventoryClientWidth).toBe(initialClientWidth);
  expect(inventoryIndicatorBox?.x).toBeGreaterThan(dashboardIndicatorBox!.x);

  // Switch to Order History (short page -> scrollbar would disappear without scrollbar-gutter)
  await page.locator('.desktop-nav').getByRole('button', { name: 'Order History' }).click();
  await expect(page).toHaveURL(/\/dashboard\/orders/);
  await expect(page.locator('.desktop-nav .nav-btn.active')).toContainText('Order History');

  await expect
    .poll(async () => {
      const box = await indicator.boundingBox();
      const activeBox = await page.locator('.desktop-nav .nav-btn.active').boundingBox();
      if (!box || !activeBox) return 999;
      return Math.abs(box.x - activeBox.x);
    })
    .toBeLessThan(2);

  const ordersHeaderBox = await headerInner.boundingBox();
  const ordersClientWidth = await page.evaluate(() => document.documentElement.clientWidth);

  expect(ordersHeaderBox?.x).toBe(initialHeaderBox?.x);
  expect(ordersClientWidth).toBe(initialClientWidth);
  expect(pageErrors).toEqual([]);
});

test('admin dropdown button in desktop nav is not cropped from the right', async ({ page }) => {
  const token = createMockJwt();
  const adminUser = {
    _id: 'admin-1',
    id: 'admin-1',
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
  };

  await page.addInitScript(
    ({ authToken, authUser }) => {
      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(authUser));
      localStorage.setItem('expiresAt', String(Date.now() + 3600_000));
    },
    { authToken: token, authUser: adminUser },
  );

  await page.route('http://localhost:4201/**', async route => {
    await route.fulfill({
      json: { items: [], orders: [], notifications: [], unreadCount: 0, data: [] },
    });
  });

  for (const width of [1440, 1280, 1200]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto('/dashboard');

    const adminBtn = page.locator('.desktop-nav .admin-menu-trigger');
    await expect(adminBtn).toBeVisible();

    const metrics = await page.evaluate(() => {
      const links = document.querySelector('.desktop-nav .nav-links') as HTMLElement;
      const btn = document.querySelector('.desktop-nav .admin-menu-trigger') as HTMLElement;
      const icons = Array.from(btn.querySelectorAll('mat-icon')) as HTMLElement[];
      const linksRect = links.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      const lastIconRect = icons[icons.length - 1]?.getBoundingClientRect();
      return {
        scrollWidth: links.scrollWidth,
        clientWidth: links.clientWidth,
        linksRight: linksRect.right,
        btnRight: btnRect.right,
        lastIconRight: lastIconRect?.right ?? null,
      };
    });

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(metrics.btnRight).toBeLessThanOrEqual(metrics.linksRight + 1);
    if (metrics.lastIconRight !== null) {
      expect(metrics.lastIconRight).toBeLessThanOrEqual(metrics.btnRight + 1);
    }
  }
});
