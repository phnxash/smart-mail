// The real sign-in, start to finish: the real app and the real server code, with a made-up Google (world.js).
const { test, expect } = require('@playwright/test');
const { world, HOME } = require('./world.js');
test.afterEach(async ({ browser }) => { await Promise.all(browser.contexts().map((c) => c.close())); });
const mails = (page) => page.evaluate(() => (JSON.parse(localStorage.getItem('sm-g-data') || '{}').mail || []).length).catch(() => -1); // -1: on its way to or from Google
const go = async (page, r) => { await page.evaluate((x) => { location.hash = '#/' + x; }, r); await page.waitForTimeout(150); };
const clean = (w, page) => { expect(page.errors, 'no errors in the page').toEqual([]); expect(w.stray, 'nothing unexpected was asked for').toEqual([]); };
async function moved(w) { w.env.DB.raw.exec("INSERT INTO settings (key, value) VALUES ('owner_email', 'owner@srmap.edu.in')"); }

test('the main admin opens the app: the data moves by itself, and the Admin page has it', async ({ browser }) => {
  const w = await world(), me = w.person('owner');
  const page = await w.browser(browser, me, w.saved(me, 'owner'));
  await page.goto(HOME + '/');
  await expect.poll(() => w.sql('SELECT COUNT(*) AS n FROM members')[0].n, { timeout: 20000 }).toBeGreaterThanOrEqual(2);
  expect(w.sql("SELECT value FROM settings WHERE key = 'owner_email'")).toEqual([{ value: me }]);
  await go(page, 'members'); // at once, without opening the app again
  await expect(page.locator('#member-list')).toContainText('ravi@srmap.edu.in');
  await expect(page.locator('#member-list')).toContainText('Blocked');
  await expect(page.locator('main')).toContainText('You are the main admin');
  clean(w, page);
});

test('the main admin on a new device, who must sign in first, gets the Move button, and it works', async ({ browser }) => {
  const w = await world(), me = w.person('owner');
  const page = await w.browser(browser, me);
  await page.goto(HOME + '/');
  await page.locator('[data-auth="google"]').click();
  await expect.poll(() => mails(page), { timeout: 20000 }).toBe(12);
  await go(page, 'settings');
  page.on('dialog', (d) => d.accept());
  await page.locator('[data-move-data]').click();
  await expect.poll(() => w.sql('SELECT COUNT(*) AS n FROM members')[0].n, { timeout: 20000 }).toBeGreaterThanOrEqual(2);
  await expect(page.locator('[data-move-data]')).toHaveCount(0);
  await go(page, 'members');
  await expect(page.locator('main')).toContainText('You are the main admin');
  clean(w, page);
});

test('a student who is not the main admin cannot move the data, even by pressing the button', async ({ browser }) => {
  const w = await world(), me = w.person('sita');
  const page = await w.browser(browser, me);
  await page.goto(HOME + '/');
  await page.locator('[data-auth="google"]').click();
  await expect.poll(() => mails(page), { timeout: 20000 }).toBe(12);
  await go(page, 'settings');
  page.on('dialog', (d) => d.accept());
  await page.locator('[data-move-data]').click();
  await expect(page.locator('[data-move-status]')).toContainText('Not moved');
  expect(w.sql("SELECT * FROM settings WHERE key = 'owner_email'")).toEqual([]);
  expect(w.sql('SELECT * FROM members')).toEqual([]);
});

test('a new student with 150 emails: signs in, gets all of them, and Google never has to say stop', async ({ browser }) => {
  const w = await world(); await moved(w);
  const me = w.person('sita', 150), page = await w.browser(browser, me);
  await page.goto(HOME + '/');
  await page.locator('[data-auth="google"]').click();
  await expect.poll(() => mails(page), { timeout: 20000 }, { timeout: 20000 }).toBe(70);
  expect(w.sql('SELECT email, status FROM members')).toEqual([{ email: me, status: 'active' }]);
  for (let i = 0; i < 4 && await mails(page) < 150; i++) { await page.later(65e3); await page.waitForTimeout(1500); }
  expect(await mails(page)).toBe(150);
  expect(w.boxes[me].refused).toBe(0);
  expect(w.boxes[me].deleted, 'Smart Mail never deletes mail').toBe(0);
  for (const r of ['today', 'all', 'c/classes', 'calendar', 'activity', 'more', 'settings', 'digest', 'help', 'ask/hackathon', 'mail/g0000', '3d', 'today']) await go(page, r);
  clean(w, page);
});

test('a blocked student cannot get in, also after signing in again', async ({ browser }) => {
  const w = await world(); await moved(w);
  w.env.DB.raw.exec("INSERT INTO members (member, secret_hash, name, email, joined, last_seen, status, role) VALUES ('" + 'e'.repeat(32) + "', '" + 'f'.repeat(64) + "', 'banned', 'banned@srmap.edu.in', '2026-12-19T10:00:00.000Z', '2026-12-19T10:00:00.000Z', 'blocked', '')");
  const page = await w.browser(browser, w.person('banned'));
  await page.goto(HOME + '/');
  await page.locator('[data-auth="google"]').click();
  await expect(page.locator('#auth')).toContainText(/paused|blocked|turned off/i);
});

