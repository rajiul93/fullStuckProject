import { expect, test } from '@playwright/test';
import { todayInDhaka } from '../src/lib/finance';

/** জমা on a deal: listed there, and counted as income in the money book and its calendar. */
test('a client payment becomes income in the money book', async ({ page, baseURL }) => {
  test.setTimeout(180_000);
  page.on('dialog', (dialog) => void dialog.accept());
  const headers = { origin: baseURL! };
  const login = await page.request.post('/api/admin/login', {
    headers,
    data: { email: 'admin@portfolio.test', password: 'Portfolio-test-only-2026!' },
  });
  expect(login.ok()).toBeTruthy();

  const date = todayInDhaka();
  const book = async () => (await page.request.get(`/api/admin/finance?date=${date}`)).json();
  await page.request.post('/api/admin/finance/categories', { headers, data: { starter: true } });
  // An empty day first: saving it again below must not change the starting income.
  await page.request.put('/api/admin/finance/day', { headers, data: { date, note: '', values: [] } });
  const start = await book();
  const income = () => book().then((data) => data.summary.totals.income.in - start.summary.totals.income.in);

  const created = await page.request.post('/api/admin/deals', { headers, data: { title: 'Payment site', clientName: 'Test Client' } });
  const { id } = (await created.json()).deal ?? (await created.json());
  await page.request.put(`/api/admin/deals/${id}/proposal`, {
    headers,
    data: { price: 20000, currency: 'BDT', advancePercent: 50, deadline: null, status: 'accepted', content: '' },
  });

  // Typed in on the proposal; Enter adds the payment.
  await page.goto(`/admin/clients/${id}`);
  const box = page.getByRole('group', { name: 'জমা' });
  await box.getByLabel('কত দিল (BDT)').fill('5000');
  await box.getByLabel('কত দিল (BDT)').press('Enter');
  await expect(box).toContainText('মোট জমা ৳5,000');
  await expect(box).toContainText('বাকি ৳15,000');
  expect(await income()).toBe(5000);

  // Dollars count in the book as the taka received.
  const usd = { amount: 100, currency: 'USD', amountBdt: 12000, date };
  const payments = `/api/admin/deals/${id}/payments`;
  expect((await page.request.post(payments, { headers, data: usd })).status()).toBe(201);
  expect(await income()).toBe(17000);
  expect((await page.request.post(payments, { headers, data: { ...usd, date: '2999-01-01' } })).status()).toBe(400);
  expect((await page.request.post(payments, { headers, data: { ...usd, amount: 0 } })).status()).toBe(400);

  // Saving the day by hand replaces what was typed there, never the payments.
  const save = await page.request.put('/api/admin/finance/day', { headers, data: { date, note: '', values: [] } });
  expect(save.ok()).toBeTruthy();
  const after = await book();
  expect(after.day.payments).toHaveLength(start.day.payments.length + 2);
  expect(after.summary.days.find((row: { day: string }) => row.day === date).income).toBeGreaterThanOrEqual(17000);

  await page.screenshot({ path: test.info().outputPath('deal.png') });
  await page.goto('/admin/money');
  const cell = page.getByRole('button', { name: /আয় ৳/ });
  await expect(cell).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('month.png') });
  await cell.click();
  await expect(page.getByRole('link', { name: 'Test Client · Payment site' }).first()).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('day.png') });

  // Deleting a payment takes it out of the income; deleting the deal does not.
  await page.goto(`/admin/clients/${id}`);
  await page.getByRole('group', { name: 'জমা' }).getByRole('button', { name: /জমা মুছো/ }).first().click();
  await expect(page.getByText('জমা মুছলো')).toBeVisible();
  expect(await income()).toBe(5000);
  await page.request.delete(`/api/admin/deals/${id}`, { headers });
  expect(await income()).toBe(5000);
});
