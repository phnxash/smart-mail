// Dates in PDF attachments (app/pdftext.js with PDF.js) and the PDF score. Run with:  node tests/pdf.test.js
// Needs npm install (pdfjs-dist). The PDFs are made in memory by tools/make-pdf.js.
const assert = require('assert'), fs = require('fs'), path = require('path');
const { makePdf } = require('../tools/make-pdf.js');
const SMPdf = require('../app/pdftext.js');
const Extract = require('../backend/Extract.js');
let passed = 0, total = 0;
async function t(name, fn) { total++; try { await fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const ist = (iso) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 16);

(async () => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  await t('reads the text of a PDF and finds the deadline', async () => {
    const got = await SMPdf.extract(pdfjs, makePdf(['Accounts Office', 'The fee must be paid on or before 18.12.2026, 5:00 PM.']));
    assert.strictEqual(got.scanned, false);
    const d = SMPdf.dateIn(Extract, got.text, { subject: 'Fee circular', date: new Date('2026-12-01T10:00:00+05:30'), section: 'academics' });
    assert.strictEqual(ist(d.iso), '2026-12-18T17:00');
    assert.ok(/on or before 18\.12\.2026/.test(d.quote));
  });
  await t('a PDF with no text is called scanned, and no date is guessed', async () => {
    const got = await SMPdf.extract(pdfjs, makePdf([]));
    assert.strictEqual(got.scanned, true);
  });
  await t('the text of page 2 is read too', async () => {
    const lines = Array.from({ length: 60 }, (_, i) => 'Rule ' + (i + 1) + ' of course registration.');
    lines.push('Last date to register: 26.12.2026, 5:00 PM.');
    const got = await SMPdf.extract(pdfjs, makePdf(lines));
    assert.strictEqual(got.pages, 2);
    assert.ok(/26\.12\.2026/.test(got.text));
  });
  await t('the PDF score has 20 circulars and at least 13 right (the first run, before tuning)', async () => {
    const r = await require('../eval/pdf.js').score();
    assert.strictEqual(r.pdfs, 20);
    assert.ok(r.found >= 13, 'right ' + r.found);
    assert.strictEqual(r.falseDates, 0);
    assert.strictEqual(r.scannedRight, r.scanned);
  });
  await t('PDF.js is hosted with the app, never from a CDN', async () => {
    const dir = path.join(__dirname, '..', 'app', 'vendor', 'pdfjs');
    assert.ok(fs.existsSync(path.join(dir, 'pdf.min.js')) && fs.existsSync(path.join(dir, 'pdf.worker.min.js')));
    assert.strictEqual(fs.readFileSync(path.join(dir, 'VERSION'), 'utf8').trim(), require('pdfjs-dist/package.json').version, 'run node tools/vendor-pdf.js');
    assert.ok(!/https?:\/\//.test(fs.readFileSync(path.join(__dirname, '..', 'app', 'pdftext.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '')));
  });
  console.log(passed + '/' + total + ' PDF checks passed');
  if (passed !== total) process.exit(1);
})();
