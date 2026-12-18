// Deep Sea Expedition, the paid mode.
// The golden boat at the end of the pier takes the player out to open sea for
// a short voyage: sail through shimmering fish shoals and chain combos for
// cash, and reel in legendary creatures for an album. Every legend in the
// album adds income for good, so the mode also pays off back in the shop.
// Free players get one trial voyage; the store product `deepsea` unlocks it.
// Owners sail on voyage charges that refill over time (or with a reward ad).
import * as THREE from 'three';
import { SEA, LEGENDS, RARITY } from './config.js';
import { t } from './i18n.js';
import { sfx, buzz, initAudio } from './audio.js';
import * as M from './models.js';
import * as UI from './ui.js';
import * as Mon from './monetize.js';
import { LEGEND_ART, BOAT_ART } from './sea-art.js';

const { P } = M;
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const angDiff = (a, b) => ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const smooth = (e0, e1, x) => { const k = clamp((x - e0) / (e1 - e0), 0, 1); return k * k * (3 - 2 * k); };
const $ = (id) => document.getElementById(id);
const pct = (x) => Math.round(x * 100);
function nice(n) { n = Math.max(1, Math.round(n)); const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1)); return Math.round(n / p) * p; }
const waveY = (x, z, tm) => Math.sin(x * 0.32 + tm * 1.25) * 0.14 + Math.cos(z * 0.27 + tm * 1.0) * 0.14 + Math.sin((x - z) * 0.55 + tm * 2.0) * 0.05;

// ─── ownership, album, voyage charges ───────────────────────
const sea = () => Mon.meta.sea;
export const owned = () => !!sea().own;
export const trialLeft = () => !sea().own && !sea().trial;
export const albumCount = () => LEGENDS.filter((l) => sea().album[l.id]).length;
export const maxBonus = () => LEGENDS.reduce((a, l) => a + l.bonus, 0) + SEA.albumBonus;
// extra income from the album (0.11 = +11%)
export function incomeBonus() {
  const s = sea(); let b = 0;
  for (const l of LEGENDS) if (s.album[l.id]) b += l.bonus;
  if (albumCount() === LEGENDS.length) b += SEA.albumBonus;
  return b;
}
export function fuel() {
  const s = sea(), now = Date.now(), rate = (ctx && ctx.fuelRate) ? ctx.fuelRate() : 1, per = SEA.fuelEvery * 1000 / rate;
  if (s.fuel >= SEA.fuelMax) { s.fuel = SEA.fuelMax; return { n: s.fuel, next: 0 }; }
  if (!(s.fuelT > 0) || s.fuelT > now) s.fuelT = now; // first use, or the clock went back
  const k = Math.floor((now - s.fuelT) / per);
  if (k > 0) { s.fuel = Math.min(SEA.fuelMax, s.fuel + k); s.fuelT += k * per; }
  return { n: s.fuel, bonus: s.bonus || 0, next: s.fuel >= SEA.fuelMax ? 0 : Math.min(per / 1000, (s.fuelT + per - now) / 1000) };
}
function useFuel() {
  const f = fuel(), s = sea();
  if (f.n <= 0 && s.bonus > 0) { s.bonus--; return; }
  if (f.n >= SEA.fuelMax) s.fuelT = Date.now();
  s.fuel = Math.max(0, f.n - 1);
}
function addFuel() {
  const f = fuel(), s = sea();
  s.fuel = Math.min(SEA.fuelMax, f.n + 1);
}

// ─── setup ──────────────────────────────────────────────────
let ctx = null;
let active = false, starting = false;
export const isActive = () => active;
export function init(c) {
  ctx = c;
  buildDom();
}

// the sea scene: built the first time a voyage starts, then kept
const ISLES = [
  { x: -24, z: -12, r: 6, palms: 3, light: true },
  { x: 25, z: -22, r: 5, palms: 2 },
  { x: -29, z: 24, r: 4.5, palms: 2 },
  { x: 23, z: 17, r: 6.5, palms: 3 },
  { x: 2, z: -37, r: 5, palms: 2 },
];
const ROCKS = [[-8, 9, 1.3], [12, -5, 1.5], [-13, -31, 1.2], [37, 1, 1.4], [-41, -3, 1.3], [9, 33, 1.1], [-4, -19, 1.2]];
const START = { x: 0, z: 42 };
let G = null;
function build() {
  const root = new THREE.Group(); root.visible = false; ctx.scene.add(root);
  // water: one big low-poly plane, lighter in the shallows around islands and rocks
  const SIZE = 156, N = 64;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const deep = new THREE.Color(0x1479b8), shallow = new THREE.Color(0x46d3cf), surf = new THREE.Color(0xa6f2e6), edge = new THREE.Color(0x0b4a7d), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let d = 1e9;
    for (const I of ISLES) d = Math.min(d, Math.hypot(x - I.x, z - I.z) - I.r);
    for (const [rx, rz, rr] of ROCKS) d = Math.min(d, (Math.hypot(x - rx, z - rz) - rr) * 2.2);
    c.copy(deep).lerp(shallow, smooth(8, 0.5, d));
    if (d < 1.2) c.lerp(surf, smooth(1.2, -0.5, d) * 0.7);
    c.lerp(edge, smooth(42, 70, Math.hypot(x, z)));
    const n = (Math.random() - 0.5) * 0.05; c.r += n; c.g += n; c.b += n;
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const water = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  water.receiveShadow = true; root.add(water);
  const base = Float32Array.from(pos.array);

  // islands, a lighthouse, rocks, foam
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
  const foams = [];
  const deco = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m; };
  ISLES.forEach((I, k) => {
    root.add(Object.assign(M.mesh([
      P(M.G.SPH, 0xf3d9a0, [I.x, -0.55, I.z], [0, 0, 0], [I.r * 2, 2.0, I.r * 2]),
      P(M.G.SPH, 0x6cc35a, [I.x, -0.1, I.z], [0, 0, 0], [I.r * 1.4, 1.5, I.r * 1.4]),
    ], { receive: true })));
    for (let i = 0; i < I.palms; i++) {
      const a = k * 1.7 + (i / I.palms) * TAU, d = I.r * (I.light && i === 0 ? 0.05 : 0.32);
      if (I.light && i === 0) continue;
      deco(M.makePalm(2.6 + (i % 2) * 0.6), I.x + Math.cos(a) * d, 0.45, I.z + Math.sin(a) * d, a);
    }
    deco(M.makeRock(0.9), I.x + I.r * 0.8, -0.05, I.z + I.r * 0.45, k);
    if (I.light) deco(M.makeLighthouse(), I.x - 0.5, 0.35, I.z - 0.4);
    const f = new THREE.Mesh(new THREE.RingGeometry(I.r * 0.96, I.r * 1.22, 40), foamMat);
    f.rotation.x = -Math.PI / 2; f.position.set(I.x, 0.17, I.z); root.add(f); foams.push(f);
  });
  for (const [x, z, r] of ROCKS) {
    deco(M.makeRock(r * 1.1), x, -0.2, z, x);
    deco(M.makeRock(r * 0.6), x + r * 0.8, -0.15, z - r * 0.5, z);
    const f = new THREE.Mesh(new THREE.RingGeometry(r * 1.0, r * 1.35, 24), foamMat);
    f.rotation.x = -Math.PI / 2; f.position.set(x, 0.17, z); root.add(f); foams.push(f);
  }

  // the boat: yaw group > rocking model > captain
  const yaw = new THREE.Group(); root.add(yaw);
  const model = M.makeGoldenBoat(); yaw.add(model);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff }));
  line.visible = false; line.frustumCulled = false; root.add(line);

  const gulls = [];
  for (let i = 0; i < 2; i++) { const gl = M.makeGull(); root.add(gl.group); gulls.push({ ...gl, r: 3.5 + i * 1.5, sp: 0.8 + i * 0.25, ph: i * 2.5, y: 6 + i * 0.8 }); }

  G = {
    root, water, base, foams, foamMat, yaw, model, line, gulls, captain: null, outfit: null,
    fishGeo: M.makeItem('fish').geometry,
    goldMat: new THREE.MeshLambertMaterial({ color: 0xffd23a, emissive: 0x7a5200, flatShading: true }),
    disc: new THREE.CircleGeometry(2.0, 28),
    discBlue: new THREE.MeshBasicMaterial({ color: 0xb8f6ff, transparent: true, opacity: 0.28, depthWrite: false }),
    discGold: new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.4, depthWrite: false }),
    ring: new THREE.RingGeometry(2.7, 3.2, 40),
    ringMat: new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.7, depthWrite: false }),
    shadowMat: new THREE.MeshBasicMaterial({ color: 0x052a44, transparent: true, opacity: 0.55, depthWrite: false }),
    beam: new THREE.CylinderGeometry(0.55, 0.55, 7, 14, 1, true),
    beamMat: new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
    sparkMats: {},
  };
}
function sparkMat(c) { if (!G.sparkMats[c]) G.sparkMats[c] = new THREE.MeshBasicMaterial({ color: c }); return G.sparkMats[c]; }
function setCaptain() {
  const id = Mon.meta.outfit;
  if (G.captain && G.outfit === id) return;
  if (G.captain) G.captain.root.removeFromParent();
  const ch = M.makePlayer(id); ch.root.position.set(-1.35, 0.62, 0); ch.root.rotation.y = Math.PI / 2; ch.root.scale.setScalar(0.95);
  G.model.add(ch.root); G.captain = ch; G.outfit = id;
}

