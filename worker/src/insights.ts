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
// rows: [day, user, found, fixed, reminded, first]. The same calculation as Insights.js metricsFrom_.
export function metricsFrom(rows: [string, string, number, number, number, string][], survey: { at: string; saved: string; wrong: string }[], today: string, reports: { at: string }[]) {
  const weekStart = addDays(today, -6), active: Record<string, 1> = {}, firstOf: Record<string, string> = {}, lastOf: Record<string, string> = {};
  const sum = { found: 0, fixed: 0, reminded: 0 };
  rows.forEach(([day, u, found, fixed, reminded, firstIn]) => {
    const first = firstIn || day;
    if (!firstOf[u] || first < firstOf[u]) firstOf[u] = first;
    if (!lastOf[u] || day > lastOf[u]) lastOf[u] = day;
    if (day >= weekStart && day <= today) { active[u] = 1; sum.found += Number(found) || 0; sum.fixed += Number(fixed) || 0; sum.reminded += Number(reminded) || 0; }
  });
  // Came back: of the people who started at least 7 days ago, how many used it again 7 or more days after starting.
  const old = Object.keys(firstOf).filter((u) => firstOf[u] <= addDays(today, -7));
  const back = old.filter((u) => lastOf[u] >= addDays(firstOf[u], 7));
  const weeks = [0, 1, 2, 3].map((w) => {
    const to = addDays(today, -7 * w), from = addDays(to, -6), seen: Record<string, 1> = {};
    rows.forEach((r) => { if (r[0] >= from && r[0] <= to) seen[r[1]] = 1; });
    return { from, to, users: Object.keys(seen).length };
  }).reverse();
  const answers = { yes: 0, no: 0, notyet: 0 };
  survey.forEach((s) => { if (s.saved === 'yes') answers.yes++; else if (s.saved === 'no') answers.no++; else if (s.saved === 'not sure yet') answers.notyet++; });
  return {
    weeklyActive: Object.keys(active).length, weeks,
    returned: back.length, startedWeekAgo: old.length,
    deadlinesFound: sum.found, corrections: sum.fixed, reminders: sum.reminded,
    survey: { answers, wrong: survey.filter((s) => s.wrong).slice(0, 20).map((s) => ({ at: s.at, text: s.wrong })) },
    crashes: reports.filter((r) => String(r.at).slice(0, 10) >= weekStart).length
  };
}
export async function metrics(env: Env) {
  const today = dayText();
  const rows = (await env.DB.prepare('SELECT day, user_hash, found, fixed, reminded, first_day FROM daily_counts').all<{ day: string; user_hash: string; found: number; fixed: number; reminded: number; first_day: string }>()).results
    .map((r) => [r.day, r.user_hash, r.found, r.fixed, r.reminded, r.first_day] as [string, string, number, number, number, string]);
  const survey = (await env.DB.prepare('SELECT at, saved, wrong FROM survey ORDER BY id DESC LIMIT 200').all<{ at: string; saved: string; wrong: string }>()).results;
  const reports = (await env.DB.prepare('SELECT at FROM error_reports ORDER BY id DESC LIMIT 500').all<{ at: string }>()).results;
  return Object.assign({ ok: true, today }, metricsFrom(rows, survey, today, reports));
}
