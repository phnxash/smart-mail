// Smart Mail - Mail Galaxy (3D view).
// Each section is a glowing planet. Each email is a card orbiting its planet.
// Drag to spin, scroll or pinch to zoom, tap a card to fly to it.
import * as T from './vendor/three.js';

const COLORS = { academics: '#60a5fa', opportunities: '#a78bfa', personal: '#f472b6', otp: '#fbbf24', other: '#2dd4bf', junk: '#94a3b8' };
const ORDER = ['academics', 'opportunities', 'personal', 'otp', 'other', 'junk'];
const MAX_CARDS = { academics: 36, opportunities: 36, personal: 24, otp: 12, other: 30, junk: 12 };
const PER_RING = 12;
const CARD_W = 6.4, CARD_H = 3.6;

let galaxy = null;
// Flat look: colours come from the page theme, no glow, no additive light.
let ADD = T.NormalBlending;
function themeColours() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n, d) => (cs.getPropertyValue(n).trim() || d);
  Object.assign(COLORS, { academics: v('--c-courses', '#3F6A9E'), opportunities: v('--c-opportunities', '#B5401E'), personal: v('--c-people', '#7A4E8C'),
    otp: v('--c-otp', '#8A6A12'), other: v('--c-else', '#6A6359'), junk: v('--text-3', '#8A8378') });
  return { bg: v('--bg', '#F8F5F0'), surface: v('--surface', '#FFFFFF'), border: v('--border-strong', '#D3CABC'),
    ink: v('--text', '#1A1918'), ink2: v('--text-2', '#5E5850'), soft: v('--text-3', '#8A8378'),
    warn: v('--t-deadline', '#B5401E'), onWarn: v('--on-accent', '#FFFFFF') };
}
let THEME = null;
export function start(host, bridge) { stop(); THEME = themeColours(); galaxy = new Galaxy(host, bridge); }
export function update() { if (galaxy) galaxy.sync(false); }
// For the tests: move the planets on by an angle, and where the planets and the shown labels are on screen.
export function turn(a) { ORDER.forEach((k) => { galaxy.planets[k].angle += a; }); cancelAnimationFrame(galaxy.raf); galaxy.loop(); }
export function onScreen() { return galaxy.onScreen(); }
export function stop() { if (galaxy) { galaxy.dispose(); galaxy = null; } }

// ---------- Small helpers ----------
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function glowTexture(inner = 'rgba(255,255,255,1)', size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.45)'));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

function planetTexture(hex) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const base = new T.Color(hex);
  for (let y = 0; y < 256; y++) {
    const band = Math.sin(y * 0.09) * 0.5 + Math.sin(y * 0.31 + 1.3) * 0.3 + Math.sin(y * 0.021) * 0.4;
    const col = base.clone().offsetHSL(band * 0.03, band * 0.1, band * 0.14);
    g.fillStyle = '#' + col.getHexString();
    g.fillRect(0, y, 512, 1);
  }
  // Soft storms.
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * 512, y = 30 + Math.random() * 196, r = 6 + Math.random() * 22;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(x, y, r * 1.8, r * 0.6, 0, 0, Math.PI * 2); g.fill();
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function wrapLines(g, text, maxWidth, maxLines) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    let last = lines[maxLines - 1];
    while (g.measureText(last + '…').width > maxWidth && last.length) last = last.slice(0, -1);
    lines[maxLines - 1] = last + '…';
  }
  return lines;
}

// ---------- The galaxy ----------
class Galaxy {
  constructor(host, bridge) {
    this.host = host;
    this.bridge = bridge;
    this.last = performance.now();
    this.cards = new Map();       // id -> card object
    this.planets = {};            // section -> planet object
    this.comets = [];
    this.meteors = [];
    this.nextMeteor = 4;
    this.tween = null;
    this.follow = null;
    this.selected = null;
    this.hovered = null;
    this.time = 0;
    this.shift = { x: 0, y: 0, tx: 0, ty: 0 };
    this.listeners = [];

    this.buildDom();
    if (!this.buildRenderer()) return;
    this.buildScene();
    this.sync(true);
    this.intro();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  on(target, type, fn, opts) { target.addEventListener(type, fn, opts); this.listeners.push([target, type, fn, opts]); }

  // ----- Page parts on top of the 3D scene -----
  buildDom() {
    const legend = ORDER.map((k) =>
      `<button class="sp-chip" type="button" data-fly="${k}" style="--c:${COLORS[k]}"><i></i>${esc(this.bridge.sections[k].short)}<b data-count="${k}">0</b></button>`
    ).join('');
    this.host.innerHTML = `
      <div class="sp-stage"></div>
      <div class="sp-hud sp-top">
        <div class="sp-title">
          <div class="sp-logo" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></div>
          <div><h2>Mail Galaxy</h2><p class="sp-sub">Loading your universe…</p></div>
        </div>
        <div class="sp-actions">
          <button class="sp-btn" type="button" data-act="spin" aria-pressed="true" title="Auto spin">⟳ <span>Spin</span></button>
          <button class="sp-btn" type="button" data-act="home" title="Show everything">◎ <span>Overview</span></button>
          <a class="sp-btn" href="#/all" title="See the same mail as a list">☰ <span>View as list</span></a>
          <a class="sp-btn sp-close" href="#/" title="Back to Today">✕ <span>Close</span></a>
        </div>
      </div>
      <div class="sp-hud sp-bottom">
        <div class="sp-legend" role="group" aria-label="Fly to a section">${legend}</div>
        <p class="sp-hint">Drag to spin · Scroll or pinch to zoom · Tap a card · Double-click to open · ← → planets</p>
      </div>
      <div class="sp-tip" aria-hidden="true"></div>
      <aside class="sp-panel" aria-live="polite" hidden></aside>
      <div class="sp-flash" aria-hidden="true"></div>`;
    this.$ = (s) => this.host.querySelector(s);
    this.stage = this.$('.sp-stage');
    this.tip = this.$('.sp-tip');
    this.panel = this.$('.sp-panel');

    this.on(this.host, 'click', (e) => {
      const fly = e.target.closest('[data-fly]');
      if (fly) { this.focusPlanet(fly.dataset.fly); return; }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.dataset.act;
      if (a === 'home') this.overview();
      if (a === 'spin') {
        this.controls.autoRotate = !this.controls.autoRotate;
        act.setAttribute('aria-pressed', String(this.controls.autoRotate));
      }
      if (a === 'close-panel') this.overview();
    });
    this.on(window, 'keydown', (e) => {
      if (e.target.closest && e.target.closest('input, textarea')) return;
      if (e.key === 'Escape') { if (this.follow) this.overview(); else location.hash = '#/'; return; }
      // Arrow keys: jump between planets.
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const keys = ORDER.filter((k) => this.planets[k] && this.planets[k].group.visible);
        const cur = this.focusKey ? keys.indexOf(this.focusKey) : -1;
        const next = keys[(cur + (e.key === 'ArrowRight' ? 1 : keys.length - 1) + (cur < 0 && e.key === 'ArrowLeft' ? 1 : 0)) % keys.length];
        this.focusPlanet(next);
        e.preventDefault();
      }
    });
  }

