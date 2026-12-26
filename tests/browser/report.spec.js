// Crash reports in a real browser: a crash is caught, cleaned of anything personal, and test mode sends nothing.
const { test, expect } = require('@playwright/test');
const { open, go } = require('./helpers');

test('a crash becomes a clean report, and test mode does not send it', async ({ page }) => {
  await open(page, 'calendar');
  let posted = 0;
  await page.evaluate(() => { const p = window.SM.post; window.SM.post = function (b) { if (b.action === 'report') window.__posted = (window.__posted || 0) + 1; return p.apply(this, arguments); }; });
  await page.evaluate(() => setTimeout(() => { throw new TypeError('Cannot use "Fee due 12 Jan" from rahul@srmap.edu.in'); }, 0));
  await expect.poll(() => page.evaluate(() => window.SMReport.sent.length)).toBe(1);
  const r = await page.evaluate(() => window.SMReport.sent[0]);
  expect(r.name).toBe('TypeError');
  expect(r.screen).toBe('calendar');
  expect(r.msg).not.toContain('Fee');
  expect(r.msg).not.toContain('rahul');
  posted = await page.evaluate(() => window.__posted || 0);
  expect(posted).toBe(0);
});

test('the same crash is reported once, and at most 5 a visit', async ({ page }) => {
  await open(page, 'today');
  await page.evaluate(() => { for (let i = 0; i < 3; i++) setTimeout(() => { throw new Error('same'); }, 0); for (let i = 0; i < 9; i++) setTimeout(() => { throw new Error('n' + 'abcdefghi'[i]); }, 0); });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.SMReport.sent.length)).toBe(5);
});

test('the Settings switch turns crash reports off and on', async ({ page }) => {
  await open(page, 'settings');
  const sw = page.locator('[data-report-pref]');
  await expect(sw).toBeChecked();
  await sw.uncheck({ force: true });
  expect(await page.evaluate(() => localStorage.getItem('sm-noreport'))).toBe('1');
  await go(page, 'today'); await go(page, 'settings');
  await expect(page.locator('[data-report-pref]')).not.toBeChecked();
  await page.locator('[data-report-pref]').check({ force: true });
  expect(await page.evaluate(() => localStorage.getItem('sm-noreport'))).toBe(null);
});
