// Dates in PDF attachments: 20 made-up circulars (eval/pdfs.jsonl). Each is written as a real PDF in memory
// (tools/make-pdf.js), read with the same PDF.js and the same code as the app (app/pdftext.js), then scored like
// email deadlines. Two have no text layer, like a scanned page: the app must say so, not guess.
// Run with:  node eval/pdf.js   (add --json for numbers only). Needs npm install (pdfjs-dist).
const fs = require('fs'), path = require('path');
const { makePdf } = require('../tools/make-pdf.js');
const SMPdf = require('../app/pdftext.js');
const Extract = require('../backend/Extract.js');

async function score(file) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const rows = fs.readFileSync(file || path.join(__dirname, 'pdfs.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const r = { pdfs: rows.length, real: 0, found: 0, exactTime: 0, timed: 0, falseDates: 0, scannedRight: 0, scanned: 0, misses: [], ms: 0 };
  for (const p of rows) {
    const t0 = Date.now();
    const got = await SMPdf.extract(pdfjs, makePdf(p.lines));
    const due = got.scanned ? null : SMPdf.dateIn(Extract, got.text, { subject: p.subject, date: new Date(p.sent), section: p.section });
    r.ms += Date.now() - t0;
    const d = due && due.iso ? new Date(new Date(due.iso).getTime() + 330 * 60000).toISOString() : null;
    if (p.scanned) { r.scanned++; if (got.scanned) r.scannedRight++; continue; }
    if (p.deadline) {
      r.real++;
      if (d && d.slice(0, 10) === p.deadline.date) {
        r.found++;
        if (p.deadline.time) { r.timed++; if (d.slice(11, 16) === p.deadline.time) r.exactTime++; }
      } else r.misses.push(p.id + (d ? ' got ' + d.slice(0, 16) : ' none'));
    } else if (d) { r.falseDates++; r.misses.push(p.id + ' false ' + d.slice(0, 16)); }
  }
  r.msPerPdf = Math.round(r.ms / rows.length);
  return r;
}

if (require.main === module) {
  score().then((r) => {
    if (process.argv.includes('--json')) { console.log(JSON.stringify(r, null, 2)); return; }
    console.log('### Dates in PDF attachments (' + r.pdfs + ' made-up circulars)');
    console.log('Right day: **' + r.found + '/' + r.real + '** · exact time: ' + r.exactTime + '/' + r.timed + ' · false dates on PDFs with no deadline: ' + r.falseDates +
      ' · scanned PDFs recognised: ' + r.scannedRight + '/' + r.scanned + ' · about ' + r.msPerPdf + ' ms per PDF on this laptop');
    if (r.misses.length) console.log('Misses: ' + r.misses.join(', '));
  });
}
module.exports = { score };
