// A very small PDF writer for tests: plain text lines in Helvetica, 48 lines a page. makePdf([]) makes a PDF
// with no text at all, like a scanned page. Used by eval/pdf.js and tests/pdf.test.js, so no PDF files are kept.
function esc(s) { return String(s).replace(/[^\x20-\x7e]/g, '?').replace(/([\\()])/g, '\\$1'); }

function makePdf(lines) {
  const pages = [];
  for (let i = 0; i < Math.max(1, lines.length); i += 48) pages.push(lines.slice(i, i + 48));
  const objs = [];
  const add = (s) => { objs.push(s); return objs.length; };
  const catalog = add(null), pagesObj = add(null), font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const kids = pages.map((pl) => {
    const body = pl.length ? 'BT /F1 11 Tf 14 TL 50 800 Td\n' + pl.map((l, j) => (j ? 'T* ' : '') + '(' + esc(l) + ') Tj').join('\n') + '\nET' : '';
    const content = add('<< /Length ' + Buffer.byteLength(body) + ' >>\nstream\n' + body + '\nendstream');
    return add('<< /Type /Page /Parent ' + pagesObj + ' 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ' + font + ' 0 R >> >> /Contents ' + content + ' 0 R >>');
  });
  objs[catalog - 1] = '<< /Type /Catalog /Pages ' + pagesObj + ' 0 R >>';
  objs[pagesObj - 1] = '<< /Type /Pages /Kids [' + kids.map((k) => k + ' 0 R').join(' ') + '] /Count ' + kids.length + ' >>';
  let out = '%PDF-1.4\n';
  const offsets = objs.map((o, i) => { const at = Buffer.byteLength(out); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return at; });
  const xref = Buffer.byteLength(out);
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + catalog + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return new Uint8Array(Buffer.from(out, 'latin1'));
}
module.exports = { makePdf };
