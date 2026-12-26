// Smart Mail - the shape of the sky in the Mail Galaxy (3D view): where the galaxy's arms and the Milky Way run.
// The two big pictures, icons/disc.webp and icons/sky.webp, are painted from the same shape by tools/paint-sky.mjs.
// They are made once and shipped: painting them on a slow phone took over 20 seconds.

// The same "random" numbers every time, so the galaxy always looks the same.
export function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Where the arms run. An arm is a logarithmic spiral, as in a real galaxy: the angle grows with the log of the radius.
const WIND = 2.9;
export const armAngle = (r) => -WIND * Math.log(Math.max(r, 0.02) / 0.1);

// The Milky Way is a band around the whole sky. These are its pole, its bright centre and the direction a quarter turn on.
export const POLE = [0.62, 0.55, -0.56];
export const CENTRE = [-0.05, -0.68, -0.73];
{ // make the three directions square to each other, each of length 1
  const unit = (a) => { const l = Math.hypot(...a); a.forEach((v, i) => { a[i] = v / l; }); };
  unit(POLE);
  const d = CENTRE.reduce((s, v, i) => s + v * POLE[i], 0);
  CENTRE.forEach((v, i) => { CENTRE[i] = v - d * POLE[i]; });
  unit(CENTRE);
}
export const SIDE = [POLE[1] * CENTRE[2] - POLE[2] * CENTRE[1], POLE[2] * CENTRE[0] - POLE[0] * CENTRE[2], POLE[0] * CENTRE[1] - POLE[1] * CENTRE[0]];

// A direction in the sky from an angle around the band and a height above it.
export function bandDirection(around, above) {
  const c = Math.cos(above), a = Math.cos(around) * c, b = Math.sin(around) * c, h = Math.sin(above);
  return [0, 1, 2].map((i) => CENTRE[i] * a + SIDE[i] * b + POLE[i] * h);
}
