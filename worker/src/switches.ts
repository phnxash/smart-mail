// Two switches on the Admin page, for the day something goes wrong: stop new sign-ups, and turn the AI off. They
// work at once, without a new version of the app. People who already use Smart Mail keep everything else.
import { audit } from './announce.ts';
import { type Env, Problem, getSetting, setSetting } from './util.ts';

const NAMES = { signups: 'new sign-ups', ai: 'the AI' } as const;
type Name = keyof typeof NAMES;

export async function signupsOff(env: Env): Promise<boolean> { return (await getSetting(env, 'switch_signups')) === 'off'; }
export async function aiOff(env: Env): Promise<boolean> { return (await getSetting(env, 'switch_ai')) === 'off'; }
export async function switches(env: Env) { return { signupsOff: await signupsOff(env), aiOff: await aiOff(env) }; }

// body: { id: 'signups' | 'ai', status: 'on' | 'off' }. Admins only (api.ts checks).
export async function setSwitch(env: Env, body: { id?: unknown; status?: unknown }, by: string) {
  const id = String(body.id || '') as Name, status = String(body.status || '');
  if (!Object.prototype.hasOwnProperty.call(NAMES, id) || (status !== 'on' && status !== 'off')) throw new Problem('Bad switch');
  await setSetting(env, 'switch_' + id, status);
  await audit(env, by, 'turned ' + status + ' ' + NAMES[id], '', '');
  return Object.assign({ ok: true }, await switches(env));
}
