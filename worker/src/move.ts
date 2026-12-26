// Moving the data from the Apps Script server (Google Sheet) into this database, once.
// The main admin starts it from the Admin page. This server asks the Apps Script server for an export with
// the admin's own Google key; Apps Script checks that it is the main admin and answers with the members,
// sign-ins, announcements, audit log, crash reports, usage counts, survey and settings. This server checks
// the export names the same person, then copies it in and counts the rows. Mail is not in the export.
import { audit } from './announce.ts';
import { type Env, Problem, getSetting, setSetting } from './util.ts';

type Rec = Record<string, unknown>;
export interface Export {
  ok: boolean; error?: string;
  owner: string; admins: string; salt: string;
  members: Rec[]; signIns: Rec[]; announcements: Rec[]; audit: Rec[]; reports: Rec[]; usage: Rec[]; survey: Rec[];
}

const s = (v: unknown, max = 500) => String(v ?? '').slice(0, max);
const iso = (v: unknown) => { const d = new Date(String(v ?? '')); return isNaN(d.getTime()) ? new Date(0).toISOString() : d.toISOString(); };
const day = (v: unknown) => (/^\d{4}-\d\d-\d\d/.test(String(v ?? '')) ? String(v).slice(0, 10) : '');
const n = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));

export async function fetchExport(env: Env, token: string, fetcher: typeof fetch = fetch): Promise<Export> {
  const r = await fetcher(env.SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'export', gtoken: token }) });
  if (r.status !== 200) throw new Problem('The Apps Script server did not answer (' + r.status + ').', 502);
  const j = await r.json() as Export;
  if (!j || !j.ok) throw new Problem('The Apps Script server said: ' + ((j && j.error) || 'no'), 403);
  return j;
}

export async function importExport(env: Env, x: Export, email: string, replace: boolean) {
  if (String(x.owner || '').toLowerCase() !== email) throw new Problem('Only the main admin can move the data', 403);
  // The first move always replaces: rows made here before it (the main admin signing in to press Move) are
  // dropped, and those devices join again on their next check-in. After that, moving again needs "replace".
  const first = !(await getSetting(env, 'owner_email'));
  const have = (await env.DB.prepare('SELECT COUNT(*) AS n FROM members').first<{ n: number }>())!.n;
  if (have && !first && !replace) throw new Problem('This server already has members. Move again only with "replace".', 409);
  replace = replace || first;
  const D = env.DB, steps: D1PreparedStatement[] = [];
  if (replace) ['members', 'sign_ins', 'announcements', 'audit_log', 'error_reports', 'daily_counts', 'survey'].forEach((t) => steps.push(D.prepare('DELETE FROM ' + t)));
  (x.members || []).forEach((m) => {
    if (!/^[a-f0-9]{32}$/.test(s(m.member)) || !/^[a-f0-9]{64}$/.test(s(m.secretHash))) return;
    const st = ['active', 'blocked', 'removed', 'pending'].includes(s(m.status)) ? s(m.status) : 'active';
    const role = ['admin', 'member'].includes(s(m.role)) ? s(m.role) : '';
    steps.push(D.prepare('INSERT OR REPLACE INTO members (member, secret_hash, name, email, joined, last_seen, status, role) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(s(m.member), s(m.secretHash), s(m.name, 60), s(m.email, 100).toLowerCase(), iso(m.joined), iso(m.lastSeen), st, role));
  });
  // Oldest first, so the newest get the highest ids (lists are read newest first).
  (x.signIns || []).slice().reverse().forEach((r) => steps.push(D.prepare('INSERT INTO sign_ins (at, name, email, device, first) VALUES (?, ?, ?, ?, ?)')
    .bind(iso(r.at), s(r.name, 60), s(r.email, 100), s(r.device, 40), r.first ? 1 : 0)));
  (x.announcements || []).forEach((a) => {
    if (!s(a.id) || !s(a.text)) return;
    steps.push(D.prepare('INSERT OR REPLACE INTO announcements (id, text, pinned, created, updated, expires, author) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(s(a.id, 40), s(a.text, 300), a.pinned ? 1 : 0, iso(a.created), iso(a.updated || a.created), a.expires ? iso(a.expires) : null, s(a.by, 100)));
  });
  (x.audit || []).slice().reverse().forEach((a) => steps.push(D.prepare('INSERT INTO audit_log (at, admin, action, target, detail) VALUES (?, ?, ?, ?, ?)')
    .bind(iso(a.at), s(a.by, 100), s(a.action, 100), s(a.target, 120), s(a.detail, 200))));
  (x.reports || []).slice().reverse().forEach((r) => steps.push(D.prepare('INSERT INTO error_reports (at, version, kind, name, message, location, screen, browser) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(iso(r.at), s(r.v, 6), s(r.kind, 10), s(r.name, 30), s(r.msg, 160), s(r.where, 60), s(r.screen, 12), s(r.browser, 30))));
  (x.usage || []).forEach((u) => {
    if (!day(u.day) || !/^[a-f0-9]{16}$/.test(s(u.user))) return;
    steps.push(D.prepare('INSERT OR REPLACE INTO daily_counts (day, user_hash, found, fixed, reminded, first_day) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(day(u.day), s(u.user), n(u.found), n(u.fixed), n(u.reminded), day(u.first) || day(u.day)));
  });
  (x.survey || []).slice().reverse().forEach((v) => steps.push(D.prepare('INSERT INTO survey (at, saved, wrong) VALUES (?, ?, ?)').bind(iso(v.at), s(v.saved, 20), s(v.wrong, 500))));
  for (let i = 0; i < steps.length; i += 50) await D.batch(steps.slice(i, i + 50));
  await setSetting(env, 'owner_email', email);
  await setSetting(env, 'admin_emails', s(x.admins, 2000));
  if (x.salt) await setSetting(env, 'stats_salt', s(x.salt, 100)); // the same scrambled IDs as before, so weeks still line up
  const count = async (t: string) => (await D.prepare('SELECT COUNT(*) AS n FROM ' + t).first<{ n: number }>())!.n;
  const counts = { members: await count('members'), signIns: await count('sign_ins'), announcements: await count('announcements'), audit: await count('audit_log'),
    reports: await count('error_reports'), usage: await count('daily_counts'), survey: await count('survey') };
  const sent = { members: (x.members || []).length, signIns: (x.signIns || []).length, announcements: (x.announcements || []).length, audit: (x.audit || []).length,
    reports: (x.reports || []).length, usage: (x.usage || []).length, survey: (x.survey || []).length };
  await audit(env, email, 'moved the data from the Apps Script server', '', JSON.stringify(counts));
  return { ok: true, sent, counts, same: Object.keys(sent).every((k) => k === 'audit' ? counts.audit >= sent.audit : counts[k as keyof typeof counts] === sent[k as keyof typeof sent]) };
}
