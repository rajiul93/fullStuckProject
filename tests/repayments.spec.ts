import { expect, test } from '@playwright/test';
import { todayInDhaka } from '../src/lib/finance';

/** A day with all four amounts shows every line in the calendar, the day's total শোধ included. */
test('the total repaid shows in the calendar', async ({ page, baseURL }) => {
  const headers = { origin: baseURL! };
  await page.request.post('/api/admin/login', { headers, data: { email: 'admin@portfolio.test', password: 'Portfolio-test-only-2026!' } });
  await page.request.post('/api/admin/finance/categories', { headers, data: { starter: true } });
  for (const name of ['Lender One', 'Lender Two']) await page.request.post('/api/admin/finance/categories', { headers, data: { name, kind: 'debt' } });
  const date = todayInDhaka();
  const { categories } = await (await page.request.get('/api/admin/finance')).json();
  const id = (match: string) => categories.find((c: { kind: string; name: string }) => c.kind === match || c.name === match).id;
  const values = [
    { categoryId: id('expense'), side: 'in', amount: 120500 },
    { categoryId: id('income'), side: 'in', amount: 20000 },
    { categoryId: id('Lender One'), side: 'in', amount: 500 },
    { categoryId: id('Lender One'), side: 'out', amount: 3000 },
    { categoryId: id('Lender Two'), side: 'out', amount: 1000 },
  ];
  expect((await page.request.put('/api/admin/finance/day', { headers, data: { date, note: '', values } })).ok()).toBeTruthy();

  for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [360, 780]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/admin/money');
    const day = page.getByRole('button', { name: /শোধ ৳4,000/ });
    // A phone shows the amounts by colour only, without words or the ৳ sign, and none cut short.
    const phone = width < 640;
    const repaid = day.getByText(phone ? '4,000' : '৳4,000', { exact: true });
    await expect(day.getByText('শোধ', { exact: true })).toBeVisible({ visible: !phone });
    if (phone)
      for (const amount of ['1,20,500', '4,000'])
        expect(await day.getByText(amount, { exact: true }).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy();
    await repaid.scrollIntoViewIfNeeded();
    await expect(repaid).toBeInViewport({ ratio: 1 });
    // Inside its own day's box, not cut off by it.
    const [box, line] = [(await day.boundingBox())!, (await repaid.boundingBox())!];
    expect(line.y + line.height).toBeLessThanOrEqual(box.y + box.height);
    await page.screenshot({ path: test.info().outputPath(`calendar-${width}.png`) });
  }
  // A click opens the day, where each repayment is listed.
  await page.getByRole('button', { name: /শোধ ৳4,000/ }).click();
  await expect(page.getByLabel('Lender Two শোধ দিলাম')).toHaveValue('1000');
});
