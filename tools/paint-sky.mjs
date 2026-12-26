// Paints the two pictures of the Mail Galaxy (3D view): the spiral galaxy from above and the whole sky around it.
// Run it after changing anything here or in app/sky.js:  node tools/paint-sky.mjs
// It writes app/icons/disc.webp and app/icons/sky.webp (Chrome, from the browser tests, does the webp part).
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { armAngle, CENTRE, POLE, random, SIDE } from '../app/sky.js';

const TAU = Math.PI * 2;
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// A cloudy pattern (0 to 1) that repeats without a seam. cloud(u, v) reads it; it repeats at every whole number.
const SIZE = 256;
function clouds(seed) {
  const rand = random(seed), tile = new Float32Array(SIZE * SIZE);
  for (let cells = 4, strength = 1; cells <= 128; cells *= 2, strength *= 0.55) {
    const grid = Float32Array.from({ length: cells * cells }, rand);
    for (let y = 0; y < SIZE; y++) {
      const gy = y / SIZE * cells, y0 = gy | 0, fy = smooth(0, 1, gy - y0), row = y0 * cells, next = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < SIZE; x++) {
        const gx = x / SIZE * cells, x0 = gx | 0, fx = smooth(0, 1, gx - x0), x1 = (x0 + 1) % cells;
        const top = grid[row + x0] + (grid[row + x1] - grid[row + x0]) * fx, low = grid[next + x0] + (grid[next + x1] - grid[next + x0]) * fx;
        tile[y * SIZE + x] += (top + (low - top) * fy) * strength;
      }
    }
  }
  let min = Infinity, max = -Infinity;
  for (const v of tile) { if (v < min) min = v; if (v > max) max = v; }
  for (let i = 0; i < tile.length; i++) tile[i] = (tile[i] - min) / (max - min);
  return (u, v) => {
    const x = (u - Math.floor(u)) * SIZE, y = (v - Math.floor(v)) * SIZE;
    const x0 = (x | 0) % SIZE, y0 = (y | 0) % SIZE, x1 = (x0 + 1) % SIZE, y1 = (y0 + 1) % SIZE, fx = x - Math.floor(x), fy = y - Math.floor(y);
    const top = tile[y0 * SIZE + x0] * (1 - fx) + tile[y0 * SIZE + x1] * fx, low = tile[y1 * SIZE + x0] * (1 - fx) + tile[y1 * SIZE + x1] * fx;
    return top + (low - top) * fy;
  };
}

// The galaxy from above, on black: a warm bulge, blue arms, pink star nurseries and dark dust lanes.
export function paintGalaxy(size) {
  const out = new Uint8ClampedArray(size * size * 4), cloud = clouds(7), rand = random(21), half = size / 2;
  for (let py = 0, i = 0; py < size; py++) {
    for (let px = 0; px < size; px++, i += 4) {
      out[i + 3] = 255;
      const x = (px + 0.5 - half) / half, y = (py + 0.5 - half) / half, r = Math.hypot(x, y);
      if (r >= 1) continue;
      const big = cloud(x * 0.6 + 0.5, y * 0.6 + 0.5), fine = cloud(x * 1.9 + 0.2, y * 1.9 + 0.7), grain = cloud(x * 4.4 + y * 2.9, y * 4.4 - x * 2.9);
      // Two strong arms with two faint ones between them, made uneven by the clouds.
      const turn = Math.atan2(y, x) - armAngle(r) + (big - 0.5) * 1.3 + (fine - 0.5) * 0.55;
      const main = Math.pow(0.5 + 0.5 * Math.cos(2 * turn), 2.6), minor = Math.pow(0.5 - 0.5 * Math.cos(2 * turn), 5) * 0.32;
      const inArm = (main + minor) * smooth(0.05, 0.2, r);
      const fade = Math.exp(-r / 0.36) * (1 - smooth(0.62, 0.98, r + (big - 0.5) * 0.25));
      const lumps = 0.2 + 1.25 * fine * (0.2 + grain * 1.35);
      const arms = inArm * lumps * fade * 2.5, haze = fade * 0.2 * (0.6 + 0.6 * big);
      // Dust gathers along the inner edge of each arm, and threads through the disc.
      const lane = Math.pow(0.5 + 0.5 * Math.cos(2 * (turn + 0.62)), 5) * smooth(0.4, 0.65, fine * 0.6 + grain * 0.5) * smooth(0.05, 0.14, r);
      const thread = smooth(0.56, 0.74, cloud(x * 2.7 + 0.4, y * 2.7 + 0.1)) * 0.4 * smooth(0.06, 0.2, r);
      const clear = 1 - clamp(lane * 0.9 + thread);
      const bulge = Math.exp(-Math.pow(r / 0.045, 1.2)) * 1.05 + Math.exp(-r / 0.08) * 0.42;
      const pink = smooth(0.66, 0.9, cloud(x * 4.1 + y * 3.3 + 0.8, y * 4.1 - x * 3.3) * 0.75 + cloud(x * 1.7 - y * 0.8, y * 1.7 + x * 0.8 + 0.3) * 0.4) * inArm * fade * 1.7;
      // Knots of young blue stars.
      const knot = rand() > 0.985 ? rand() * inArm * fade * 1.1 : 0;
      const old = smooth(0.42, 0.08, r); // the inner arms are older, so yellower
      const light = (a, b, c, d) => (arms * (a + (c - a) * old) + haze * b) * clear + bulge * d;
      const shake = rand() - 0.5; // breaks up colour steps in the dark parts
      const edge = 1 - smooth(0.9, 1, r);
      out[i] = 255 * (light(0.4, 0.5, 0.72, 1) + pink * 0.75 * clear + knot * 0.8) * edge + shake * edge;
      out[i + 1] = 255 * (light(0.6, 0.48, 0.58, 0.82) + pink * 0.2 * clear + knot * 0.9) * edge + shake * edge;
      out[i + 2] = 255 * (light(1.05, 0.62, 0.46, 0.55) + pink * 0.45 * clear + knot) * edge + shake * edge;
    }
  }
  return out;
}

