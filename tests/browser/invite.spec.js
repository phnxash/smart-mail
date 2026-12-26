// "Invite a classmate": the phone's own share sheet when there is one, otherwise WhatsApp or Copy link.
const { test, expect } = require('@playwright/test');
const { open, noErrors } = require('./helpers');

test('with no share sheet: a dialog with WhatsApp and Copy link', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => { delete Navigator.prototype.share; });
  await open(page);
  await page.locator('#side-foot [data-invite]').click();
  const box = page.locator('.dialog');
  await expect(box).toContainText('Invite a classmate');
  const origin = await page.evaluate(() => location.origin);
  const wa = box.locator('a[href^="https://wa.me/?text="]');
  await expect(wa).toHaveAttribute('target', '_blank');
  const text = decodeURIComponent((await wa.getAttribute('href')).split('text=')[1]);
  expect(text).toContain(origin + '/');
  expect(text).toMatch(/srmap\.edu\.in/);
  const AxeBuilder = require('@axe-core/playwright').default;
  expect((await new AxeBuilder({ page }).include('.dialog').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map((v) => v.id)).toEqual([]);
  await box.locator('[data-invite-copy]').click();
  await expect(page.locator('.toast').last()).toContainText(/copied/i);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(origin + '/');
  noErrors(page);
});

test('with a share sheet: it is used, with the link', async ({ page }) => {
  await page.addInitScript(() => { window.__shared = null; Navigator.prototype.share = function (d) { window.__shared = d; return Promise.resolve(); }; });
  await open(page);
  await page.locator('#side-foot [data-invite]').click();
  const shared = await page.evaluate(() => window.__shared);
  expect(shared.url).toBe(await page.evaluate(() => location.origin + '/'));
  expect(shared.title).toBe('Smart Mail');
  await expect(page.locator('.dialog')).toHaveCount(0);
  noErrors(page);
});

test('closing the share sheet without sharing is not an error', async ({ page }) => {
  await page.addInitScript(() => { Navigator.prototype.share = function () { return Promise.reject(new DOMException('cancelled', 'AbortError')); }; });
  await open(page);
  await page.locator('#side-foot [data-invite]').click();
  await page.waitForTimeout(300);
  noErrors(page);
});

test('Settings > About says who it works for, truthfully, and has the invite button', async ({ page }) => {
  await open(page, 'settings');
  const about = page.locator('section[aria-labelledby="h-about"]');
  await expect(about).not.toContainText(/any Google account/i);
  await expect(about).toContainText('srmap.edu.in');
  await expect(about.locator('[data-invite]')).toBeVisible();
  noErrors(page);
});
