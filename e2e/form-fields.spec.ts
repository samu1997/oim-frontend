import { expect, test } from '@playwright/test';

function createMockJwt(expSecondsFromNow = 3600): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      id: 'admin-1',
      email: 'admin@example.com',
      role: 'admin',
      exp: Math.floor(Date.now() / 1000) + expSecondsFromNow,
    }),
  ).toString('base64url');
  return `${header}.${payload}.signature`;
}

test('form fields and filter controls have uniform height and alignment across pages', async ({
  page,
}) => {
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
    const url = route.request().url();
    if (url.includes('/inventory')) {
      await route.fulfill({ json: [] });
      return;
    }
    if (url.includes('/notifications')) {
      await route.fulfill({ json: { notifications: [], unreadCount: 0 } });
      return;
    }
    if (url.includes('/orders') || url.includes('/users')) {
      await route.fulfill({ json: [] });
      return;
    }
    await route.fulfill({ json: {} });
  });

  await page.setViewportSize({ width: 1280, height: 800 });

  // 1. Inventory filter bar: input with suffix icon, mat-selects, plain input, and buttons
  await page.goto('/inventory');
  await expect(page.locator('.oim-filter-bar .mat-mdc-form-field')).toHaveCount(4);

  const inventoryMetrics = await page.evaluate(() => {
    const wrappers = Array.from(
      document.querySelectorAll('.oim-filter-bar .mat-mdc-text-field-wrapper'),
    ).map(el => el.getBoundingClientRect());
    const buttons = Array.from(document.querySelectorAll('.oim-filter-bar button')).map(el =>
      el.getBoundingClientRect(),
    );
    return {
      heights: wrappers.map(r => Math.round(r.height)),
      tops: wrappers.map(r => Math.round(r.y)),
      buttonHeights: buttons.map(r => Math.round(r.height)),
    };
  });

  expect(new Set(inventoryMetrics.heights)).toEqual(new Set([44]));
  expect(new Set(inventoryMetrics.tops).size).toBe(1);
  expect(new Set(inventoryMetrics.buttonHeights)).toEqual(new Set([44]));

  // 2. Admin Orders filter bar: selects + datepickers + clear button
  await page.goto('/admin/orders');
  await expect(page.locator('.oim-filter-bar .mat-mdc-form-field')).toHaveCount(4);

  const adminOrderMetrics = await page.evaluate(() => {
    const wrappers = Array.from(
      document.querySelectorAll('.oim-filter-bar .mat-mdc-text-field-wrapper'),
    ).map(el => el.getBoundingClientRect());
    return {
      heights: wrappers.map(r => Math.round(r.height)),
      tops: wrappers.map(r => Math.round(r.y)),
    };
  });

  expect(new Set(adminOrderMetrics.heights)).toEqual(new Set([44]));
  expect(new Set(adminOrderMetrics.tops).size).toBe(1);
});