// The whole sky as one wide picture (the usual world-map layout): dark space, faint nebulae and the Milky Way.
export function paintSky(w, h) {
  const out = new Uint8ClampedArray(w * h * 4), cloud = clouds(3), cloud2 = clouds(11), rand = random(5);
  for (let py = 0, i = 0; py < h; py++) {
    const up = (0.5 - (py + 0.5) / h) * Math.PI, dy = Math.sin(up), flat = Math.cos(up);
    for (let px = 0; px < w; px++, i += 4) {
      const round = ((px + 0.5) / w - 0.5) * TAU, dx = Math.cos(round) * flat, dz = Math.sin(round) * flat;
      const above = Math.asin(Math.max(-1, Math.min(1, dx * POLE[0] + dy * POLE[1] + dz * POLE[2])));
      const around = Math.atan2(dx * SIDE[0] + dy * SIDE[1] + dz * SIDE[2], dx * CENTRE[0] + dy * CENTRE[1] + dz * CENTRE[2]);
      const u = around / TAU, near = Math.exp(-Math.pow(around / 0.75, 2)); // near: how close to the bright centre
      const wide = cloud(u * 3, above * 0.5 + 0.3), fine = cloud(u * 9, above * 1.5 + 0.6), wisp = cloud2(u * 23, above * 3.7);
      const lift = above + (wide - 0.5) * 0.12, thick = 0.09 + near * 0.09;
      const band = Math.exp(-Math.pow(lift / thick, 2)) * (0.34 + near * 0.38) * (0.1 + 0.7 * fine + 0.75 * wisp * wisp);
      // The dark rift down the middle of the band.
      const rift = Math.exp(-Math.pow((lift + (fine - 0.5) * 0.12) / (0.03 + near * 0.022), 2)) * smooth(0.3, 0.6, wide * 0.4 + wisp * 0.7);
      const glow = band * (1 - clamp(rift * 0.85)) * 0.8;
      // Large, faint clouds of coloured gas.
      const gas = smooth(0.55, 0.95, cloud2(dx * 0.33 + dz * 0.21 + 0.5, dy * 0.37 - dz * 0.18 + 0.5)) * (0.4 + 0.8 * fine);
      const gas2 = smooth(0.58, 0.95, cloud(dz * 0.34 - dx * 0.16 + 0.1, dy * 0.31 + dx * 0.22 + 0.9)) * (0.4 + 0.8 * wisp);
      const shake = rand() - 0.5;
      out[i] = 4 + 255 * (glow * (0.72 + near * 0.2) + gas * 0.07 + gas2 * 0.03) + shake;
      out[i + 1] = 5 + 255 * (glow * (0.78 + near * 0.04) + gas * 0.02 + gas2 * 0.045) + shake;
      out[i + 2] = 12 + 255 * (glow * (1 - near * 0.24) + gas * 0.09 + gas2 * 0.1) + shake;
      out[i + 3] = 255;
    }
  }
  return out;
}

async function main() {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' }), page = await browser.newPage();
  for (const [name, w, h, quality, pixels] of [['disc', 1024, 1024, 0.94, paintGalaxy(1024)], ['sky', 2048, 1024, 0.94, paintSky(2048, 1024)]]) {
    const url = await page.evaluate(([b64, w, h, quality]) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(b64), (x) => x.charCodeAt(0)), w, h), 0, 0);
      return c.toDataURL('image/webp', quality);
    }, [Buffer.from(pixels).toString('base64'), w, h, quality]);
    const file = Buffer.from(url.split(',')[1], 'base64');
    fs.writeFileSync(new URL('../app/icons/' + name + '.webp', import.meta.url), file);
    console.log('Wrote app/icons/' + name + '.webp (' + Math.round(file.length / 1024) + ' KB)');
  }
  await browser.close();
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
