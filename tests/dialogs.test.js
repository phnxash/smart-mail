// Every button in a dialog works. Run with:  node tests/dialogs.test.js
// Dialogs are added to <body>, outside #main, so the page's own click handler never sees a click in one.
// Each data-* hook in a dialog's HTML must be handled by the dialog itself: a listener on its box, or a
// helper it binds to the box (like bindItemForm). The HTML counts the helpers that make it (like itemForm).
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
let passed = 0, total = 0;
function check(name, ok, detail) { total++; if (ok) passed++; else console.log('FAIL ' + name + (detail ? ': ' + detail : '')); }

// The app's own functions (two spaces in, inside its wrapper).
const fns = {}, starts = [], re = /\n {2}function (\w+)\(/g;
let m;
while ((m = re.exec(src))) starts.push({ name: m[1], at: m.index });
starts.forEach((f, i) => { fns[f.name] = src.slice(f.at, i + 1 < starts.length ? starts[i + 1].at : src.length); });

const GLOBAL = ['data-dlg-close']; // closes any dialog (a document listener)
const NOT_HOOKS = ['data-form-err', 'data-id', 'data-mail']; // data kept on an element, not something to click
const camel = (a) => a.slice(5).replace(/-([a-z])/g, (x, c) => c.toUpperCase());
const dialogs = Object.keys(fns).filter((n) => n !== 'openDialog' && /\bopenDialog\(/.test(fns[n]));
check('dialogs found', dialogs.length >= 8, dialogs.join(', '));
// The text inside the brackets that open at `from` (skipping strings), e.g. the arguments of openDialog(.
function inside(text, from) {
  const open = text[from], close = { '(': ')', '{': '}' }[open];
  let depth = 0, q = null;
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"') { q = c; continue; }
    if (c === open) depth++;
    else if (c === close && --depth === 0) return text.slice(from + 1, i);
  }
  return '';
}
dialogs.forEach((n) => {
  const body = fns[n];
  // What goes into the dialog: the openDialog(...) arguments and its own draw() function.
  let made = inside(body, body.indexOf('openDialog(') + 'openDialog'.length);
  const dr = body.indexOf('function draw(');
  if (dr >= 0) made += '\n' + inside(body, body.indexOf('{', dr));
  const helpers = Object.keys(fns).filter((h) => h !== n && new RegExp('\\b' + h + '\\(').test(made) && /'<[a-z]/.test(fns[h]));
  const html = [body].concat(helpers.map((h) => fns[h])).join('\n');
  const bound = Object.keys(fns).filter((h) => new RegExp('\\b' + h + '\\(box\\)').test(body)).map((h) => fns[h]).join('\n');
  const handlers = (body.match(/box\.addEventListener\([\s\S]*$/) || [''])[0] + '\n' + bound;
  const submits = /addEventListener\('submit'/.test(handlers);
  const hooks = [...new Set(html.match(/\bdata-[a-z][a-z-]*/g) || [])].filter((a) => !/-$/.test(a) && GLOBAL.indexOf(a) < 0 && NOT_HOOKS.indexOf(a) < 0);
  const missing = hooks.filter((a) => {
    if (handlers.includes('[' + a + ']') || handlers.includes('[' + a + '=') || handlers.includes('.dataset.' + camel(a))) return false;
    return !(submits && new RegExp('<form\\b[^>]*\\b' + a + '\\b').test(html)); // a form: its submit listener
  });
  check(n + ': every button works inside the dialog', missing.length === 0, missing.join(', ') + ' not handled in the dialog');
});

// B4 by name: the day dialog's Done, pencil and bin, and Delete in Edit item.
const day = fns.dayDialog || '';
check('B4 the day dialog handles Done, edit and delete itself', /box\.addEventListener\('click'/.test(day) && /data-cal-done\]/.test(day) && /data-cal-open\]/.test(day) && /data-cal-del\]/.test(day));
check('B4 the day dialog refreshes its list after a change', /\[data-day-list\]/.test(day) && /innerHTML = dayList\(ds\)/.test(day));
check('B4 Delete inside Edit item works', /\[data-cal-form\] \[data-cal-del\]/.test(fns.bindItemForm || ''));

console.log(`${passed}/${total} dialog tests passed`);
process.exit(passed === total ? 0 : 1);
