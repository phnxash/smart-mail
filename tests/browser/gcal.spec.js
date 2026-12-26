// Google Calendar sync in Settings. Test mode has a made-up Google Calendar kept in this tab
// (sessionStorage sm-t-gcal), so nothing reaches Google; the last test checks that too.
const { test, expect } = require('@playwright/test');
const { open, go, saved, noErrors } = require('./helpers');

const fakeCal = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('sm-t-gcal') || '{"cals":{}}'));
async function events(page) {
  const c = await fakeCal(page), id = Object.keys(c.cals)[0];
  if (!id) return [];
  const ev = c.cals[id].events || {};
  return Object.keys(ev).filter((k) => ev[k].status !== 'cancelled').map((k) => ev[k]);
}
async function turnOn(page) {
  await go(page, 'settings');
  const sw = page.locator('[data-gcal-pref]');
  await expect(sw).not.toBeChecked();
  await sw.check();
  await expect(page.locator('[data-gcal-status]')).toContainText(/On\. \d+ events? in your/, { timeout: 8000 });
}

test.beforeEach(async ({ page }) => { await open(page); });

test('Settings explains Calendar sync and it starts off', async ({ page }) => {
  await go(page, 'settings');
  const card = page.locator('[data-gcal-card]');
  await expect(card).toContainText('Google Calendar');
  await expect(card).toContainText(/only.*calendar.*Smart Mail/i);
  await expect(page.locator('[data-gcal-pref]')).not.toBeChecked();
  expect(Object.keys((await fakeCal(page)).cals)).toEqual([]);
  noErrors(page);
});

test('turning it on makes a "Smart Mail" calendar with your dates', async ({ page }) => {
  await turnOn(page);
  const c = await fakeCal(page);
  expect(Object.values(c.cals).map((x) => x.summary)).toEqual(['Smart Mail']);
  const list = await events(page);
  expect(list.length).toBeGreaterThan(0);
  expect(list.every((e) => /^[a-v0-9]+$/.test(e.id) && e.start && e.reminders)).toBe(true);
  await expect(page.locator('[data-gcal-status]')).toContainText(String(list.length));
  noErrors(page);
});

test('a new calendar item reaches Google Calendar by itself', async ({ page }) => {
  await turnOn(page);
  const before = (await events(page)).length;
  await go(page, 'calendar');
  await page.locator('#cal-new').click();
  const form = page.locator('[data-cal-form]');
  await form.locator('[name=title]').fill('Lab record submission');
  await form.locator('button[type=submit]').click();
  await expect.poll(async () => (await events(page)).map((e) => e.summary), { timeout: 12000 }).toContain('Lab record submission');
  expect((await events(page)).length).toBe(before + 1);
  noErrors(page);
});

test('deleting an item still to come takes its event away', async ({ page }) => {
  await turnOn(page);
  await go(page, 'calendar');
  await page.locator('#cal-new').click();
  const form = page.locator('[data-cal-form]');
  await form.locator('[name=title]').fill('Remove me');
  const t = await page.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0);
    const p = (n) => String(n).padStart(2, '0');
    return { v: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T10:00', day: new Date(d).setHours(0, 0, 0, 0) };
  });
  await form.locator('[name=start]').fill(t.v);
  await form.locator('[name=end]').fill('');
  await form.locator('button[type=submit]').click();
  const titles = async () => (await events(page)).map((e) => e.summary);
  await expect.poll(titles, { timeout: 12000 }).toContain('Remove me');
  const id = (await saved(page, 'sm-cal')).find((c) => c.title === 'Remove me').id;
  await page.locator('[data-cal-day="' + t.day + '"]').first().click();
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-day-list] [data-cal-del="' + id + '"]').click();
  await expect.poll(titles, { timeout: 12000 }).not.toContain('Remove me');
  noErrors(page);
});

test('Sync now works, and turning it off keeps the calendar until you remove it', async ({ page }) => {
  await turnOn(page);
  await page.locator('[data-gcal-now]').click();
  await expect(page.locator('[data-gcal-status]')).toContainText(/just now|seconds? ago/i);
  await page.locator('[data-gcal-pref]').uncheck();
  await expect(page.locator('[data-gcal-status]')).toContainText(/Off/);
  expect(Object.keys((await fakeCal(page)).cals).length).toBe(1);
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-gcal-remove]').click();
  await expect.poll(async () => Object.keys((await fakeCal(page)).cals).length).toBe(0);
  await expect(page.locator('[data-gcal-remove]')).toHaveCount(0);
  noErrors(page);
});

test('in test mode nothing goes to Google Calendar', async ({ page }) => {
  const sent = [];
  await page.route('https://www.googleapis.com/**', (r) => { sent.push(r.request().url()); return r.abort(); });
  await turnOn(page);
  await page.locator('[data-gcal-now]').click();
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
  noErrors(page);
});

test('the card has no accessibility problems when on, refused or off', async ({ page }) => {
  const AxeBuilder = require('@axe-core/playwright').default;
  const axe = async () => (await new AxeBuilder({ page }).include('[data-gcal-card]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => v.id);
  await turnOn(page);
  expect(await axe()).toEqual([]);
  await page.locator('[data-gcal-pref]').uncheck();
  await expect(page.locator('[data-gcal-status]')).toContainText(/Off/);
  expect(await axe()).toEqual([]);
  noErrors(page);
});

test('when Google refuses (say the Calendar API is off), the card says why', async ({ page }) => {
  const AxeBuilder = require('@axe-core/playwright').default;
  await go(page, 'settings');
  await page.evaluate(() => { window.GM.calendar = () => Promise.resolve({ status: 403, data: { error: { message: 'Calendar API is disabled' } } }); });
  await page.locator('[data-gcal-pref]').check();
  await expect(page.locator('[data-gcal-status]')).toContainText('not syncing: Google Calendar refused: Calendar API is disabled');
  expect((await new AxeBuilder({ page }).include('[data-gcal-card]').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map((v) => v.id)).toEqual([]);
  noErrors(page);
});
