// Shared steps for the browser tests. Every test starts in test mode (#tester): a made-up account with
// made-up mail, kept in this tab only. Nothing goes to Gmail or the Smart Mail server.
const { expect } = require('@playwright/test');

// Open the app in test mode, then go to a screen (route like 'calendar' or 'mail/m4').
async function open(page, route) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.errors = errors;
  await page.goto('/index.html#tester');
  await expect(page.locator('#app, main').first()).toBeVisible();
  await page.waitForFunction(() => window.SM && document.querySelector('main') && !document.querySelector('.skel'));
  if (route) await go(page, route);
  return page;
}
async function go(page, route) {
  await page.evaluate((r) => { location.hash = '#/' + r; }, route);
  await page.waitForTimeout(250);
}
// Read a saved value from the app's storage (test mode keeps it in sessionStorage).
function saved(page, key) { return page.evaluate((k) => JSON.parse(sessionStorage.getItem(k) || 'null'), key); }
// Wait until fade-ins have finished: half-faded text would be measured as too pale.
function settled(page) {
  return page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity)
    .map((a) => a.finished.catch(() => null))).then(() => null));
}
function noErrors(page) { expect(page.errors, 'no errors in the page').toEqual([]); }

module.exports = { open, go, saved, settled, noErrors };
