// Accessibility, checked by axe-core (WCAG 2.1 A and AA, colour contrast included) on every screen and theme,
// and by hand-written keyboard checks: everything reachable with Tab, dialogs keep focus and close with Escape.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { open, go, settled } = require('./helpers');

const SCREENS = ['today', 'calendar', 'all', 'c/courses', 'mail/m4', 'settings', 'more', 'ask'];
const THEMES = ['paper', 'slate', 'quiet'];

async function axe(page) {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('iframe').analyze();
  return r.violations.map((v) => v.id + ' (' + v.impact + '): ' + v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | '));
}

for (const theme of THEMES) {
  test('no WCAG A/AA problems on any screen, ' + theme + ' theme', async ({ page }) => {
    await open(page, 'today');
    await page.evaluate((t) => { localStorage.setItem('sm-theme', JSON.stringify(t)); }, theme);
    await page.locator('[data-theme-pick="' + theme + '"]').first().click().catch(() => {});
    const found = [];
    for (const s of SCREENS) {
      await go(page, s);
      await page.waitForTimeout(300);
      for (const v of await axe(page)) found.push(s + ': ' + v);
    }
    expect(found).toEqual([]);
  });
}

test('the sign-in screen has no WCAG A/AA problems', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('[data-auth="google"]')).toBeVisible();
  expect(await axe(page)).toEqual([]);
});

test('the Privacy Policy and Terms have no WCAG A/AA problems', async ({ page }) => {
  for (const p of ['privacy.html', 'terms.html', 'case-study.html', 'install.html', 'poster.html']) {
    await page.goto('/' + p);
    expect(await axe(page), p).toEqual([]);
  }
});

test('Tab reaches the main buttons, and each one shows where the focus is', async ({ page }) => {
  await open(page, 'today');
  const seen = new Set();
  let unseen = 0;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      // A ring on the control itself, or on the box around it (a search field shows it on its whole box).
      let ring = false;
      for (let x = e, up = 0; x && up < 3 && !ring; x = x.parentElement, up++) {
        const s = getComputedStyle(x);
        ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none';
      }
      return { name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30), ring };
    });
    if (!f) continue;
    seen.add(f.name);
    if (!f.ring) unseen++;
  }
  for (const want of ['Compose', 'Today', 'Calendar', 'All mail']) expect([...seen].some((n) => n.indexOf(want) === 0), want + ' reachable with Tab').toBe(true);
  expect(unseen, 'controls with no visible focus ring').toBe(0);
});

test('a dialog keeps the focus inside, closes with Escape and gives the focus back', async ({ page }) => {
  await open(page, 'calendar');
  const opener = page.locator('#cal-new');
  await opener.focus();
  await page.keyboard.press('Enter');
  const dlg = page.getByRole('dialog', { name: 'New calendar item' });
  await expect(dlg).toBeVisible();
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('cal-new');
});

test('every button and link has a name a screen reader can say', async ({ page }) => {
  await open(page, 'today');
  const missing = [];
  for (const s of SCREENS) {
    await go(page, s);
    missing.push(...(await page.evaluate((scr) => [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button]')]
      .filter((e) => e.offsetParent !== null)
      .filter((e) => { const n = (e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent || '').trim(); const lab = e.id && document.querySelector('label[for="' + e.id + '"]'); return !n && !lab && !e.closest('label') && !e.getAttribute('aria-labelledby') && !e.getAttribute('placeholder'); })
      .map((e) => scr + ': ' + e.outerHTML.slice(0, 80)), s)));
  }
  expect(missing).toEqual([]);
});