test('blocked while using the app: out at the next check; a message from the admin reaches everyone', async ({ browser }) => {
  const w = await world(); await moved(w);
  const me = w.person('ravi'), page = await w.browser(browser, me);
  await page.goto(HOME + '/');
  await page.locator('[data-auth="google"]').click();
  await expect.poll(() => w.sql('SELECT COUNT(*) AS n FROM members')[0].n, { timeout: 20000 }).toBe(1);
  w.env.DB.raw.exec("INSERT INTO announcements (id, text, pinned, created, updated, author) VALUES ('x1', 'Library closes at 6 today', 0, '2026-12-26T10:00:00.000Z', '2026-12-26T10:00:00.000Z', 'owner@srmap.edu.in')");
  await page.later(31 * 60e3); await page.again();
  await expect(page.locator('main')).toContainText('Library closes at 6 today');
  w.env.DB.raw.exec("UPDATE members SET status = 'blocked'");
  await page.later(31 * 60e3); await page.again();
  await expect(page.locator('#auth')).toContainText(/paused|blocked|turned off/i);
});

test('the server is down: the mail still works', async ({ browser }) => {
  const w = await world(); await moved(w);
  const me = w.person('sita'), page = await w.browser(browser, me);
  w.env.DB.prepare = () => { throw new Error('D1 is over its daily limit'); };
  await page.goto(HOME + '/');
  await page.locator('[data-auth="google"]').click();
  await expect.poll(() => mails(page), { timeout: 20000 }).toBe(12);
  await go(page, 'all');
  await expect(page.locator('main')).toContainText('Assignment 3 submission');
  expect(page.errors).toEqual([]);
});

test('the one-hour Google key runs out: a new one is fetched by itself on the next open', async ({ browser }) => {
  const w = await world(); await moved(w);
  const me = w.person('sita'), page = await w.browser(browser, me);
  await page.goto(HOME + '/');
  await page.locator('[data-auth="google"]').click();
  await expect.poll(() => mails(page), { timeout: 20000 }).toBe(12);
  await page.later(70 * 60e3); await page.again();
  await expect.poll(() => w.signIns, { timeout: 20000 }).toBe(2);
  await expect(page.locator('main')).toContainText('Assignment 3');
  clean(w, page);
});

test('the main admin and a student, each in their own browser: post, block, unblock, make admin, remove', async ({ browser }) => {
  const w = await world(); await moved(w);
  const boss = w.person('owner'), ravi = w.person('ravi');
  const student = await w.browser(browser, ravi), admin = await w.browser(browser, boss, w.saved(boss, 'owner'));
  await student.goto(HOME + '/');
  await student.locator('[data-auth="google"]').click();
  await expect.poll(() => mails(student), { timeout: 20000 }).toBe(12);
  await admin.goto(HOME + '/');
  await expect.poll(() => mails(admin), { timeout: 20000 }).toBe(12);
  admin.on('dialog', (d) => d.accept());
  await go(admin, 'members');
  const row = admin.locator('#member-list .member', { hasText: ravi });
  const status = () => w.sql("SELECT status, role FROM members WHERE email = '" + ravi + "'")[0];
  await expect(row).toContainText('Active');

  await admin.locator('#ann-text').fill('Lab is shut on Monday <b>x</b>');
  await admin.locator('[data-setting="ann-save"]').click();
  await expect.poll(() => w.sql('SELECT text FROM announcements').length, { timeout: 20000 }).toBe(1);
  await row.locator('[data-role="admin"]').click();
  await expect(row).toContainText('Remove admin');
  await row.locator('[data-role="member"]').click();
  await expect(row).toContainText('Make admin');
  await row.locator('[data-status="blocked"]').click();
  await expect(row).toContainText('Unblock');
  expect(status().status).toBe('blocked');

  await student.later(31 * 60e3); await student.again();
  await expect(student.locator('#auth')).toContainText(/paused|blocked|turned off/i);
  await row.locator('[data-status="active"]').click();
  await expect.poll(() => status().status, { timeout: 20000 }).toBe('active');
  await student.later(31 * 60e3); await student.again();
  await expect(student.locator('main')).toContainText('Lab is shut on Monday <b>x</b>'); // shown as text, never as HTML
  await row.locator('[data-status="removed"]').click();
  await expect(row).toContainText('Add back');
  await student.later(31 * 60e3); await student.again();
  await expect(student.locator('#auth')).toContainText(/removed|no longer|access/i);
  await expect(admin.locator('main')).toContainText('Admin activity');
  expect(w.sql('SELECT COUNT(*) AS n FROM audit_log')[0].n).toBeGreaterThanOrEqual(6);
  clean(w, admin); clean(w, student);
});
