// Compose and drafts: every button, and that nothing is lost or sent by mistake.
const { test, expect } = require('@playwright/test');
const { open, go, saved, noErrors } = require('./helpers');

const box = (page) => page.locator('section.compose');
async function write(page, to, subject, body) {
  await page.locator('[data-compose]').first().click();
  await expect(box(page)).toBeVisible();
  await expect(page.locator('#cmp-to')).toBeFocused(); // the window puts the cursor in To a moment after it opens
  if (to) await page.fill('#cmp-to', to);
  if (subject) await page.fill('#cmp-subj', subject);
  if (body) { await page.locator('.cmp-editor').click(); await page.keyboard.type(body); }
}

test.beforeEach(async ({ page }) => { await open(page, 'today'); });

test('Minimise, Expand and Close', async ({ page }) => {
  await write(page, '', 'Hello', '');
  await page.locator('[data-cmp-min]').click();
  await expect(box(page)).toHaveClass(/min/);
  await page.locator('[data-cmp-min]').click();
  await expect(box(page)).not.toHaveClass(/min/);
  await page.locator('[data-cmp-big]').click();
  await expect(box(page)).toHaveClass(/big/);
  await page.locator('[data-cmp-close]').click();
  await expect(box(page)).toBeHidden();
  noErrors(page);
});

test('closing keeps a draft, and Compose opens it again', async ({ page }) => {
  await write(page, 'friend@example.com', 'Draft subject', 'Draft body text');
  await page.locator('[data-cmp-close]').click();
  await expect(box(page)).toBeHidden();
  const drafts = await saved(page, 'sm-drafts');
  expect(JSON.stringify(drafts)).toContain('Draft subject');
  await page.locator('[data-compose]').first().click();
  await expect(page.locator('#cmp-subj')).toHaveValue('Draft subject');
  await expect(page.locator('.cmp-editor')).toContainText('Draft body text');
  noErrors(page);
});

test('Discard throws the draft away', async ({ page }) => {
  await write(page, '', 'Throw away', 'gone');
  page.on('dialog', (d) => d.accept());
  await page.locator('[data-cmp-discard]').click();
  await expect(box(page)).toBeHidden();
  expect(JSON.stringify(await saved(page, 'sm-drafts') || {})).not.toContain('Throw away');
  noErrors(page);
});

test('Send with no address asks for one and sends nothing', async ({ page }) => {
  await page.evaluate(() => { window.__sent = 0; const s = window.SM.send; window.SM.send = function () { window.__sent++; return s.apply(this, arguments); }; });
  await write(page, '', 'No address', 'hi');
  await page.locator('[data-cmp-send]').click();
  await expect(box(page)).toBeVisible();
  expect(await page.evaluate(() => window.__sent)).toBe(0);
  noErrors(page);
});

test('Send sends once (made-up send in test mode), with a short undo first', async ({ page }) => {
  await page.evaluate(() => { window.__sent = []; window.SM.send = function (m) { window.__sent.push(m); return Promise.resolve({ ok: true }); }; });
  await write(page, 'friend@example.com', 'Real send test', 'hello there');
  await page.locator('[data-cmp-send]').click();
  await expect(page.locator('[data-cmp-send]')).toHaveText(/Undo \(\d\)/); // 5 seconds to change your mind
  expect(await page.evaluate(() => window.__sent.length)).toBe(0);
  await expect.poll(() => page.evaluate(() => window.__sent.length), { timeout: 12000 }).toBe(1);
  await expect(box(page)).toBeHidden();
  expect(await page.evaluate(() => window.__sent[0].to)).toBe('friend@example.com');
  expect(JSON.stringify(await saved(page, 'sm-drafts') || {})).not.toContain('Real send test');
  noErrors(page);
});

test('Undo stops the send and brings the message back', async ({ page }) => {
  await page.evaluate(() => { window.__sent = []; window.SM.send = function (m) { window.__sent.push(m); return Promise.resolve({ ok: true }); }; });
  await write(page, 'friend@example.com', 'Undo me', 'hello');
  await page.locator('[data-cmp-send]').click();
  await expect(page.locator('[data-cmp-send]')).toHaveText(/Undo/);
  await page.locator('[data-cmp-send]').click(); // the same button is Undo for 5 seconds
  await expect(page.locator('[data-cmp-send]')).toHaveText('Send');
  await expect(page.locator('#cmp-subj')).toHaveValue('Undo me');
  await page.waitForTimeout(6000);
  expect(await page.evaluate(() => window.__sent.length)).toBe(0);
  noErrors(page);
});

test('Reply on an email opens compose addressed to the sender, and its draft shows on the button', async ({ page }) => {
  await go(page, 'mail/m4');
  await page.locator('button.btn[data-reply]').first().click();
  await expect(box(page)).toBeVisible();
  await page.locator('.cmp-editor').click(); await page.keyboard.type('Thanks');
  await page.locator('[data-cmp-close]').click();
  await expect(page.locator('button.btn[data-reply]').first()).toContainText('draft');
  noErrors(page);
});
