// A campus launch: 2,500 students join within ten minutes, then use Smart Mail all day. Runs the real server code
// (worker/) on a real SQLite database with a made-up Google, and counts what it costs against Cloudflare's free
// daily limits: 100,000 requests, 100,000 rows written (an index counts as one more row) and 5 million rows read.
// It shows the logic and the limits hold, not how fast Cloudflare is. Run with:  node tests/load.test.js
const fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite');
let passed = 0, total = 0;
function check(name, ok, got) { total++; if (ok) passed++; else console.log('FAIL ' + name + ': got ' + JSON.stringify(got)); }

const STUDENTS = Number(process.env.STUDENTS) || 2500, OPENS = 6; // each opens the app 6 times a day, always with a new Google key (the costly case)
const used = { requests: 0, written: 0, read: 0 };
function d1() {
  const db = new DatabaseSync(':memory:');
  const MIG = path.join(__dirname, '..', 'worker', 'migrations');
  fs.readdirSync(MIG).sort().forEach((f) => db.exec(fs.readFileSync(path.join(MIG, f), 'utf8')));
  const indexes = {}; // how many indexes each table has
  const norm = (a) => a.map((v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v));
  const cost = (sql, rows) => {
    const m = /^\s*(?:INSERT(?: OR REPLACE)? INTO|UPDATE|DELETE FROM)\s+(\w+)/i.exec(sql);
    if (!m) return;
    // In a WITHOUT ROWID table the key's index is the table itself, so it is not one more.
    if (!(m[1] in indexes)) indexes[m[1]] = db.prepare('PRAGMA index_list(' + m[1] + ')').all().length - db.prepare('SELECT wr FROM pragma_table_list WHERE name = ?').get(m[1]).wr;
    used.written += rows * (1 + indexes[m[1]]);
  };
  // Rows read, from SQLite's own plan: a SCAN reads the whole table, a SEARCH reads the rows it finds (at least one).
  const plans = {}, sizes = {};
  let calls = 0;
  const reads = (sql, args, found) => {
    if (!/\b(?:SELECT|UPDATE|DELETE)\b|ON CONFLICT/i.test(sql)) return;
    if (!plans[sql]) plans[sql] = db.prepare('EXPLAIN QUERY PLAN ' + sql).all(...norm(args)).map((p) => p.detail);
    if (!plans[sql].length) used.read += 1; // a plain upsert looks its row up once
    if (++calls % 500 === 0) Object.keys(sizes).forEach((t) => { delete sizes[t]; });
    plans[sql].forEach((p) => {
      const m = /^(SCAN|SEARCH) (\w+)/.exec(p);
      if (!m || /^(?:CONSTANT|SUBQUERY)$/.test(m[2])) return;
      if (m[1] === 'SEARCH') { used.read += Math.max(1, found); return; }
      if (!/^(members|sign_ins|announcements|audit_log|error_reports|daily_counts|survey|settings|token_cache|limits|date_misses)$/.test(m[2])) return;
      if (!(m[2] in sizes)) sizes[m[2]] = db.prepare('SELECT COUNT(*) AS n FROM ' + m[2]).get().n;
      used.read += sizes[m[2]];
    });
  };
  const run = (sql, args) => { const r = db.prepare(sql).run(...norm(args)); cost(sql, Number(r.changes)); reads(sql, args, Number(r.changes)); return { meta: { changes: Number(r.changes) } }; };
  const stmt = (sql, args) => ({
    sql, args, bind: (...a) => stmt(sql, a),
    first: async () => { const r = db.prepare(sql).get(...norm(args)); if (/RETURNING/.test(sql)) cost(sql, 1); reads(sql, args, 1); return r ? Object.assign({}, r) : null; },
    all: async () => { const l = db.prepare(sql).all(...norm(args)); reads(sql, args, l.length); return { results: l.map((r) => Object.assign({}, r)) }; },
    run: async () => run(sql, args)
  });
  return { raw: db, prepare: (sql) => stmt(sql, []), batch: async (l) => l.map((s) => run(s.sql, s.args)) };
}
const reply = (status, body) => new Response(JSON.stringify(body), { status });
const google = async (url, o) => {
  if (String(url).includes('tokeninfo')) return reply(200, { aud: 'CLIENT', expires_in: '3500' });
  return reply(200, { emailAddress: 'student' + /key-(\d+)-/.exec(o.headers.Authorization)[1] + '@srmap.edu.in' });
};