// ─── voyage state ───────────────────────────────────────────
const boat = { x: 0, z: 0, h: Math.PI / 2, speed: 0, turn: 0, bumpT: 0 };
let run = null;
let shoals = [], chests = [], flyers = [], jumpers = [], parts = [], floats = [];
let legend = null, reel = null, leap = null;
let combo = 1, lastCatch = -99, pointValue = 1, time = 0;
let cardOpen = false, sumOpen = false;
const puffPool = [];
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const prev = {};

function blocked(x, z, pad) {
  for (const I of ISLES) if (Math.hypot(x - I.x, z - I.z) < I.r + pad) return true;
  for (const [rx, rz, rr] of ROCKS) if (Math.hypot(x - rx, z - rz) < rr + pad) return true;
  return false;
}
// open water minD..maxD from the boat, preferably ahead of it
function freeSpot(minD, maxD, ahead = false, gap = 7) {
  for (let k = 0; k < 60; k++) {
    const a = ahead && k < 35 ? -boat.h + rnd(-1.1, 1.1) : Math.random() * TAU;
    const d = rnd(minD, maxD);
    const x = boat.x + Math.cos(a) * d, z = boat.z + Math.sin(a) * d;
    if (Math.hypot(x, z) > SEA.arena - 6 || blocked(x, z, 3)) continue;
    if (shoals.some((s) => s.alive && Math.hypot(s.x - x, s.z - z) < gap)) continue;
    if (chests.some((c) => Math.hypot(c.x - x, c.z - z) < gap)) continue;
    return { x, z };
  }
  return null;
}

// ─── particles ──────────────────────────────────────────────
function puff(x, y, z, s = 0.5, rise = 0.6, color = 0xffffff, life = 1, flat = false) {
  let m = puffPool.pop();
  if (!m) m = M.makePuff();
  m.material.color.set(color); m.material.opacity = 0.8;
  m.position.set(x, y, z); m.scale.set(s, flat ? s * 0.2 : s, s);
  G.root.add(m);
  parts.push({ m, v: new THREE.Vector3(rnd(-0.25, 0.25), rise, rnd(-0.25, 0.25)), life, max: life, g: 0, grow: flat ? 1.2 : 0.8, fade: true, pool: true, flat });
}
function spark(x, y, z, color = 0xffe066, speed = 3, up = 4, size = 0.14) {
  const m = new THREE.Mesh(M.G.BOX, sparkMat(color)); m.scale.setScalar(size); m.position.set(x, y, z); G.root.add(m);
  const a = Math.random() * TAU, s = speed * rnd(0.4, 1);
  parts.push({ m, v: new THREE.Vector3(Math.cos(a) * s, up * rnd(0.6, 1.2), Math.sin(a) * s), life: 0.9, max: 0.9, g: 9, shrink: size, spin: rnd(5, 12) });
}
function splash(x, z, n = 10, big = false) {
  for (let i = 0; i < n; i++) spark(x + rnd(-0.5, 0.5), 0.3, z + rnd(-0.5, 0.5), i % 3 ? 0xffffff : 0x9fe8ff, big ? 4 : 2.5, big ? 7 : 4.5, big ? 0.2 : 0.14);
  puff(x, 0.15, z, big ? 1.6 : 0.9, 0, 0xffffff, 0.9, true);
}
function updateParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    p.v.y -= p.g * dt; p.m.position.addScaledVector(p.v, dt);
    if (p.spin) { p.m.rotation.x += p.spin * dt; p.m.rotation.y += p.spin * dt; }
    if (p.grow) { const k = 1 + p.grow * dt; p.m.scale.x *= k; p.m.scale.z *= k; if (!p.flat) p.m.scale.y *= k; }
    if (p.fade) p.m.material.opacity = Math.max(0, p.life / p.max) * 0.8;
    if (p.shrink) p.m.scale.setScalar(p.shrink * Math.max(0, p.life / p.max));
    if (p.life <= 0 || p.m.position.y < -1) { p.m.removeFromParent(); if (p.pool) puffPool.push(p.m); parts.splice(i, 1); }
  }
}

// ─── screen helpers ─────────────────────────────────────────
const _p = new THREE.Vector3();
function toScreen(x, y, z) {
  _p.set(x, y, z).project(ctx.camera);
  const sx = (_p.x * 0.5 + 0.5) * innerWidth, sy = (-_p.y * 0.5 + 0.5) * innerHeight;
  const behind = _p.z > 1;
  return { x: sx, y: sy, on: !behind && sx > -20 && sx < innerWidth + 20 && sy > -20 && sy < innerHeight + 20, behind };
}
function makeTag(html) { const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = html; $('seaTags').appendChild(el); return el; }
function floatText(x, y, z, html, cls = '') {
  floats.push({ el: makeTag(`<div class="float ${cls}">${html}</div>`), x, y, z, t: 0 });
}
function updateFloats(dt) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt;
    const s = toScreen(f.x, f.y + f.t * 1.4, f.z);
    if (f.w == null) f.w = f.el.offsetWidth || 0;
    const hw = f.w / 2 + 6;
    UI.placeTag(f.el, Math.min(innerWidth - hw, Math.max(hw, s.x)), s.y, s.on);
    f.el.style.opacity = String(Math.max(0, 1 - Math.max(0, f.t - 0.7) / 0.5));
    if (f.t > 1.2) { f.el.remove(); floats.splice(i, 1); }
  }
}
let bannerT = 0;
function banner(text, cls = '') {
  const b = $('seaBanner'); b.className = cls; b.innerHTML = text;
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  b.classList.remove('hidden'); bannerT = 1.7;
}
let hintT = 0;
function hint(text, secs = 5) { const h = $('seaHint'); h.textContent = text; h.classList.remove('hidden'); hintT = secs; }

