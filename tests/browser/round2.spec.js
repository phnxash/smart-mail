// Fixes from the second outside test of the app (26 December 2026).
const { test, expect } = require('@playwright/test');
const { open, go, noErrors } = require('./helpers.js');
const LONG = 'Supercalifragilistic'.repeat(9); // 180 letters, no space
const back = (page) => page.locator('.rd-top .back-link');

test('Back goes to the page the email was opened from: Today, Ask, Calendar, a course, also after next and a reload', async ({ page }) => {
  await open(page);
  await page.locator('.need h3 a').first().click();
  await expect(back(page)).toHaveText('Today');
  await page.locator('.rd-top a[aria-label="Next email"]').click();
  await expect(back(page)).toHaveText('Today');
  await page.waitForFunction(() => history.state && history.state.mailFrom); // the next email is open, not just asked for
  await page.reload();
  await expect(back(page)).toHaveText('Today');
  await back(page).click();
  await expect(page.locator('.today-head')).toBeVisible();

  await go(page, 'ask/quiz');
  await page.locator('.src-row').first().click();
  await expect(back(page)).toHaveText('Ask results');
  await back(page).click();
  await expect(page.locator('.ask-q')).toHaveText('quiz');

  await go(page, 'calendar');
  await page.locator('#main a[href^="#/mail/"]:visible').first().click();
  await expect(back(page)).toHaveText('Calendar');

  await go(page, 'c/courses/CSE101');
  await page.locator('.mrow').first().click();
  await expect(back(page)).toHaveText('CSE101');
  await noErrors(page);
});

test('Back keeps the search and the filter; next and previous stay inside what you were looking at', async ({ page }) => {
  await open(page, 'all');
  await page.locator('[data-list-search]').fill('cse');
  await page.locator('[data-list-filter="unread"]').click();
  await expect(page.locator('[data-list-filter="unread"]')).toHaveAttribute('aria-pressed', 'true');
  const ids = await page.locator('.mrow').evaluateAll((l) => l.map((a) => a.getAttribute('href')));
  expect(ids.length).toBeGreaterThan(1);
  await page.locator('.mrow').first().click();
  await expect(page.locator('.rd-pos')).toHaveText('1 of ' + ids.length);
  for (let i = 1; i < ids.length; i++) {
    await page.locator('.rd-top a[aria-label="Next email"]').click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe(ids[i]);
    await expect(page.locator('.rd-pos')).toHaveText((i + 1) + ' of ' + ids.length); // opened mail is read now, but stays in this list
  }
  await expect(page.locator('.rd-top a[aria-label="Next email"]')).toHaveCount(0);
  await back(page).click();
  await expect(page.locator('[data-list-search]')).toHaveValue('cse');
  await expect(page.locator('[data-list-filter="unread"]')).toHaveAttribute('aria-pressed', 'true');
  await go(page, 'calendar'); await go(page, 'all');
  await expect(page.locator('[data-list-search]')).toHaveValue(''); // a fresh visit starts fresh
});

for (const width of [320, 375, 1024]) {
  test('a very long title without spaces stays inside its card at ' + width + ' px', async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    await page.evaluate((t) => {
      const d = JSON.parse(sessionStorage.getItem('sm-t-data'));
      d.mail.forEach((m, i) => { if (m.deadline) m.subject = t + i; });
      const at = new Date(Date.now() + 864e5).toISOString(); // one you added yourself is not cut short either
      sessionStorage.setItem('sm-cal', JSON.stringify([{ id: 'own1', title: t.slice(0, 120), type: 'deadline', allDay: false, start: at, end: '', notes: '', repeat: 'none' }]));
      sessionStorage.setItem('sm-t-data', JSON.stringify(d)); sessionStorage.removeItem('sm-cache');
    }, LONG);
    await page.reload();
    for (const r of ['', 'calendar']) {
      await go(page, r);
      await expect(page.locator('#main')).toContainText('Supercali');
      const bad = await page.evaluate(() => {
        const out = [], W = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > W) out.push('the page scrolls sideways: ' + document.documentElement.scrollWidth);
        const walk = document.createTreeWalker(document.querySelector('#main'), NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
          const n = walk.currentNode, el = n.parentElement;
          if (!/Supercali/.test(n.data) || !el.checkVisibility() || el.closest('.sr-only')) continue;
          const g = document.createRange(); g.selectNodeContents(n);
          const right = g.getBoundingClientRect().right;
          let short = false, edge = W;
          for (let p = el; p && p.id !== 'main'; p = p.parentElement) {
            const s = getComputedStyle(p);
            if (s.textOverflow === 'ellipsis' && s.overflowX !== 'visible') short = true;
            if (p.matches('.card, .cal-ev, .cal-cell, .week-col')) edge = Math.min(edge, p.getBoundingClientRect().right);
          }
          if (!short && right > edge + 1) out.push((el.className || el.tagName) + ' ends at ' + Math.round(right) + ', its box at ' + Math.round(edge));
        }
        return out;
      });
      expect(bad, r || 'today').toEqual([]);
    }
  });
}

test('Ask: a date that a newer email changed says so, and comes after the newer email', async ({ page }) => {
  await open(page, 'ask/quiz/deadline');
  await expect(page.locator('.src-row').first()).toContainText('postponed');
  await expect(page.locator('.mlist')).not.toContainText('Old date'); // it is no longer an upcoming deadline
  await go(page, 'ask/quiz');
  const rows = page.locator('.src-row');
  await expect(rows.first()).toContainText('postponed');
  await expect(rows.first()).not.toContainText('Old date');
  await expect(rows.nth(1)).toContainText('Old date, changed in a newer email');
});

test('"just now", never "now ago"', async ({ page }) => {
  await open(page, 'members');
  await page.locator('#ann-text').fill('Hello');
  await page.locator('[data-setting="ann-save"]').click();
  await expect(page.locator('main')).toContainText('Posted just now');
  await expect(page.locator('main')).not.toContainText('now ago');
});

test('Galaxy at 375 px: no label covers a planet, all the way round their orbits', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await open(page, '3d');
  await expect(page.locator('.sp-planet-label').first()).toBeAttached({ timeout: 20000 });
  await page.waitForTimeout(3500); // the planets have grown to full size
  const r = await page.evaluate(async () => {
    const G = await import('/space.js'), bad = []; let seen = 0;
    for (let turn = 0; turn < 24; turn++) {
      G.turn(Math.PI / 12);
      const s = G.onScreen();
      seen += s.labels.length;
      s.labels.forEach((l) => s.planets.forEach((p) => {
        const dx = Math.max(l.l - p.x, 0, p.x - l.r), dy = Math.max(l.t - p.y, 0, p.y - l.b);
        if (Math.hypot(dx, dy) < p.r - 1) bad.push(turn + ': "' + l.name + '" on ' + p.name);
      }));
    }
    return { bad, seen };
  });
  expect(r.bad).toEqual([]);
  expect(r.seen, 'most labels still show').toBeGreaterThan(24 * 4);
});

test('something is on screen before the app has loaded', async ({ page }) => {
  let letGo; const held = new Promise((ok) => { letGo = ok; });
  await page.route('**/*.{js,css}', async (route) => { if (!/theme\.js/.test(route.request().url())) await held; await route.continue(); });
  await page.goto('/index.html', { waitUntil: 'commit' });
  await expect(page.locator('#boot')).toBeVisible();
  await expect(page.locator('#boot')).toContainText('Smart Mail');
  letGo();
  await expect(page.locator('#auth')).toBeVisible();
  await expect(page.locator('#boot')).toHaveCount(0);
});