(async () => {
  const W = await import('../worker/src/api.ts');
  const env = { DB: d1(), CLIENT_ID: 'CLIENT', SCRIPT_URL: 'https://script.example/exec' };
  env.DB.raw.exec("INSERT INTO settings (key, value) VALUES ('owner_email', 'owner@srmap.edu.in')");
  const errors = {};
  async function api(i, open, action, body) {
    used.requests++;
    const r = await W.handleApi(new Request('https://smart-mail.test/api/' + action, { method: 'POST', body: JSON.stringify(body || {}),
      headers: { Authorization: 'Bearer key-' + i + '-' + open + '-aaaaaaaaaaaaaaaaaaaa' } }), env, google);
    const j = await r.json();
    if (!j.ok) errors[action + ': ' + j.error] = (errors[action + ': ' + j.error] || 0) + 1;
    return j;
  }
  const id = (i) => ({ member: i.toString(16).padStart(32, '0'), secret: i.toString(16).padStart(64, '0') });
  const everyone = Array.from({ length: STUDENTS }, (_, i) => i + 1);

  for (const i of everyone) {
    await api(i, 0, 'join', Object.assign({ name: 'Student ' + i, device: 'Android Chrome' }, id(i)));
    await api(i, 0, 'whoami');
  }
  check(STUDENTS + ' students join in the same ten minutes and nobody is told "busy"', !Object.keys(errors).length, errors);
  check('all of them are members', env.DB.raw.prepare('SELECT COUNT(*) AS n FROM members').get().n === STUDENTS);

  // The rest of the day. The ten-minute counters start again between opens, as they would.
  for (let open = 1; open < OPENS; open++) {
    env.DB.raw.exec('DELETE FROM limits');
    // Three hours between opens, so "last active" is written as often as it would be on a real day.
    env.DB.raw.exec("UPDATE members SET last_seen = strftime('%Y-%m-%dT%H:%M:%fZ', last_seen, '-3 hours')");
    for (const i of everyone) { await api(i, open, 'ping', id(i)); await api(i, open, 'whoami'); }
  }
  for (const i of everyone) await api(i, 0, 'stats', { found: 2, fixed: 0, reminded: 1 });
  check('a whole day without one refused request', !Object.keys(errors).length, errors);
  const day = Object.assign({}, used);
  // 120 days later: the Admin page's numbers still come from one pass, and are not worked out again at every click.
  const I = await import('../worker/src/insights.ts'), M = await import('../worker/src/members.ts');
  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10), ago = (n) => new Date(Date.parse(today) - n * 864e5).toISOString().slice(0, 10);
  env.DB.raw.exec('DELETE FROM daily_counts; BEGIN');
  const add = env.DB.raw.prepare('INSERT INTO daily_counts (day, user_hash, found, fixed, reminded, first_day) VALUES (?, ?, 1, 0, 1, ?)');
  for (let day = 0; day < 120; day++) for (let i = 0; i < STUDENTS; i++) add.run(ago(day), i.toString(16).padStart(16, '0'), ago(119));
  env.DB.raw.exec('COMMIT');
  const m1 = await I.metrics(env);
  const m1cost = used.read - day.read;
  check((STUDENTS * 120) + ' rows of counts add up', m1.weeklyActive === STUDENTS && m1.deadlinesFound === STUDENTS * 7 && m1.returned === STUDENTS && m1.weeks.every((w) => w.users === STUDENTS), m1);
  let scans = 0;
  const watched = Object.assign({}, env, { DB: Object.assign({}, env.DB, { prepare: (q) => { if (/FROM daily_counts/.test(q)) scans++; return env.DB.prepare(q); } }) });
  await I.metrics(watched);
  check('the next click does not read them all again', scans === 0, scans);
  check('the members list has every student', (await M.membersList(env)).members.length === STUDENTS);
  // An admin with the page open all day: the totals are worked out at most 3 times, the list 200 times.
  const before = used.read;
  await M.membersList(env);
  const listCost = used.read - before, adminDay = 3 * m1cost + 200 * listCost;
  const pct = (n) => Math.round(n / 1000) + '%';
  check('the day uses under half of the free requests', day.requests < 50000, day.requests);
  check('the day uses under 75% of the free rows written', day.written < 75000, day.written);
  check('students and an admin page open all day read under 75% of the free 5 million rows', day.read + adminDay < 3750000, { students: day.read, admin: adminDay, totals: m1cost, list: listCost });
  console.log(passed + '/' + total + ' load tests passed: ' + STUDENTS + ' students, ' + day.requests + ' requests (' + pct(day.requests) + ' of a free day), ' + day.written + ' rows written (' + pct(day.written) + '), ' +
    day.read + ' rows read by students and ' + adminDay + ' by a busy admin (' + Math.round((day.read + adminDay) / 50000) + '% together)');
  process.exit(passed === total ? 0 : 1);
})();
