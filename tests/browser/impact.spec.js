// Phase 6: the daily counts, the one-week survey and the Admin page's "Is it helping?" panel.
const { test, expect } = require('@playwright/test');
const { open, go, noErrors } = require('./helpers');

test('no survey in the first week', async ({ page }) => {
  await open(page, 'today');
  await expect(page.locator('.survey')).toHaveCount(0);
  noErrors(page);
});

test('after a week, the survey shows once; Send saves the answer and it does not come back', async ({ page }) => {
  await open(page, 'today');
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('sm-stats')); s.first = '2026-01-01'; localStorage.setItem('sm-stats', JSON.stringify(s)); });
  await go(page, 'all'); await go(page, 'today');
  const card = page.locator('.survey');
  await expect(card).toBeVisible();
  await card.locator('[data-survey-pick="yes"]').click();
  await expect(card.locator('[data-survey-pick="yes"]')).toHaveAttribute('aria-pressed', 'true');
  await card.locator('[data-survey-text]').fill('A fee date was a day off');
  await card.locator('[data-survey-send]').click();
  await expect(page.locator('.survey')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sm-survey')).done)).toBe(true);
  await go(page, 'all'); await go(page, 'today');
  await expect(page.locator('.survey')).toHaveCount(0);
  noErrors(page);
});

test('Not now hides the survey for a few days', async ({ page }) => {
  await open(page, 'today');
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('sm-stats')); s.first = '2026-01-01'; localStorage.setItem('sm-stats', JSON.stringify(s)); });
  await go(page, 'all'); await go(page, 'today');
  await page.locator('[data-survey-later]').click();
  await expect(page.locator('.survey')).toHaveCount(0);
  expect(await page.evaluate(() => !!JSON.parse(localStorage.getItem('sm-survey')).later)).toBe(true);
  noErrors(page);
});

test('moving an email counts as one correction, and only counts are kept', async ({ page }) => {
  await open(page, 'mail/m4');
  await page.locator('button.icon-btn[data-row-move="m4"]').click();
  await page.getByRole('dialog', { name: 'Move to another category' }).locator('[data-move-to="opportunities"]').click();
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('sm-stats')));
  expect(s.fixed).toBe(1);
  expect(Object.keys(s).sort()).toEqual(['first', 'fixed', 'found', 'reminded', 'seen', 'sent']);
  noErrors(page);
});

test('the daily counts go once (to the test-mode server) and are then cleared', async ({ page }) => {
  await open(page, 'today');
  const sent = await page.evaluate(() => window.SMStats.flush());
  expect(sent).toBe(true);
  expect(await page.evaluate(() => window.SMStats.flush())).toBe(false); // already sent today
  noErrors(page);
});

test('the Admin page shows "Is it helping?" with counts only', async ({ page }) => {
  await open(page, 'members');
  const card = page.locator('.impact');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Weekly active people');
  await expect(card).toContainText('Came back after 7 days');
  await expect(card).toContainText('Deadlines found');
  await expect(card).toContainText('yes');
  noErrors(page);
});

test('the Settings switch turns usage counts off', async ({ page }) => {
  await open(page, 'settings');
  await page.locator('[data-stats-pref]').uncheck({ force: true });
  expect(await page.evaluate(() => localStorage.getItem('sm-nostats'))).toBe('1');
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('sm-stats') || '{}'); s.sent = ''; localStorage.setItem('sm-stats', JSON.stringify(s)); });
  expect(await page.evaluate(() => window.SMStats.flush())).toBe(false);
  noErrors(page);
});
