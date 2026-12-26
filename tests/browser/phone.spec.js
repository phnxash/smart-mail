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

// Launch fixes: on a phone the list under the title is the calendar, so it follows the month you pick.
test('the arrows show the chosen month, and a hackathon in March can be opened', async ({ page }) => {
  await open(page, 'calendar');
  const title = page.locator('main h1'), next = page.locator('[data-cal-nav="1"]'), agenda = page.locator('.agenda');
  for (let i = 0; i < 14 && !/March 2027/.test(await title.innerText()); i++) await next.click();
  await expect(title).toHaveText('March 2027');
  await expect(agenda).toContainText('Hackathon call for entries');
  await expect(agenda.locator('h2')).toContainText('March 2027');
  await agenda.getByText('Hackathon call for entries').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#/mail/t-fwd');
  noErrors(page);
});

test('"See all in Calendar" opens the list of what is ahead', async ({ page }) => {
  await open(page, 'today');
  const link = page.locator('.strip-all');
  const n = Number(/\d+/.exec(await link.innerText())[0]);
  await link.click();
  await expect(page.locator('.agenda h2')).toBeInViewport();
  expect(await page.locator('.agenda > .ag-item').count()).toBeGreaterThanOrEqual(n);
  noErrors(page);
});

test('a team size is not Microsoft Teams: HackSRM is not "Online"', async ({ page }) => {
  await open(page, 'today');
  const text = await page.locator('main').innerText();
  expect(text).toContain('HackSRM 2027');
  expect(text).not.toMatch(/Venue: Online/);
  noErrors(page);
});
