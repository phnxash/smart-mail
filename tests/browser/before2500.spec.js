// The fixes made before sharing Smart Mail with 500 to 2,500 students (numbers as in the bug list). Made-up mail only.
const { test, expect } = require('@playwright/test');
const { open, go, noErrors, saved } = require('./helpers');

const toast = (page) => page.locator('#toast');
// Changes test mode's data before the app reads it again.
async function change(page, fn, arg) {
  await page.evaluate(({ f, a }) => { const d = JSON.parse(sessionStorage.getItem('sm-t-data')); new Function('d', 'a', f)(d, a); sessionStorage.setItem('sm-t-data', JSON.stringify(d)); }, { f: fn, a: arg });
  await page.reload();
  await page.waitForFunction(() => window.SM && window.SM.mail().length && !document.querySelector('.skel'));
}
const mailId = (page, subject) => page.evaluate((s) => window.SM.mail().find((m) => m.subject.includes(s)).id, subject);

for (const width of [375, 320]) {
  test('12 the PDF buttons are all on the screen at ' + width + ' px', async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await open(page, 'today');
    await go(page, 'mail/' + await mailId(page, 'Even semester fee payment'));
    const btns = page.locator('.att-card .row > *');
    await expect(btns.first()).toBeVisible();
    for (const b of await btns.all()) {
      const r = await b.boundingBox();
      expect(r.x, await b.textContent()).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width).toBeLessThanOrEqual(width);
    }
  });
}

test('13 and 16 Has deadline + This week: no replaced mail', async ({ page }) => {
  await open(page, 'ask//deadline,week');
  await expect(page.locator('.src-row').first()).toBeVisible();
  await expect(page.locator('.mlist')).not.toContainText('Old date');
});

test('14 a past date is questioned, and other years are shown', async ({ page }) => {
  await open(page, 'today');
  await go(page, 'mail/' + await mailId(page, 'Volunteers needed for Tech Fest'));
  await page.locator('[data-date-fix], [data-date-miss="missing"]').first().click();
  await page.locator('#fix-at').fill('2025-01-10T10:00');
  await page.locator('[data-fix-save]').click();
  await expect(page.locator('[data-fix-past]')).toContainText('2025');
  await expect(page.locator('[data-fix-past]')).toContainText('already passed');
  await page.locator('[data-fix-save]').click();
  await expect(page.locator('.rd-date')).toContainText('2025');
  // 30: the tab keeps the subject.
  await expect(page).toHaveTitle(/Volunteers needed/);
});

test('30 the tab title never turns into "Mail" after a change', async ({ page }) => {
  await open(page, 'today');
  await go(page, 'mail/' + await mailId(page, 'Volunteers needed for Tech Fest'));
  await page.evaluate(() => { window.__t = []; new MutationObserver(() => window.__t.push(document.title)).observe(document.querySelector('title'), { childList: true }); });
  await page.locator('[data-date-fix], [data-date-miss="missing"]').first().click();
  await page.locator('#fix-at').fill('2030-01-10T10:00');
  await page.locator('[data-fix-save]').click();
  await expect(page.locator('.rd-date')).toContainText('2030');
  expect((await page.evaluate(() => window.__t)).filter((t) => /^Mail ·/.test(t))).toEqual([]);
});

test('18 Today comes back where you left it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await open(page, 'today');
  const link = page.locator('.need h3 a').nth(2);
  await link.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  expect(y).toBeGreaterThan(100);
  await link.click();
  await expect(page.locator('.reader-page')).toBeVisible();
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y - 60);
});

test('19 "cse 101" and attachment names are found in All mail', async ({ page }) => {
  await open(page, 'today');
  await change(page, 'd.mail[0].subject = "CSE101 Lab record"; d.mail[1].files = ["fee-circular.pdf"];');
  await go(page, 'all');
  await page.locator('[data-list-search]').fill('cse 101');
  await expect(page.locator('main')).toContainText('CSE101 Lab record');
  await go(page, 'ask/fee-circular');
  await expect(page.locator('.src-row').first()).toBeVisible();
});

