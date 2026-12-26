// The Mail Galaxy's sky: a Milky Way band and a spiral galaxy, painted by tools/paint-sky.mjs and shipped as pictures.
// Run with:  node tests/sky.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }

(async () => {
  let sky = {};
  try { sky = await import(pathToFileURL(path.join(__dirname, '../tools/paint-sky.mjs')).href); } catch (e) { console.log(String(e.message)); }
  const N = 256;
  const disc = sky.paintGalaxy ? sky.paintGalaxy(N) : new Uint8ClampedArray(N * N * 4);
  const back = sky.paintSky ? sky.paintSky(512, 256) : new Uint8ClampedArray(512 * 256 * 4);
  // The mean colour of the galaxy picture on a ring, from radius a to b (0 the middle, 1 the edge).
  const ring = (a, b) => {
    const s = [0, 0, 0]; let n = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const r = Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) / (N / 2);
      if (r < a || r >= b) continue;
      n++; for (let c = 0; c < 3; c++) s[c] += disc[(y * N + x) * 4 + c];
    }
    return s.map((v) => v / n);
  };
  const sum = (c) => c[0] + c[1] + c[2];

  t('the middle of the galaxy is a warm, bright bulge; the arms are blue', () => {
    const mid = ring(0, 0.06), arms = ring(0.35, 0.65);
    assert.ok(mid[0] > 180 && mid[0] > mid[2], 'warm middle: ' + mid.map(Math.round));
    assert.ok(arms[2] > arms[0], 'blue arms: ' + arms.map(Math.round));
    assert.ok(sum(mid) > 4 * sum(arms), 'the middle is much the brightest');
  });
  t('it has spiral arms: light and dark in turn around a ring, and turned further round farther out', () => {
    // The strength and direction of the two-armed pattern at one radius.
    const wave = (R) => {
      let re = 0, im = 0, all = 0;
      for (let i = 0; i < 720; i++) {
        const a = i / 720 * Math.PI * 2, x = Math.round(N / 2 + Math.cos(a) * R * N / 2), y = Math.round(N / 2 + Math.sin(a) * R * N / 2);
        const v = disc[(y * N + x) * 4 + 2];
        re += v * Math.cos(2 * a); im += v * Math.sin(2 * a); all += v;
      }
      return { strength: Math.hypot(re, im) / all, angle: Math.atan2(im, re) };
    };
    const near = wave(0.35), far = wave(0.5);
    assert.ok(near.strength > 0.15 && far.strength > 0.15, near.strength + ' ' + far.strength);
    const turn = Math.abs(Math.atan2(Math.sin(far.angle - near.angle), Math.cos(far.angle - near.angle)));
    assert.ok(turn > 0.5, 'arms wind: ' + turn);
  });
  t('it fades to nothing before the edge of its picture (no square or circle shows)', () => {
    let most = 0;
    for (let i = 0; i < N; i++) [i, (N - 1) * N + i, i * N, i * N + N - 1].forEach((p) => { most = Math.max(most, disc[p * 4], disc[p * 4 + 1], disc[p * 4 + 2]); });
    assert.ok(most <= 2 && sum(ring(0, 1)) > 5, 'edge ' + most);
  });
  t('the sky is mostly near black, with a brighter Milky Way band', () => {
    const v = [];
    for (let i = 0; i < back.length; i += 4) v.push((back[i] + back[i + 1] + back[i + 2]) / 3);
    v.sort((a, b) => a - b);
    const mid = v[v.length >> 1], top = v[Math.floor(v.length * 0.97)];
    assert.ok(mid < 26, 'half of the sky is darker than ' + mid);
    assert.ok(top > 45 && top > mid * 3, 'the band shows: ' + top);
  });
  t('the sky has no seam where its left and right edges meet', () => {
    let gap = 0, inside = 0;
    for (let y = 0; y < 256; y++) for (let c = 0; c < 3; c++) {
      const at = (x) => back[(y * 512 + x) * 4 + c];
      gap += Math.abs(at(0) - at(511)); inside += Math.abs(at(200) - at(201));
    }
    assert.ok(sum([back[0], back[1], back[2]]) > 0 && gap < inside * 3 + 256, gap + ' against ' + inside);
  });
  t('it is the same galaxy every time', () => {
    assert.ok(sky.paintGalaxy);
    assert.deepStrictEqual(Buffer.from(sky.paintGalaxy(64)), Buffer.from(sky.paintGalaxy(64)));
  });

  t('the pictures are shipped ready-made and small: a slow phone needed 24 seconds to paint them itself', () => {
    const kb = ['disc', 'sky'].map((n) => fs.statSync(path.join(__dirname, '../app/icons/' + n + '.webp')).size / 1024);
    assert.ok(kb[0] + kb[1] < 260, kb.map(Math.round) + ' KB');
    assert.ok(!/paintSky|paintGalaxy/.test(fs.readFileSync(path.join(__dirname, '../app/space.js'), 'utf8')));
  });

  console.log(passed + '/' + total + ' sky checks passed');
  process.exit(passed === total ? 0 : 1);
})();
