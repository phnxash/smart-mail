// The app's copies of the backend rules are what the backend files say (they once drifted, and the app missed a deadline rule).
const fs = require('fs'), path = require('path'), assert = require('assert');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const COPIES = { 'app/rules.js': ['Rules', 'Extract', 'Secrets'], 'app/mime.js': ['Mime'], 'app/guide.js': ['Guide'] };
let n = 0;
Object.keys(COPIES).forEach((out) => COPIES[out].forEach((part) => {
  assert.ok(read(out).includes(read('backend/' + part + '.js')), out + ' is not up to date with backend/' + part + '.js. Run: npm run build'); n++;
}));
console.log(n + '/5 build copies match');