  buildRenderer() {
    let renderer;
    try {
      // No antialias here: the scene is drawn into the composer's own buffer, so canvas smoothing only cost time (E7).
      renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    } catch (err) {
      this.stage.innerHTML = '<p class="sp-fallback">Your device could not start 3D graphics. <a href="#/">Back to the list</a></p>';
      return false;
    }
    const small = Math.min(innerWidth, innerHeight) < 700;
    this.small = small;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
    renderer.toneMapping = T.NoToneMapping; // keep theme colours exact
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = T.SRGBColorSpace;
    this.stage.appendChild(renderer.domElement);
    this.renderer = renderer;

    // Labels are plain HTML over the canvas, moved by placeLabels() (E7).
    this.labelBox = document.createElement('div');
    this.labelBox.className = 'sp-labels';
    this.stage.appendChild(this.labelBox);
    this.labelList = [];

    this.scene = new T.Scene();
    this.scene.background = new T.Color(THEME.bg);
    this.scene.fog = new T.FogExp2(THEME.bg, 0.0012);

    this.camera = new T.PerspectiveCamera(55, 1, 0.1, 2000);
    this.controls = new T.OrbitControls(this.camera, renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 260;
    this.controls.autoRotate = !reduceMotion;
    this.controls.autoRotateSpeed = 0.35;
    this.on(this.controls, 'start', () => { this.tween = null; });

    this.composer = new T.EffectComposer(renderer);
    this.composer.addPass(new T.RenderPass(this.scene, this.camera));
    this.bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.95, 0.55, 0.62);
    this.composer.addPass(this.bloom);
    this.bloom.enabled = false;
    this.composer.addPass(new T.OutputPass());

    this.raycaster = new T.Raycaster();
    this.pointer = new T.Vector2(-9, -9);
    const el = renderer.domElement;
    this.on(el, 'pointermove', (e) => this.onPointerMove(e));
    this.on(el, 'pointerdown', (e) => { this.downAt = [e.clientX, e.clientY]; });
    this.on(el, 'pointerup', (e) => this.onPointerUp(e));
    this.on(el, 'dblclick', (e) => {
      this.setPointer(e);
      const obj = this.pick();
      if (obj && obj.userData.card) location.hash = '#/mail/' + encodeURIComponent(obj.userData.card.mail.id);
    });
    this.on(el, 'pointerleave', () => { this.pointer.set(-9, -9); this.tip.classList.remove('show'); });

    this.resize = this.resize.bind(this);
    this.ro = new ResizeObserver(this.resize);
    this.ro.observe(this.host);
    this.resize();
    return true;
  }

