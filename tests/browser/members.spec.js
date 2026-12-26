// The Admin page shows a new sign-in by itself. Made-up members only.
const { test, expect } = require('@playwright/test');
const { open, noErrors } = require('./helpers');

const join = (page, name) => page.evaluate((n) => {
  const d = JSON.parse(sessionStorage.getItem('sm-t-data')), now = new Date().toISOString();
  d.members.push({ member: 'f'.repeat(31) + d.members.length, name: n, email: n + '@example.com', status: 'active', devices: 1, role: 'member', fixed: false, joined: now, lastSeen: now });
  sessionStorage.setItem('sm-t-data', JSON.stringify(d));
}, name);

test('someone who signs in shows on the open Admin page without a reload', async ({ page }) => {
  await page.clock.install();
  await open(page, 'members');
  await page.clock.runFor(1000);
  const list = page.locator('#member-list');
  await expect(list).toContainText('Sample Member');
  await join(page, 'newfriend');
  await page.clock.runFor(31000);
  await expect(list).toContainText('newfriend@example.com');
  await expect(page.locator('.mstat').first()).toContainText('5');
  // Typing in the search box is not disturbed.
  await page.locator('#member-search').fill('friend');
  await join(page, 'secondfriend');
  await page.clock.runFor(31000);
  await expect(list).toContainText('secondfriend@example.com');
  await expect(page.locator('#member-search')).toHaveValue('friend');
  await expect(page.locator('#member-search')).toBeFocused();
  noErrors(page);
});
