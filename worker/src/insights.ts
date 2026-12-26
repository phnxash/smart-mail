// What the app tells the admin about itself: crash reports, three daily counts and the one-week survey.
// A port of Insights.js. Never any mail; reports have no identity; counts sit under a salted hash.
import { limitHit } from './auth.ts';
import { type Env, addDays, dayText, getSetting, nowIso, randomHex, setSetting, sha256Hex } from './util.ts';

const REPORT_KEEP = 1000, REPORT_LIMIT = 300, USAGE_KEEP_DAYS = 120, SURVEY_KEEP = 1000;

// Only the fields report.js sends, each checked again here (never trust the browser).
export function cleanReport(p: Record<string, unknown>) {
  const pick = (v: unknown, re: RegExp, max: number) => { const s = String(v ?? '').slice(0, max); return re.test(s) ? s : ''; };
  const msg = String(p.msg || '').slice(0, 160)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[address]')
    .replace(/\bhttps?:[^\s'")\]]*/gi, '[link]')
    .replace(/\d{4,}/g, '[n]');
  return {
    v: pick(p.v, /^v\d{1,4}$/, 6),
    kind: p.kind === 'promise' ? 'promise' : 'error',
    name: pick(p.name, /^[A-Za-z]{1,30}$/, 30) || 'Error',
    msg,
    at: pick(p.at, /^[a-z0-9_-]+\.js:\d+:\d+$/i, 60),
    screen: pick(p.screen, /^[a-z0-9]{1,12}$/, 12),
    browser: pick(p.browser, /^[A-Za-z]+( \d+)?( mobile)?$/, 30)
  };
}
export async function saveReport(env: Env, p: Record<string, unknown>) {
  if (await limitHit(env, 'report', REPORT_LIMIT)) return { ok: false, error: 'Busy, try again later' };
  const r = cleanReport(p);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO error_reports (at, version, kind, name, message, location, screen, browser) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(nowIso(), r.v, r.kind, r.name, r.msg, r.at, r.screen, r.browser),
    env.DB.prepare('DELETE FROM error_reports WHERE id <= (SELECT MAX(id) FROM error_reports) - ?').bind(REPORT_KEEP)
  ]);
  return { ok: true };
}
export async function readReports(env: Env, limit = 200) {
  return (await env.DB.prepare('SELECT at, version AS v, kind, name, message AS msg, location AS "where", screen, browser FROM error_reports ORDER BY id DESC LIMIT ?').bind(limit).all()).results;
}

