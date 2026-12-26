// The first screen a new student sees (not signed in, not in test mode). Nothing here signs in for real.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { settled } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('#auth')).toBeVisible();
});

test('it says who can sign in, truthfully: SRM accounts only', async ({ page }) => {
  const auth = page.locator('#auth');
  await expect(auth).toContainText('@srmap.edu.in');
  await expect(auth).not.toContainText(/any other Google account/i);
  await expect(auth).toContainText(/personal Gmail/i);
});

test('it shows what Smart Mail does in a few short points', async ({ page }) => {
  const points = page.locator('#auth .auth-points li');
  await expect(points).toHaveCount(3);
  await expect(page.locator('#auth .auth-points')).toContainText(/deadline/i);
});

test('it links to the install guide and the demo still works', async ({ page }) => {
  await expect(page.locator('#auth a[href="install.html"]')).toBeVisible();
  await page.locator('[data-auth="demo"]').click();
  await expect(page.locator('#auth')).toHaveCount(0);
});

test('the sign-in screen has no accessibility problems', async ({ page }) => {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});