// ─── shoals ─────────────────────────────────────────────────
function spawnShoal(p, golden = Math.random() < SEA.goldenShoal) {
  const grp = new THREE.Group(); grp.position.set(p.x, 0, p.z); grp.scale.setScalar(0.01); G.root.add(grp);
  const disc = new THREE.Mesh(G.disc, golden ? G.discGold : G.discBlue); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.2; grp.add(disc);
  const n = Math.round(rnd(SEA.shoalFish[0], SEA.shoalFish[1]));
  const dir = Math.random() < 0.5 ? 1 : -1, fish = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(G.fishGeo, golden ? G.goldMat : M.MAT); m.scale.setScalar(golden ? 2.4 : 2.1); grp.add(m);
    fish.push({ m, a: (i / n) * TAU + rnd(-0.25, 0.25), r: rnd(0.5, 1.55), sp: dir * rnd(1.3, 2.0), ph: rnd(0, TAU), hop: rnd(0.5, 6) });
  }
  const s = { grp, disc, fish, golden, n, x: p.x, z: p.z, vx: rnd(-0.6, 0.6), vz: rnd(-0.6, 0.6), t: rnd(0, 5), appear: 0, alive: true, sparkT: rnd(0, 0.5) };
  shoals.push(s);
  return s;
}
function updateShoals(dt, live) {
  for (let i = shoals.length - 1; i >= 0; i--) {
    const s = shoals[i];
    s.t += dt;
    if (!s.alive) { // the shimmer swells and goes after a catch
      s.disc.scale.multiplyScalar(1 + dt * 3);
      s.fade = (s.fade || 0) + dt;
      if (s.fade > 0.3) { s.grp.removeFromParent(); shoals.splice(i, 1); }
      continue;
    }
    if (s.appear < 1) { s.appear = Math.min(1, s.appear + dt * 2.2); const x = s.appear, c1 = 1.70158; s.grp.scale.setScalar(Math.max(0.01, 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2))); }
    if (live) {
      s.x += s.vx * dt; s.z += s.vz * dt;
      if (blocked(s.x, s.z, 2.5) || Math.hypot(s.x, s.z) > SEA.arena - 5) { s.vx = -s.vx; s.vz = -s.vz; s.x += s.vx * dt * 3; s.z += s.vz * dt * 3; }
    }
    s.grp.position.set(s.x, 0, s.z);
    s.disc.scale.setScalar(1 + Math.sin(s.t * 3) * 0.08);
    for (const f of s.fish) {
      f.a += f.sp * dt * 0.6;
      const fx = Math.cos(f.a) * f.r, fz = Math.sin(f.a) * f.r;
      let y = waveY(s.x + fx, s.z + fz, time) - 0.02 + Math.sin(s.t * 4 + f.ph) * 0.06;
      f.hop -= dt;
      let tilt = 0;
      if (f.hop < 0) { const k = -f.hop / 0.55; if (k >= 1) f.hop = rnd(2, 6); else { y += Math.sin(k * Math.PI) * 0.9; tilt = Math.cos(k * Math.PI) * 0.8; } }
      f.m.position.set(fx, y, fz);
      const sg = Math.sign(f.sp), vx = -Math.sin(f.a) * sg, vz = Math.cos(f.a) * sg;
      f.m.rotation.set(0, Math.atan2(-vz, vx), tilt);
    }
    s.sparkT -= dt;
    if (s.sparkT <= 0) { s.sparkT = s.golden ? 0.12 : 0.45; spark(s.x + rnd(-1.6, 1.6), 0.3, s.z + rnd(-1.6, 1.6), s.golden ? 0xffe066 : 0xffffff, 0.4, 2.6, 0.12); }
    if (live && run.phase === 'sail' && Math.hypot(boat.x - s.x, boat.z - s.z) < SEA.catchR) catchShoal(s);
  }
}
function catchShoal(s) {
  s.alive = false;
  combo = run.time - lastCatch <= SEA.comboWindow ? Math.min(SEA.comboMax, combo + 1) : 1;
  lastCatch = run.time; run.bestCombo = Math.max(run.bestCombo, combo);
  const pts = s.n * (s.golden ? SEA.goldenPoints : 1);
  const cash = pts * combo * pointValue;
  run.fish += s.n; run.cash += cash; run.points += pts * combo;
  s.fish.forEach((f, i) => {
    const fx = s.x + f.m.position.x, fy = f.m.position.y, fz = s.z + f.m.position.z;
    G.root.add(f.m); f.m.position.set(fx, fy, fz);
    flyers.push({ m: f.m, x0: fx, y0: fy, z0: fz, t: -i * 0.035, dur: rnd(0.45, 0.6), h: rnd(2.2, 3.4) });
  });
  splash(s.x, s.z, s.golden ? 16 : 10);
  if (s.golden) for (let i = 0; i < 12; i++) spark(s.x, 0.5, s.z, 0xffe066, 4, 6, 0.16);
  sfx.combo(combo); buzz(s.golden ? 40 : 18);
  floatText(boat.x, 2.6, boat.z, `+${s.n} ${UI.icon('fish')}`, s.golden ? 'new' : 'cash');
  if (s.golden) setTimeout(() => active && floatText(boat.x, 3.4, boat.z, t('sea_golden'), 'new'), 180);
  if (combo >= 2) showCombo();
  run.respawn.push(1.4);
}
function updateFlyers(dt) {
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.t += dt;
    if (f.t < 0) continue;
    const p = Math.min(1, f.t / f.dur);
    const tx = boat.x, ty = 1.0, tz = boat.z;
    f.m.position.set(lerp(f.x0, tx, p), lerp(f.y0, ty, p) + Math.sin(p * Math.PI) * f.h, lerp(f.z0, tz, p));
    f.m.rotation.z += dt * 9;
    if (p >= 1) { f.m.removeFromParent(); flyers.splice(i, 1); if (Math.random() < 0.35) sfx.coin(); }
  }
}
let comboKey = '';
function showCombo() {
  const el = $('seaCombo');
  el.innerHTML = `${t('sea_combo', { n: combo })}<div class="cbar"><i></i></div>`;
  el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop');
  el.dataset.lvl = String(combo); comboKey = '';
}
function updateCombo() {
  const el = $('seaCombo');
  if (el.classList.contains('hidden')) return;
  const left = SEA.comboWindow - (run.time - lastCatch);
  if (left <= 0 || combo < 2) { el.classList.add('hidden'); combo = 1; return; }
  const w = (left / SEA.comboWindow * 100).toFixed(0);
  if (w !== comboKey) { comboKey = w; const bar = el.querySelector('.cbar i'); if (bar) bar.style.width = w + '%'; }
}

// ─── treasure chests ────────────────────────────────────────
function spawnChest() {
  const p = freeSpot(14, 26, true, 5); if (!p) return;
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); G.root.add(g);
  const m = M.makeChest(); m.scale.setScalar(1.3); g.add(m);
  const beam = new THREE.Mesh(G.beam, G.beamMat); beam.position.y = 3.5; g.add(beam);
  chests.push({ g, m, x: p.x, z: p.z, t: 0 });
  banner(`${UI.icon('chest')} ${t('sea_treasure_up')}`, 'small');
  sfx.boost();
}
function updateChests(dt, live) {
  for (let i = chests.length - 1; i >= 0; i--) {
    const c = chests[i]; c.t += dt;
    c.g.position.y = waveY(c.x, c.z, time) - 0.2 + Math.sin(c.t * 2) * 0.08;
    c.m.rotation.y += dt * 0.8; c.m.rotation.z = Math.sin(c.t * 1.6) * 0.1;
    if (Math.random() < dt * 4) spark(c.x + rnd(-0.6, 0.6), 1.2, c.z + rnd(-0.6, 0.6), 0xffe066, 0.6, 3, 0.12);
    if (live && run.phase === 'sail' && Math.hypot(boat.x - c.x, boat.z - c.z) < SEA.catchR + 0.3) {
      const cash = SEA.chestPoints * pointValue;
      run.cash += cash; run.chests++; run.points += SEA.chestPoints;
      for (let k = 0; k < 24; k++) spark(c.x, 0.8, c.z, k % 2 ? 0xffe066 : 0xffffff, 5, 7, 0.18);
      splash(c.x, c.z, 8);
      floatText(c.x, 2.4, c.z, `${t('sea_treasure')} +${UI.fmt(cash)}`, 'new');
      sfx.cash(); sfx.build(); buzz(50);
      c.g.removeFromParent(); chests.splice(i, 1);
    }
  }
}

// ─── dolphins and other jumpers ─────────────────────────────
function jump(model, x0, z0, x1, z1, peak, dur, delay = 0) {
  const yaw = new THREE.Group(); yaw.add(model); yaw.visible = false; G.root.add(yaw);
  yaw.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
  jumpers.push({ yaw, model, x0, z0, x1, z1, peak, dur, t: -delay, started: false });
}
function updateJumpers(dt) {
  for (let i = jumpers.length - 1; i >= 0; i--) {
    const j = jumpers[i]; j.t += dt;
    if (j.t < 0) continue;
    if (!j.started) { j.started = true; j.yaw.visible = true; splash(j.x0, j.z0, 6); }
    const p = Math.min(1, j.t / j.dur);
    j.yaw.position.set(lerp(j.x0, j.x1, p), -0.7 + (j.peak + 0.7) * Math.sin(p * Math.PI), lerp(j.z0, j.z1, p));
    j.model.rotation.z = Math.cos(p * Math.PI) * 0.9;
    if (p >= 1) { splash(j.x1, j.z1, 6); j.yaw.removeFromParent(); jumpers.splice(i, 1); }
  }
}
let dolphinT = 6;
function updateDolphins(dt) {
  dolphinT -= dt;
  if (dolphinT > 0 || boat.speed < 4) return;
  dolphinT = rnd(7, 12);
  const fx = Math.cos(boat.h), fz = -Math.sin(boat.h), side = Math.random() < 0.5 ? 1 : -1;
  for (let k = 0; k < 2; k++) {
    const off = side * (3.6 + k * 1.3), ah = 2 + k * 1.2;
    const x0 = boat.x + fx * ah - fz * off, z0 = boat.z + fz * ah + fx * off;
    jump(M.makeLegend('dolphin'), x0, z0, x0 + fx * 6.5, z0 + fz * 6.5, 1.8, 1.15, k * 0.3);
  }
}