  resize() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.vw = w; this.vh = h;
    this.labelList.forEach((l) => { l.w = 0; l.h = 0; l.x = NaN; }); // measure again: the font size can change with the width
    if (this.narrow !== undefined && (w < 700) !== this.narrow) this.sync(false); // short or full planet names
  }

  // ----- Labels: plain HTML over the canvas -----
  // Each label follows a point in the scene. Only its transform is written, and only when it moves, and a planet
  // label stays wholly on screen (E7). CSS2DRenderer rewrote four styles per label and walked the whole scene every
  // frame, which on a phone cost more than drawing the galaxy.
  addLabel(el, obj, cx, cy, keepOnScreen) {
    this.labelBox.appendChild(el);
    const item = { el, obj, cx, cy, keepOnScreen, x: NaN, y: NaN, w: 0, shown: true };
    this.labelList.push(item);
    return item;
  }

  // Where the "You" label is on screen this frame ({l,t,r,b}), or null when it is not shown.
  coreBox(v, W, H) {
    const c = this.coreEntry || (this.coreEntry = this.labelList.find((l) => l.el === this.coreLabel));
    if (!c) return null;
    for (let o = c.obj; o; o = o.parent) if (!o.visible) return null;
    v.setFromMatrixPosition(c.obj.matrixWorld).project(this.camera);
    if (v.z < -1 || v.z > 1) return null;
    if (!c.w) { c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; }
    const left = (v.x + 1) / 2 * W - c.w * c.cx, top = (1 - v.y) / 2 * H - c.h * c.cy;
    return { l: left, t: top, r: left + c.w, b: top + c.h };
  }

  // The planets as circles on the screen: { name, x, y, r }.
  discs() {
    const W = this.vw, H = this.vh, up = new T.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1), out = [];
    for (const k of ORDER) {
      const p = this.planets[k];
      if (!p.group.visible) continue;
      const v = this.worldPos(p.ball);
      const edge = v.clone().addScaledVector(up, p.ball.scale.x).project(this.camera);
      v.project(this.camera);
      if (v.z < -1 || v.z > 1) continue; // behind the camera
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      out.push({ name: k, x, y, r: Math.hypot((edge.x + 1) / 2 * W - x, (1 - edge.y) / 2 * H - y) });
    }
    return out;
  }
  onScreen() {
    const box = this.labelBox.getBoundingClientRect();
    return { planets: this.discs(), labels: this.labelList.filter((l) => l.el.offsetWidth).map((l) => {
      const r = l.el.getBoundingClientRect();
      return { name: l.el.textContent, l: r.left - box.left, t: r.top - box.top, r: r.right - box.left, b: r.bottom - box.top };
    }) };
  }

  placeLabels() {
    const W = this.vw, H = this.vh, v = this.labelPos || (this.labelPos = new T.Vector3());
    const core = this.coreBox(v, W, H);
    const discs = this.discs(), taken = [];
    const show = (l, on) => { if (on !== l.shown) { l.shown = on; l.el.style.display = on ? '' : 'none'; } };
    for (const l of this.labelList) {
      let on = true, x = 0, y = 0;
      for (let o = l.obj; o; o = o.parent) if (!o.visible) { on = false; break; }
      if (on) {
        v.setFromMatrixPosition(l.obj.matrixWorld).project(this.camera);
        x = (v.x + 1) / 2 * W;
        y = (1 - v.y) / 2 * H;
        on = v.z >= -1 && v.z <= 1 && x > -20 && x < W + 20; // not behind the camera, and its planet is not off the side
      }
      if (!on) { show(l, false); continue; }
      if (!l.w || !l.h) { show(l, true); l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
      if (l.keepOnScreen) {
        x = SMLook.labelX(x, l.w, W, 8);
        // A planet label never covers "You": it steps just above or below it (review 9).
        if (core) {
          y += SMLook.clearOf(x - l.w * l.cx, y - l.h * l.cy, l.w, l.h, core, 4);
        }
      }
      // No label covers a planet or another label: under its planet, else above, beside or a little further off. It keeps
      // its place while that is free, so it does not jump about. With no free place it hides (the list below still has it).
      const own = discs.find((d) => d.name === l.key), left = (c) => SMLook.labelX(c, l.w, W, 8) - l.w / 2;
      const places = [{ l: x - l.w * l.cx, t: y - l.h * l.cy }];
      if (own) {
        const up = own.y - own.r - 6 - l.h, down = own.y + own.r + 6, mid = own.y - l.h / 2;
        places.push({ l: left(own.x), t: up }, { l: left(own.x + own.r + 6 + l.w / 2), t: mid }, { l: left(own.x - own.r - 6 - l.w / 2), t: mid },
          { l: left(own.x + l.w / 2), t: down }, { l: left(own.x - l.w / 2), t: down }, { l: left(own.x + l.w / 2), t: up }, { l: left(own.x - l.w / 2), t: up },
          { l: left(own.x), t: down + l.h / 2 }, { l: left(own.x), t: up - l.h / 2 });
      } else places.push({ l: places[0].l, t: places[0].t + l.h }, { l: places[0].l, t: places[0].t - 2.5 * l.h });
      let at = l.at && places[l.at] && SMLook.freeSpot([places[l.at]], l.w, l.h, discs, taken, 2) === 0 ? l.at : -1;
      if (at < 0) at = SMLook.freeSpot(places, l.w, l.h, discs, taken, 4);
      show(l, at >= 0);
      if (at < 0) continue;
      l.at = at;
      const spot = places[at];
      taken.push({ l: spot.l, t: spot.t, r: spot.l + l.w, b: spot.t + l.h });
      x = spot.l + l.w * l.cx; y = spot.t + l.h * l.cy;
      x = Math.round(x * 2) / 2;
      y = Math.round(y * 2) / 2;
      if (x === l.x && y === l.y) continue;
      l.x = x; l.y = y;
      l.el.style.transform = `translate(${x}px, ${y}px) translate(${-l.cx * 100}%, ${-l.cy * 100}%)`;
    }
  }

  // ----- Stars, dust, the core and the planets -----
  buildScene() {
    const s = this.scene;
    s.add(new T.AmbientLight('#ffffff', 0.9));
    const sun = new T.PointLight('#ffffff', 600, 0, 1.6);
    s.add(sun);

    this.dotTex = glowTexture('rgba(255,255,255,1)', 64);

    // Stars: a faint field in the theme's own ink, two layers that twinkle out of step (E7: subtle, and fewer on a phone).
    this.starLayers = [];
    const starBg = new T.Color(THEME.bg), starInk = new T.Color(THEME.ink);
    for (let layer = 0; layer < 2; layer++) {
      const n = this.small ? 450 : 900;
      const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const r = 320 + Math.random() * 520;
        const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
        pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
        const c = starBg.clone().lerp(starInk, 0.16 + Math.random() * 0.2);
        col.set([c.r, c.g, c.b], i * 3);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      const mat = new T.PointsMaterial({ size: layer ? 2.6 : 1.7, map: this.dotTex, vertexColors: true, transparent: true,
        depthWrite: false, blending: ADD, sizeAttenuation: true, fog: false });
      const pts = new T.Points(geo, mat);
      s.add(pts);
      this.starLayers.push(pts);
    }

    // Nebula clouds in the section colours, far away.
    this.nebulae = [];
    ORDER.slice(0, 4).forEach((k, i) => {
      const tex = glowTexture(new T.Color(COLORS[k]).getStyle().replace('rgb(', 'rgba(').replace(')', ',0.5)'), 256);
      const mat = new T.SpriteMaterial({ map: tex, transparent: true, opacity: 0.13, depthWrite: false, blending: ADD, fog: false });
      const sp = new T.Sprite(mat);
      const a = (i / 4) * Math.PI * 2 + 0.6;
      sp.position.set(Math.cos(a) * 380, (i % 2 ? 1 : -1) * 90, Math.sin(a) * 380);
      sp.scale.setScalar(420);
      s.add(sp);
      this.nebulae.push(sp);
    });

    // A spiral of glowing dust around the centre, like a galaxy disc.
    {
      const n = this.small ? 2600 : 5200;
      const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      const cols = ORDER.slice(0, 4).map((k) => new T.Color(COLORS[k]));
      for (let i = 0; i < n; i++) {
        const arm = i % 4;
        const d = Math.pow(Math.random(), 0.7);
        const r = 10 + d * 95;
        const a = arm * (Math.PI / 2) + r * 0.045 + (Math.random() - 0.5) * 0.7;
        pos.set([Math.cos(a) * r, (Math.random() - 0.5) * (5 - d * 3), Math.sin(a) * r], i * 3);
        const c = cols[arm].clone().lerp(new T.Color('#ffffff'), 0.35 * (1 - d));
        const fade = 0.25 + (1 - d) * 0.5;
        col.set([c.r * fade, c.g * fade, c.b * fade], i * 3);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      this.dust = new T.Points(geo, new T.PointsMaterial({ size: 0.9, map: this.dotTex, vertexColors: true, transparent: true,
        depthWrite: false, blending: ADD }));
      s.add(this.dust);
    }

    // The core: you.
    this.core = new T.Group();
    const coreBall = new T.Mesh(new T.SphereGeometry(3.2, 48, 48), new T.MeshBasicMaterial({ color: THEME.ink }));
    const shell = new T.Mesh(new T.IcosahedronGeometry(5.4, 1), new T.MeshBasicMaterial({ color: THEME.soft, wireframe: true, transparent: true, opacity: 0.35 }));
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTexture('rgba(150,170,255,1)', 256), transparent: true, depthWrite: false, blending: ADD }));
    halo.scale.setScalar(30);
    this.core.add(coreBall, shell, halo);
    this.coreShell = shell;
    this.coreHalo = halo;
    const coreLabel = document.createElement('div');
    coreLabel.className = 'sp-label sp-core-label';
    this.coreLabel = coreLabel;
    // No glow: hide the halo, nebulae and dust. The faint star field stays (E7).
    halo.visible = false;
    (this.nebulae || []).forEach((n) => { n.visible = false; });
    if (this.dust) this.dust.visible = false;
    const cl = new T.Object3D(); // placed under the core as the camera sees it, every frame, like the planet labels
    this.core.add(cl);
    this.coreLabelObj = cl;
    this.addLabel(coreLabel, cl, 0.5, 0, false);
    s.add(this.core);

    // A glowing beam from a planet to the chosen card.
    this.beam = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]),
      new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: ADD, depthWrite: false }));
    this.beam.frustumCulled = false;
    s.add(this.beam);

    // Planets.
    ORDER.forEach((k, i) => {
      const isJunk = k === 'junk';
      const orbitR = isJunk ? 92 : 46;
      const angle = isJunk ? -0.9 : (i / (ORDER.length - 1)) * Math.PI * 2; // inner planets evenly spaced
      const color = new T.Color(COLORS[k]);
      const group = new T.Group();

      const tex = planetTexture(COLORS[k]);
      const ball = new T.Mesh(new T.SphereGeometry(1, 64, 64), new T.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: color, emissiveIntensity: isJunk ? 0.15 : 0.35, roughness: 0.8, metalness: 0.1 }));
      ball.rotation.z = 0.35;
      const ring = new T.Mesh(new T.RingGeometry(1.45, 2.15, 96), new T.MeshBasicMaterial({
        color, transparent: true, opacity: isJunk ? 0.18 : 0.42, side: T.DoubleSide, forceSinglePass: true, depthWrite: false, blending: ADD }));
      ring.rotation.x = Math.PI / 2.3;
      const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(color.getStyle().replace('rgb(', 'rgba(').replace(')', ',1)'), 128),
        transparent: true, opacity: isJunk ? 0.35 : 0.8, depthWrite: false, blending: ADD }));
      const body = new T.Group();
      body.add(ball, ring, glow);
      glow.visible = false;
      group.add(body);

      const label = document.createElement('button');
      label.type = 'button';
      label.className = 'sp-label sp-planet-label';
      label.style.setProperty('--c', COLORS[k]);
      label.addEventListener('click', () => this.focusPlanet(k));
      const lo = new T.Object3D();
      group.add(lo);
      this.addLabel(label, lo, 0.5, 0, true).key = k; // pinned by its top edge, so it hangs under the planet (D3)

      // Faint orbit path around the core.
      const pts = [];
      for (let a = 0; a <= 128; a++) pts.push(new T.Vector3(Math.cos((a / 128) * Math.PI * 2) * orbitR, 0, Math.sin((a / 128) * Math.PI * 2) * orbitR));
      const path = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color, transparent: true, opacity: isJunk ? 0.07 : 0.14 }));
      s.add(path);

      const cardsGroup = new T.Group();
      group.add(cardsGroup);
      s.add(group);
      ball.userData.planet = k;
      this.planets[k] = { key: k, path, group, body, ball, ring, glow, label, labelObj: lo, cardsGroup, orbitR, angle,
        speed: isJunk ? 0.006 : 0.012, radius: 3, targetRadius: 3, color };
    });
  }

  // Shooting stars in the background, now and then.
  spawnMeteor() {
    const mat = new T.SpriteMaterial({ map: this.dotTex, color: '#cfe0ff', transparent: true, depthWrite: false, blending: ADD, fog: false });
    const head = new T.Sprite(mat);
    head.scale.setScalar(3.2);
    const start = new T.Vector3().randomDirection().multiplyScalar(240);
    start.y = Math.abs(start.y) * 0.5 + 40;
    const dir = new T.Vector3((Math.random() - 0.5), -0.35 - Math.random() * 0.3, (Math.random() - 0.5)).normalize();
    const tail = [];
    for (let i = 0; i < 10; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: this.dotTex, color: '#9fb6ff', transparent: true, opacity: 0.6 * (1 - i / 10), depthWrite: false, blending: ADD, fog: false }));
      s.scale.setScalar(2.6 * (1 - i / 12));
      this.scene.add(s);
      tail.push(s);
    }
    head.position.copy(start);
    this.scene.add(head);
    this.meteors.push({ head, tail, dir, speed: 120 + Math.random() * 80, life: 0 });
  }

  // ----- Read the mail and create / update / remove cards -----
  sync(first) {
    const all = this.bridge.getMail() || [];
    const bySec = {};
    ORDER.forEach((k) => { bySec[k] = []; });
    all.forEach((m) => { if (bySec[m.section]) bySec[m.section].push(m); });
    const seen = new Set();
    let unreadTotal = 0;

    const most = Math.max(...ORDER.map((k) => bySec[k].length));
    const narrow = this.narrow = this.vw < 700;
    ORDER.forEach((k) => {
      const list = bySec[k].slice().sort((a, b) => (b.pinned - a.pinned) || (new Date(b.date) - new Date(a.date))).slice(0, MAX_CARDS[k]);
      const unread = bySec[k].filter((m) => !m.read).length;
      unreadTotal += unread;
      const p = this.planets[k];
      p.targetRadius = SMLook.planetRadius(bySec[k].length, most); // size by mail count (E7)
      p.count = bySec[k].length;
      p.unread = unread;
      // A phone shows the short name, as the legend does, so the labels do not pile into each other (E7).
      const sec = this.bridge.sections[k];
      p.label.innerHTML = `<strong>${esc(narrow ? sec.short : sec.name)}</strong><span>${bySec[k].length} mail${unread ? ` · <em>${unread} new</em>` : ''}</span>`;
      p.label.setAttribute('aria-label', `${sec.name}: ${bySec[k].length} mail${unread ? `, ${unread} new` : ''}`);
      const chip = this.host.querySelector(`[data-count="${k}"]`);
      if (chip) chip.textContent = bySec[k].length;
      // An empty Junk planet is hidden (nothing to see there).
      const hide = k === 'junk' && bySec[k].length === 0;
      p.group.visible = !hide;
      p.path.visible = !hide;
      if (chip) chip.parentElement.hidden = hide;

      list.forEach((m, i) => {
        seen.add(m.id);
        let card = this.cards.get(m.id);
        const sig = [m.subject, m.fromName, m.read, m.starred, m.pinned, m.deadline, m.date].join('|');
        if (!card) {
          card = this.makeCard(m, k);
          this.cards.set(m.id, card);
          if (!first) this.launchComet(card);
        } else if (card.sig !== sig || card.section !== k) {
          if (card.section !== k) { this.planets[card.section].cardsGroup.remove(card.mesh); p.cardsGroup.add(card.mesh); card.section = k; }
          this.drawCard(card, m);
        }
        card.sig = sig;
        card.mail = m;
        card.slot = i;
        card.appearDelay = first ? 0.9 + i * 0.035 + ORDER.indexOf(k) * 0.15 : card.appearDelay;
      });
    });

    for (const [id, card] of this.cards) {
      if (!seen.has(id)) { this.planets[card.section].cardsGroup.remove(card.mesh); this.disposeCard(card); this.cards.delete(id); }
    }

    const total = all.length; // the same count as All mail (D3)
    this.coreLabel.innerHTML = `<strong>You</strong><span>${unreadTotal ? unreadTotal + ' unread' : 'All caught up ✨'}</span>`;
    this.$('.sp-sub').innerHTML = `<span>${total} emails in orbit</span><span class="sp-dot"> · </span><span>${unreadTotal} unread</span>`;
    this.labelList.forEach((l) => { l.w = 0; l.h = 0; }); // the text changed: measure again
    if (this.selected && !this.cards.has(this.selected.mail.id)) this.overview();
  }

  makeCard(m, section) {
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 360;
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    // forceSinglePass: a see-through two-sided material is otherwise drawn twice a frame, and three.js rebuilds its
    // shader settings each time, which made the galaxy stutter on phones (E7).
    const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, forceSinglePass: true, depthWrite: false, opacity: 0 });
    const mesh = new T.Mesh(new T.PlaneGeometry(CARD_W, CARD_H), mat);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: this.dotTex, color: '#ff8a3d', transparent: true, opacity: 0, depthWrite: false, blending: ADD }));
    halo.scale.set(CARD_W * 1.9, CARD_H * 2.4, 1);
    halo.position.z = -0.05;
    halo.visible = false; // no glow; a see-through sprite per card was still drawn every frame (E7)
    mesh.add(halo);
    mesh.scale.setScalar(0.001);
    const card = { mesh, canvas, tex, mat, halo, section, mail: m, slot: 0, born: this.time, appear: 0, hover: 0,
      phase: Math.random() * Math.PI * 2, urgent: 0 };
    mesh.userData.card = card;
    this.planets[section].cardsGroup.add(mesh);
    this.drawCard(card, m);
    return card;
  }

  drawCard(card, m) {
    const g = card.canvas.getContext('2d');
    const W = 640, H = 360, color = COLORS[card.section];
    g.clearRect(0, 0, W, H);
    // Glass panel.
    roundRect(g, 6, 6, W - 12, H - 12, 34);
    g.fillStyle = THEME.surface;
    g.fill();
    g.lineWidth = m.read ? 3 : 5;
    g.strokeStyle = m.read ? THEME.border : color;
    g.stroke();
    // Colour stripe.
    g.save(); g.clip();
    g.fillStyle = color; g.fillRect(0, 0, W, 10);
    g.restore();

    const font = 'Inter, "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
    let x = 40;
    if (!m.read) { g.fillStyle = color; g.beginPath(); g.arc(46, 64, 10, 0, Math.PI * 2); g.fill(); x = 68; }
    g.fillStyle = color;
    g.font = `600 30px ${font}`;
    const from = wrapLines(g, m.fromName || m.from || 'Unknown', W - x - 150, 1)[0] || '';
    g.fillText(from, x, 75);
    g.fillStyle = THEME.soft;
    g.font = `500 24px ${font}`;
    g.textAlign = 'right';
    g.fillText((m.pinned ? '📌 ' : '') + (m.starred ? '★ ' : '') + this.bridge.timeAgo(m.date), W - 40, 75);
    g.textAlign = 'left';

    g.fillStyle = m.read ? THEME.ink2 : THEME.ink;
    g.font = `${m.read ? 600 : 700} 38px ${font}`;
    wrapLines(g, m.subject || '(no subject)', W - 80, 3).forEach((line, i) => g.fillText(line, 40, 140 + i * 48));

    card.urgent = 0;
    if (m.deadline) {
      const left = this.bridge.timeLeft(m.deadline);
      if (left.text !== 'Passed') {
        card.urgent = left.cls === 'urgent' ? 2 : left.cls === 'soon' ? 1 : 0;
        const label = '⏳ ' + left.text;
        g.font = `700 26px ${font}`;
        const w = g.measureText(label).width + 36;
        roundRect(g, 40, H - 76, w, 46, 23);
        g.fillStyle = card.urgent ? THEME.warn : THEME.bg;
        g.fill();
        g.fillStyle = card.urgent ? THEME.onWarn : THEME.ink2;
        g.fillText(label, 58, H - 44);
      }
    }
    card.halo.material.color.set(card.urgent === 2 ? '#ff4d4d' : '#ffae3d');
    card.tex.needsUpdate = true;
  }

  disposeCard(card) {
    card.tex.dispose(); card.mat.dispose(); card.mesh.geometry.dispose(); card.halo.material.dispose();
  }

  // A shooting star that carries a new email to its planet.
  launchComet(card) {
    const p = this.planets[card.section];
    const color = p.color;
    const head = new T.Sprite(new T.SpriteMaterial({ map: this.dotTex, color: '#ffffff', transparent: true, depthWrite: false, blending: ADD }));
    head.scale.setScalar(5);
    const trail = [];
    for (let i = 0; i < 14; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: this.dotTex, color, transparent: true, opacity: 0.9 * (1 - i / 14), depthWrite: false, blending: ADD }));
      s.scale.setScalar(4 * (1 - i / 16));
      this.scene.add(s);
      trail.push(s);
    }
    this.scene.add(head);
    const dir = new T.Vector3().randomDirection();
    dir.y = Math.abs(dir.y) * 0.6 + 0.2;
    const from = dir.multiplyScalar(260);
    card.mesh.visible = false;
    this.comets.push({ head, trail, from, card, t: 0, history: [] });
    this.flash(p.key);
  }

  flash(key) {
    const el = this.$('.sp-flash');
    el.textContent = '✦ New email → ' + this.bridge.sections[key].name;
    el.style.setProperty('--c', COLORS[key]);
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }

  // ----- Camera moves -----
  homeView() {
    const portrait = this.camera.aspect < 1;
    const pos = new T.Vector3(0, portrait ? 118 : 74, portrait ? 178 : 112), target = new T.Vector3(0, portrait ? -6 : -10, portrait ? 8 : 12);
    // On a narrow phone, step back until the inner ring and its biggest planet fit across the screen (E7).
    const across = Math.tan(T.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect;
    const need = (46 + SMLook.PLANET_MAX) / 0.93 / across, dist = pos.distanceTo(target);
    if (need > dist) pos.sub(target).multiplyScalar(need / dist).add(target);
    return { pos, target };
  }

  intro() {
    const home = this.homeView();
    this.camera.position.set(0, 260, 520);
    this.controls.target.set(0, 0, 0);
    this.flyTo(null, home.pos, home.target, reduceMotion ? 0.01 : 3.2);
  }

  flyTo(obj, pos, target, duration = 1.4) {
    this.tween = { t: 0, duration, fromPos: this.camera.position.clone(), fromTarget: this.controls.target.clone(), obj, offset: obj ? pos : null, pos, target };
    this.follow = obj;
  }

  worldPos(obj) { return obj.getWorldPosition(new T.Vector3()); }

  focusPlanet(k) {
    const p = this.planets[k];
    if (!p) return;
    this.focusKey = k;
    this.select(null);
    const dist = p.radius * 4 + 26;
    const dir = this.camera.position.clone().sub(this.worldPos(p.body)).setY(0).normalize();
    const offset = dir.multiplyScalar(dist).add(new T.Vector3(0, dist * 0.45, 0));
    this.flyTo(p.body, offset, null);
    this.controls.autoRotate = false;
    this.syncSpinButton();
    this.showPlanetPanel(p);
  }

  focusCard(card) {
    this.select(card);
    const cardPos = this.worldPos(card.mesh);
    const dir = this.camera.position.clone().sub(cardPos).normalize();
    this.flyTo(card.mesh, dir.multiplyScalar(this.small ? 17 : 11.5), null, 1.2);
    this.controls.autoRotate = false;
    this.syncSpinButton();
    this.showCardPanel(card);
  }

  overview() {
    this.focusKey = null;
    this.select(null);
    const home = this.homeView();
    this.flyTo(null, home.pos, home.target, 1.6);
    this.follow = null;
    this.controls.autoRotate = !reduceMotion;
    this.syncSpinButton();
    this.panel.hidden = true;
    this.panelShift(false);
  }

  syncSpinButton() { this.$('[data-act="spin"]').setAttribute('aria-pressed', String(this.controls.autoRotate)); }

  select(card) {
    this.selected = card;
  }

  // Move the picture so the focused thing is not hidden behind the panel.
  panelShift(on) {
    const phone = this.host.clientWidth <= 700;
    this.shift.tx = on && !phone ? 0.14 : 0;
    this.shift.ty = on && phone ? 0.2 : 0;
  }

  // ----- Side panel -----
  showCardPanel(card) {
    const m = card.mail, s = this.bridge.sections[card.section];
    let deadline = '';
    if (m.deadline) {
      const left = this.bridge.timeLeft(m.deadline);
      deadline = `<p class="sp-deadline ${left.cls}">⏳ ${esc(m.deadlineLabel || 'Deadline')}: ${esc(left.text)}</p>`;
    }
    this.panel.style.setProperty('--c', COLORS[card.section]);
    this.panel.innerHTML = `
      <span class="sp-tag">${esc(s.name)}</span>
      <h3>${esc(m.subject || '(no subject)')}</h3>
      <p class="sp-from">${esc(m.fromName || m.from)} · ${esc(this.bridge.timeAgo(m.date))}</p>
      ${deadline}
      <p class="sp-snippet">${esc(m.snippet || '')}</p>
      <div class="sp-panel-actions">
        <a class="sp-btn sp-primary" href="#/mail/${encodeURIComponent(m.id)}">Open email</a>
        <button class="sp-btn" type="button" data-act="close-panel">Back to galaxy</button>
      </div>`;
    this.panel.hidden = false;
    this.panelShift(true);
  }

  showPlanetPanel(p) {
    const s = this.bridge.sections[p.key];
    const latest = [...this.cards.values()].filter((c) => c.section === p.key).sort((a, b) => a.slot - b.slot).slice(0, 4);
    this.panel.style.setProperty('--c', COLORS[p.key]);
    this.panel.innerHTML = `
      <span class="sp-tag">Planet</span>
      <h3>${esc(s.name)}</h3>
      <p class="sp-from">${p.count} emails · ${p.unread} unread</p>
      <ul class="sp-list">${latest.map((c) => `<li><button type="button" data-card="${esc(c.mail.id)}">${esc(c.mail.subject)}</button></li>`).join('') || '<li>No emails here yet.</li>'}</ul>
      <div class="sp-panel-actions">
        <a class="sp-btn sp-primary" href="#/s/${p.key}">Open list</a>
        <button class="sp-btn" type="button" data-act="close-panel">Back to galaxy</button>
      </div>`;
    this.panel.hidden = false;
    this.panelShift(true);
    this.panel.querySelectorAll('[data-card]').forEach((b) => b.addEventListener('click', () => {
      const c = this.cards.get(b.dataset.card);
      if (c) this.focusCard(c);
    }));
  }

  // ----- Mouse and touch -----
  setPointer(e) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }

  pick() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = [];
    for (const c of this.cards.values()) if (c.mesh.visible && c.appear > 0.5) targets.push(c.mesh);
    // A hidden planet (an empty Junk) must not catch the pointer: the raycaster ignores .visible.
    ORDER.forEach((k) => { if (this.planets[k].group.visible) targets.push(this.planets[k].ball); });
    const hit = this.raycaster.intersectObjects(targets, false)[0];
    return hit ? hit.object : null;
  }

  onPointerMove(e) {
    this.setPointer(e);
    if (e.pointerType !== 'mouse') return;
    const obj = this.pick();
    const card = obj && obj.userData.card;
    this.hovered = card || null;
    this.renderer.domElement.style.cursor = obj ? 'pointer' : 'grab';
    if (card) {
      this.tip.innerHTML = `<b style="color:${COLORS[card.section]}">${esc(card.mail.fromName || card.mail.from)}</b>${esc(card.mail.subject)}`;
      this.tip.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 16}px)`;
      this.tip.classList.add('show');
    } else this.tip.classList.remove('show');
  }

  onPointerUp(e) {
    if (!this.downAt) return;
    const moved = Math.hypot(e.clientX - this.downAt[0], e.clientY - this.downAt[1]);
    this.downAt = null;
    if (moved > 6) return;
    this.setPointer(e);
    const obj = this.pick();
    if (!obj) return;
    if (obj.userData.card) this.focusCard(obj.userData.card);
    else if (obj.userData.planet) this.focusPlanet(obj.userData.planet);
  }

  // ----- Every frame -----
  loop() {
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) return; // paused while the tab is hidden
    const now = performance.now();
    const dt = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.time += dt;
    const t = this.time;
    const motion = reduceMotion ? 0 : 1;

    // Background life.
    this.starLayers.forEach((s, i) => { s.material.opacity = 0.8 + Math.sin(t * (0.7 + i * 0.5) + i * 2) * 0.2 * motion; s.rotation.y += dt * 0.002 * motion; });
    this.dust.rotation.y += dt * 0.025 * motion;
    this.coreShell.rotation.y += dt * 0.25 * motion;
    this.coreShell.rotation.x += dt * 0.1 * motion;
    this.coreHalo.scale.setScalar(28 + Math.sin(t * 1.6) * 2.5 * motion);

    // Planets move along their orbits.
    for (const k of ORDER) {
      const p = this.planets[k];
      p.angle += dt * p.speed * motion;
      p.radius += (p.targetRadius - p.radius) * Math.min(1, dt * 3);
      const grow = Math.min(1, Math.max(0, (t - 0.4 - ORDER.indexOf(k) * 0.15) / 1.2));
      const r = p.radius * ease(grow);
      p.group.position.set(Math.cos(p.angle) * p.orbitR, Math.sin(p.angle * 2) * 3, Math.sin(p.angle) * p.orbitR);
      p.ball.scale.setScalar(Math.max(r, 0.001));
      p.ring.scale.setScalar(Math.max(r, 0.001));
      p.glow.scale.setScalar(r * 5.5);
      p.ball.rotation.y += dt * 0.15 * motion;
      p.ring.rotation.z += dt * 0.08 * motion;
      // Just under the planet as the camera sees it: the camera looks down at the orbits, so a plain
      // 'below in 3D' put the label over the planet (D3).
      p.labelObj.position.setFromMatrixColumn(this.camera.matrixWorld, 1).multiplyScalar(-(p.radius + 0.8));
    }
    this.coreLabelObj.position.setFromMatrixColumn(this.camera.matrixWorld, 1).multiplyScalar(-6.4); // just past the shell

    // Cards orbit their planet and face the camera.
    const camQ = this.camera.quaternion;
    for (const card of this.cards.values()) {
      const p = this.planets[card.section];
      const ring = Math.floor(card.slot / PER_RING);
      const idx = card.slot % PER_RING;
      const radius = p.radius + 6.5 + ring * 4.2;
      const speed = (0.11 / (ring + 1)) * motion;
      const a = (idx / PER_RING) * Math.PI * 2 + ring * 0.5 + t * speed * (ring % 2 ? -1 : 1);
      const tilt = 0.35 + ring * 0.25;
      const target = new T.Vector3(Math.cos(a) * radius, Math.sin(a) * radius * Math.sin(tilt) * 0.55, Math.sin(a) * radius * Math.cos(tilt));
      if (card.appear === 0) card.mesh.position.copy(target);
      else card.mesh.position.lerp(target, Math.min(1, dt * 4));
      card.mesh.quaternion.copy(camQ);

      if (card.mesh.visible && t > (card.appearDelay || 0)) card.appear = Math.min(1, card.appear + dt * 1.6);
      const isSel = this.selected === card;
      card.hover += (((this.hovered === card || isSel) ? 1 : 0) - card.hover) * Math.min(1, dt * 10);
      card.mesh.scale.setScalar(Math.max(0.001, ease(card.appear) * (0.82 + card.hover * 0.32)));
      // While a card is chosen, it draws on top and the others fade back.
      const dim = this.selected && !isSel ? 0.16 : 1;
      card.mat.opacity = ease(card.appear) * (card.mail && card.mail.read ? 0.88 : 1) * dim;
      card.mat.depthTest = !isSel;
      card.mesh.renderOrder = isSel ? 10 : 0;
    }

    // Comets.
    for (let i = this.comets.length - 1; i >= 0; i--) {
      const c = this.comets[i];
      c.t += dt / 1.7;
      const to = this.worldPos(c.card.mesh);
      const e = ease(Math.min(1, c.t));
      const mid = c.from.clone().lerp(to, 0.5).add(new T.Vector3(0, 40, 0));
      const pos = c.from.clone().multiplyScalar((1 - e) * (1 - e)).add(mid.multiplyScalar(2 * (1 - e) * e)).add(to.clone().multiplyScalar(e * e));
      c.head.position.copy(pos);
      c.history.unshift(pos.clone());
      c.history.length = Math.min(c.history.length, c.trail.length * 2);
      c.trail.forEach((s, j) => { const h = c.history[Math.min(j * 2, c.history.length - 1)]; s.position.copy(h); });
      if (c.t >= 1) {
        c.card.mesh.visible = true;
        c.card.appear = 0.001;
        this.scene.remove(c.head); c.head.material.dispose();
        c.trail.forEach((s) => { this.scene.remove(s); s.material.dispose(); });
        this.comets.splice(i, 1);
      }
    }

    // Background shooting stars.
    if (motion) {
      this.nextMeteor -= dt;
      // Shooting stars are off in the flat theme.
    }
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.life += dt;
      m.head.position.addScaledVector(m.dir, m.speed * dt);
      m.tail.forEach((s, j) => s.position.copy(m.head.position).addScaledVector(m.dir, -(j + 1) * 2.4));
      const fade = Math.max(0, 1 - m.life / 1.8);
      m.head.material.opacity = fade;
      m.tail.forEach((s, j) => { s.material.opacity = fade * 0.6 * (1 - j / 10); });
      if (m.life > 1.8) {
        this.scene.remove(m.head); m.head.material.dispose();
        m.tail.forEach((s) => { this.scene.remove(s); s.material.dispose(); });
        this.meteors.splice(i, 1);
      }
    }

    // Beam to the chosen card.
    if (this.selected) {
      const a = this.worldPos(this.planets[this.selected.section].body);
      const b = this.worldPos(this.selected.mesh);
      this.beam.geometry.setFromPoints([a, b]);
      this.beam.material.color.set(COLORS[this.selected.section]);
      this.beam.material.opacity += (0.75 - this.beam.material.opacity) * Math.min(1, dt * 4);
    } else this.beam.material.opacity *= 0.85;

    // Camera flight and follow.
    if (this.tween) {
      const tw = this.tween;
      tw.t = Math.min(1, tw.t + dt / tw.duration);
      const e = ease(tw.t);
      const goalTarget = tw.obj ? this.worldPos(tw.obj) : tw.target;
      const goalPos = tw.obj ? goalTarget.clone().add(tw.offset) : tw.pos;
      this.controls.target.lerpVectors(tw.fromTarget, goalTarget, e);
      this.camera.position.lerpVectors(tw.fromPos, goalPos, e);
      if (tw.t >= 1) this.tween = null;
    } else if (this.follow) {
      const p = this.worldPos(this.follow);
      const d = p.sub(this.controls.target);
      this.controls.target.add(d);
      this.camera.position.add(d);
    }

    // Slide the view and soften the glow while you read a card.
    const sh = this.shift, k = Math.min(1, dt * 4);
    sh.x += (sh.tx - sh.x) * k;
    sh.y += (sh.ty - sh.y) * k;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (Math.abs(sh.x) > 0.001 || Math.abs(sh.y) > 0.001) this.camera.setViewOffset(w, h, sh.x * w, sh.y * h, w, h);
    else if (this.camera.view && this.camera.view.enabled) this.camera.clearViewOffset();
    const bloomGoal = this.selected ? 0.35 : 0.95;
    this.bloom.strength += (bloomGoal - this.bloom.strength) * k;

    this.controls.update(dt);
    this.composer.render();
    this.placeLabels();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.listeners.forEach(([t, type, fn, opts]) => t.removeEventListener(type, fn, opts));
    if (this.ro) this.ro.disconnect();
    if (this.scene) {
      this.scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { if (o.material.map) o.material.map.dispose(); if (o.material.emissiveMap) o.material.emissiveMap.dispose(); o.material.dispose(); }
      });
    }
    if (this.controls) this.controls.dispose();
    if (this.composer) this.composer.dispose();
    if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss(); }
    this.host.innerHTML = '';
  }
}