test('21 and 22 the results page can be searched and filtered, and the filters stay there', async ({ page }) => {
  await open(page, 'ask/quiz/deadline');
  await expect(page.locator('#ask-in')).toHaveValue('quiz');
  await expect(page.locator('[data-ask-chip="deadline"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-ask-chip="deadline"]').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#/ask/quiz');
  await page.locator('[data-ask-chip="week"]').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#/ask/quiz/week');
  await page.locator('#ask-in').fill('hackathon');
  await page.locator('#ask-in').press('Enter');
  await expect(page.locator('h1')).toContainText('hackathon');
  await go(page, 'today');
  await expect(page.locator('[data-ask-chip][aria-pressed="true"]')).toHaveCount(0);
  noErrors(page);
});

test('25 one email is "1 email"', async ({ page }) => {
  await open(page, 'today');
  await change(page, 'var n = 0; d.mail = d.mail.filter(function (m) { return m.section !== "personal" || n++ === 0; });');
  await go(page, 'more');
  await expect(page.locator('main')).toContainText('1 email ·');
  await expect(page.locator('main')).not.toContainText(/\b1 emails/);
});

test('26 the activity log uses the names on screen', async ({ page }) => {
  await open(page, 'today');
  await change(page, 'd.log.unshift({ at: new Date().toISOString(), text: "You moved \\"Personal project\\" from Personal to Exams & Academics (this email only)." });');
  await go(page, 'activity');
  await expect(page.locator('.log')).toContainText('"Personal project" from People to Courses');
});

test('27 the year must be a year', async ({ page }) => {
  await open(page, 'settings');
  const year = page.locator('[data-profile-form] [name="year"]');
  if (!await year.isVisible()) await page.getByRole('button', { name: /profile/i }).first().click();
  await year.fill('abc');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(toast(page)).toContainText('First year');
  await year.fill('2nd year');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('sm-profile') || sessionStorage.getItem('sm-profile') || '{}'))).year).toBe('2nd year');
});

test('28 "ECE 201" and "ece201" are one course', async ({ page }) => {
  await open(page, 'today');
  await page.locator('[data-edit-courses]').first().click();
  for (const c of ['ECE 291', 'ece291', 'ece-291']) { await page.locator('#course-in').fill(c); await page.locator('#course-in').press('Enter'); }
  await expect(page.locator('.dlg-item', { hasText: /ECE ?-?291/i })).toHaveCount(1);
  await expect(page.getByText('ECE291 is already in your list.')).toBeVisible();
});

test('29 the Unsubscribe button says it was asked, also when the email is opened again', async ({ page }) => {
  await open(page, 'mail/t-news');
  await page.locator('[data-unsub]').first().click();
  await page.locator('[data-unsub-go]').click();
  await expect(page.locator('.unsub-btn').first()).toHaveText('Unsubscribe requested');
  await expect(page.locator('.unsub-btn').first()).toBeDisabled();
  await go(page, 'today'); await go(page, 'mail/t-news');
  await expect(page.locator('.unsub-btn').first()).toHaveText('Unsubscribe requested');
});

test('36 while mail is still loading the page says so', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('sm-t-loading', 'true'));
  await open(page, 'today');
  await expect(page.locator('.loading-note')).toContainText('Still loading your mail');
});

test('37 and 39 with the AI switched off everything still works, with a clear message', async ({ page }) => {
  await open(page, 'members');
  page.on('dialog', (d) => d.accept());
  await page.locator('label:has([data-admin-switch="ai"])').click();
  await expect(toast(page)).toContainText('AI help is off');
  await go(page, 'ask/hackathon');
  await expect(page.locator('.src-row').first()).toBeVisible();
  const r = await page.evaluate(() => window.SMAI.refine('hello sir i will submit tmrw', 'improve', () => 'Hello Sir').then((x) => ({ via: x.via, why: window.SMAI.because(x) })));
  expect(r).toEqual({ via: 'basic', why: ', because the AI is switched off for now' });
  for (const s of ['today', 'calendar', 'all', 'mail/m4', 'settings']) { await go(page, s); await expect(page.locator('main h1, main h2').first()).toBeVisible(); }
  noErrors(page);
});

test('39 one tap counts a wrong or missing date, and sends nothing about the email', async ({ page }) => {
  await open(page, 'mail/t-news');
  await page.locator('[data-date-miss="missing"]').click();
  await expect(page.locator('#fix-at')).toBeVisible();
  await expect.poll(async () => ((await saved(page, 'sm-t-data')).sent || []).map((x) => Object.keys(x).sort().join() + ':' + x.kind)).toEqual(['action,at,kind:missing']);
  await go(page, 'members');
  await expect(page.locator('main')).toContainText('Wrong dates reported');
});