// ─── legends ────────────────────────────────────────────────
let baitRun = false;
function weightOf(l) { return l.weight * (baitRun && l.rarity !== 'rare' ? 3 : 1); }
function pickLegend() {
  const s = sea();
  let pool = LEGENDS.filter((l) => !run.met.includes(l.id));
  const fresh = pool.filter((l) => !s.album[l.id]);
  if (fresh.length && (baitRun || Math.random() < 0.75)) pool = fresh;
  // the very first legend is a rare one: a sure, happy first catch
  if (albumCount() === 0) { const r = pool.filter((l) => l.rarity === 'rare'); if (r.length) pool = r; }
  if (!pool.length) pool = LEGENDS;
  let w = Math.random() * pool.reduce((a, l) => a + weightOf(l), 0);
  for (const l of pool) { w -= weightOf(l); if (w <= 0) return l; }
  return pool[0];
}
function spawnLegend() {
  const p = freeSpot(16, 25, true, 4) || freeSpot(12, 36, false, 4); if (!p) return;
  const def = pickLegend(); run.met.push(def.id);
  const sh = M.makeLegend(def.id);
  sh.traverse((o) => { if (o.isMesh) { o.material = G.shadowMat; o.castShadow = false; } });
  sh.scale.set(1.2, 0.03, 1.2); sh.position.set(p.x, 0.22, p.z); G.root.add(sh);
  const ring = new THREE.Mesh(G.ring, G.ringMat); ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.24, p.z); G.root.add(ring);
  const known = !!sea().album[def.id];
  const tag = makeTag(`<div class="legTag r-${def.rarity}"><div class="lt1">${UI.icon('crown')}${known ? t('lg_' + def.id) : '???'}</div><div class="lt2">${t('rar_' + def.rarity)}</div></div>`);
  legend = { def, x: p.x, z: p.z, a: Math.random() * TAU, th: 0, turnT: 0, sh, ring, tag, state: 'swim', t: 0, bubT: 0 };
  legend.th = legend.a;
  banner(`${UI.icon('crown')} ${t('sea_legend_up')}`, 'gold');
  hint(t('sea_follow'), 4);
  sfx.legendUp(); buzz([40, 60, 40]);
}
function removeLegend() {
  if (!legend) return;
  legend.sh.removeFromParent(); legend.ring.removeFromParent(); legend.tag.remove();
  legend = null; $('seaArrow').classList.add('hidden');
}
function updateLegend(dt, live) {
  const L = legend; if (!L) return;
  L.t += dt;
  const d = Math.hypot(boat.x - L.x, boat.z - L.z);
  if (L.state === 'swim' && live) {
    L.turnT -= dt;
    if (L.turnT <= 0) { L.turnT = rnd(1.8, 3.5); L.th = L.a + rnd(-1.3, 1.3); }
    const flee = d < 9 && !run.trial;
    if (flee) L.th = Math.atan2(L.z - boat.z, L.x - boat.x) + Math.sin(L.t * 1.7) * 0.6;
    if (Math.hypot(L.x, L.z) > SEA.arena - 10) L.th = Math.atan2(-L.z, -L.x);
    for (const I of ISLES) if (Math.hypot(L.x - I.x, L.z - I.z) < I.r + 5) L.th = Math.atan2(L.z - I.z, L.x - I.x);
    L.a += clamp(angDiff(L.a, L.th), -1.4 * dt, 1.4 * dt);
    const sp = flee ? SEA.legendFlee : SEA.legendSpeed;
    L.x += Math.cos(L.a) * sp * dt; L.z += Math.sin(L.a) * sp * dt;
    if (d < SEA.legendReach) startReel();
  }
  if (L.state === 'dive') {
    L.dive += dt;
    L.sh.scale.set(1.2 * (1 - L.dive), 0.03, 1.2 * (1 - L.dive));
    if (L.dive >= 0.95) { removeLegend(); return; }
  }
  const wig = L.state === 'reel' ? Math.sin(L.t * 9) * 0.35 : Math.sin(L.t * 2) * 0.1;
  L.sh.position.set(L.x, 0.22, L.z); L.sh.rotation.y = -L.a + wig;
  L.ring.position.set(L.x, 0.24, L.z);
  L.ring.scale.setScalar(1 + Math.sin(L.t * (L.state === 'reel' ? 10 : 4)) * 0.08);
  G.shadowMat.opacity = 0.45 + Math.sin(L.t * 3) * 0.1;
  L.bubT -= dt;
  if (L.bubT <= 0) {
    L.bubT = L.state === 'reel' ? 0.05 : 0.18;
    puff(L.x + rnd(-1.5, 1.5), 0.2, L.z + rnd(-1.5, 1.5), 0.22, 1.2, 0xffffff, 0.7);
    if (L.state === 'reel') spark(L.x + rnd(-1, 1), 0.3, L.z + rnd(-1, 1), 0xffffff, 2, 4, 0.12);
  }
  // name tag over it, and an arrow at the screen edge while it is off screen
  const s = toScreen(L.x, 2.2, L.z);
  UI.placeTag(L.tag, s.x, s.y, s.on && L.state === 'swim');
  const ar = $('seaArrow');
  const s0 = toScreen(L.x, 0.3, L.z);
  const inside = s0.on && s0.x > 30 && s0.x < innerWidth - 30 && s0.y > 30 && s0.y < innerHeight - 30;
  if (L.state === 'swim' && !inside) {
    const cx = innerWidth / 2, cy = innerHeight / 2;
    let dx = s0.x - cx, dy = s0.y - cy; if (s0.behind) { dx = -dx; dy = -dy; }
    const ang = Math.atan2(dy, dx), m = 52;
    const k = Math.min((cx - m) / Math.abs(Math.cos(ang) || 1e-6), (cy - m) / Math.abs(Math.sin(ang) || 1e-6));
    ar.classList.remove('hidden');
    ar.style.transform = `translate(${(cx + Math.cos(ang) * k).toFixed(1)}px,${(cy + Math.sin(ang) * k).toFixed(1)}px)`;
    ar.querySelector('.rot').style.transform = `rotate(${ang}rad)`;
  } else ar.classList.add('hidden');
}

// ─── reel mini-game ─────────────────────────────────────────
function startReel() {
  const L = legend; L.state = 'reel';
  run.phase = 'reel';
  const easy = run.trial || albumCount() === 0;
  const R = RARITY[L.def.rarity];
  reel = { hits: 0, lives: SEA.reelLives, needle: 0, dir: 1, speed: easy ? 0.72 : R.speed, w: easy ? 0.34 : R.zone, c: rnd(0.35, 0.75), lock: 0, flash: '' };
  G.line.visible = true;
  $('reel').classList.remove('hidden'); $('reelCatch').classList.remove('hidden');
  renderReel(true);
  sfx.reelStart(); buzz(60);
  splash(L.x, L.z, 14, true);
  hintT = 0; $('seaHint').classList.add('hidden');
}
function renderReel(full) {
  const el = $('reel'), L = legend; if (!reel || !L) return;
  if (full) {
    const known = !!sea().album[L.def.id];
    el.innerHTML = `<div class="reelTitle r-${L.def.rarity}">${UI.icon('crown')}<span>${known ? t('lg_' + L.def.id) : '???'}</span><em>${t('rar_' + L.def.rarity)}</em></div>
      <div class="reelBar"><div class="zone"><i></i></div><div class="needle"></div></div>
      <div class="reelRow"><div class="reelHooks"></div><div class="reelTap">${t('sea_tap')}</div><div class="reelLives"></div></div>
      <div class="reelHelp">${t('sea_reel')}</div>`;
  }
  const z = el.querySelector('.zone');
  z.style.left = ((reel.c - reel.w / 2) * 100).toFixed(2) + '%'; z.style.width = (reel.w * 100).toFixed(2) + '%';
  el.querySelector('.reelHooks').innerHTML = Array.from({ length: SEA.reelHits }, (_, i) => `<i class="${i < reel.hits ? 'f' : ''}"></i>`).join('');
  el.querySelector('.reelLives').innerHTML = Array.from({ length: SEA.reelLives }, (_, i) => `<i class="${i < reel.lives ? 'f' : ''}">${UI.icon('heart')}</i>`).join('');
}
function updateReel(dt) {
  if (!reel) return;
  const el = $('reel');
  if (reel.lock > 0) { reel.lock -= dt; if (reel.lock <= 0) el.classList.remove('hit', 'miss'); }
  else {
    reel.needle += reel.dir * reel.speed * dt;
    if (reel.needle > 1) { reel.needle = 1; reel.dir = -1; } else if (reel.needle < 0) { reel.needle = 0; reel.dir = 1; }
  }
  el.querySelector('.needle').style.left = (reel.needle * 100).toFixed(2) + '%';
  // the line from the rod tip to the creature
  const L = legend;
  if (L) {
    _v.copy(G.model.userData.rodTip); G.model.localToWorld(_v);
    const a = G.line.geometry.attributes.position;
    a.setXYZ(0, _v.x, _v.y, _v.z); a.setXYZ(1, L.x, 0.25, L.z); a.needsUpdate = true;
  }
}
export function reelTap() {
  if (!reel || reel.lock > 0 || !legend) return;
  const L = legend, el = $('reel');
  const d = Math.abs(reel.needle - reel.c);
  if (d <= reel.w / 2) {
    const perfect = d <= reel.w * 0.18;
    reel.hits++; sfx.reelHit(reel.hits); buzz(perfect ? 60 : 30);
    floatText(L.x, 1.6, L.z, perfect ? t('sea_perfect') : t('sea_hit'), 'new');
    splash(L.x, L.z, 12, true);
    if (perfect) for (let i = 0; i < 10; i++) spark(L.x, 0.6, L.z, 0xffe066, 4, 6, 0.16);
    // reel it in a little
    const dd = Math.hypot(L.x - boat.x, L.z - boat.z), k = Math.max(2.4, dd * 0.75) / dd;
    L.x = boat.x + (L.x - boat.x) * k; L.z = boat.z + (L.z - boat.z) * k;
    if (reel.hits >= SEA.reelHits) { endReel(true); return; }
    reel.w *= 0.86; reel.speed *= 1.12; reel.c = rnd(0.2, 0.8); reel.lock = 0.35;
    el.classList.add('hit');
  } else {
    reel.lives--; sfx.reelMiss(); buzz(90); reel.lock = 0.45;
    floatText(boat.x, 2.8, boat.z, t('sea_miss'), 'miss');
    el.classList.add('miss');
    if (reel.lives <= 0) { endReel(false); return; }
  }
  renderReel(false);
}
function endReel(ok) {
  reel = null;
  $('reel').classList.add('hidden'); $('reelCatch').classList.add('hidden');
  G.line.visible = false;
  if (ok) { startLeap(); return; }
  // it got away
  const L = legend; L.state = 'dive'; L.dive = 0;
  splash(L.x, L.z, 12, true);
  banner(t('sea_escaped'), 'small');
  run.phase = 'sail';
  delayNextLegend();
}
// at most two legends per voyage; the second one waits a little after the first
function delayNextLegend() { if (run.legendQ.length && run.legendQ[0] < run.time + 8) run.legendQ[0] = run.time + 8; }