// ---------- Daily counts ----------
export async function userHash(env: Env, email: string): Promise<string> {
  let salt = await getSetting(env, 'stats_salt');
  if (!salt) { salt = randomHex(16); await setSetting(env, 'stats_salt', salt); }
  return (await sha256Hex(salt + String(email || '').toLowerCase())).slice(0, 16);
}
// Whole numbers 0-500. A day from the app is used only if it is within 2 days of today.
export function cleanCounts(p: Record<string, unknown>, today: string) {
  const n = (v: unknown) => { const x = Math.floor(Number(v)); return isFinite(x) && x >= 0 ? Math.min(x, 500) : 0; };
  const isDay = (v: unknown) => /^\d{4}-\d\d-\d\d$/.test(String(v || ''));
  const day = isDay(p.day) && Math.abs(new Date(String(p.day)).getTime() - new Date(today).getTime()) <= 2 * 864e5 ? String(p.day) : today;
  const first = isDay(p.first) && String(p.first) <= day ? String(p.first) : day;
  return { day, found: n(p.found), fixed: n(p.fixed), reminded: n(p.reminded), first };
}
export async function saveStats(env: Env, p: Record<string, unknown>, email: string) {
  const user = await userHash(env, email);
  if (await limitHit(env, 'stats:' + user, 20)) return { ok: false, error: 'Busy, try again later' };
  const today = dayText(), c = cleanCounts(p, today);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO daily_counts (day, user_hash, found, fixed, reminded, first_day) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (day, user_hash) DO UPDATE SET found = found + excluded.found, fixed = fixed + excluded.fixed, reminded = reminded + excluded.reminded`)
      .bind(c.day, user, c.found, c.fixed, c.reminded, c.first),
    env.DB.prepare('DELETE FROM daily_counts WHERE day < ?').bind(addDays(today, -USAGE_KEEP_DAYS))
  ]);
  return { ok: true };
}

// ---------- "Wrong or missing date" ----------
// One tap in the app adds one to today's count. Nothing about the mail or the person is kept.
export async function saveDateMiss(env: Env, p: Record<string, unknown>, email: string) {
  const kind = String(p.kind || '');
  if (kind !== 'wrong' && kind !== 'missing') return { ok: false, error: 'Bad kind' };
  if (await limitHit(env, 'miss:' + await userHash(env, email), 30)) return { ok: false, error: 'Busy, try again later' };
  await env.DB.prepare('INSERT INTO date_misses (day, kind, n) VALUES (?, ?, 1) ON CONFLICT (day, kind) DO UPDATE SET n = n + 1').bind(dayText(), kind).run();
  return { ok: true };
}

// ---------- One-week survey ----------
export function cleanSurvey(p: Record<string, unknown>) {
  const saved = ({ yes: 'yes', no: 'no', notyet: 'not sure yet' } as Record<string, string>)[String(p.saved)] || '';
  const wrong = String(p.wrong || '').slice(0, 500)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[address]')
    .replace(/\b\d{6,}\b/g, '[number]')
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim();
  return { saved, wrong };
}
export async function saveSurvey(env: Env, p: Record<string, unknown>, email: string) {
  if (await limitHit(env, 'survey:' + await userHash(env, email), 3)) return { ok: false, error: 'Busy, try again later' };
  const s = cleanSurvey(p);
  if (!s.saved && !s.wrong) return { ok: false, error: 'Nothing to send' };
  await env.DB.batch([
    env.DB.prepare('INSERT INTO survey (at, saved, wrong) VALUES (?, ?, ?)').bind(nowIso(), s.saved, s.wrong),
    env.DB.prepare('DELETE FROM survey WHERE id <= (SELECT MAX(id) FROM survey) - ?').bind(SURVEY_KEEP)
  ]);
  return { ok: true };
}

// ---------- What the Admin page shows ("Is it helping?") ----------
// The same numbers as Insights.js metricsFrom_, worked out by the database in one pass: with 2,000 people there are
// up to 240,000 rows, too many for the Worker's 10 ms. Reading them all also counts towards the free 5 million a day,
// and the Admin page asks after every click, so the totals are kept for USAGE_FRESH.
// With many rows they are kept for longer: 2,500 people for 120 days are 300,000 rows, and one pass reads them all.
const USAGE_FRESH = 30 * 60 * 1000, USAGE_FRESH_BIG = 8 * 60 * 60 * 1000, BIG = 30000;
interface Usage { at: number; today: string; active: number; w1: number; w2: number; w3: number; found: number; fixed: number; reminded: number; old: number; back: number; rows?: number }
async function usageTotals(env: Env, today: string): Promise<Usage> {
  try {
    const kept = JSON.parse(await getSetting(env, 'usage_totals') || 'null') as Usage | null;
    if (kept && kept.today === today && Date.now() - kept.at < ((kept.rows || 0) > BIG ? USAGE_FRESH_BIG : USAGE_FRESH)) return kept;
  } catch { /* work it out again */ }
  const d = (n: number) => addDays(today, -n);
  // w0 is the last 7 days, w1 the 7 before, and so on. Came back: started 7+ days ago and used it 7+ days after starting.
  const r = await env.DB.prepare(`SELECT COALESCE(SUM(w0), 0) AS active, COALESCE(SUM(w1), 0) AS w1, COALESCE(SUM(w2), 0) AS w2, COALESCE(SUM(w3), 0) AS w3,
      COALESCE(SUM(found), 0) AS found, COALESCE(SUM(fixed), 0) AS fixed, COALESCE(SUM(reminded), 0) AS reminded,
      COALESCE(SUM(first <= ?2), 0) AS old, COALESCE(SUM(c), 0) AS rows, COALESCE(SUM(first <= ?2 AND last >= date(first, '+7 days')), 0) AS back
    FROM (SELECT COUNT(*) AS c, MIN(MIN(first_day, day)) AS first, MAX(day) AS last,
        MAX(day BETWEEN ?3 AND ?1) AS w0, MAX(day BETWEEN ?4 AND ?2) AS w1, MAX(day BETWEEN ?6 AND ?5) AS w2, MAX(day BETWEEN ?8 AND ?7) AS w3,
        SUM(CASE WHEN day BETWEEN ?3 AND ?1 THEN found ELSE 0 END) AS found, SUM(CASE WHEN day BETWEEN ?3 AND ?1 THEN fixed ELSE 0 END) AS fixed,
        SUM(CASE WHEN day BETWEEN ?3 AND ?1 THEN reminded ELSE 0 END) AS reminded
      FROM daily_counts GROUP BY user_hash)`)
    .bind(today, d(7), d(6), d(13), d(14), d(20), d(21), d(27)).first<Omit<Usage, 'at' | 'today'>>();
  const u = Object.assign({ at: Date.now(), today }, r) as Usage;
  await setSetting(env, 'usage_totals', JSON.stringify(u));
  return u;
}
export async function metrics(env: Env) {
  const today = dayText();
  const u = await usageTotals(env, today);
  const survey = (await env.DB.prepare('SELECT at, saved, wrong FROM survey ORDER BY id DESC LIMIT 200').all<{ at: string; saved: string; wrong: string }>()).results;
  const reports = (await env.DB.prepare('SELECT at FROM error_reports ORDER BY id DESC LIMIT 500').all<{ at: string }>()).results;
  const misses = (await env.DB.prepare('SELECT kind, SUM(n) AS n FROM date_misses WHERE day >= ? GROUP BY kind').bind(addDays(today, -6)).all<{ kind: string; n: number }>()).results;
  const missed = (kind: string) => misses.find((x) => x.kind === kind)?.n || 0;
  const answers = { yes: 0, no: 0, notyet: 0 }, weekStart = addDays(today, -6);
  survey.forEach((s) => { if (s.saved === 'yes') answers.yes++; else if (s.saved === 'no') answers.no++; else if (s.saved === 'not sure yet') answers.notyet++; });
  return {
    ok: true, today, weeklyActive: u.active,
    weeks: [u.active, u.w1, u.w2, u.w3].map((users, w) => ({ from: addDays(today, -7 * w - 6), to: addDays(today, -7 * w), users })).reverse(),
    returned: u.back, startedWeekAgo: u.old, deadlinesFound: u.found, corrections: u.fixed, reminders: u.reminded, datesWrong: missed('wrong'), datesMissing: missed('missing'), countedAt: new Date(u.at).toISOString(),
    survey: { answers, wrong: survey.filter((s) => s.wrong).slice(0, 20).map((s) => ({ at: s.at, text: s.wrong })) },
    crashes: reports.filter((r) => String(r.at).slice(0, 10) >= weekStart).length
  };
}
