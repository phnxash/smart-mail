// Announcements (short messages at the top of Today) and the admin audit log. Same rules as the Apps Script
// server: 30 kept, 5 shown, pinned first, optional expiry up to a year, every admin action logged.
import { type Env, nowIso, randomHex } from './util.ts';

const STORED = 30, SHOWN = 5, MAX_DAYS = 366, AUDIT_KEEP = 1000;

interface AnnRow { id: string; text: string; pinned: number; created: string; updated: string; expires: string | null; author: string }
export interface AnnPublic { id: string; text: string; pinned: boolean; at: string; expires: string }

export function cleanAnnText(t: unknown): string {
  return String(t ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 300);
}
// '' = never expires. Otherwise a time in the future, at most a year away.
export function parseExpiry(v: unknown, now: number): { ok: true; date: string | null } | { ok: false; error: string } {
  if (v === '' || v == null) return { ok: true, date: null };
  const d = new Date(String(v));
  if (isNaN(d.getTime())) return { ok: false, error: 'That expiry date is not valid.' };
  if (d.getTime() <= now) return { ok: false, error: 'The expiry must be in the future.' };
  if (d.getTime() > now + MAX_DAYS * 864e5) return { ok: false, error: 'The expiry can be at most a year away.' };
  return { ok: true, date: d.toISOString() };
}
const active = (a: AnnRow, now: number) => !a.expires || new Date(a.expires).getTime() > now;
const publicOf = (a: AnnRow): AnnPublic => ({ id: a.id, text: a.text, pinned: !!a.pinned, at: a.created, expires: a.expires || '' });

async function readAll(env: Env): Promise<AnnRow[]> {
  // Pinned first, then newest first.
  return (await env.DB.prepare('SELECT * FROM announcements ORDER BY pinned DESC, created DESC').all<AnnRow>()).results;
}

// What everyone sees, never who wrote it: { announcement (older apps), announcements }.
export async function annFields(env: Env): Promise<{ announcement: { text: string; at: string; id: string } | null; announcements: AnnPublic[] }> {
  const now = Date.now();
  const list = (await readAll(env)).filter((a) => active(a, now)).slice(0, SHOWN).map(publicOf);
  return { announcement: list.length ? { text: list[0].text, at: list[0].at, id: list[0].id } : null, announcements: list };
}

export async function annAdminList(env: Env) {
  const now = Date.now();
  return (await readAll(env)).map((a) => Object.assign(publicOf(a), { by: a.author, expired: !active(a, now), updated: a.updated }));
}

export async function audit(env: Env, by: string, action: string, target: string, detail: string): Promise<void> {
  try {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO audit_log (at, admin, action, target, detail) VALUES (?, ?, ?, ?, ?)')
        .bind(nowIso(), by || 'main admin', action, String(target || '').slice(0, 120), String(detail || '').slice(0, 200)),
      env.DB.prepare('DELETE FROM audit_log WHERE id <= (SELECT MAX(id) FROM audit_log) - ?').bind(AUDIT_KEEP)
    ]);
  } catch { /* the log must never stop an admin action */ }
}
export async function readAudit(env: Env, limit = 200) {
  return (await env.DB.prepare('SELECT at, admin AS by, action, target, detail FROM audit_log ORDER BY id DESC LIMIT ?').bind(limit).all()).results;
}

const note = (text: string, pinned: boolean, date: string | null) => text.slice(0, 80) + (pinned ? ' (pinned)' : '') + (date ? ' (expires ' + date.slice(0, 10) + ')' : '');

// body: { id (to edit), text, pinned, expires }. by: the admin's email.
export async function annSave(env: Env, body: { id?: unknown; text?: unknown; pinned?: unknown; expires?: unknown }, by: string) {
  const text = cleanAnnText(body.text);
  if (!text) return { ok: false, error: 'Write a message first.' };
  const now = Date.now(), ex = parseExpiry(body.expires, now);
  if (!ex.ok) return ex;
  const pinned = body.pinned === true || body.pinned === 'true' || body.pinned === 'yes';
  const all = await readAll(env), id = String(body.id || '');
  if (id) {
    const cur = all.find((a) => a.id === id);
    if (!cur) return { ok: false, error: 'That message no longer exists.' };
    await env.DB.prepare('UPDATE announcements SET text = ?, pinned = ?, updated = ?, expires = ? WHERE id = ?').bind(text, pinned ? 1 : 0, nowIso(), ex.date, id).run();
    await audit(env, by, 'announcement edited', id, note(text, pinned, ex.date));
    return { ok: true, id, announcements: await annAdminList(env) };
  }
  if (all.length >= STORED) {
    // Make room: drop the oldest expired message; otherwise ask the admin to delete one.
    const expired = all.filter((a) => !active(a, now)).sort((x, y) => x.created.localeCompare(y.created))[0];
    if (!expired) return { ok: false, error: 'There are ' + STORED + ' messages already. Delete one first.' };
    await env.DB.prepare('DELETE FROM announcements WHERE id = ?').bind(expired.id).run();
  }
  const nid = randomHex(5), at = nowIso();
  await env.DB.prepare('INSERT INTO announcements (id, text, pinned, created, updated, expires, author) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(nid, text, pinned ? 1 : 0, at, at, ex.date, by || '').run();
  await audit(env, by, 'announcement posted', nid, note(text, pinned, ex.date));
  return { ok: true, id: nid, announcements: await annAdminList(env) };
}

export async function annDelete(env: Env, idIn: unknown, by: string) {
  const id = String(idIn || '');
  const cur = await env.DB.prepare('SELECT * FROM announcements WHERE id = ?').bind(id).first<AnnRow>();
  if (!cur) return { ok: false, error: 'That message no longer exists.' };
  await env.DB.prepare('DELETE FROM announcements WHERE id = ?').bind(id).run();
  await audit(env, by, 'announcement deleted', id, cur.text.slice(0, 80));
  return { ok: true, announcements: await annAdminList(env) };
}

// The old one-box announcement (older apps): a new message replaces the others; empty clears them.
export async function setAnnouncement(env: Env, textIn: unknown, by: string) {
  const text = cleanAnnText(textIn);
  await env.DB.prepare('DELETE FROM announcements').run();
  if (!text) { await audit(env, by, 'announcements cleared', '', ''); return { ok: true, announcement: null }; }
  const r = await annSave(env, { text }, by);
  return { ok: r.ok, error: 'error' in r ? r.error : undefined, announcement: r.ok ? (await annFields(env)).announcement : null };
}