// ─── the big leap and the album card ────────────────────────
function startLeap() {
  const L = legend, def = L.def;
  run.phase = 'leap';
  const x0 = L.x, z0 = L.z;
  removeLegend();
  const m = M.makeLegend(def.id);
  const yaw = new THREE.Group(); yaw.add(m); G.root.add(yaw);
  const dx = boat.x - x0, dz = boat.z - z0, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  yaw.rotation.y = Math.atan2(-uz, ux);
  leap = { def, yaw, m, x0, z0, x1: boat.x + ux * 5, z1: boat.z + uz * 5, p: 0, dur: 2.6, peak: def.id === 'whaleshark' ? 5.4 : 4.8, frozen: false, shown: false, sparkT: 0 };
  splash(x0, z0, 24, true);
  for (let i = 0; i < 8; i++) puff(x0 + rnd(-1.2, 1.2), 0.3, z0 + rnd(-1.2, 1.2), 0.6, 2.2, 0xffffff, 0.9);
  sfx.splash(); sfx.whoosh(); buzz(120);
}
function updateLeap(dt) {
  const k = leap;
  if (!k.frozen) {
    const slow = 0.22 + 0.78 * Math.min(1, Math.abs(k.p - 0.5) * 3); // slow motion around the top of the arc
    k.p = Math.min(1, k.p + dt / k.dur * slow);
  }
  const p = k.p, H = k.peak + 1;
  k.yaw.position.set(lerp(k.x0, k.x1, p), -1 + H * Math.sin(p * Math.PI), lerp(k.z0, k.z1, p));
  const dh = Math.hypot(k.x1 - k.x0, k.z1 - k.z0);
  k.m.rotation.z = Math.atan2(H * Math.PI * Math.cos(p * Math.PI), dh) * 0.75;
  k.m.rotation.x = Math.sin(time * 3) * 0.2;
  if (k.frozen) k.m.rotation.y += dt * 0.7;
  k.sparkT -= dt;
  if (k.sparkT <= 0) { k.sparkT = k.frozen ? 0.08 : 0.04; const q = k.yaw.position; spark(q.x + rnd(-1, 1), q.y + rnd(-0.6, 0.6), q.z + rnd(-1, 1), Math.random() < 0.7 ? 0xffe066 : 0xffffff, 1.5, 1.5, 0.16); }
  if (!k.shown && p >= 0.5) { k.shown = true; k.frozen = true; showLegendCard(k.def); }
  if (p >= 1) {
    splash(k.x1, k.z1, 24, true);
    sfx.splash();
    k.yaw.removeFromParent(); leap = null;
    run.phase = 'sail';
    delayNextLegend();
  }
}
function showLegendCard(def) {
  const s = sea();
  const isNew = !s.album[def.id];
  s.album[def.id] = (s.album[def.id] || 0) + 1;
  run.legends.push(def.id);
  const cash = (isNew ? SEA.legendPoints : SEA.legendDupPoints) * pointValue;
  run.cash += cash; run.points += isNew ? SEA.legendPoints : SEA.legendDupPoints;
  const n = albumCount(), complete = isNew && n === LEGENDS.length;
  Mon.saveMeta(); ctx.save();
  if (ctx.onLegend) ctx.onLegend();
  const el = $('legendCard');
  el.innerHTML = `<div class="rays"></div><div class="lcInner r-${def.rarity}">
    <div class="lcHead">${isNew ? t('sea_new_legend') : t('sea_again')}</div>
    <div class="lcRar">${t('rar_' + def.rarity)}</div>
    <div class="lcArt">${LEGEND_ART[def.id]}</div>
    <div class="lcName">${t('lg_' + def.id)}</div>
    <div class="lcDesc">${t('lg_' + def.id + '_d')}</div>
    ${isNew ? `<div class="lcBonus">${UI.icon('upgrade2')}${t('sea_forever', { p: pct(def.bonus) })}</div>` : ''}
    ${complete ? `<div class="lcBonus done">${UI.icon('crown')}${t('sea_album_done', { p: pct(SEA.albumBonus) })}</div>` : ''}
    <div class="lcCash">${UI.icon('cash')}+${UI.fmt(cash)}</div>
    <div class="lcAlbum">${t('sea_album', { a: n, n: LEGENDS.length })}<div class="bar"><i style="width:${(n / LEGENDS.length * 100).toFixed(0)}%"></i></div></div>
    <button class="lcBtn">${t('ok')}</button></div>`;
  el.classList.remove('hidden'); cardOpen = true;
  el.querySelector('.lcBtn').onclick = closeLegendCard;
  sfx.legend(); buzz([60, 40, 120]);
  $('seaLeg').textContent = run.legends.length;
}
function closeLegendCard() {
  if (!cardOpen) return;
  sfx.tap();
  $('legendCard').classList.add('hidden'); cardOpen = false;
  if (leap) leap.frozen = false;
}

// ─── boat ───────────────────────────────────────────────────
function updateBoat(dt, live) {
  const v = live && (run.phase === 'sail') ? (dbg.input || ctx.inputVec()) : { x: 0, z: 0, m: 0 };
  let target = 0;
  if (v.m > 0.05) {
    const th = Math.atan2(-v.z, v.x);
    const turn = clamp(angDiff(boat.h, th), -SEA.turn * dt, SEA.turn * dt);
    boat.h += turn; boat.turn = lerp(boat.turn, turn / Math.max(dt, 1e-4), Math.min(1, dt * 6));
    target = SEA.speed * v.m;
  } else boat.turn = lerp(boat.turn, 0, Math.min(1, dt * 4));
  boat.speed += (target - boat.speed) * Math.min(1, dt * (target > boat.speed ? SEA.accel : 1.1));
  const fx = Math.cos(boat.h), fz = -Math.sin(boat.h);
  boat.x += fx * boat.speed * dt; boat.z += fz * boat.speed * dt;
  // islands and rocks push the boat back
  boat.bumpT -= dt;
  const hit = (cx, cz, r) => {
    const dx = boat.x - cx, dz = boat.z - cz, d = Math.hypot(dx, dz);
    if (d >= r || d < 1e-4) return;
    boat.x = cx + dx / d * r; boat.z = cz + dz / d * r;
    if (boat.bumpT <= 0 && boat.speed > 3) { boat.bumpT = 0.6; sfx.bump(); buzz(30); splash(boat.x - dx / d * 1.2, boat.z - dz / d * 1.2, 6); }
    boat.speed *= 0.6;
  };
  for (const I of ISLES) hit(I.x, I.z, I.r + 1.3);
  for (const [rx, rz, rr] of ROCKS) hit(rx, rz, rr + 1.1);
  const r = Math.hypot(boat.x, boat.z);
  if (r > SEA.arena) {
    boat.x *= SEA.arena / r; boat.z *= SEA.arena / r; boat.speed *= 0.7;
    if (run.edgeT <= 0) { run.edgeT = 4; UI.toast(t('sea_edge')); }
  }
  run.edgeT -= dt;
  G.yaw.position.set(boat.x, waveY(boat.x, boat.z, time) - 0.24, boat.z);
  G.yaw.rotation.y = boat.h;
  G.model.rotation.x = clamp(-boat.turn * 0.12, -0.25, 0.25) + Math.sin(time * 1.7) * 0.04;
  G.model.rotation.z = Math.sin(time * 1.3) * 0.03 + (boat.speed > 6 ? 0.04 : 0);
  if (G.captain) M.animateCharacter(G.captain, 0, dt);
  // foam wake
  run.wakeT -= dt;
  if (boat.speed > 2 && run.wakeT <= 0) {
    run.wakeT = 0.07;
    const sx = boat.x - fx * 1.9, sz = boat.z - fz * 1.9;
    puff(sx + rnd(-0.3, 0.3), 0.12, sz + rnd(-0.3, 0.3), 0.55, 0, 0xffffff, 1.3, true);
    if (Math.random() < 0.5) puff(boat.x + fx * 2.3, 0.15, boat.z + fz * 2.3, 0.35, 0.2, 0xffffff, 0.5, true);
  }
}

