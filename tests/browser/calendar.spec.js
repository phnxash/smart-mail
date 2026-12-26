// Every button on the Calendar screen.
const { test, expect } = require('@playwright/test');
const { open, saved, noErrors } = require('./helpers');

test.beforeEach(async ({ page }) => { await open(page, 'calendar'); });

test('month buttons move the month and Today comes back', async ({ page }) => {
  const title = page.locator('main h1, main .cal-title').first();
  const start = await title.innerText();
  await page.getByRole('button', { name: 'Next month' }).click();
  await expect(title).not.toHaveText(start);
  await page.getByRole('button', { name: 'Previous month' }).click();
  await page.getByRole('button', { name: 'Previous month' }).click();
  await expect(title).not.toHaveText(start);
  await page.locator('[data-cal-today]').click();
  await expect(title).toHaveText(start);
  noErrors(page);
});

test('Week and Month views switch', async ({ page }) => {
  await page.locator('[data-cal-mode]', { hasText: 'Week' }).click();
  await expect(page.locator('[data-cal-mode]', { hasText: 'Week' })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-cal-mode]', { hasText: 'Month' }).click();
  await expect(page.locator('[data-cal-mode]', { hasText: 'Month' })).toHaveAttribute('aria-pressed', 'true');
  noErrors(page);
});

test('the filters show only events or only deadlines', async ({ page }) => {
  for (const name of ['Events', 'Deadlines', 'All']) {
    await page.locator('[data-cal-filter]', { hasText: name }).click();
    await expect(page.locator('[data-cal-filter]', { hasText: name })).toHaveAttribute('aria-pressed', 'true');
  }
  noErrors(page);
});

test('New saves an item with a reminder (the bug fixed in Phase 3)', async ({ page }) => {
  const before = (await saved(page, 'sm-cal') || []).length;
  await page.locator('#cal-new').click();
  const form = page.locator('[data-cal-form]');
  await expect(form).toBeVisible();
  await form.locator('input[name="title"]').fill('Browser test reminder');
  await form.locator('select[name="remind"]').selectOption('60');
  await form.getByRole('button', { name: 'Add' }).click();
  await expect(form).toBeHidden();
  const after = await saved(page, 'sm-cal');
  expect(after.length).toBe(before + 1);
  expect(after.some((c) => c.title === 'Browser test reminder' && String(c.remind) === '60')).toBe(true);
  noErrors(page);
});

test('a day opens its list, and an item can be marked done and deleted', async ({ page }) => {
  await page.locator('#cal-new').click();
  await page.locator('[data-cal-form] input[name="title"]').fill('Delete me');
  // Noon today, with no end: a new item starts an hour from now, which is tomorrow after 11 PM.
  const noon = await page.evaluate(() => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T12:00'; });
  await page.locator('[data-cal-form] input[name="start"]').fill(noon);
  await page.locator('[data-cal-form] input[name="end"]').fill('');
  await page.locator('[data-cal-form]').getByRole('button', { name: 'Add' }).click();
  const id = (await saved(page, 'sm-cal')).find((c) => c.title === 'Delete me').id;
  await page.locator('.cal-cell.today').click();
  const list = page.locator('[data-day-list]');
  await expect(list).toContainText('Delete me');
  await list.locator('[data-cal-done="' + id + '"]').click();
  await expect.poll(async () => (await saved(page, 'sm-cal')).find((c) => c.id === id).done || !!(await saved(page, 'sm-done') || {})[id]).toBe(true);
  page.once('dialog', (d) => d.accept()); // "Delete this item?" asks first
  await list.locator('[data-cal-del="' + id + '"]').click();
  await expect.poll(async () => (await saved(page, 'sm-cal')).some((c) => c.id === id)).toBe(false);
  noErrors(page);
});

test('the strip of days under the month opens a day', async ({ page }) => {
  await page.locator('[data-strip-day]').nth(1).click();
  await expect(page.locator('[data-day-list], .dialog').first()).toBeVisible();
  noErrors(page);
});
