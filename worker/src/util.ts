// Small helpers shared by the routes: hashing, cleaning text, days in India time, JSON answers.

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  CLIENT_ID: string;
  SCRIPT_URL: string;
  ALLOWED_DOMAINS?: string; // college email domains that may sign in, space separated; empty: srmap.edu.in
  APP_ORIGINS?: string; // other addresses the app is opened from (Render passes /api/ on to here), space separated
}

// A request that went wrong in a way the person should hear about. status is the HTTP status.
// code lets the app explain it in its own words.
export class Problem extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = '') { super(message); this.status = status; this.code = code; }
}

export async function sha256Hex(text: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Compares two strings in the same time whatever they hold (for secret hashes).
export function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function cleanName(s: unknown, max: number): string {
  return String(s ?? '').replace(/[\u0000-\u001f<>"]/g, '').trim().slice(0, max);
}

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/;

export function nowIso(): string { return new Date().toISOString(); }

// 'YYYY-MM-DD' in India time, like the Apps Script server (its time zone is Asia/Kolkata).
export function dayText(d: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
export function addDays(day: string, n: number): string {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
}

const SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};
export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: SECURITY_HEADERS });
}

export async function getSetting(env: Env, key: string): Promise<string> {
  const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first<{ value: string }>();
  return row ? row.value : '';
}
export async function setSetting(env: Env, key: string, value: string): Promise<void> {
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').bind(key, value).run();
}
