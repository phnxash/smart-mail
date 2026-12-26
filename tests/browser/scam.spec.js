// Possible scams: its own page, a clear warning in the email, and one tap to say it is real. Made-up mail only.
const { test, expect } = require('@playwright/test');

test('a possible scam has its own page and a warning, and Not a scam moves it', async ({ page }) => {
  await page.goto('/#tester');
  await page.goto('/#/c/scam');
  await expect(page.locator('h1')).toHaveText('Possible scams');
  const row = page.locator('.mrow', { hasText: 'Your internship offer letter is ready' });
  await expect(row).toBeVisible();
  await row.click();
  const box = page.locator('.scam-box');
  await expect(box).toContainText('This may be a scam');
  await expect(box).toContainText('Do not send money');
  await box.getByRole('button', { name: 'Not a scam' }).click();
  await page.locator('[data-move-to="opportunities"]').click();
  await expect(page.locator('.scam-box')).toHaveCount(0);
  await page.goto('/#/c/opportunities');
  await expect(row).toBeVisible();
});

test('a possible scam is never on Today or in the calendar', async ({ page }) => {
  await page.goto('/#tester');
  await expect(page.locator('#side-nav, #tab-nav').first()).toBeAttached();
  for (const at of ['/#/', '/#/calendar']) {
    await page.goto(at);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.getByText('Your internship offer letter is ready')).toHaveCount(0);
  }
});
