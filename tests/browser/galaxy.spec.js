// The Mail Galaxy: real space in every theme, free movement, and pinned mail with a place of its own.
const { test, expect } = require('@playwright/test');
const { open, go, noErrors } = require('./helpers.js');
test.setTimeout(75000); // 3D without a graphics card is slow, more so with four tests at once
const ready = async (page) => { await expect(page.locator('.sp-planet-label').first()).toBeAttached({ timeout: 20000 }); };
const view = (page) => page.evaluate(async () => (await import('/space.js')).view());

test('the galaxy is first in the menu and at the top of Today', async ({ page }) => {
  await open(page);
  await expect(page.locator('#side-nav a.nav-item').first()).toHaveText(/Galaxy/);
  await expect(page.locator('#main .galaxy-cta')).toBeVisible();
  const first = await page.evaluate(() => document.querySelector('.galaxy-cta').getBoundingClientRect().top < document.querySelector('.today-head').getBoundingClientRect().top);
  expect(first).toBe(true);
  await page.locator('#main .galaxy-cta').click();
  await ready(page);
  noErrors(page);
});

test('on a phone the galaxy has its own tab, and nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  await expect(page.locator('#tab-nav .tab')).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.locator('#tab-nav a[href="#/3d"]').click();
  await ready(page);
  const out = await page.evaluate(() => [...document.querySelectorAll('.sp-hud button, .sp-hud a')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth); }).length);
  expect(out, 'every button is on screen').toBe(0);
  noErrors(page);
});

test('space is dark with bright stars, in a light theme too', async ({ page }) => {
  await open(page, '3d'); await ready(page); await page.waitForTimeout(4000);
  const shot = (await page.screenshot({ clip: { x: 0, y: 90, width: 1200, height: 560 } })).toString('base64');
  const px = await page.evaluate(async (b64) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, im.width, im.height).data, v = [];
    for (let i = 0; i < d.length; i += 4) v.push((d[i] + d[i + 1] + d[i + 2]) / 3);
    v.sort((a, b) => a - b);
    return { half: v[v.length >> 1], top: v[Math.floor(v.length * 0.995)] };
  }, shot);
  expect(px.half, 'most of space is dark').toBeLessThan(75);
  expect(px.top, 'stars and planets are bright').toBeGreaterThan(150);
  noErrors(page);
});

test('you can move freely: fly with the keys, look from other angles, and come back', async ({ page }) => {
  await open(page, '3d'); await ready(page); await page.waitForTimeout(3600);
  const a = await view(page);
  await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w');
  const b = await view(page), gone = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  expect(gone, 'W flies forward').toBeGreaterThan(5);
  const heights = [];
  for (let i = 0; i < 5; i++) { await page.locator('[data-act="angle"]').click(); await page.waitForTimeout(1900); heights.push((await view(page)).y); }
  expect(Math.max(...heights), 'from above').toBeGreaterThan(150);
  expect(Math.min(...heights), 'from below').toBeLessThan(-40);
  await page.locator('[data-act="home"]').click(); await page.waitForTimeout(1900);
  expect(Math.abs((await view(page)).y - a.y)).toBeLessThan(25);
  // However long you fly, you cannot get lost.
  await page.keyboard.down('s'); await page.waitForTimeout(2500); await page.keyboard.up('s');
  expect((await view(page)).far).toBeLessThan(700);
  noErrors(page);
});

test('pin an email in the galaxy: it joins the Pinned planet and the Pinned page, is still there after a reload, and can be unpinned', async ({ page }) => {
  await open(page, 'pinned');
  await expect(page.locator('.pg-title')).toHaveText('Pinned');
  const before = await page.locator('.mrow').count();
  await go(page, '3d'); await ready(page);
  await expect(page.locator('[data-count="pinned"]')).toHaveText(String(before));
  await page.locator('[data-fly="opportunities"]').click();
  const row = page.locator('.sp-list button').first(), subject = await row.textContent();
  await row.click();
  expect(await page.locator('.sp-panel h3').evaluate((h) => getComputedStyle(h).color), 'the title can be read').toBe('rgb(255, 255, 255)');
  await page.locator('.sp-panel [data-act="pin"]').click();
  await expect(page.locator('.sp-panel [data-act="pin"]')).toHaveText(/Unpin/);
  await expect(page.locator('[data-count="pinned"]')).toHaveText(String(before + 1));
  await page.locator('[data-fly="pinned"]').click();
  await expect(page.locator('.sp-list')).toContainText(subject);
  await page.locator('.sp-panel a.sp-primary').click();
  await expect(page.locator('.pg-title')).toHaveText('Pinned');
  await expect(page.locator('.mlist')).toContainText(subject);
  await expect(page.locator('#side-nav a[href="#/pinned"]')).toHaveAttribute('aria-current', 'page');
  await page.reload();
  await expect(page.locator('.mlist')).toContainText(subject);
  await page.locator('.mrow', { hasText: subject }).first().click();
  await expect(page.locator('.rd-top .back-link')).toHaveText('Pinned');
  await go(page, '3d'); await ready(page);
  await page.locator('[data-fly="pinned"]').click();
  await page.locator('.sp-list button', { hasText: subject }).click();
  await page.keyboard.press('p');
  await expect(page.locator('[data-count="pinned"]')).toHaveText(String(before));
  noErrors(page);
});

test('an open email has a Pin button', async ({ page }) => {
  await open(page, 'mail/m2');
  const pin = page.locator('.rd-tools [data-act="pin"]');
  await expect(pin).toHaveAttribute('aria-pressed', 'false');
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#side-nav a[href="#/pinned"] .count')).toHaveText('2');
  await page.locator('[data-mail-more]').click();
  await expect(page.locator('[data-mail-act="pin"]')).toHaveText('Unpin');
  await page.locator('[data-mail-act="pin"]').click();
  await expect(pin).toHaveAttribute('aria-pressed', 'false');
  noErrors(page);
});

test('with motion reduced the galaxy stands still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '3d'); await ready(page); await page.waitForTimeout(1500);
  const a = await view(page); await page.waitForTimeout(700); const b = await view(page);
  expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeLessThan(0.05);
});
