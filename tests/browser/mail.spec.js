// Reading and moving mail, and the Today buttons.
const { test, expect } = require('@playwright/test');
const { open, go, noErrors } = require('./helpers');

const where = (page, id) => page.evaluate((i) => window.SM.mail().find((m) => m.id === i).section, id);

test('Move to… moves one email to another category, and Undo puts it back', async ({ page }) => {
  await open(page, 'mail/m4');
  const was = await where(page, 'm4');
  await page.locator('button.icon-btn[data-row-move="m4"]').click();
  const dlg = page.getByRole('dialog', { name: 'Move to another category' });
  await expect(dlg).toBeVisible();
  await dlg.locator('[data-move-to="opportunities"]').click();
  await expect(dlg).toBeHidden();
  await expect.poll(() => where(page, 'm4')).toBe('opportunities');
  await go(page, 'c/opportunities');
  await expect(page.locator('main')).toContainText('Even semester fee payment');
  await page.locator('[data-undo]').first().click();
  await expect.poll(() => where(page, 'm4')).toBe(was);
  noErrors(page);
});

test('Move all mail from a sender moves every email from them', async ({ page }) => {
  await open(page, 'mail/m4');
  const from = await page.evaluate(() => window.SM.mail().find((m) => m.id === 'm4').from);
  await page.locator('button.icon-btn[data-row-move="m4"]').click();
  const dlg = page.getByRole('dialog', { name: 'Move to another category' });
  await dlg.locator('input[value="sender"]').check();
  await dlg.locator('[data-move-to="people"]').click();
  await expect.poll(() => page.evaluate((f) => window.SM.mail().filter((m) => m.from === f).every((m) => m.section === 'personal'), from)).toBe(true);
  noErrors(page);
});

test('Cancel in the move dialog moves nothing', async ({ page }) => {
  await open(page, 'mail/m4');
  const was = await where(page, 'm4');
  await page.locator('button.icon-btn[data-row-move="m4"]').click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Move to another category' })).toBeHidden();
  expect(await where(page, 'm4')).toBe(was);
  noErrors(page);
});

test('Today: Mark done takes an item off the list', async ({ page }) => {
  await open(page, 'today');
  const first = page.locator('[data-need-done]').first();
  const id = await first.getAttribute('data-need-done');
  await first.click();
  await expect(page.locator('[data-need-done="' + id + '"]')).toHaveCount(0);
  noErrors(page);
});

test('Today: Skip takes an item off the list and it can be shown again', async ({ page }) => {
  await open(page, 'today');
  const first = page.locator('[data-need-skip]').first();
  const id = await first.getAttribute('data-need-skip');
  await first.click();
  await expect(page.locator('[data-need-skip="' + id + '"]')).toHaveCount(0);
  await expect(page.locator('[data-show-skipped]').first()).toBeVisible();
  noErrors(page);
});

test('All mail: the search box filters the list', async ({ page }) => {
  await open(page, 'all');
  const rows = page.locator('.mlist .mrow');
  const all = await rows.count();
  await page.locator('[data-list-search]').fill('hackathon');
  await expect.poll(() => rows.count()).toBeLessThan(all);
  await expect(rows.first()).toContainText(/hack/i);
  noErrors(page);
});

test('opening an email shows it and marks it read', async ({ page }) => {
  await open(page, 'all');
  const row = page.locator('.mlist .mrow.unread').first();
  await row.click();
  await expect(page.locator('#rd-subject')).toBeVisible();
  const id = page.url().split('/mail/')[1];
  expect(await page.evaluate((i) => window.SM.mail().find((m) => m.id === i).read, id)).toBe(true);
  noErrors(page);
});
