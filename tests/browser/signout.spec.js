// Sign out must always finish, with or without the offline helper (service worker), and leave nothing behind.
const { test, expect } = require('@playwright/test');
const { open, go } = require('./helpers');

async function signOut(page) {
  await go(page, 'settings');
  page.on('dialog', (d) => d.accept());
  await page.locator('[data-setting="disconnect"]').click();
  const yes = page.getByRole('button', { name: /^Sign out$/ }).last();
  if (await yes.isVisible().catch(() => false)) await yes.click().catch(() => {});
  await expect(page.locator('[data-auth="google"]')).toBeVisible({ timeout: 10000 });
  const left = await page.evaluate(() => Object.keys(sessionStorage).filter((k) => /^sm-/.test(k) && k !== 'sm-tester'));
  expect(left.filter((k) => !/^sm-(theme|density|tester)$/.test(k))).toEqual([]);
}

test.describe('with no service worker', () => {
  test.use({ serviceWorkers: 'block' });
  test('Sign out finishes and shows the sign-in screen', async ({ page }) => { await open(page, 'today'); await signOut(page); });
});

test.describe('with the service worker running', () => {
  test.use({ serviceWorkers: 'allow' });
  test('Sign out finishes and shows the sign-in screen', async ({ page }) => {
    await open(page, 'today');
    await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.getRegistration().then((r) => !!(r && r.active)), null, { timeout: 15000 });
    await signOut(page);
  });
});
