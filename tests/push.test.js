// Checks the notification signing maths against Node's own crypto.
const crypto = require('crypto');
const P = require('../backend/Push.js');
let pass = 0, total = 0;
function ok(name, cond) { total++; if (cond) pass++; else console.log('FAIL', name); }

for (let i = 0; i < 20; i++) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = privateKey.export({ format: 'jwk' });
  const d = Buffer.from(jwk.d, 'base64url').toString('hex');
  // Public key from our maths must match Node's.
  const Q = P.EC_.mulG(BigInt('0x' + d));
  ok('pubkey x ' + i, Buffer.from(P.bytesFromBig_(Q.x, 32)).toString('base64url') === jwk.x);
  ok('pubkey y ' + i, Buffer.from(P.bytesFromBig_(Q.y, 32)).toString('base64url') === jwk.y);
  // Signature from our maths must verify with Node.
  const msg = 'header.' + crypto.randomBytes(20).toString('hex');
  const sig = Buffer.from(P.ecdsaSign_(Array.from(Buffer.from(msg)), d));
  ok('verify ' + i, crypto.verify('sha256', Buffer.from(msg), { key: publicKey, dsaEncoding: 'ieee-p1363' }, sig));
  // A changed message must fail.
  ok('tamper ' + i, !crypto.verify('sha256', Buffer.from(msg + 'x'), { key: publicKey, dsaEncoding: 'ieee-p1363' }, sig));
}
console.log(`${pass}/${total} push signing tests passed`);
process.exit(pass === total ? 0 : 1);