// ─── camera ─────────────────────────────────────────────────
const camT = new THREE.Vector3(), camDir = new THREE.Vector3(0, 0.76, 0.65).normalize();
let zoom = 1;
function updateCam(dt, snap = false) {
  const portrait = ctx.camera.aspect < 0.9;
  let tx = boat.x + Math.cos(boat.h) * boat.speed * 0.3, tz = boat.z - Math.sin(boat.h) * boat.speed * 0.3 - (portrait ? 1.0 : 0);
  let zt = 1;
  if (reel && legend) { tx = (boat.x + legend.x) / 2; tz = (boat.z + legend.z) / 2; zt = 0.78; }
  if (leap) {
    const q = leap.yaw.position; tx = (q.x + boat.x) / 2; tz = (q.z + boat.z) / 2; zt = 0.8;
    if (leap.frozen) { tx = q.x; tz = q.z + (portrait ? 3.2 : 1.6); zt = 0.62; if (!portrait) tx += 4; }
  }
  if (snap) camT.set(tx, 0, tz); else camT.lerp(_w.set(tx, 0, tz), Math.min(1, dt * 4));
  zoom += (zt - zoom) * Math.min(1, dt * 3);
  const cam = ctx.camera;
  const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect;
  const dist = clamp(7.6 / tanH, 17, portrait ? 34 : 28) * zoom;
  cam.position.copy(camT).addScaledVector(camDir, dist);
  cam.lookAt(camT);
  ctx.sun.position.set(camT.x - 8, 18, camT.z + 10); ctx.sun.target.position.copy(camT);
}

// ─── ambient ────────────────────────────────────────────────
function updateWater() {
  const pos = G.water.geometry.attributes.position, b = G.base;
  for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 1] = waveY(b[i * 3], b[i * 3 + 2], time);
  pos.needsUpdate = true;
  G.foamMat.opacity = 0.38 + Math.sin(time * 1.6) * 0.14;
  const fs = 1 + Math.sin(time * 1.6) * 0.03;
  for (const f of G.foams) f.scale.set(fs, fs, 1);
  for (const g of G.gulls) {
    const a = time * g.sp + g.ph;
    g.group.position.set(boat.x + Math.cos(a) * g.r, g.y + Math.sin(a * 2) * 0.3, boat.z + Math.sin(a) * g.r);
    g.group.rotation.y = -a;
    const f = Math.sin(time * 10 + g.ph) * 0.5; g.pL.rotation.x = f; g.pR.rotation.x = -f;
  }
}

// ─── HUD ────────────────────────────────────────────────────
let hudKey = '', lastTick = -1;
function updateHud() {
  const left = Math.max(0, run.left), sec = Math.ceil(left);
  const key = sec + '|' + run.fish + '|' + Math.round(run.cash);
  if (key !== hudKey) {
    hudKey = key;
    $('seaTimeB').textContent = sec;
    $('seaTimeI').style.width = (left / SEA.voyageTime * 100).toFixed(1) + '%';
    $('seaTime').classList.toggle('low', left <= 10 && run.phase !== 'end');
    $('seaFish').textContent = run.fish;
    $('seaCashB').textContent = UI.fmt(run.cash);
  }
  if (left <= 10 && left > 0 && sec !== lastTick && run.phase === 'sail') { lastTick = sec; sfx.tick(); }
}

// ─── main loop ──────────────────────────────────────────────
export function update(dt) {
  if (!active) return;
  time += dt; Mon.meta.play += dt;
  const live = !UI.modalOpen() && !cardOpen && !sumOpen && !Mon.adBusy();
  if (live) {
    run.time += dt;
    if (run.phase === 'sail') run.left -= dt;
    // respawn caught shoals, surface legends and chests on schedule
    for (let i = run.respawn.length - 1; i >= 0; i--) { run.respawn[i] -= dt; if (run.respawn[i] <= 0) { run.respawn.splice(i, 1); const p = freeSpot(14, 40, Math.random() < 0.7); if (p) spawnShoal(p); else run.respawn.push(1); } }
    if (run.phase === 'sail' && !legend && run.legendQ.length && run.time >= run.legendQ[0] && run.left > 14) { run.legendQ.shift(); spawnLegend(); }
    if (run.chestQ.length && run.time >= run.chestQ[0] && run.phase === 'sail') { run.chestQ.shift(); spawnChest(); }
    if (run.phase === 'sail' && run.left <= 0) endVoyage();
    updateDolphins(dt);
  }
  updateBoat(dt, live);
  updateShoals(dt, live);
  updateChests(dt, live);
  updateLegend(dt, live);
  if (live && reel) updateReel(dt);
  if (leap) updateLeap(dt);
  updateFlyers(dt);
  updateJumpers(dt);
  updateParts(dt);
  updateWater();
  updateCam(dt);
  updateFloats(dt);
  updateCombo();
  updateHud();
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('seaBanner').classList.add('hidden'); }
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) $('seaHint').classList.add('hidden'); }
  if (run.phase === 'end') { run.endT -= dt; if (run.endT <= 0 && !sumOpen) showSummary(); }
}

