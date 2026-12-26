// Phone width (Pixel 7, 412 px): every screen fits without sideways scrolling, and the main buttons work.
const { test, expect } = require('@playwright/test');
const { open, go, noErrors } = require('./helpers');

const SCREENS = ['today', 'calendar', 'all', 'c/courses', 'c/opportunities', 'mail/m4', 'settings', 'more', 'ask'];

test('no screen scrolls sideways', async ({ page }) => {
  await open(page, 'today');
  for (const s of SCREENS) {
    await go(page, s);
    await page.waitForTimeout(300);
    // Compare with the phone's real width: a page that is too wide makes the phone zoom out, and then
    // scrollWidth and innerWidth grow together and look fine.
    const wide = await page.evaluate((w) => Math.max(document.documentElement.scrollWidth, innerWidth) - w, page.viewportSize().width);
    expect(wide, s + ' is ' + wide + ' px too wide').toBeLessThanOrEqual(0);
  }
  noErrors(page);
});

test('the bottom bar moves between screens', async ({ page }) => {
  await open(page, 'today');
  const bar = page.locator('nav.tabbar, .bottom-nav, nav[aria-label*="Main"]').last();
  await expect(bar).toBeVisible();
  const links = bar.locator('a[href^="#/"]');
  const n = await links.count();
  expect(n).toBeGreaterThan(2);
  for (let i = 0; i < n; i++) {
    const href = await links.nth(i).getAttribute('href');
    await links.nth(i).click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe(href);
    if (href === '#/3d') await page.locator('.sp-close').click({ timeout: 20000 }); // the galaxy fills the screen; Close leaves it
  }
  noErrors(page);
});

test('compose fits the phone and can be closed', async ({ page }) => {
  await open(page, 'more');
  await page.locator('[data-compose-more]').click(); // on a phone, Compose is under More
  const box = page.locator('section.compose');
  await expect(box).toBeVisible();
  const b = await box.boundingBox();
  const vw = page.viewportSize().width;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(vw + 1);
  await page.locator('[data-cmp-close]').click();
  await expect(box).toBeHidden();
  noErrors(page);
});

test('the calendar + button opens a new item', async ({ page }) => {
  await open(page, 'calendar');
  await page.getByRole('button', { name: 'New calendar item' }).click();
  await expect(page.locator('[data-cal-form]')).toBeVisible();
  noErrors(page);
});

test('Invite a classmate is under More and uses the phone share sheet', async ({ page }) => {
  await page.addInitScript(() => { window.__shared = null; Navigator.prototype.share = function (d) { window.__shared = d; return Promise.resolve(); }; });
  await open(page, 'more');
  await page.locator('main [data-invite]').click();
  expect((await page.evaluate(() => window.__shared)).url).toBe(await page.evaluate(() => location.origin + '/'));
  noErrors(page);
});
