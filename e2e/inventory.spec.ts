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

test('inventory table aligns status/action cells and grouped location columns', async ({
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

  const mockItems = [
    {
      _id: 'item-1',
      name: 'Ergonomic Adjustable Standing Desk Converter Pro Max',
      description: 'Dual-tier standing desk converter for workstations',
      category: 'Furniture',
      location: 'Building A - Floor 1',
      quantity: 10,
      availableQuantity: 8,
      unit: 'pcs',
      status: 'available',
    },
    {
      _id: 'item-2',
      name: 'Pen',
      description: 'Blue ballpoint pen',
      category: 'Stationery',
      location: 'Building B - Storage',
      quantity: 50,
      availableQuantity: 5,
      unit: 'box',
      status: 'low',
    },
  ];

  await page.route('http://localhost:4201/**', async route => {
    const url = route.request().url();
    if (url.includes('/inventory')) {
      await route.fulfill({ json: mockItems });
      return;
    }
    if (url.includes('/notifications')) {
      await route.fulfill({ json: { notifications: [], unreadCount: 0 } });
      return;
    }
    await route.fulfill({ json: {} });
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/inventory');

  // 1. Ungrouped table: Status and Action cells share identical row geometry
  await expect(page.locator('.inventory-ledger tbody tr')).toHaveCount(2);
  const rowMetrics = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('.inventory-ledger tbody tr'));
    return rows.map(row => {
      const cells = Array.from(row.querySelectorAll('td'));
      const statusRect = cells[4].getBoundingClientRect();
      const actionRect = cells[5].getBoundingClientRect();
      const actionDisplay = getComputedStyle(cells[5]).display;
      return {
        actionDisplay,
        yDiff: Math.abs(statusRect.y - actionRect.y),
        heightDiff: Math.abs(statusRect.height - actionRect.height),
      };
    });
  });

  expect(rowMetrics.length).toBe(2);
  for (const row of rowMetrics) {
    expect(row.actionDisplay).toBe('table-cell');
    expect(row.yDiff).toBeLessThan(1);
    expect(row.heightDiff).toBeLessThan(1);
  }

  // 2. Group by Location: column headers align identically across groups
  await page.getByRole('button', { name: 'Group by Location' }).click();
  const groupTables = page.locator('.location-group .inventory-ledger--grouped');
  await expect(groupTables).toHaveCount(2);

  const headerPositions = await page.evaluate(() => {
    const tables = Array.from(
      document.querySelectorAll('.location-group .inventory-ledger--grouped'),
    );
    return tables.map(table =>
      Array.from(table.querySelectorAll('thead th')).map(th => {
        const rect = th.getBoundingClientRect();
        return { x: Math.round(rect.x), width: Math.round(rect.width) };
      }),
    );
  });

  expect(headerPositions.length).toBe(2);
  expect(headerPositions[0].length).toBe(5);
  for (let i = 0; i < 5; i += 1) {
    expect(Math.abs(headerPositions[0][i].x - headerPositions[1][i].x)).toBeLessThanOrEqual(1);
    expect(Math.abs(headerPositions[0][i].width - headerPositions[1][i].width)).toBeLessThanOrEqual(
      1,
    );
  }
});