// ─── start, end, return ─────────────────────────────────────
export function startVoyage() {
  if (active || starting) return false;
  const s = sea();
  let trial = false;
  if (!s.own) { if (s.trial) { openIntro(); return false; } trial = true; s.trial = true; }
  else { const f = fuel(); if (f.n <= 0 && !(f.bonus > 0)) { openIntro(); return false; } useFuel(); }
  baitRun = !trial && s.bait > 0; if (baitRun) s.bait--;
  Mon.saveMeta(); ctx.save();
  closeIntro(); UI.closePanel();
  initAudio(); sfx.horn(); buzz(40);
  starting = true;
  UI.fadeTransition(() => { starting = false; enterSea(trial); });
  return true;
}
function clearSea() {
  for (const s of shoals) s.grp.removeFromParent();
  for (const c of chests) c.g.removeFromParent();
  for (const f of flyers) f.m.removeFromParent();
  for (const j of jumpers) j.yaw.removeFromParent();
  for (const p of parts) { p.m.removeFromParent(); if (p.pool) puffPool.push(p.m); }
  for (const f of floats) f.el.remove();
  shoals = []; chests = []; flyers = []; jumpers = []; parts = []; floats = [];
  removeLegend();
  if (leap) { leap.yaw.removeFromParent(); leap = null; }
  reel = null;
}
function enterSea(trial) {
  if (!G) build();
  clearSea();
  time = 0; combo = 1; lastCatch = -99; dolphinT = 6; hudKey = ''; lastTick = -1;
  pointValue = ctx.pointValue();
  run = {
    trial, time: 0, left: SEA.voyageTime, phase: 'sail', fish: 0, cash: 0, points: 0, chests: 0, legends: [], met: [], bestCombo: 1,
    legendQ: [...(trial ? SEA.trialLegendAt : SEA.legendAt)], chestQ: [...SEA.chestAt], respawn: [], edgeT: 0, wakeT: 0, endT: 0,
  };
  Object.assign(boat, { x: START.x, z: START.z, h: Math.PI / 2, speed: 0, turn: 0, bumpT: 0 });
  setCaptain();
  for (let i = 0; i < SEA.shoals; i++) {
    const p = i < 3 ? freeSpot(9, 18, true) : freeSpot(12, 60);
    if (p) spawnShoal(p, i === 1 ? true : undefined);
  }
  // hide the shop world (and any stray effects) while at sea
  prev.hidden = ctx.scene.children.filter((o) => o.visible && o !== G.root && !o.isLight && o !== ctx.sun.target);
  prev.hidden.forEach((o) => { o.visible = false; });
  G.root.visible = true;
  prev.bg = ctx.scene.background; prev.fog = ctx.scene.fog;
  prev.hc = ctx.hemi.color.getHex(); prev.hg = ctx.hemi.groundColor.getHex(); prev.sc = ctx.sun.color.getHex();
  ctx.scene.background = new THREE.Color(0x86d6ee); ctx.scene.fog = new THREE.Fog(0x86d6ee, 40, 100);
  ctx.hemi.color.set(0xffffff); ctx.hemi.groundColor.set(0x2f7fb0); ctx.sun.color.set(0xffe2b8);
  document.body.classList.add('atSea'); $('seaHud').classList.remove('hidden');
  $('seaSum').classList.add('hidden'); $('legendCard').classList.add('hidden'); $('reel').classList.add('hidden'); $('reelCatch').classList.add('hidden');
  $('seaCombo').classList.add('hidden'); $('seaArrow').classList.add('hidden');
  $('seaLeg').textContent = '0';
  $('seaTrial').classList.toggle('hidden', !trial); $('seaTrial').textContent = t('sea_trial_chip');
  cardOpen = false; sumOpen = false;
  active = true;
  updateWater(); updateBoat(0, false); updateCam(0, true); updateHud();
  banner(t('sea_open'), 'big');
  hint(t('sea_hint'), 6);
}
function endVoyage() {
  run.phase = 'end'; run.endT = 1.6; run.left = 0;
  $('seaCombo').classList.add('hidden');
  banner(t('sea_time_up'), 'big');
  sfx.horn(); buzz(80);
  if (legend && legend.state === 'swim') { legend.state = 'dive'; legend.dive = 0; }
}
function showSummary() {
  const s = sea();
  s.voyages = (s.voyages || 0) + 1; s.best = Math.max(s.best || 0, run.fish);
  Mon.saveMeta(); ctx.save();
  sumOpen = true;
  renderSummary();
  $('seaSum').classList.remove('hidden');
  sfx.build();
}
function renderSummary() {
  const cash = Math.round(run.cash), s = sea();
  const legs = run.legends.map((id) => `<span class="sumLeg">${LEGEND_ART[id]}</span>`).join('');
  $('seaSum').innerHTML = `<div class="sumCard"><div class="sumL">
    <div class="sumHead">${t('sea_end')}</div>
    <div class="sumArt">${BOAT_ART}</div>
    <div class="sumRows">
      <div>${UI.icon('fish')}<b>${run.fish}</b>${t('sea_fish')}</div>
      <div>${UI.icon('crown')}<b>${run.legends.length}</b>${t('sea_legends')}</div>
      <div>${UI.icon('star')}<b>×${run.bestCombo}</b>${t('sea_best_combo')}</div>
    </div>
    ${legs ? `<div class="sumLegs">${legs}</div>` : ''}
    <div class="sumTotal">${UI.icon('cash')}${UI.fmt(cash)}</div></div>
    <div class="sumR"><div class="sumBtns">
      ${cash > 0 ? `<button class="gold" data-sum="x2">${UI.icon('ad')}${t('sea_collect2')} · ${UI.fmt(cash * 2)}</button>` : ''}
      ${run.refund ? `<div class="sumRefund">${t('sea_refund')}</div>` : ''}
      <button class="green" data-sum="collect">${t('collect')}</button>
    </div>
    ${s.own ? '' : `<div class="sumPitch"><div class="spHead">${UI.icon('crown')}${t('sea_pitch_t')}</div><div class="spTxt">${t('sea_pitch', { m: Math.round(SEA.fuelEvery / 60) })}</div><button data-sum="buy">${t('sea_unlock', { p: Mon.priceOf('deepsea') })}</button></div>`}
  </div></div>`;
  $('seaSum').querySelectorAll('[data-sum]').forEach((b) => { b.onclick = () => onSummary(b.dataset.sum); });
}
function onSummary(act) {
  if (act === 'collect') { sfx.tap(); exitSea(); }
  else if (act === 'x2') {
    const cash = Math.round(run.cash);
    ctx.watchAd('sea_x2', `${t('sea_collect2')} · $${UI.fmt(cash * 2)}`, () => { run.cash = cash * 2; }).then((ok) => { if (ok) exitSea(); });
  } else if (act === 'buy') ctx.buy('deepsea');
}
let exiting = false;
function exitSea() {
  if (exiting) return;
  exiting = true;
  const cash = Math.round(run.cash), info = { fish: run.fish, legends: run.legends.slice(), trial: run.trial };
  UI.fadeTransition(() => {
    exiting = false;
    $('seaSum').classList.add('hidden'); sumOpen = false;
    clearSea();
    G.root.visible = false;
    prev.hidden.forEach((o) => { o.visible = true; });
    ctx.scene.background = prev.bg; ctx.scene.fog = prev.fog;
    ctx.hemi.color.setHex(prev.hc); ctx.hemi.groundColor.setHex(prev.hg); ctx.sun.color.setHex(prev.sc);
    document.body.classList.remove('atSea'); $('seaHud').classList.add('hidden');
    $('seaBanner').classList.add('hidden'); $('seaHint').classList.add('hidden');
    active = false;
    ctx.onReturn(cash, info);
  });
}
function askReturn() {
  if (!active || run.phase === 'end' || sumOpen || cardOpen || UI.modalOpen()) return;
  sfx.tap();
  UI.modal({
    title: t('sea_return_q'),
    body: `<div class="gift">${UI.icon('anchor')}</div>${t('sea_return_b')}`,
    buttons: [
      { label: t('sea_stay'), cls: 'primary' },
      { label: t('sea_return'), onClick: () => {
        if (!active || run.phase === 'end') return;
        // changed their mind right away: give the fuel back
        if (!run.trial && run.time < 10 && run.fish === 0 && !run.legends.length) { addFuel(); Mon.saveMeta(); run.refund = true; }
        if (reel) endReel(false); endVoyage(); run.endT = 0.2;
      } },
    ],
  });
}

// ─── purchase hooks ─────────────────────────────────────────
// the store confirmed the purchase (or restored it)
export function onUnlocked(restore) {
  const s = sea();
  s.own = true;
  if (!restore) { s.fuel = SEA.fuelMax; s.fuelT = Date.now(); }
  Mon.saveMeta();
  if (sumOpen) renderSummary();
  if (!$('seaIntro').classList.contains('hidden')) renderIntro();
  if (!restore) setTimeout(() => UI.toast(t('sea_unlocked')), 400);
}

// ─── the sales page / mode menu ─────────────────────────────
let introView = 'main', introTimer = 0, introKey = '';
export function openIntro(view = 'main') {
  if (active || starting) return;
  initAudio();
  introView = view; introKey = '';
  $('seaIntro').classList.remove('hidden');
  renderIntro();
  clearInterval(introTimer);
  introTimer = setInterval(() => { if ($('seaIntro').classList.contains('hidden')) clearInterval(introTimer); else renderIntro(); }, 1000);
  if (!sea().seen) { sea().seen = true; Mon.saveMeta(); }
  sfx.tap();
}
export function closeIntro() { $('seaIntro').classList.add('hidden'); clearInterval(introTimer); }
export const introOpen = () => !$('seaIntro').classList.contains('hidden');
function legendRow() {
  const s = sea();
  return LEGENDS.map((l) => `<div class="siLeg r-${l.rarity} ${s.album[l.id] ? 'k' : ''}">${LEGEND_ART[l.id]}${s.album[l.id] ? '' : '<b>?</b>'}</div>`).join('');
}
function renderIntro() {
  const s = sea(), n = albumCount(), N = LEGENDS.length, bonus = incomeBonus();
  const f = s.own ? fuel() : null;
  const state = s.own ? 'own' : s.trial ? 'locked' : 'trial';
  // the countdown changes every second: patch it in place instead of re-rendering
  const key = introView + '|' + state + '|' + n + '|' + (f ? f.n + ':' + f.bonus + ':' + (s.bait || 0) : '') + '|' + Mon.priceOf('deepsea') + '|' + !!Mon.adBusy();
  if (key === introKey) { const c = $('siNext'); if (c && f) c.textContent = t('sea_fuel_next', { t: UI.clock(f.next) }); return; }
  introKey = key;
  let html = `<div class="siCard ${introView === 'album' ? 'album' : 'main'}"><button class="siClose" data-si="close" aria-label="Close">✕</button>`;
  if (introView === 'album') {
    html += `<div class="siTitle small">${t('sea_album_t')}</div>
      <div class="alProg"><div class="bar"><i style="width:${(n / N * 100).toFixed(0)}%"></i></div><span>${n}/${N}</span></div>
      <div class="alBonus">${t('sea_bonus_now', { p: pct(bonus) })}<br><small>${t('sea_album_full', { p: pct(SEA.albumBonus) })}</small></div>
      <div class="alGrid">${LEGENDS.map((l) => { const c = s.album[l.id] || 0; return `<div class="alCard r-${l.rarity} ${c ? 'k' : ''}">${c > 1 ? `<div class="alCnt">×${c}</div>` : ''}<div class="alArt">${LEGEND_ART[l.id]}</div><div class="alName">${c ? t('lg_' + l.id) : '???'}</div><div class="alRar">${t('rar_' + l.rarity)}</div><div class="alBon">+${pct(l.bonus)}% ${t('sea_income')}</div></div>`; }).join('')}</div>
      <div class="siBtns"><button class="siBtn ghost" data-si="main">${t('sea_back')}</button></div>`;
  } else {
    html += `<div class="siL"><div class="siRibbon">${s.own ? `${UI.icon('crown')} ${t('sea_yours')}` : `✦ ${t('sea_new_mode')} ✦`}</div>
      <div class="siTitle">${t('sea_title')}</div>
      <div class="siSub">${s.own ? t('sea_owned_sub') : t('sea_sub')}</div>
      <div class="siHero"><div class="siSun"></div><div class="siIsle"></div><div class="siWave w1"></div><div class="siFish">${LEGEND_ART.goldtuna}</div><div class="siBoat">${BOAT_ART}</div><div class="siWave w2"></div><i class="sp s1"></i><i class="sp s2"></i><i class="sp s3"></i></div></div>
      <div class="siR"><div class="siFeats">
        <div>${UI.icon('fish')}<span>${t('sea_f1')}</span></div>
        <div>${UI.icon('crown')}<span>${t('sea_f2', { n: N })}</span></div>
        <div>${UI.icon('upgrade2')}<span>${t('sea_f3', { p: pct(maxBonus()) })}</span></div>
      </div>
      <div class="siLegends" data-si="album">${legendRow()}</div>
      <div class="siAlbumLine">${t('sea_album', { a: n, n: N })}${bonus > 0 ? ` · <b>${t('sea_bonus_now', { p: pct(bonus) })}</b>` : ''}</div>
      <div class="siBtns">`;
    if (state === 'trial') {
      html += `<button class="siBtn green big" data-si="go">${t('sea_try')}</button><div class="siNote">${t('sea_try_note')}</div>
        <button class="siBtn gold" data-si="buy">${t('sea_buy', { p: Mon.priceOf('deepsea') })}</button>`;
    } else if (state === 'locked') {
      html += `<div class="siNote">${t('sea_waiting', { a: n, n: N })}</div>
        <button class="siBtn gold big" data-si="buy">${t('sea_unlock', { p: Mon.priceOf('deepsea') })}</button>`;
    } else {
      const pips = Array.from({ length: SEA.fuelMax }, (_, i) => `<i class="${i < f.n ? 'f' : ''}"></i>`).join('');
      const xb = f.bonus > 0 ? `<span class="xFuel">+${f.bonus}</span>` : '';
      if (f.n > 0 || f.bonus > 0) html += `<button class="siBtn green big" data-si="go">${t('sea_go')}<span class="pips">${pips}</span>${xb}</button>`;
      else html += `<button class="siBtn off" disabled>${t('sea_go')}<span class="pips">${pips}</span></button>`;
      html += f.n < SEA.fuelMax ? `<div class="siNote" id="siNext">${t('sea_fuel_next', { t: UI.clock(f.next) })}</div>` : `<div class="siNote">${t('sea_fuel', { a: f.n, n: SEA.fuelMax })}</div>`;
      if (f.n < SEA.fuelMax) html += `<button class="siBtn gold" data-si="refuel">${UI.icon('ad')}${t('sea_refuel')}</button>`;
      if (s.bait > 0) html += `<div class="siNote bait">${UI.icon('bait')} ${t('sea_bait_on', { n: s.bait })}</div>`;
      html += `<div class="siShop"><button class="siBtn pink" data-si="bfuel">${UI.icon('fuel')}${t('p_sea_fuel')}<s>${Mon.priceOf('sea_fuel')}</s></button><button class="siBtn pink" data-si="bbait">${UI.icon('bait')}${t('p_sea_bait')}<s>${Mon.priceOf('sea_bait')}</s></button></div>`;
    }
    html += `<button class="siBtn ghost" data-si="album">${UI.icon('crown')}${t('sea_album_btn')} ${n}/${N}</button></div></div>`;
  }
  html += '</div>';
  $('seaIntro').innerHTML = html;
}
function onIntro(act) {
  if (act === 'close') { sfx.tap(); closeIntro(); }
  else if (act === 'go') startVoyage();
  else if (act === 'buy') ctx.buy('deepsea');
  else if (act === 'bfuel' || act === 'bbait') { const k = act === 'bfuel' ? 'sea_fuel' : 'sea_bait'; Promise.resolve(ctx.buy(k)).then(() => { introKey = ''; if (introOpen()) renderIntro(); }); }
  else if (act === 'album' || act === 'main') { sfx.tap(); introView = act; introKey = ''; renderIntro(); $('seaIntro').querySelector('.siCard').scrollTop = 0; }
  else if (act === 'refuel') ctx.watchAd('sea_fuel', t('sea_refuel'), () => { addFuel(); Mon.saveMeta(); introKey = ''; renderIntro(); sfx.boost(); });
}

// the card at the top of the shop's Offers tab
export function shopCardHtml() {
  const s = sea(), n = albumCount();
  const sub = s.own ? t('sea_shop_owned', { a: n, n: LEGENDS.length, p: pct(incomeBonus()) }) : t('sea_card_sub', { n: LEGENDS.length });
  const btn = s.own ? `<button class="buyBtn gold" data-sea="open">${t('sea_card_go')}</button>`
    : !s.trial ? `<button class="buyBtn" data-sea="open">${t('sea_card_try')}</button>`
    : `<button class="buyBtn price" data-sea="buy">${Mon.priceOf('deepsea')}</button>`;
  return `<div class="seaShopCard" data-sea="open">${s.own ? '' : `<div class="ribbon">${t('sea_new_mode')}</div>`}
    <div class="sscArt">${BOAT_ART}<span class="sscFish">${LEGEND_ART.goldtuna}</span></div>
    <div class="sscTxt"><div class="sscName">${t('sea_title')}</div><div class="sscSub">${sub}</div></div>${btn}</div>`;
}

// ─── DOM ────────────────────────────────────────────────────
function buildDom() {
  const hud = document.createElement('div'); hud.id = 'seaHud'; hud.className = 'hidden';
  hud.innerHTML = `<div id="seaTags"></div>
    <div id="seaBar"><button id="seaExit" aria-label="Port">${UI.icon('anchor')}</button>
      <div id="seaTime" class="pill">${UI.icon('clock')}<div class="bar"><i id="seaTimeI"></i></div><b id="seaTimeB">75</b></div>
      <div id="seaCash" class="pill">${UI.icon('cash')}<b id="seaCashB">0</b></div></div>
    <div id="seaStats"><div class="pill">${UI.icon('fish')}<b id="seaFish">0</b></div><div class="pill gold">${UI.icon('crown')}<b id="seaLeg">0</b></div><div id="seaTrial" class="hidden">${t('sea_trial_chip')}</div></div>
    <div id="seaCombo" class="hidden"></div>
    <div id="seaBanner" class="hidden"></div>
    <div id="seaHint" class="hidden"></div>
    <div id="seaArrow" class="hidden"><div class="rot">${UI.icon('pointer')}</div><div class="crown">${UI.icon('crown')}</div></div>
    <div id="reelCatch" class="hidden"></div>
    <div id="reel" class="hidden"></div>
    <div id="legendCard" class="hidden"></div>
    <div id="seaSum" class="hidden"></div>`;
  document.body.appendChild(hud);
  const intro = document.createElement('div'); intro.id = 'seaIntro'; intro.className = 'hidden';
  document.body.appendChild(intro);
  intro.addEventListener('click', (e) => {
    if (e.target === intro) { closeIntro(); return; }
    const b = e.target.closest('[data-si]'); if (b && !b.disabled) onIntro(b.dataset.si);
  });
  $('seaExit').onclick = askReturn;
  $('reelCatch').addEventListener('pointerdown', (e) => { e.preventDefault(); reelTap(); });
  addEventListener('keydown', (e) => {
    if (!active) return;
    if ((e.key === ' ' || e.key === 'Enter') && reel) { e.preventDefault(); reelTap(); }
    else if ((e.key === ' ' || e.key === 'Enter') && cardOpen) { e.preventDefault(); closeLegendCard(); }
  });
}
// labels that live in the HUD skeleton
export function relabel() { const c = $('seaTrial'); if (c) c.textContent = t('sea_trial_chip'); introKey = ''; if (introOpen()) renderIntro(); }

// for automated tests
export const dbg = {
  input: null, // tests steer the boat with this
  get run() { return run; }, get boat() { return boat; }, get shoals() { return shoals; }, get legend() { return legend; },
  get reel() { return reel; }, get leap() { return leap; }, get chests() { return chests; }, get cardOpen() { return cardOpen; }, get sumOpen() { return sumOpen; },
  spawnLegend: () => spawnLegend(), closeLegendCard, onSummary, askReturn, fuel, ISLES, ROCKS,
};
