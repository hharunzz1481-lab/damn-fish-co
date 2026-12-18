// Damn Fish Co: Idle Fish Shop — core game.
import * as THREE from 'three';
import { ECON, BRANCHES, UNLOCKS, UPGRADES, upgradeCost, MONEY, OUTFITS, THEMES, SEA, PREMIUM, PRODUCTS } from './config.js';
import { t, lines, setLang, getLang } from './i18n.js';
import { initAudio, setSound, sfx, buzz } from './audio.js';
import * as M from './models.js';
import * as UI from './ui.js';
import * as Mon from './monetize.js';
import * as Sea from './sea.js';
import * as Prem from './premium.js';

const { P } = M;
const BOX = M.G.BOX, CYL = M.G.CYL;

// ─── renderer / scene ───────────────────────────────────────
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 220);
const hemi = new THREE.HemisphereLight(0xffffff, 0xd9bd8f, 2.1);
const sun = new THREE.DirectionalLight(0xfff3df, 2.3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(hemi, sun, sun.target);

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 0.85 ? 46 : 38;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ─── layout (world units, x = east, z = south / toward camera) ─
const L = {
  // counters sit side by side on the back wall; the kitchen corner (grill + traps)
  // is right outside the east end, next to the pier, so every trip stays short
  counters: { raw: [1.2, -6.6], trap: [-1.6, -6.6], cooked: [-4.4, -6.6] },
  register: [-1.6, -1.2],
  spots: [[10, -1], [10, 1], [13, -1], [13, 1], [16, -1], [16, 1]],
  traps: [[7.4, -4.5], [7.4, -6.7], [7.4, -8.9]],
  cooker: [4.0, -6.5],
  trash: [4.6, 2.9],
  billboards: [[-21.5, -7], [-21.5, 4]],
  branchMarker: [-1, 5.5],
  door: [-9.2, -2.1], outside: [-12, -2.1], road: [-16, -2.1],
  spawn: [-16, 4], exit: [-16, -16],
  helperHome: [2.6, -3.2],
};
const SEA_DOCK = { boat: [26.65, -1.5], stand: [24.4, -1.5] };
// one branch move at a time: the marker can ask again while the screen fades,
// and a second move would run past the last branch
let branchMoving = false;
const WALK = [
  { x0: -30, x1: 8.5, z0: -12.5, z1: 14 },
  { x0: 7.6, x1: 25.1, z0: -2.85, z1: -0.15 },
];
const R = 0.33;

// ─── state ──────────────────────────────────────────────────
const SAVE_KEY = 'dfc_save_v1';
function freshState(branch = 0, legacy = 0, keep = {}) {
  return {
    v: 1, branch, legacy, money: 0, totalEarned: 0,
    bought: new Set(), upg: {}, paid: {}, tut: {}, store: null,
    lastSeen: Date.now(), ema: 0, lang: keep.lang || 'en', sound: keep.sound ?? true,
  };
}
let S = freshState();
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!d || d.v !== 1) return false;
    S = Object.assign(freshState(), d, { bought: new Set(d.bought || []) });
    if (S.branch >= BRANCHES.length) S.branch = BRANCHES.length - 1;
    if ((S.upg.carrier || 0) > 2) S.upg.carrier = 2; // staff is capped at cashier + two helpers
    return true;
  } catch (e) { return false; }
}
function save() {
  if (!W) return;
  try {
    const d = Object.assign({}, S, { bought: [...S.bought], store: serializeStores(), lastSeen: Date.now(), bIncome: boosts.income, bIncomeCd: boosts.incomeCd });
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
  } catch (e) { /* storage may be unavailable; the game still runs */ }
  Mon.saveMeta();
}

// ─── derived stats ──────────────────────────────────────────
const lvl = (id) => S.upg[id] || 0;
const boosts = { speed: 0, cap: 0, income: 0, incomeCd: 0, helperCd: 0, topupCd: 0 };
const playerSpeed = () => ECON.playerSpeed * (1 + 0.12 * lvl('pSpeed')) * (boosts.speed > 0 ? ECON.boostSpeedMult : 1) * (Mon.meta.perks.turbo ? PREMIUM.turboSpeed : 1);
const playerCap = () => (ECON.playerCap + 2 * lvl('pCap') + (Mon.meta.perks.turbo ? PREMIUM.turboCap : 0)) * (boosts.cap > 0 ? ECON.boostCapMult : 1);
const staffSpeed = () => ECON.staffSpeed * (1 + 0.15 * lvl('sSpeed'));
const staffCap = () => ECON.staffCap + lvl('sCap');
const catchMult = () => 1 + 0.2 * lvl('rods');
const cookMult = () => 1 + 0.3 * lvl('cookSpd');
const bucketCap = () => ECON.bucketCap + 2 * lvl('buckets');
const trapCap = () => ECON.trapCap + 2 * lvl('buckets');
const patience = () => ECON.shelfPatience + 7 * lvl('radio');
const queueCalm = () => 25 + 10 * lvl('radio');
const tipChance = () => 0.12 * lvl('tips');
const cashierEvery = () => ECON.serveEveryCashier / (1 + 0.15 * lvl('sSpeed'));
const priceMult = () => W.br.priceMult * (1 + 0.15 * lvl('quality')) * (1 + ECON.legacyBonus * S.legacy);
const priceOf = (type) => ECON.price[W.roleOf[type]] * priceMult();
// permanent 2× (purchase) and the 2× income ad boost stack
const incomeMult = () => (Mon.meta.x2 ? 2 : 1) * (boosts.income > 0 ? MONEY.incomeBoostMult : 1) * (1 + Sea.incomeBonus()) * Prem.vipIncome();
// money per second right now (never zero, so packs and rewards always mean something)
const incomeRate = () => Math.max(S.ema, 0.6 * W.br.priceMult);
// round big rewards to friendly numbers: 12,345 -> 12,000
function nice(n) { n = Math.max(1, Math.round(n)); const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1)); return Math.round(n / p) * p; }

// ─── item containers ────────────────────────────────────────
const IDQ = new THREE.Quaternion();
class Store {
  constructor(parent, cap, slotFn, accept = null) { this.parent = parent; this.cap = cap; this.slotFn = slotFn; this.accept = accept; this.items = []; this.extra = 0; }
  get n() { return this.items.length; }
  get full() { return this.items.length >= this.cap; }
  accepts(type) { return !this.full && (!this.accept || this.accept === type); }
  count(type) { let c = 0; for (const i of this.items) if (i.userData.type === type) c++; return c; }
  slot(i) { return this.slotFn(i, this.items); }
  add(item, dur = 0.22) { this.parent.attach(item); item.userData.fly = { from: item.position.clone(), t: 0, dur }; this.items.push(item); }
  spawn(type) { const it = M.makeItem(type); this.parent.add(it); it.position.copy(this.slot(this.items.length)); this.items.push(it); return it; }
  take(type = null) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (!type || it.userData.type === type) { this.items.splice(i, 1); it.userData.fly = null; return it; }
    }
    return null;
  }
  update(dt) {
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i], tgt = this.slot(i), f = it.userData.fly;
      if (f) {
        f.t += dt / f.dur; const e = Math.min(1, f.t);
        it.position.lerpVectors(f.from, tgt, e); it.position.y += Math.sin(e * Math.PI) * 0.8;
        it.quaternion.slerp(IDQ, e);
        if (e >= 1) { it.userData.fly = null; it.position.copy(tgt); it.quaternion.identity(); }
      } else {
        it.position.lerp(tgt, Math.min(1, dt * 16));
        if (it.quaternion.w < 0.9999) it.quaternion.slerp(IDQ, Math.min(1, dt * 12));
      }
    }
  }
}
const gridSlot = (cols, rows, dx, dz, y0, dy, ox = 0, oz = 0) => (i) => {
  const per = cols * rows, layer = Math.floor(i / per), r = i % per, c = r % cols, rr = Math.floor(r / cols);
  return new THREE.Vector3(ox + (c - (cols - 1) / 2) * dx, y0 + layer * dy, oz + (rr - (rows - 1) / 2) * dz);
};
const stackSlot = (i, items) => {
  let y = 0;
  for (let k = 0; k < i && k < items.length; k++) y += M.ITEM_H[items[k].userData.type] || 0.2;
  return new THREE.Vector3(0, y, 0);
};

// free-flying items (to the scanner, the trash, the player's wallet...)
const flyers = [];
function flyAway(item, toFn, dur = 0.25, onDone = null) {
  scene.attach(item);
  flyers.push({ item, from: item.position.clone(), toFn, t: 0, dur, onDone });
}
function updateFlyers(dt) {
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.t += dt / f.dur; const e = Math.min(1, f.t);
    f.item.position.lerpVectors(f.from, f.toFn(), e); f.item.position.y += Math.sin(e * Math.PI) * 0.7;
    if (e > 0.6) f.item.scale.setScalar(1 - (e - 0.6) * 1.5);
    if (e >= 1) { f.item.removeFromParent(); flyers.splice(i, 1); f.onDone && f.onDone(); }
  }
}

// ─── characters ─────────────────────────────────────────────
function lerpAngle(a, b, k) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; }
class Actor {
  constructor(color, opts) {
    this.ch = opts && opts.outfit ? M.makePlayer(opts.outfit) : opts && opts.model != null ? M.makeCustomerCharacter(opts.model) : M.makeCharacter(color, opts);
    this.root = this.ch.root; this.pos = this.root.position;
    this.stack = new Store(this.ch.stack, 99, stackSlot);
    this.speedNow = 0; this.xferT = 0;
    W.group.add(this.root);
  }
  moveTo(x, z, speed, dt) {
    const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.06) { this.speedNow = 0; return true; }
    const s = Math.min(d, speed * dt);
    this.pos.x += dx / d * s; this.pos.z += dz / d * s;
    this.face(Math.atan2(dx, dz), dt); this.speedNow = s / Math.max(dt, 1e-4);
    return d - s < 0.06;
  }
  face(a, dt) { this.root.rotation.y = lerpAngle(this.root.rotation.y, a, Math.min(1, dt * 12)); }
  tick(dt) { this.ch.carrying = this.stack.n > 0; M.animateCharacter(this.ch, this.speedNow, dt); this.stack.update(dt); }
  chest() { return new THREE.Vector3(this.pos.x, 0.9, this.pos.z); }
}

// ─── world ──────────────────────────────────────────────────
let W = null;
let player = null;
const pops = [], effects = [], floats = [];

function buildWorld() {
  if (W) { scene.remove(W.group); W.tags.forEach((e) => e.remove()); }
  flyers.length = 0; pops.length = 0; effects.forEach((e) => e.m.removeFromParent()); effects.length = 0;
  floats.forEach((f) => f.el.remove()); floats.length = 0;
  const br = BRANCHES[S.branch], theme = THEMES.find((x) => x.id === Mon.meta.theme) || THEMES[0];
  const pal = { ...br.palette, ...theme.pal };
  const group = new THREE.Group(); scene.add(group);
  scene.background = new THREE.Color(pal.sky);
  scene.fog = new THREE.Fog(pal.sky, 42, 90);
  W = {
    group, br, pal, tags: [], obstacles: [], zones: [], counters: {}, spots: [], traps: [], cooker: null,
    billboards: [], markers: [], customers: [], carriers: [], cashier: null, gulls: [], boats: [],
    types: br.products, roleOf: {}, reserve: {}, spawnT: 0.6, sea: null, seaBase: null, golden: null,
  };
  for (const role in br.products) W.roleOf[br.products[role]] = role;
  W.logoTex = M.logoTexture(br.id === 'pier' ? 'FRESH FROM THE PIER' : 'OLD HARBOR BRANCH', { bg: '#ffffff', fg: '#1d1d22', sub: '#' + pal.trim.toString(16).padStart(6, '0'), stripe: '#' + pal.awningA.toString(16).padStart(6, '0') });

  buildEnvironment();

  // shop building
  group.add(M.makeShop(pal, W.logoTex));
  W.obstacles.push(
    { x0: -10.4, x1: 4.2, z0: -8.45, z1: -7.95 },
    // nobody walks behind the counters and the grill: no dead-end pockets back there
    { x0: -10.4, x1: L.cooker[0] + 1.5, z0: -8.45, z1: -7.0 },
    { x0: -10.45, x1: -9.95, z0: -8.45, z1: -3.45 },
    { x0: -10.45, x1: -9.95, z0: -0.5, z1: 2.25 },
  );
  // register + cash pile
  const [rx, rz] = L.register;
  const reg = M.makeRegister(pal); reg.position.set(rx, 0, rz); group.add(reg);
  W.obstacles.push({ x0: rx - 0.8, x1: rx + 0.8, z0: rz - 0.4, z1: rz + 0.4 });
  group.add(M.mesh([
    P(BOX, 0x3e5c8f, [rx, 0.065, rz + 1.2], [0, 0, 0], [1.8, 0.01, 1.2]),
    P(BOX, 0xbfe9c4, [rx + 1.85, 0.065, rz + 1.0], [0, 0, 0], [1.5, 0.01, 1.3]),
    P(BOX, 0x8fd49a, [rx + 1.85, 0.067, rz + 1.0], [0, 0, 0], [1.3, 0.01, 1.1]),
  ], { shadow: false, receive: true }));
  const pileG = new THREE.Group(); pileG.position.set(rx + 1.85, 0.07, rz + 1.0); group.add(pileG);
  W.cash = new Store(pileG, 60, gridSlot(3, 4, 0.42, 0.26, 0.0, 0.1));
  W.register = { x: rx, z: rz, line: [], serve: { x: rx, z: rz + 1.2, r: 1.2 }, cashZone: { x: rx + 1.85, z: rz + 1.0, r: 1.2 } };
  // trash
  const trash = M.makeTrash(); trash.position.set(L.trash[0], 0, L.trash[1]); group.add(trash);
  W.obstacles.push({ x0: L.trash[0] - 0.35, x1: L.trash[0] + 0.35, z0: L.trash[1] - 0.35, z1: L.trash[1] + 0.35 });
  W.zones.push({ x: L.trash[0], z: L.trash[1] + 0.2, r: 0.95, kind: 'trash' });

  // stations that always exist + bought ones
  createSpot(0, false);
  createCounter('raw', false);
  for (const u of UNLOCKS) if (S.bought.has(u.id)) buildUnlock(u, false);

  // characters
  player = new Actor(0x2f9bff, { outfit: Mon.meta.outfit });
  player.pos.set(-2, 0, -3.5); player.root.rotation.y = Math.PI;
  if (lvl('cashier') > 0) createCashier();
  for (let i = 0; i < lvl('carrier'); i++) createCarrier();
  W.cat = null;
  applyPerks(false);

  restoreStores();
  if (!S.store) { // brand new shop: a little stock so the first sale happens fast
    for (let i = 0; i < 3; i++) W.counters.raw.store.spawn(W.types.raw);
    for (let i = 0; i < 2; i++) W.spots[0].bucket.spawn(W.types.raw);
  }

  // the Deep Sea Expedition boat, moored at the end of the pier
  W.seaBoat = M.makeGoldenBoat(); W.seaBoat.position.set(SEA_DOCK.boat[0], -0.38, SEA_DOCK.boat[1]); W.seaBoat.rotation.y = Math.PI / 2; group.add(W.seaBoat);
  W.seaSign = UI.makeTag('', ''); W.seaSignKey = ''; W.tags.push(W.seaSign);
  W.seaSign.addEventListener('click', () => { if (seaShown()) Sea.openIntro(); });
  W.arrow = M.makeArrow(); W.arrow.visible = false; group.add(W.arrow);
  W.maxTag = UI.makeTag('', `<div class="maxTag">${t('max')}</div>`); W.tags.push(W.maxTag);
  refreshMarkers();
  updateCamera(0, true);
}

function buildEnvironment() {
  const { pal, group: g } = W;
  const harbor = W.br.id === 'harbor';
  g.add(M.mesh([P(BOX, pal.sand, [-25.75, -0.3, 0], [0, 0, 0], [68.5, 0.6, 140])], { shadow: false, receive: true }));
  const ground = [
    P(BOX, pal.road, [-16, 0.012, 0], [0, 0, 0], [4.2, 0.02, 140]),
    P(BOX, pal.grass, [-42, 0.01, 0], [0, 0, 0], [40, 0.02, 140]),
    P(BOX, pal.grass, [-4, 0.011, -21], [0, 0, 0], [26, 0.02, 9]),
    P(BOX, pal.sandDark, [-4, 0.009, -16.3], [0, 0, 0], [26.5, 0.02, 1.2]),
  ];
  for (let z = -60; z < 60; z += 3) ground.push(P(BOX, 0xffffff, [-16, 0.025, z], [0, 0, 0], [0.18, 0.01, 1.4]));
  const rnd = mulberry(7);
  g.add(M.mesh(ground, { shadow: false, receive: true }));

  // animated low-poly sea
  const seaGeo = new THREE.PlaneGeometry(130, 150, 52, 60); seaGeo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshLambertMaterial({ color: pal.sea, flatShading: true }));
  sea.position.set(68, -0.32, 0); sea.receiveShadow = true; g.add(sea);
  W.sea = sea; W.seaBase = Float32Array.from(seaGeo.attributes.position.array);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 140), new THREE.MeshBasicMaterial({ color: pal.foam, transparent: true, opacity: 0.6, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(9.0, -0.22, 0); g.add(foam); W.foam = foam;

  // pier
  const deck = [];
  for (let i = 0; i < 35; i++) deck.push(P(BOX, i % 3 === 0 ? pal.deckDark : pal.deck, [8.1 + i * 0.5 + 0.25, -0.04, -1.5], [0, 0, 0], [0.47, 0.14, 3.4]));
  for (let x = 8.6; x < 25.5; x += 2.8) for (const z of [-3.15, 0.15]) deck.push(P(CYL, pal.deckDark, [x, -0.8, z], [0, 0, 0], [0.3, 1.6, 0.3]));
  deck.push(P(BOX, pal.deckDark, [25.3, 0.25, -1.5], [0, 0, 0], [0.2, 0.5, 3.4]));
  g.add(M.mesh(deck, { receive: true }));

  const deco = (m, x, z, ry = 0, solid = 0) => { m.position.set(x, 0, z); m.rotation.y = ry; g.add(m); if (solid) W.obstacles.push({ x0: x - solid, x1: x + solid, z0: z - solid, z1: z + solid }); return m; };
  if (!harbor) {
    for (const [x, z, h] of [[-12.5, -10, 3.4], [5.5, -10.5, 3.0], [-23, -2, 3.6], [5.8, 12, 3.2], [-8, 11.5, 3.5], [-25, 9, 3.0], [1, -11, 2.8]]) deco(M.makePalm(h), x, z, rnd() * 6, 0.25);
    deco(M.makeUmbrella(pal.awningA), 1.5, 8.5); deco(M.makeUmbrella(0xffc93c), -3.5, 10.2);
    // dunes behind the shop so the top of a portrait screen is not bare sand
    for (const [x, z, h] of [[-6, -12.6, 3.3], [-1.5, -14.2, 3.7], [3.2, -13.2, 3.1], [-9.5, -14.8, 3.4], [7.6, -13.4, 3.0], [-3.8, -17, 3.5], [1.5, -17.5, 3.2]]) deco(M.makePalm(h), x, z, rnd() * 6, 0.25);
    deco(M.makeUmbrella(0x3fa7d6), -12.5, -13.5); deco(M.makeRock(0.9), 5.6, -15.8); deco(M.makeRock(0.7), -7.2, -16.4);
    g.add(M.mesh([P(BOX, 0xff8fa3, [1.5, 0.02, 9.6], [0, 0.3, 0], [0.9, 0.02, 1.8]), P(BOX, 0x7fd0ff, [-3.0, 0.02, 11.2], [0, -0.2, 0], [0.9, 0.02, 1.8])], { shadow: false }));
  } else {
    for (const [x, z] of [[-12.5, -10], [5.5, -10.5], [-23, -2], [5.8, 12], [-8, 11.5]]) deco(M.makeLamp(), x, z, 0, 0.15);
    deco(M.makeCrates(), 1.5, 9); deco(M.makeCrates(), -24, 8, 1);
  }
  deco(M.makeRock(1.2), 9.6, -9); deco(M.makeRock(1), 9.8, 11.5); deco(M.makeRock(0.8), -27, -9);
  deco(M.makeCrates(), -5.5, -10.6, 0.4, 0.6);
  for (const [x, z, c] of [[23.5, -6.6, 0xffffff], [20.5, 3.8, harbor ? 0xe0663f : 0x3fa7d6]]) {
    const b = M.makeBoat(c); b.position.set(x, -0.35, z); b.rotation.y = z < 0 ? 0.15 : -0.2; g.add(b); W.boats.push(b);
  }
  for (let i = 0; i < 3; i++) {
    const gull = M.makeGull(); g.add(gull.group);
    W.gulls.push({ ...gull, cx: 8 + i * 7, cz: -4 + i * 4, r: 4 + i * 1.5, sp: 0.35 + i * 0.1, ph: i * 2, y: 5 + i });
  }
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t2 = Math.imul(a ^ a >>> 15, 1 | a); t2 = t2 + Math.imul(t2 ^ t2 >>> 7, 61 | t2) ^ t2; return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296; }; }

// ─── station builders ───────────────────────────────────────
function popIn(obj) { obj.scale.setScalar(0.01); pops.push({ obj, t: 0 }); }
function createSpot(idx, pop) {
  const [x, side] = L.spots[idx];
  const z = side < 0 ? -2.6 : -0.4;
  const m = M.makeSpot(W.pal, side); m.group.position.set(x, 0, z); W.group.add(m.group);
  const bucket = new Store(m.group, bucketCap(), gridSlot(2, 2, 0.2, 0.22, 0.4, 0.14), W.types.raw);
  const spot = { idx, x, z, side, m, bucket, t: Math.random(), jerk: 0 };
  W.spots.push(spot);
  W.zones.push({ x, z, r: 1.15, kind: 'pick', store: bucket });
  if (pop) popIn(m.group);
  return spot;
}
function createTrap(idx, pop) {
  const [x, z] = L.traps[idx];
  const kind = W.types.trap;
  const m = M.makeTrap(W.pal, kind); m.group.position.set(x, 0, z); W.group.add(m.group);
  const store = new Store(m.group, trapCap(), gridSlot(2, 2, 0.4, 0.3, 0.5, 0.17), kind);
  const trap = { idx, x, z, m, store, t: Math.random() * 2 };
  W.traps.push(trap);
  W.zones.push({ x: x - 0.2, z, r: 1.2, kind: 'pick', store });
  W.obstacles.push({ x0: x - 0.45, x1: 8.6, z0: z - 0.38, z1: z + 0.38 }); // reaches the shoreline: no squeezing past behind it
  if (pop) popIn(m.group);
}
function createCounter(role, pop) {
  const [cx, cz] = L.counters[role];
  const type = W.types[role];
  const mesh = M.makeCounter(W.pal); mesh.position.set(cx, 0, cz); W.group.add(mesh);
  const store = new Store(mesh, ECON.counterCap, gridSlot(6, 2, 0.38, 0.36, 0.84, 0.2), type);
  const c = { role, type, x: cx, z: cz, store, line: [], mesh, born: pop ? gameTime : -1e9 };
  W.counters[role] = c;
  W.zones.push({ x: cx, z: cz + 1.2, r: 1.4, kind: 'drop', store });
  W.obstacles.push({ x0: cx - 1.3, x1: cx + 1.3, z0: cz - 0.5, z1: cz + 0.5 });
  // little product sign
  const sign = UI.makeTag('', `<div class="bubble">${UI.icon(type)}</div>`); W.tags.push(sign); c.sign = sign;
  if (pop) popIn(mesh);
}
function createCooker(pop) {
  const [cx, cz] = L.cooker;
  const m = M.makeCooker(W.pal, W.br.cookerKey); m.group.position.set(cx, 0, cz); W.group.add(m.group);
  const inS = new Store(m.group, ECON.grillInCap, gridSlot(2, 2, 0.34, 0.3, 0.78, 0.18, -1.05, 0), W.types.raw);
  const outS = new Store(m.group, ECON.grillOutCap, gridSlot(2, 2, 0.34, 0.3, 0.78, 0.22, 1.05, 0), W.types.cooked);
  // a little sign while the grill waits for its counter
  const sign = UI.makeTag('onTop', ''); W.tags.push(sign);
  W.cooker = { x: cx, z: cz, m, in: inS, out: outS, t: 0, smokeT: 0, sign, signKey: '' };
  // cook: true = the grill only takes and gives food once its own counter is built
  W.zones.push({ x: cx - 1.05, z: cz + 1.0, r: 0.95, kind: 'drop', store: inS, cook: true });
  W.zones.push({ x: cx + 1.05, z: cz + 1.0, r: 0.95, kind: 'pick', store: outS, cook: true });
  W.obstacles.push({ x0: cx - 1.5, x1: cx + 1.5, z0: cz - 0.45, z1: cz + 0.45 });
  if (pop) popIn(m.group);
}
function createBillboard(idx, pop) {
  const [x, z] = L.billboards[idx];
  const b = M.makeBillboard(W.pal, W.logoTex); b.position.set(x, 0, z); b.rotation.y = 0.25; W.group.add(b);
  W.billboards.push(b);
  if (pop) popIn(b);
}
function buildUnlock(u, pop) {
  if (u.kind === 'spot') createSpot(u.idx, pop);
  else if (u.kind === 'trap') createTrap(u.idx, pop);
  else if (u.kind === 'counter') createCounter(u.role, pop);
  else if (u.kind === 'cooker') createCooker(pop);
  else if (u.kind === 'billboard') createBillboard(u.idx, pop);
}
function createCashier() {
  if (W.cashier) return;
  const a = new Actor(0xf2c14e, { hat: true, hatColor: 0xe9553f, apron: 0xffffff });
  a.pos.set(W.register.serve.x, 0, W.register.serve.z + 0.1); a.root.rotation.y = Math.PI;
  W.cashier = a; popIn(a.root);
}
function createCarrier(temp = 0, gold = false) {
  // a temporary (ad) helper wears purple and walks in through the door; the perk helper wears gold
  const a = temp ? new Actor(0xb57bff, { hat: true, hatColor: 0xffc93c }) : gold ? new Actor(0xffc93c, { hat: true, hatColor: 0xe9553f }) : new Actor(0x8bd04f, { hat: true, hatColor: 0xffffff });
  const id = W.carriers.length;
  if (temp) a.pos.set(L.door[0] + 1.2, 0, L.door[1]); else a.pos.set(L.helperHome[0] + id * 0.8, 0, L.helperHome[1]);
  const cr = { a, task: null, id, temp, gold };
  if (temp) { cr.tag = UI.makeTag('', ''); W.tags.push(cr.tag); cr.tagKey = ''; }
  W.carriers.push(cr);
  popIn(a.root);
  return cr;
}
function removeCarrier(cr) {
  if (cr.task && cr.task.dst) W.reserve[cr.task.dst.key] = Math.max(0, (W.reserve[cr.task.dst.key] || 1) - 1);
  puff(cr.a.chest(), 0.6, 1.0, 0xe9d8ff); puff(cr.a.chest(), 0.45, 1.6, 0xffffff);
  cr.a.root.removeFromParent();
  if (cr.tag) { cr.tag.remove(); W.tags.splice(W.tags.indexOf(cr.tag), 1); }
  W.carriers.splice(W.carriers.indexOf(cr), 1);
}

// ─── saving station stock ───────────────────────────────────
function serializeStores() {
  return {
    spots: W.spots.map((s) => s.bucket.n),
    traps: W.traps.map((tr) => tr.store.n),
    counters: Object.fromEntries(Object.values(W.counters).map((c) => [c.role, c.store.n])),
    cookIn: W.cooker ? W.cooker.in.n : 0,
    cookOut: W.cooker ? W.cooker.out.n : 0,
    cash: W.cash.items.reduce((a, i) => a + (i.userData.value || 0), 0) + W.cash.extra,
  };
}
function restoreStores() {
  const st = S.store; if (!st) return;
  (st.spots || []).forEach((n, i) => { const s = W.spots[i]; if (s) for (let k = 0; k < Math.min(n, s.bucket.cap); k++) s.bucket.spawn(W.types.raw); });
  (st.traps || []).forEach((n, i) => { const tr = W.traps[i]; if (tr) for (let k = 0; k < Math.min(n, tr.store.cap); k++) tr.store.spawn(W.types.trap); });
  for (const role in st.counters || {}) { const c = W.counters[role]; if (c) for (let k = 0; k < Math.min(st.counters[role], c.store.cap); k++) c.store.spawn(c.type); }
  if (W.cooker) {
    for (let k = 0; k < Math.min(st.cookIn || 0, W.cooker.in.cap); k++) W.cooker.in.spawn(W.types.raw);
    for (let k = 0; k < Math.min(st.cookOut || 0, W.cooker.out.cap); k++) W.cooker.out.spawn(W.types.cooked);
  }
  if (st.cash > 0) addCashToPile(st.cash, null);
}

// ─── markers (buy spots) ────────────────────────────────────
function unlockPos(u) {
  if (u.kind === 'spot') { const [x, side] = L.spots[u.idx]; return [x, side < 0 ? -2.3 : -0.7]; }
  if (u.kind === 'trap') return L.traps[u.idx];
  if (u.kind === 'counter') return [L.counters[u.role][0], L.counters[u.role][1] + 0.2];
  if (u.kind === 'cooker') return L.cooker;
  if (u.kind === 'billboard') return [L.billboards[u.idx][0], L.billboards[u.idx][1] + 1.6];
  return L.branchMarker;
}
function unlockName(u) {
  const br = W.br;
  if (u.kind === 'spot') return t('u_spot');
  if (u.kind === 'trap') return t('u_trap_' + W.types.trap);
  if (u.kind === 'counter') return t('u_counter', { p: t('p_' + W.types[u.role]) });
  if (u.kind === 'cooker') return t('u_' + br.cookerKey);
  if (u.kind === 'billboard') return t('u_billboard');
  return t('u_branch', { b: t(BRANCHES[S.branch + 1].nameKey) });
}
function unlockIcon(u) {
  return { spot: 'rod', trap: W.types.trap, counter: W.types[u.role], cooker: 'fire', billboard: 'billboard', branch: 'store' }[u.kind];
}
const unlockCost = (u) => Math.round(u.cost * W.br.costMult);
function availableUnlocks() {
  return UNLOCKS.filter((u) => !S.bought.has(u.id) && u.req.every((r) => S.bought.has(r)) && (u.kind !== 'branch' || S.branch + 1 < BRANCHES.length));
}
function refreshMarkers() {
  const avail = availableUnlocks();
  for (const mk of [...W.markers]) if (!avail.includes(mk.u)) { W.group.remove(mk.m.group); mk.tag.remove(); W.markers.splice(W.markers.indexOf(mk), 1); }
  for (const u of avail) {
    if (W.markers.some((m) => m.u === u)) continue;
    const [x, z] = unlockPos(u);
    const m = M.makeMarker(); m.group.position.set(x, 0, z); W.group.add(m.group); popIn(m.group);
    const tag = UI.makeTag('', ''); W.tags.push(tag);
    const mk = { u, m, tag, x, z, shown: '' };
    W.markers.push(mk);
    renderMarkerTag(mk, true);
  }
  const all = UNLOCKS.filter((u) => u.kind !== 'branch');
  UI.setBranchName(`${t(W.br.nameKey)} · ★ ${all.filter((u) => S.bought.has(u.id)).length}/${all.length}`);
  // last branch fully done
  if (S.branch + 1 >= BRANCHES.length && UNLOCKS.every((u) => u.kind === 'branch' || S.bought.has(u.id)) && !S.tut.soon) {
    S.tut.soon = true; setTimeout(() => UI.toast(t('soon')), 1200);
  }
}
function renderMarkerTag(mk, force) {
  const cost = unlockCost(mk.u), paid = S.paid[mk.u.id] || 0, remain = Math.max(0, cost - paid);
  const afford = S.money >= remain && remain > 0;
  const key = `${UI.fmt(remain)}|${afford}|${getLang()}`;
  if (!force && key === mk.shown) { mk.tag.querySelector('.bar i').style.width = (paid / cost * 100).toFixed(1) + '%'; return; }
  mk.shown = key;
  mk.tag.innerHTML = `<div class="mlabel ${afford ? 'afford' : ''}"><div class="name">${unlockName(mk.u)}</div><div class="row">${UI.icon(unlockIcon(mk.u))}${UI.icon('cash')}<span class="price">${UI.fmt(remain)}</span></div><div class="bar"><i style="width:${(paid / cost * 100).toFixed(1)}%"></i></div></div>`;
}

let payFxT = 0;
let stuckT = 0, stuckOn = null;
function updateMarkers(dt) {
  if (stuckOn && Math.hypot(player.pos.x - stuckOn.x, player.pos.z - stuckOn.z) >= 1.1) { stuckOn = null; stuckT = 0; }
  if (!stuckOn) stuckT = 0;
  payFxT -= dt;
  let short = null;
  for (const mk of [...W.markers]) {
    const d = Math.hypot(player.pos.x - mk.x, player.pos.z - mk.z);
    const on = d < 1.1;
    const cost = unlockCost(mk.u), paid = S.paid[mk.u.id] || 0;
    mk.m.prog.scale.y = Math.max(0.001, paid / cost);
    const afford = S.money >= cost - paid;
    mk.m.fill.material.opacity = afford ? 0.35 + Math.sin(gameTime * 6) * 0.15 : 0.3;
    mk.m.fill.material.color.set(afford ? 0x9dffb0 : 0xffffff);
    if (mk.u.kind === 'branch') {
      if (on && !mk.prompted && !branchMoving && S.money >= cost) { mk.prompted = true; promptNextBranch(mk); }
      if (!on) mk.prompted = false;
      renderMarkerTag(mk); continue;
    }
    if (on && S.money >= 1) {
      // whole dollars only, so a marker can never get stuck on a few cents
      const remain = Math.ceil(cost - paid);
      const pay = Math.min(Math.floor(S.money), remain, Math.max(1, Math.round(cost / 1.1 * dt)));
      S.money -= pay; S.paid[mk.u.id] = paid + pay;
      if (payFxT <= 0) {
        payFxT = 0.07; sfx.coin();
        const c = M.makeItem('cash'); c.position.copy(player.chest()); scene.add(c);
        flyAway(c, () => new THREE.Vector3(mk.x, 0.3, mk.z), 0.3);
      }
      if (S.paid[mk.u.id] >= cost - 0.001) completeUnlock(mk);
    }
    // standing on it, out of money and only a little short: offer an ad to cover the rest
    if (on && W.markers.includes(mk) && S.money < 1 && S.tut.built) {
      const remain = Math.ceil(cost - (S.paid[mk.u.id] || 0));
      if (remain > 0 && remain <= cost * MONEY.topupMaxShare && boosts.topupCd <= 0) short = { mk, remain };
      // stuck here for a moment: the quick cash card pops up right away
      if (remain > 0) {
        stuckOn = mk; stuckT += dt;
        if (stuckT >= PREMIUM.stuckAfter) {
          stuckT = -1e9;
          const adOk = remain <= cost * MONEY.topupMaxShare && boosts.topupCd <= 0;
          showRescue(remain, unlockName(mk.u), false, adOk ? { amount: remain, onAd: () => topupMarker(mk) } : null);
        }
      }
    }
    renderMarkerTag(mk);
  }
  UI.showTopup(short ? t('topup', { m: '$' + UI.fmt(short.remain) }) : null, () => topupMarker(short.mk));
}
function topupMarker(mk) {
  initAudio();
  const remain = Math.ceil(unlockCost(mk.u) - (S.paid[mk.u.id] || 0));
  UI.showTopup(null);
  watchAd('topup', '$' + UI.fmt(remain), () => {
    boosts.topupCd = MONEY.topupCooldown;
    if (!W.markers.includes(mk)) return;
    S.paid[mk.u.id] = unlockCost(mk.u);
    completeUnlock(mk);
  });
}
function completeUnlock(mk) {
  const u = mk.u;
  S.bought.add(u.id); delete S.paid[u.id];
  buildUnlock(u, true);
  sfx.build(); buzz(30);
  burst(new THREE.Vector3(mk.x, 0.5, mk.z), 18);
  floatText(new THREE.Vector3(mk.x, 2.2, mk.z), t('new_unlock'), 'new');
  S.tut.built = true;
  Prem.addXp(PREMIUM.xp.build);
  refreshMarkers(); save();
  setTimeout(naturalBreak, 1300);
}
function promptNextBranch(mk) {
  const next = BRANCHES[S.branch + 1];
  UI.modal({
    title: t('next_title'),
    body: `${t('next_body', { b: t(next.nameKey), p: Math.round(ECON.legacyBonus * 100) })}<div class="big">${UI.icon('cash')}${UI.fmt(unlockCost(mk.u))}</div>`,
    buttons: [
      { label: t('next_go'), cls: 'primary', onClick: () => { if (!branchMoving && S.money >= unlockCost(mk.u)) goNextBranch(); } },
      { label: t('next_later') },
    ],
  });
}
function goNextBranch() {
  if (branchMoving || S.branch + 1 >= BRANCHES.length) return;
  branchMoving = true;
  sfx.build();
  UI.fadeTransition(() => {
    branchMoving = false;
    if (S.branch + 1 >= BRANCHES.length) return;
    const keep = { lang: S.lang, sound: S.sound };
    const tut = { ...S.tut };
    S = freshState(S.branch + 1, S.legacy + 1, keep);
    S.tut = tut; S.tut.soon = false;
    buildWorld(); save();
    setTimeout(() => UI.toast(t(W.br.nameKey)), 500);
    setTimeout(naturalBreak, 3000);
  });
}

// ─── effects ────────────────────────────────────────────────
const CONFETTI = [0xffc93c, 0xff5a5a, 0x36c45c, 0x2f9bff, 0xffffff];
function burst(pos, n = 14) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(BOX, M.solid(CONFETTI[i % CONFETTI.length]));
    m.scale.setScalar(0.12); m.position.copy(pos); scene.add(m);
    const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 3;
    effects.push({ m, v: new THREE.Vector3(Math.cos(a) * s, 4 + Math.random() * 4, Math.sin(a) * s), life: 1.1, g: 14, spin: Math.random() * 10 });
  }
}
function puff(pos, scale = 0.35, rise = 1.2, color = 0xffffff) {
  const m = M.makePuff(); m.material.color.set(color); m.position.copy(pos); m.scale.setScalar(scale); scene.add(m);
  effects.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 0.3, rise, (Math.random() - 0.5) * 0.3), life: 1.0, g: 0, grow: 0.8, fade: true });
}
function updateEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i]; e.life -= dt;
    e.v.y -= e.g * dt; e.m.position.addScaledVector(e.v, dt);
    if (e.spin) { e.m.rotation.x += e.spin * dt; e.m.rotation.z += e.spin * dt; }
    if (e.grow) e.m.scale.addScalar(e.grow * dt);
    if (e.fade) e.m.material.opacity = Math.max(0, e.life) * 0.7;
    if (e.life <= 0) { e.m.removeFromParent(); if (e.fade) e.m.material.dispose(); effects.splice(i, 1); }
  }
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt / 0.45; const x = Math.min(1, p.t);
    const c1 = 1.70158, c3 = c1 + 1; const e = 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    p.obj.scale.setScalar(Math.max(0.01, e));
    if (x >= 1) { p.obj.scale.setScalar(1); pops.splice(i, 1); }
  }
}
function floatText(pos, text, cls = '') {
  const el = UI.makeTag('', `<div class="float ${cls}">${text}</div>`);
  floats.push({ el, pos: pos.clone(), t: 0 });
}
function updateFloats(dt) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt;
    const s = toScreen(f.pos.x, f.pos.y + f.t * 1.2, f.pos.z);
    UI.placeTag(f.el, s.x, s.y, s.on);
    f.el.style.opacity = String(Math.max(0, 1 - Math.max(0, f.t - 0.6) / 0.5));
    if (f.t > 1.1) { f.el.remove(); floats.splice(i, 1); }
  }
}

// ─── money ──────────────────────────────────────────────────
let revenueAcc = 0, bumpT = 0;
function addMoney(v) {
  S.money += v; S.totalEarned += v;
  if (bumpT <= 0) { UI.bumpMoney(); bumpT = 0.15; }
}
function addCashToPile(value, fromPos) {
  const unit = 6 * W.br.priceMult;
  const n = Math.max(1, Math.min(6, Math.round(value / unit)));
  for (let k = 0; k < n; k++) {
    const v = value / n;
    if (W.cash.full) { W.cash.extra += v; continue; }
    const it = M.makeItem('cash'); it.userData.value = v;
    if (fromPos) { it.position.copy(fromPos); scene.add(it); W.cash.add(it, 0.3 + k * 0.04); }
    else { W.cash.parent.add(it); it.position.copy(W.cash.slot(W.cash.n)); W.cash.items.push(it); }
  }
}

// ─── customers ──────────────────────────────────────────────
const CUST_COLORS = [0x9aa5b1, 0xc58b6b, 0xe7a5b5, 0x8fb996, 0xb39ddb, 0xf2a65a, 0x90caf9, 0xffab91, 0xa1887f, 0x80cbc4];
function spawnInterval() {
  const nc = Object.keys(W.counters).length;
  const k = 1 + 0.35 * (nc - 1) + 0.45 * W.billboards.length + 0.07 * (W.spots.length - 1);
  return Math.max(ECON.spawnMin, ECON.spawnBase / k) * (0.8 + Math.random() * 0.4);
}
const maxCustomers = () => Math.min(26, ECON.maxCustomersBase + 3 * (Object.keys(W.counters).length - 1) + 3 * W.billboards.length + Math.floor(W.spots.length / 2));
function spawnCustomer() {
  // a freshly opened counter only gets a trickle of customers at first, and
  // shoppers lean towards counters that have something on them
  const counters = Object.values(W.counters);
  const w = counters.map((k) => (k.role === 'raw' ? 1 : 0.3 + 0.7 * Math.min(1, (gameTime - k.born) / ECON.newCounterRamp)) * (k.store.n > 0 ? 1 : 0.45));
  let r = Math.random() * w.reduce((a, b) => a + b, 0), c = counters[0];
  for (let i = 0; i < counters.length; i++) { r -= w[i]; if (r <= 0) { c = counters[i]; break; } }
  const want = 1 + Math.floor(Math.random() * Math.min(4, 1 + counters.length));
  const color = CUST_COLORS[Math.floor(Math.random() * CUST_COLORS.length)];
  const model = M.customersReady() ? Math.floor(Math.random() * M.CUSTOMER_MODELS.length) : null;
  const a = model != null
    ? new Actor(0, { model })
    : new Actor(color, Math.random() < 0.45 ? { hat: true, hatColor: CUST_COLORS[Math.floor(Math.random() * CUST_COLORS.length)] } : {});
  a.pos.set(L.spawn[0] + (Math.random() - 0.5) * 1.2, 0, L.spawn[1] + Math.random() * 2);
  const tag = UI.makeTag('', ''); W.tags.push(tag);
  W.customers.push({ a, state: 'enter', path: [[L.road[0], L.road[1]], L.outside, L.door], counter: c, want, got: 0, patience: patience(), takeT: 0, scanT: 0, total: 0, wait: 0, tag, tagKey: '', mood: 0, model, said: {}, say: '', sayKind: '', sayT: 0, hop: 0, speed: ECON.customerSpeed * (0.9 + Math.random() * 0.25) });
}
function standPos(c, i) {
  const row = i < 3 ? 0 : i < 6 ? 1 : 2, k = i % 3;
  return [c.x + (k - 1) * 0.85, c.z + 1.15 + row * 0.85];
}
function queuePos(i) {
  const { x, z } = W.register;
  if (i < 8) return [x - i * 0.9, z - 1.25];
  return [x - (15 - i) * 0.9, z - 2.15];
}
function leaveTo(c, angry) {
  c.state = 'leave';
  c.path = [L.door, L.outside, [L.road[0], L.road[1]], L.exit];
  if (angry) { c.mood = -2; sfx.angry(); say(c, 'angry', 1, true); angryAt.push(gameTime); }
  else { c.hop = 0.45; say(c, 'happy', 0.4); }
}
// little speech balloons: each customer says each kind of line at most once, and
// only a couple talk at a time so the shop stays readable
const SAY_EMOJI = { enter: '😋', yum: '😍', wait: '😐', queue: '😩', happy: '😄', angry: '😡', persona: '😎' };
let sayNext = 0;
function say(c, kind, chance = 1, urgent = false) {
  if (c.said[kind]) return;
  if (Math.random() > chance) { c.said[kind] = true; return; }
  const talking = W.customers.reduce((n, k) => n + (k.sayT > 0), 0);
  if (talking >= (urgent ? 3 : 2) || (!urgent && gameTime < sayNext)) return; // try again later
  const pool = kind === 'persona' ? lines('say_' + M.CUSTOMER_MODELS[c.model]) : lines('say_' + kind);
  if (!pool.length) return;
  c.said[kind] = true;
  c.say = pool[Math.floor(Math.random() * pool.length)]; c.sayKind = kind; c.sayT = 2.8;
  sayNext = gameTime + 1.3;
}
function updateCustomers(dt) {
  W.spawnT -= dt;
  if (W.spawnT <= 0) { W.spawnT = spawnInterval(); if (W.customers.length < maxCustomers()) spawnCustomer(); }
  for (let i = W.customers.length - 1; i >= 0; i--) {
    const c = W.customers[i], a = c.a;
    let arrived = false;
    if (c.path.length) {
      const [px, pz] = c.path[0];
      if (a.moveTo(px, pz, c.speed, dt)) c.path.shift();
    } else if (c.state === 'enter') { c.state = 'shop'; c.counter.line.push(c); say(c, c.model != null && Math.random() < 0.5 ? 'persona' : 'enter', 0.35); }
    else if (c.state === 'leave') { a.root.removeFromParent(); c.tag.remove(); W.tags.splice(W.tags.indexOf(c.tag), 1); W.customers.splice(i, 1); continue; }

    if (c.state === 'shop' && !c.path.length) {
      const idx = c.counter.line.indexOf(c);
      const [dx, dz] = standPos(c.counter, idx);
      arrived = a.moveTo(dx, dz, c.speed, dt);
      if (arrived && idx < 3) {
        a.face(Math.PI, dt);
        c.takeT -= dt;
        if (c.counter.store.count(c.counter.type) > 0) {
          if (c.takeT <= 0) { const it = c.counter.store.take(c.counter.type); a.stack.add(it); c.got++; c.takeT = 0.3; if (c.got === 1) say(c, 'yum', 0.15); }
        } else { c.patience -= dt; if (c.patience < 10 && c.got === 0) say(c, 'wait', 0.6); }
        if (c.got >= c.want || (c.patience <= 0 && c.got > 0)) {
          c.counter.line.splice(idx, 1); c.state = 'queue'; W.register.line.push(c);
        } else if (c.patience <= 0) {
          c.counter.line.splice(idx, 1); leaveTo(c, true);
        }
      }
    } else if (c.state === 'queue') {
      const idx = W.register.line.indexOf(c);
      const [qx, qz] = queuePos(idx);
      c.atHead = a.moveTo(qx, qz, c.speed, dt) && idx === 0;
      if (c.atHead || Math.hypot(a.pos.x - qx, a.pos.z - qz) < 0.1) a.face(0, dt);
      c.wait += dt;
      if (c.wait > 14) say(c, 'queue', 0.5);
    }
    if (c.sayT > 0) c.sayT -= dt;
    if (c.hop > 0) { c.hop = Math.max(0, c.hop - dt); a.pos.y = Math.sin((1 - c.hop / 0.45) * Math.PI) * 0.45; } else a.pos.y = 0;
    if (c.mood > 0) c.mood = Math.max(0, c.mood - dt);
    a.tick(dt);
  }
}
function updateRegister(dt) {
  const reg = W.register;
  const playerThere = Math.hypot(player.pos.x - reg.serve.x, player.pos.z - reg.serve.z) < reg.serve.r;
  const server = playerThere ? 'player' : W.cashier ? 'cashier' : null;
  const head = reg.line[0];
  if (!head || !head.atHead || !server) return;
  if (server === 'player') { S.tut.served = true; }
  head.scanT -= dt;
  if (head.scanT > 0) return;
  if (head.a.stack.n > 0 && head.a.stack.items.some((i) => i.userData.type !== 'bag')) {
    const it = head.a.stack.take();
    head.total += priceOf(it.userData.type);
    flyAway(it, () => new THREE.Vector3(reg.x + 0.35, 1.0, reg.z + 0.1), 0.16);
    sfx.scan();
    head.scanT = server === 'player' ? ECON.serveEveryPlayer : cashierEvery();
  } else {
    let value = head.total * incomeMult();
    if (value > 0 && Math.random() < tipChance()) {
      const tip = Math.max(1, Math.round(value * 0.5)); value += tip;
      floatText(new THREE.Vector3(reg.x - 0.4, 2.7, reg.z), t('tip') + ' +' + UI.fmt(tip), 'new');
      sfx.coin();
    }
    addCashToPile(value, new THREE.Vector3(reg.x + 0.4, 1.1, reg.z));
    Prem.onSale(value); Prem.addXp(PREMIUM.xp.sale);
    revenueAcc += value / (boosts.income > 0 ? MONEY.incomeBoostMult : 1); // offline & rewards use the lasting rate
    floatText(new THREE.Vector3(reg.x + 0.5, 2.2, reg.z), '+' + UI.fmt(value), Mon.meta.x2 || boosts.income > 0 || Prem.vipActive() ? 'cash boosted' : 'cash');
    sfx.cash();
    reg.line.shift();
    head.a.stack.spawn('bag');
    head.mood = 1.6;
    leaveTo(head, false);
  }
}
function customerTags() {
  for (const c of W.customers) {
    let html = '', y = 2.0;
    if (c.sayT > 0) {
      const cls = c.sayKind === 'angry' || c.sayKind === 'wait' || c.sayKind === 'queue' ? 'mad' : c.sayKind === 'happy' || c.sayKind === 'yum' ? 'happy' : '';
      html = `<div class="speech ${cls}"><span class="em">${SAY_EMOJI[c.sayKind] || ''}</span>${c.say}</div>`; y = 2.25;
    } else if (c.mood < 0 || (c.state === 'queue' && c.wait > queueCalm())) html = `<div class="bubble angry">${UI.icon('angry')}</div>`;
    else if (c.mood > 0) html = `<div class="bubble">${UI.icon('smile')}</div>`;
    else if (c.state === 'shop' || c.state === 'enter') html = `<div class="bubble ${c.patience < 6 ? 'angry' : ''}">${UI.icon(c.counter.type)}${c.got}/${c.want}</div>`;
    if (html !== c.tagKey) { c.tag.innerHTML = html; c.tagKey = html; }
    if (!html) { UI.placeTag(c.tag, 0, 0, false); continue; }
    const s = toScreen(c.a.pos.x, y, c.a.pos.z);
    if (c.sayT > 0) s.x = THREE.MathUtils.clamp(s.x, 82, innerWidth - 82); // keep balloons on screen
    UI.placeTag(c.tag, s.x, s.y, s.on);
  }
}

// ─── producers ──────────────────────────────────────────────
const _v = new THREE.Vector3();
function updateProducers(dt) {
  const near = (x, z, r) => Math.hypot(player.pos.x - x, player.pos.z - z) < r;
  for (const s of W.spots) {
    const boost = near(s.x, s.z, 3.2) ? ECON.playerNearBoost : 1;
    if (!s.bucket.full) s.t += dt * catchMult() * boost;
    // rod line and bobber
    s.jerk = Math.max(0, s.jerk - dt * 4);
    s.m.rod.rotation.x = s.side * (0.9 - s.jerk * 0.35);
    s.m.rod.updateMatrixWorld();
    const tip = s.m.rod.localToWorld(_v.set(0, 1.9, 0)); s.m.group.worldToLocal(tip);
    const bobY = -0.25 + Math.sin(gameTime * 3 + s.idx) * 0.04 - (s.bucket.full ? 0 : Math.max(0, s.t / ECON.catchTime - 0.75) * 0.5);
    s.m.bob.position.set(tip.x, bobY, tip.z);
    s.m.line.position.set(tip.x, (tip.y + bobY) / 2, tip.z); s.m.line.scale.y = Math.max(0.05, tip.y - bobY);
    if (s.t >= ECON.catchTime && !s.bucket.full) {
      s.t = 0; s.jerk = 1;
      const it = M.makeItem(W.types.raw);
      it.position.copy(s.m.group.localToWorld(_v.set(tip.x, -0.2, tip.z))); scene.add(it);
      puff(it.position.clone(), 0.25, 0.6, 0xe8fbff);
      s.bucket.add(it, 0.35);
      if (near(s.x, s.z, 9)) sfx.splash();
    }
    s.bucket.update(dt);
  }
  for (const tr of W.traps) {
    if (!tr.store.full) tr.t += dt * catchMult();
    tr.m.cage.position.y = -0.3 + Math.sin(gameTime * 1.7 + tr.idx) * 0.06;
    if (tr.t >= ECON.trapTime && !tr.store.full) {
      tr.t = 0;
      const it = M.makeItem(W.types.trap);
      it.position.copy(tr.m.cage.getWorldPosition(_v)).add(new THREE.Vector3(0, 0.4, 0)); scene.add(it);
      puff(it.position.clone(), 0.25, 0.6, 0xe8fbff);
      tr.store.add(it, 0.4);
    }
    tr.store.update(dt);
  }
  const ck = W.cooker;
  if (ck) {
    const busy = ck.in.n > 0 && !ck.out.full;
    if (busy) {
      ck.t += dt * cookMult();
      ck.smokeT -= dt;
      if (ck.smokeT <= 0) { ck.smokeT = 0.35; puff(new THREE.Vector3(ck.x + (W.br.cookerKey === 'grill' ? 0.4 : 0), W.br.cookerKey === 'grill' ? 1.9 : 1.2, ck.z - 0.2), 0.3, 1.4, 0xdddddd); }
      if (ck.t >= ECON.cookTime) {
        ck.t = 0;
        const raw = ck.in.take(); flyAway(raw, () => new THREE.Vector3(ck.x, 0.9, ck.z), 0.2);
        const it = M.makeItem(W.types.cooked); it.position.set(ck.x, 1.0, ck.z); scene.add(it);
        ck.out.add(it, 0.3);
      }
    }
    ck.m.glow.material.opacity = busy ? 0.6 + Math.sin(gameTime * 18) * 0.25 : 0.25;
    ck.in.update(dt); ck.out.update(dt);
  }
  for (const c of Object.values(W.counters)) c.store.update(dt);
  W.cash.update(dt);
}

// ─── player ─────────────────────────────────────────────────
const keys = {};
addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; });
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
let joy = null;
const joyBase = document.createElement('div'), joyKnob = document.createElement('div');
Object.assign(joyBase.style, { position: 'fixed', width: '116px', height: '116px', margin: '-58px 0 0 -58px', borderRadius: '50%', background: 'rgba(255,255,255,.22)', border: '3px solid rgba(255,255,255,.65)', display: 'none', pointerEvents: 'none', zIndex: 2 });
Object.assign(joyKnob.style, { position: 'fixed', width: '52px', height: '52px', margin: '-26px 0 0 -26px', borderRadius: '50%', background: 'rgba(255,255,255,.9)', boxShadow: '0 3px 0 rgba(0,0,0,.2)', display: 'none', pointerEvents: 'none', zIndex: 2 });
document.body.append(joyBase, joyKnob);
canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  if (joy) return;
  joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  joyBase.style.display = joyKnob.style.display = 'block';
  joyBase.style.left = e.clientX + 'px'; joyBase.style.top = e.clientY + 'px';
  joyKnob.style.left = e.clientX + 'px'; joyKnob.style.top = e.clientY + 'px';
});
canvas.addEventListener('pointermove', (e) => {
  if (!joy || e.pointerId !== joy.id) return;
  joy.x = e.clientX; joy.y = e.clientY;
  const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy), k = d > 50 ? 50 / d : 1;
  joyKnob.style.left = (joy.ox + dx * k) + 'px'; joyKnob.style.top = (joy.oy + dy * k) + 'px';
});
const endJoy = (e) => { if (joy && e.pointerId === joy.id) { joy = null; joyBase.style.display = joyKnob.style.display = 'none'; } };
canvas.addEventListener('pointerup', endJoy); canvas.addEventListener('pointercancel', endJoy);
addEventListener('keydown', initAudio, { once: true });

function inputVec() {
  let x = 0, z = 0;
  if (joy) { const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy); if (d > 8) { const m = Math.min(d, 50) / 50; x = dx / d * m; z = dy / d * m; } }
  if (keys.a || keys.arrowleft) x -= 1; if (keys.d || keys.arrowright) x += 1;
  if (keys.w || keys.arrowup) z -= 1; if (keys.s || keys.arrowdown) z += 1;
  const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  return { x, z, m: Math.min(1, l) };
}
function free(x, z) {
  let ok = false;
  for (const r of WALK) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { ok = true; break; }
  if (!ok) return false;
  for (const o of W.obstacles) if (x > o.x0 - R && x < o.x1 + R && z > o.z0 - R && z < o.z1 + R) return false;
  return true;
}
function tryMove(p, dx, dz) {
  const nx = p.x + dx, nz = p.z + dz;
  if (!free(p.x, p.z) || free(nx, nz)) { p.x = nx; p.z = nz; return; }
  const len = Math.hypot(dx, dz);
  const o = W.obstacles.find((o) => nx > o.x0 - R && nx < o.x1 + R && nz > o.z0 - R && nz < o.z1 + R);
  if (o) {
    // which face are we against? outside the obstacle's z band → a north/south face (slide along x)
    const alongX = p.z <= o.z0 - R || p.z >= o.z1 + R;
    const f = alongX ? dz : dx, a = alongX ? dx : dz;
    const go = (sx, sz) => { if (!free(p.x + sx, p.z + sz)) return false; p.x += sx; p.z += sz; return true; };
    // 1) already past the end of the face: keep going forward, round the corner
    if (Math.abs(f) > 1e-6 && go(alongX ? 0 : Math.sign(f) * len, alongX ? Math.sign(f) * len : 0)) return;
    // 2) slide along the face at full speed: follow the stick's sideways part, or,
    //    when pushing straight in, go round the nearer end of a short obstacle
    //    (and stick with that choice so the player never dithers on the spot)
    let sg = 0;
    const sticky = p.slipO === o && p.slipFace === alongX && gameTime - p.slipAt <= 0.6 && p.slipS;
    if (sticky && Math.sign(a) !== p.slipS && Math.abs(a) < 1.5 * Math.abs(f)) sg = p.slipS; // already going round: a slight pull back does not undo it
    else if (Math.abs(a) > 0.25 * Math.abs(f)) sg = Math.sign(a);
    else {
      const lo = alongX ? p.x - (o.x0 - R) : p.z - (o.z0 - R), hi = alongX ? (o.x1 + R) - p.x : (o.z1 + R) - p.z;
      if (p.slipO !== o || p.slipFace !== alongX || gameTime - p.slipAt > 0.6) {
        // nearer end first, but only if there is ground to walk on past it (not the sea, not another prop)
        const past = (sgn) => alongX ? free(sgn < 0 ? o.x0 - R - 0.05 : o.x1 + R + 0.05, p.z) : free(p.x, sgn < 0 ? o.z0 - R - 0.05 : o.z1 + R + 0.05);
        const first = lo < hi ? -1 : 1;
        p.slipS = Math.min(lo, hi) >= 1.8 && Math.max(lo, hi) >= 1.8 ? 0 : past(first) ? first : past(-first) ? -first : 0;
      }
      sg = p.slipS;
    }
    p.slipO = o; p.slipFace = alongX; p.slipAt = gameTime; p.slipS = sg;
    if (sg && go(alongX ? sg * len : 0, alongX ? 0 : sg * len)) return;
  }
  if (free(nx, p.z)) { p.x = nx; return; }
  if (free(p.x, nz)) p.z = nz;
}
let cashT = 0;
function updatePlayer(dt) {
  const v = inputVec();
  const sp = playerSpeed() * v.m;
  if (v.m > 0.05) {
    // small sub-steps, so a slow frame (low-end phone) never jumps the player around corners
    const step = sp * dt, n = Math.max(1, Math.ceil(step / 0.08));
    for (let i = 0; i < n; i++) tryMove(player.pos, v.x * step / n, v.z * step / n);
    player.face(Math.atan2(v.x, v.z), dt);
  }
  player.speedNow = sp;

  // item transfers with stations
  player.xferT -= dt;
  if (player.xferT <= 0) {
    for (const z of W.zones) {
      if ((player.pos.x - z.x) ** 2 + (player.pos.z - z.z) ** 2 > z.r * z.r) continue;
      // until the cooked-food counter exists the grill neither eats fish nor hands out food nobody can sell
      if (z.cook && !W.counters.cooked) continue;
      if (z.kind === 'pick' && player.stack.n < playerCap() && z.store.n > 0) {
        player.stack.add(z.store.take()); sfx.pick(player.stack.n); player.xferT = ECON.transferEvery; S.tut.picked = true; break;
      }
      if (z.kind === 'drop') {
        const type = z.store.accept;
        if (z.store.accepts(type) && player.stack.count(type) > 0) {
          z.store.add(player.stack.take(type)); sfx.drop(z.store.n); player.xferT = ECON.transferEvery; S.tut.stocked = true; break;
        }
      }
      if (z.kind === 'trash' && player.stack.n > 0) {
        flyAway(player.stack.take(), () => new THREE.Vector3(L.trash[0], 0.8, L.trash[1]), 0.2); sfx.drop(0); player.xferT = 0.1; break;
      }
    }
  }
  // cash pickup
  cashT -= dt;
  const cz = W.register.cashZone;
  if (cashT <= 0 && Math.hypot(player.pos.x - cz.x, player.pos.z - cz.z) < cz.r && (W.cash.n > 0 || W.cash.extra > 0)) {
    cashT = 0.03;
    if (W.cash.n > 0) {
      const it = W.cash.take(); const val = it.userData.value || 0;
      flyAway(it, () => player.chest(), 0.18, () => { addMoney(val); sfx.coin(); });
    }
    if (W.cash.n === 0 && W.cash.extra > 0) { addMoney(W.cash.extra); W.cash.extra = 0; sfx.cash(); }
    S.tut.cashed = true;
  }
  player.tick(dt);
}

// ─── staff AI ───────────────────────────────────────────────
function sourcesFor(type) {
  const role = W.roleOf[type], out = [];
  if (role === 'raw') for (const s of W.spots) out.push({ store: s.bucket, x: s.x, z: -1.5 });
  if (role === 'trap') for (const tr of W.traps) out.push({ store: tr.store, x: tr.x - 1.05, z: tr.z });
  if (role === 'cooked' && W.cooker) out.push({ store: W.cooker.out, x: W.cooker.x + 1.05, z: W.cooker.z + 1.0 });
  return out;
}
function consumers() {
  const out = [];
  for (const c of Object.values(W.counters)) out.push({ key: 'c_' + c.role, store: c.store, type: c.type, x: c.x, z: c.z + 1.25 });
  if (W.cooker && W.counters.cooked) out.push({ key: 'cook', store: W.cooker.in, type: W.types.raw, x: W.cooker.x - 1.05, z: W.cooker.z + 1.0 });
  return out;
}
function carrierThink(cr) {
  const a = cr.a;
  if (cr.task && cr.task.dst) W.reserve[cr.task.dst.key] = Math.max(0, (W.reserve[cr.task.dst.key] || 1) - 1);
  cr.task = null;
  if (a.stack.n > 0) {
    const type = a.stack.items[0].userData.type;
    if (type === 'bag') { a.stack.take(); return carrierThink(cr); }
    const opts = consumers().filter((k) => k.type === type && k.store.accepts(type)).sort((p, q) => p.store.n / p.store.cap - q.store.n / q.store.cap);
    if (opts.length) { cr.task = { kind: 'drop', dst: opts[0], type }; W.reserve[opts[0].key] = (W.reserve[opts[0].key] || 0) + 1; }
    else cr.task = { kind: 'wait', t: 0.8 };
    return;
  }
  let best = null, bestScore = Infinity;
  for (const k of consumers()) {
    const fill = (k.store.n + 2 * (W.reserve[k.key] || 0)) / k.store.cap;
    if (fill >= 1) continue;
    for (const s of sourcesFor(k.type)) {
      const have = s.store.count(k.type); if (!have) continue;
      const score = fill * 3 - have * 0.15 + Math.hypot(a.pos.x - s.x, a.pos.z - s.z) * 0.02;
      if (score < bestScore) { bestScore = score; best = { k, s }; }
    }
  }
  if (best) { cr.task = { kind: 'pick', src: best.s, dst: best.k, type: best.k.type }; W.reserve[best.k.key] = (W.reserve[best.k.key] || 0) + 1; }
  else cr.task = { kind: 'wait', t: 0.6 };
}
function updateCarriers(dt) {
  for (const cr of [...W.carriers]) {
    const a = cr.a, sp = staffSpeed();
    if (cr.temp) {
      cr.temp -= dt;
      if (cr.temp <= 0) { removeCarrier(cr); boosts.helperCd = MONEY.helperCooldown; sfx.tap(); continue; }
      const html = `<div class="helperTag">${UI.icon('clock')}${UI.clock(cr.temp)}</div>`;
      if (html !== cr.tagKey) { cr.tag.innerHTML = html; cr.tagKey = html; }
      const s2 = toScreen(a.pos.x, 2.0, a.pos.z); UI.placeTag(cr.tag, s2.x, s2.y, s2.on);
    }
    if (!cr.task) carrierThink(cr);
    const tk = cr.task;
    a.xferT -= dt;
    if (tk.kind === 'wait') {
      a.moveTo(L.helperHome[0] + cr.id * 0.9, L.helperHome[1], sp, dt) && (a.speedNow = 0);
      tk.t -= dt; if (tk.t <= 0) carrierThink(cr);
    } else if (tk.kind === 'pick') {
      if (a.moveTo(tk.src.x, tk.src.z, sp, dt)) {
        a.speedNow = 0;
        if (a.xferT <= 0) {
          if (a.stack.n < staffCap() && tk.src.store.count(tk.type) > 0) { a.stack.add(tk.src.store.take(tk.type)); a.xferT = 0.14; }
          else if (a.stack.n > 0) { tk.kind = 'drop'; }
          else carrierThink(cr);
        }
      }
    } else if (tk.kind === 'drop') {
      if (a.moveTo(tk.dst.x, tk.dst.z, sp, dt)) {
        a.speedNow = 0;
        if (a.xferT <= 0) {
          if (a.stack.count(tk.type) > 0 && tk.dst.store.accepts(tk.type)) { tk.dst.store.add(a.stack.take(tk.type)); a.xferT = 0.14; }
          else carrierThink(cr);
        }
      }
    }
    a.tick(dt);
  }
  if (W.cashier) W.cashier.tick(dt);
}

// ─── guide arrow & hints ────────────────────────────────────
function guide() {
  const tut = S.tut;
  const learning = !(tut.picked && tut.stocked && tut.served && tut.cashed && tut.built);
  const reg = W.register;
  let target = null, hint = null;
  const carryType = player.stack.items.find((i) => i.userData.type !== 'bag');
  if (learning) {
    if (carryType) {
      const type = carryType.userData.type;
      const k = consumers().find((c) => c.type === type && !c.store.full);
      if (k) { target = [k.x, k.z - 0.6]; hint = 'h_stock'; }
    }
    if (!target && reg.line[0] && reg.line[0].atHead && !W.cashier && Math.hypot(player.pos.x - reg.serve.x, player.pos.z - reg.serve.z) > reg.serve.r) { target = [reg.serve.x, reg.serve.z]; hint = 'h_serve'; }
    if (!target && (W.cash.n > 0 || W.cash.extra > 0)) { target = [reg.cashZone.x, reg.cashZone.z]; hint = 'h_cash'; }
    if (!target) { const mk = W.markers.find((m) => m.u.kind !== 'branch' && S.money >= unlockCost(m.u) - (S.paid[m.u.id] || 0)); if (mk) { target = [mk.x, mk.z]; hint = 'h_build'; } }
    if (!target && !carryType) { const s = W.spots.find((q) => q.bucket.n > 0) || W.spots[0]; target = [s.x, s.z]; hint = 'h_catch'; }
  } else {
    const mk = W.markers.find((m) => S.money >= unlockCost(m.u) - (S.paid[m.u.id] || 0) && Math.hypot(player.pos.x - m.x, player.pos.z - m.z) > 1.2);
    if (mk) target = [mk.x, mk.z];
    else if (W.golden && W.golden.state === 'wait' && !W.golden.asked) target = [W.golden.a.pos.x, W.golden.a.pos.z];
    const cashierRow = UPGRADES.find((u) => u.id === 'cashier');
    if (!W.cashier && cashierRow.req(S) && reg.line.length >= 4) hint = 'h_hire';
  }
  const pname = (role) => { const n = t('p_' + W.types[role]); return getLang() === 'tr' ? n.toLocaleLowerCase('tr') : n.toLowerCase(); };
  UI.setHint(hint ? t(hint, { p: pname(hint === 'h_stock' && carryType ? W.roleOf[carryType.userData.type] : 'raw') }) : null);
  const ar = W.arrow;
  if (target) {
    ar.visible = true; ar.position.set(target[0], 1.6 + Math.abs(Math.sin(gameTime * 4)) * 0.5, target[1]); ar.rotation.y += 0.04;
    const s = toScreen(target[0], 1, target[1]);
    if (!s.on) {
      const cx = innerWidth / 2, cy = innerHeight / 2;
      let dx = s.rx - cx, dy = s.ry - cy; if (s.behind) { dx = -dx; dy = -dy; }
      const ang = Math.atan2(dy, dx), m = 46;
      const k = Math.min((cx - m) / Math.abs(Math.cos(ang) || 1e-6), (cy - m) / Math.abs(Math.sin(ang) || 1e-6));
      UI.edgeArrow(true, cx + Math.cos(ang) * k, cy + Math.sin(ang) * k, ang);
    } else UI.edgeArrow(false);
  } else { ar.visible = false; UI.edgeArrow(false); }
}

// ─── boosts / ads / offline ─────────────────────────────────
let offerT = 45;
function boostOffer() {
  const kinds = [];
  if (boosts.speed <= 0) kinds.push('speed');
  if (boosts.cap <= 0) kinds.push('cap');
  kinds.push('cash');
  if (helperReady()) kinds.push('helper');
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const cashAmt = Math.max(30 * W.br.priceMult, Math.round(S.ema * 45));
  const o = kind === 'speed' ? { icon: 'shoe', label: t('boost_speed') } : kind === 'cap' ? { icon: 'bag', label: t('boost_cap') }
    : kind === 'helper' ? { icon: 'helper', label: t('boost_helper') } : { icon: 'cash', label: `${t('boost_cash')}<br>${UI.fmt(cashAmt)}` };
  o.life = ECON.boostOfferLife;
  UI.showOffer(o, () => watchAd('offer_' + kind, o.label.replace('<br>', ' '), () => {
    sfx.boost(); buzz(40);
    if (kind === 'speed') boosts.speed = ECON.boostSpeedTime;
    else if (kind === 'cap') boosts.cap = ECON.boostCapTime;
    else if (kind === 'helper') startTempHelper();
    else cashRain(cashAmt);
  }));
}
function updateBoosts(dt) {
  boosts.speed = Math.max(0, boosts.speed - dt); boosts.cap = Math.max(0, boosts.cap - dt);
  if (boosts.income > 0) { boosts.income -= dt; if (boosts.income <= 0) { boosts.income = 0; boosts.incomeCd = MONEY.incomeBoostCooldown; } }
  else boosts.incomeCd = Math.max(0, boosts.incomeCd - dt);
  boosts.topupCd = Math.max(0, boosts.topupCd - dt);
  if (!W.carriers.some((c) => c.temp)) boosts.helperCd = Math.max(0, boosts.helperCd - dt);
  const act = [];
  if (boosts.speed > 0) act.push({ icon: 'shoe', left: boosts.speed });
  if (boosts.cap > 0) act.push({ icon: 'bag', left: boosts.cap });
  UI.renderBoosts(act);
  UI.renderIncome(incomeState(), onIncomeBtn);
  const visible = UI.tickOffer();
  if (!visible && S.tut.built && !UI.modalOpen()) {
    offerT -= dt;
    if (offerT <= 0) { offerT = ECON.boostOfferEvery[0] + Math.random() * (ECON.boostOfferEvery[1] - ECON.boostOfferEvery[0]); boostOffer(); }
  }
}
function offlineEarnings(awaySec) {
  if (lvl('cashier') === 0) return;
  const away = awaySec != null ? awaySec : (Date.now() - (S.lastSeen || Date.now())) / 1000;
  if (away < 60) return;
  const night = Mon.meta.perks.night, capS = night ? PREMIUM.nightCap : ECON.offlineMaxSeconds;
  const earned = Math.floor(S.ema * Math.min(away, capS) * ECON.offlineRate * (night ? PREMIUM.nightRate : 1));
  if (earned < 1) return;
  const k = MONEY.offlineAdMult;
  UI.modal({
    title: t('welcome'),
    body: `${t('offline_away', { t: UI.dur(away) })}<br>${t('offline_earned')}<div class="big">${UI.icon('cash')}${UI.fmt(earned)}</div><div class="buyNote">${night ? t('pr_night_on', { h: capS / 3600, r: PREMIUM.nightRate }) : t('offline_cap', { h: capS / 3600 }) + ' · ' + t('pr_night_hint', { h: PREMIUM.nightCap / 3600 })}</div>`,
    buttons: [
      { html: `${UI.icon('ad')} ${t('collect3')} · ${UI.fmt(earned * k)}`, cls: 'gold', onClick: () => watchAd('offline', '×' + k + ' · $' + UI.fmt(earned * k), () => cashRain(earned * k)).then((ok) => { if (!ok) { addMoney(earned); save(); } }) },
      { label: t('collect'), cls: 'primary', onClick: () => { addMoney(earned); sfx.cash(); save(); } },
      ...(night ? [] : [{ html: `${UI.icon('moon')} ${t('pr_perk_night')} · ${Mon.priceOf('perk_night')}`, cls: 'night', onClick: () => { addMoney(earned); save(); buyProduct('perk_night'); } }]),
    ],
  });
}

// ─── rewarded ads ───────────────────────────────────────────
// every rewarded ad goes through here: pause, play, reward, count it
async function watchAd(placement, rewardLabel, onReward) {
  initAudio();
  // Captain's Club: the reward comes without the ad
  const vip = Prem.vipActive();
  const ok = vip ? Mon.skipAd() : await Mon.rewarded(placement, rewardLabel);
  if (ok && vip) UI.toast(t('pr_vip_skip'));
  if (ok) {
    onReward();
    // the beach outfit is a gift for watching a few ads
    if (Mon.meta.ads >= MONEY.beachAdsNeeded && !Mon.owns('beach')) {
      Mon.own('beach'); Mon.saveMeta();
      setTimeout(() => UI.toast(t('outfit_new', { o: t('o_beach') })), 600);
    }
    save(); refreshShop();
  }
  return ok;
}
// a shower of cash bills that fly into the player's pocket
function cashRain(amount) {
  amount = Math.round(amount);
  const n = 14, part = amount / n;
  for (let i = 0; i < n; i++) {
    const c = M.makeItem('cash');
    const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * 1.6;
    c.position.set(player.pos.x + Math.cos(a) * r, 3.5 + Math.random() * 2.5, player.pos.z + Math.sin(a) * r);
    c.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    scene.add(c);
    flyAway(c, () => player.chest(), 0.45 + i * 0.05, () => { addMoney(part); sfx.coin(); });
  }
  sfx.cash(); buzz(30);
  burst(player.chest().add(new THREE.Vector3(0, 1, 0)), 16);
  floatText(player.chest().add(new THREE.Vector3(0, 1.6, 0)), '+' + UI.fmt(amount), 'new');
}

// 2× income button
function incomeState() {
  if (!S.tut.built) return { mode: 'hidden' };
  if (boosts.income > 0) return { mode: 'active', left: boosts.income };
  if (boosts.incomeCd > 0) return { mode: 'cool', left: boosts.incomeCd };
  return { mode: 'ready' };
}
function onIncomeBtn() {
  initAudio();
  const st = incomeState();
  if (st.mode !== 'ready') { sfx.tap(); UI.toast(st.mode === 'active' ? t('active', { t: UI.clock(st.left) }) : t('ad_wait', { t: UI.clock(st.left) })); return; }
  watchAd('income2x', `${t('boost_income')} · ${UI.dur(MONEY.incomeBoostTime)}`, () => {
    boosts.income = MONEY.incomeBoostTime; sfx.boost(); buzz(40);
    floatText(player.chest().add(new THREE.Vector3(0, 1.4, 0)), '2× $$$', 'new');
  });
}

// temporary helper
const helperReady = () => S.tut.built && !W.carriers.some((c) => c.temp) && boosts.helperCd <= 0;
function startTempHelper() {
  if (W.carriers.some((c) => c.temp)) return;
  const cr = createCarrier(MONEY.helperTime);
  burst(cr.a.chest(), 12); sfx.build();
}
function tempHelperRow() {
  const tmp = W.carriers.find((c) => c.temp);
  const row = { id: 'tempHelper', group: 'staff', icon: 'helper', name: t('up_tempHelper'), desc: t('up_tempHelper_d'), level: 0, max: 1, cost: 0, afford: false, special: true };
  if (!S.tut.built) row.state = 'locked';
  else if (tmp) { row.state = 'wait'; row.waitLabel = UI.clock(tmp.temp); }
  else if (boosts.helperCd > 0) { row.state = 'wait'; row.waitLabel = '⏱ ' + UI.clock(boosts.helperCd); }
  else row.state = 'ad';
  return row;
}

// ─── golden customer ────────────────────────────────────────
let goldT = MONEY.goldenEvery[0];
const goldenReward = () => nice(Math.max(MONEY.goldenMinReward * W.br.priceMult, incomeRate() * MONEY.goldenRewardSec));
function spawnGolden() {
  const model = M.customersReady() ? Math.floor(Math.random() * M.CUSTOMER_MODELS.length) : null;
  const a = model != null ? new Actor(0, { model }) : new Actor(0xffc93c, { hat: true, hatColor: 0xffd700 });
  a.pos.set(L.spawn[0], 0, L.spawn[1] + 1);
  const fx = M.makeGoldenFx(); fx.crown.position.y = model != null ? 1.62 : 1.58;
  a.root.add(fx.crown, fx.ring);
  const tag = UI.makeTag('', ''); W.tags.push(tag);
  tag.addEventListener('click', () => openGolden());
  W.golden = { a, fx, tag, tagKey: '', path: [[L.road[0], L.road[1]], L.outside, L.door, [-6.6, 0.7]], state: 'enter', stay: MONEY.goldenStay, sparkT: 0, say: '', sayT: 0, asked: false, cool: 0 };
}
function goldenSay(key) { const g = W.golden; const pool = lines(key); g.say = pool[Math.floor(Math.random() * pool.length)]; g.sayT = 2.6; }
function goldenLeave(happy) {
  const g = W.golden; if (!g || g.state === 'leave') return;
  g.state = 'leave'; g.path = [L.door, L.outside, [L.road[0], L.road[1]], L.exit];
  if (happy) goldenSay('say_golden_bye');
}
function openGolden() {
  const g = W.golden;
  if (!g || g.state === 'leave' || g.asked || g.cool > 0 || UI.modalOpen() || Mon.adBusy()) return;
  initAudio(); g.asked = true; sfx.tap();
  const amt = goldenReward();
  UI.modal({
    title: t('gold_title'),
    body: `<div class="gift">${UI.icon('crown')}</div>${t('gold_body')}<div class="big">${UI.icon('cash')}${UI.fmt(amt)}</div>`,
    buttons: [
      { html: `${UI.icon('ad')} ${t('gold_take')}`, cls: 'gold', onClick: () => watchAd('golden', `${t('gold_reward')} · $${UI.fmt(amt)}`, () => {
        const g2 = W.golden;
        if (g2) { const from = g2.a.chest(); burst(from.clone().add(new THREE.Vector3(0, 0.8, 0)), 22); }
        cashRain(amt); goldenLeave(true); Prem.addXp(PREMIUM.xp.golden);
      }).then((ok) => { if (!ok && W.golden === g) { g.asked = false; g.cool = 4; } }) },
      { label: t('gold_no'), onClick: () => goldenLeave(false) },
    ],
  });
}
function updateGolden(dt) {
  const g = W.golden;
  if (!g) {
    if (!S.tut.built) return;
    goldT -= dt;
    if (goldT <= 0 && !UI.modalOpen()) { goldT = MONEY.goldenEvery[0] + Math.random() * (MONEY.goldenEvery[1] - MONEY.goldenEvery[0]); spawnGolden(); }
    return;
  }
  const a = g.a;
  g.cool = Math.max(0, g.cool - dt);
  if (g.path.length) { const [px, pz] = g.path[0]; if (a.moveTo(px, pz, ECON.customerSpeed * 1.15, dt)) g.path.shift(); a.pos.y = 0; }
  else if (g.state === 'enter') { g.state = 'wait'; goldenSay('say_golden'); UI.toast(t('gold_arrived')); sfx.boost(); }
  else if (g.state === 'wait') {
    a.speedNow = 0;
    a.face(Math.atan2(player.pos.x - a.pos.x, player.pos.z - a.pos.z), dt);
    a.pos.y = Math.abs(Math.sin(gameTime * 4)) * 0.15;
    if (!UI.modalOpen()) g.stay -= dt;
    if (g.stay <= 0) goldenLeave(false);
    else if (Math.hypot(player.pos.x - a.pos.x, player.pos.z - a.pos.z) < 1.5 && !UI.panelOpen()) openGolden();
  } else if (g.state === 'leave') {
    a.root.removeFromParent(); g.tag.remove(); W.tags.splice(W.tags.indexOf(g.tag), 1); W.golden = null; return;
  }
  g.fx.crown.rotation.y += dt * 2;
  g.fx.ring.scale.setScalar(1 + Math.sin(gameTime * 5) * 0.1);
  g.sparkT -= dt;
  if (g.sparkT <= 0) { g.sparkT = 0.2; puff(new THREE.Vector3(a.pos.x + (Math.random() - 0.5) * 0.9, 0.4 + Math.random() * 1.3, a.pos.z + (Math.random() - 0.5) * 0.9), 0.14, 1.1, 0xffe066); }
  if (g.sayT > 0) g.sayT -= dt;
  a.tick(dt);
  // tag: a speech balloon now and then, and a "tap me" pill while it waits
  let html = '';
  if (g.sayT > 0) html += `<div class="speech happy"><span class="em">🤑</span>${g.say}</div>`;
  if (g.state !== 'leave' && !g.asked) html += `<div class="gpill">${UI.icon('crown')}${t('gold_tap')}</div>`;
  html = html ? `<div class="goldTag">${html}</div>` : '';
  if (html !== g.tagKey) { g.tag.innerHTML = html; g.tagKey = html; }
  const sc = toScreen(a.pos.x, 2.15, a.pos.z);
  if (html) sc.x = THREE.MathUtils.clamp(sc.x, 82, innerWidth - 82);
  UI.placeTag(g.tag, sc.x, sc.y, !!html && sc.on);
}

// ─── forced ads and the starter pack, only at natural breaks ─
// ─── instant offers when the player is stuck ────────────────
let rescueAt = -1e9;
const quietNow = () => UI.modalOpen() || Mon.adBusy() || Prem.promoOpen() || Sea.isActive() || Sea.introOpen() || branchMoving;
// short on money: quick cash, the ad top-up when it fits, bigger packs one tap away
function showRescue(need, what, fromPanel = false, ad = null) {
  if (!S.tut.built || need < 1 || Mon.meta.play < 60) return;
  // a tap on something too dear always answers; the automatic pop-up keeps a polite gap
  if ((!fromPanel && gameTime - rescueAt < PREMIUM.stuckCooldown) || UI.modalOpen() || Mon.adBusy() || Prem.promoOpen() || Sea.isActive()) return;
  rescueAt = gameTime;
  if (!fromPanel) UI.closePanel();
  Prem.openPromo('rescue', { need: Math.ceil(need), what, adOk: !!ad, adAmount: ad ? ad.amount : 0, onAd: ad ? ad.onAd : null });
}
// customers storming out: offer a hand (a helper, then speed, then the club)
let angryAt = [], angryOfferAt = -1e9;
function checkAngry() {
  angryAt = angryAt.filter((x) => gameTime - x < 90);
  if (angryAt.length < 3 || gameTime - angryOfferAt < 300 || quietNow() || UI.panelOpen()) return;
  angryOfferAt = gameTime; angryAt = [];
  const pk = Mon.meta.perks;
  const k = !pk.helper ? 'perk_helper' : !pk.turbo ? 'perk_turbo' : !Prem.vipActive() ? 'vip' : null;
  if (k) Prem.openPromo(k, { reason: 'angry' });
}
// one pop-up offer now and then, at a natural break
function showPromo() {
  const m = Mon.meta, pr = m.promos;
  if (m.play - m.promoAt < PREMIUM.promoEvery) return false;
  let k = null;
  if (Prem.piggyFill() >= 1 && pr.piggy !== m.piggyBroken) { k = 'piggy'; pr.piggy = m.piggyBroken; }
  else if (Prem.passTier() >= 1 && !pr.pass && !m.pass.prem) { k = 'pass'; pr.pass = 1; }
  else if (m.play >= 1500 && !pr.pro && Prem.bundleShown('bundle_pro')) { k = 'bundle_pro'; pr.pro = 1; }
  else if (m.play >= 2400 && !pr.vip && !Prem.vipActive()) { k = 'vip'; pr.vip = 1; }
  else if (m.play >= 3600 && !pr.mega && Prem.bundleShown('bundle_mega')) { k = 'bundle_mega'; pr.mega = 1; }
  else if (m.play >= 1200 && pr.deal !== new Date().toDateString() && !Prem.dealBought()) { k = 'deal'; pr.deal = new Date().toDateString(); }
  if (!k) return false;
  m.promoAt = m.play; Mon.saveMeta();
  Prem.openPromo(k);
  return true;
}
let upsellShown = false;
function naturalBreak() {
  if (UI.modalOpen() || Mon.adBusy() || !W || Sea.isActive() || Sea.introOpen() || Prem.promoOpen()) return;
  const m = Mon.meta;
  if (!m.starter && !m.starterSeen && m.play >= MONEY.starterAfter) { m.starterSeen = true; Mon.saveMeta(); showStarterPopup(); return; }
  if (showPromo()) return;
  if (m.noAds || m.play < MONEY.interFirstAfter || m.play - m.lastAd < MONEY.interEvery) return;
  UI.toast(t('ad_break'));
  setTimeout(async () => {
    if (UI.modalOpen() || Mon.adBusy() || Mon.meta.noAds) return;
    const r = await Mon.interstitial();
    if (r === 'remove') buyProduct('noads');
    else if (Mon.meta.inters % 3 === 0 && !upsellShown && !Mon.meta.noAds && !UI.modalOpen()) { upsellShown = true; showUpsell(); }
  }, 1100);
}
const starterCash = () => MONEY.starterCash * W.br.costMult;
function starterList() {
  return `<div class="stList"><div>${UI.icon('noads')}${t('starter_i1')}</div><div>${UI.icon('cash')}${t('starter_i2', { m: '$' + UI.fmt(starterCash()) })}</div><div><span class="ico">${UI.outfitSvg('pirate')}</span>${t('starter_i3')}</div></div>`;
}
function showStarterPopup() {
  UI.modal({
    title: t('p_starter'),
    body: `<div class="gift">${UI.icon('gift')}</div><b>${t('once_only')}</b>${starterList()}`,
    buttons: [
      { html: `${Mon.priceOf('starter')}`, cls: 'primary', onClick: () => buyProduct('starter') },
      { label: t('starter_later') },
    ],
  });
}
function showUpsell() {
  UI.modal({
    title: t('upsell_title'),
    body: `<div class="gift">${UI.icon('noads')}</div>${t('upsell_body')}`,
    buttons: [
      { html: `${t('p_noads')} · ${Mon.priceOf('noads')}`, cls: 'primary', onClick: () => buyProduct('noads') },
      { label: t('starter_later') },
    ],
  });
}

// ─── in-app purchases ───────────────────────────────────────
const packAmount = (k) => nice(Math.max(MONEY.cashPacks[k].base * W.br.costMult, incomeRate() * MONEY.cashPacks[k].sec));
const warpAmount = (k) => nice(incomeRate() * MONEY.warps[k]);
function productName(key) {
  if (key.startsWith('outfit_')) return t('o_' + key.slice(7));
  if (key.startsWith('theme_')) return t('th_' + key.slice(6));
  return t('p_' + key);
}
async function buyProduct(key) {
  initAudio();
  const ok = await Mon.buy(key, productName(key));
  if (ok) { grant(key); if (PRODUCTS[key] && PRODUCTS[key].type === 'sub') Mon.syncSubs().then(() => Prem.refreshHud(true)); }
  return ok;
}
// restore = true: the store gave back something bought earlier (no cash, no re-equip)
function grant(key, restore = false) {
  const m = Mon.meta;
  if (Prem.grant(key, restore)) {
    // premium extras (premium.js) did the work
  } else if (key === 'starter') {
    m.starter = true; m.noAds = true; Mon.own('pirate');
    if (!restore) {
      m.outfit = 'pirate'; applyOutfit(); cashRain(starterCash());
      setTimeout(() => UI.modal({ title: t('pack_open'), body: `<div class="gift">${UI.icon('gift')}</div>${starterList()}`, buttons: [{ label: t('ok'), cls: 'primary' }] }), 900);
    }
  } else if (key === 'noads') m.noAds = true;
  else if (key === 'x2') m.x2 = true;
  else if (key === 'deepsea') Sea.onUnlocked(restore);
  else if (key in MONEY.cashPacks) cashRain(packAmount(key));
  else if (key in MONEY.warps) cashRain(warpAmount(key));
  else if (key.startsWith('outfit_')) { const id = key.slice(7); Mon.own(id); if (!restore) { m.outfit = id; applyOutfit(); } }
  else if (key.startsWith('theme_')) { const id = key.slice(6); Mon.own(id); if (!restore) { m.theme = id; applyTheme(); } }
  Mon.saveMeta(); save();
  if (!restore) { sfx.build(); buzz(40); burst(player.chest().add(new THREE.Vector3(0, 0.8, 0)), 20); UI.toast(t('thanks')); }
  refreshShop();
}
// the lasting parts of a bundle
function grantBase(k, restore) {
  const m = Mon.meta;
  if (k === 'x2') m.x2 = true;
  else if (k === 'noads') m.noAds = true;
  else if (k === 'deepsea') { if (!Sea.owned()) Sea.onUnlocked(restore); }
  else if (k.startsWith('outfit_')) { const id = k.slice(7); Mon.own(id); if (!restore) { m.outfit = id; applyOutfit(); } }
}
// permanent perks that live in the world: the golden helper and the cashier cat
function applyPerks(fx = true) {
  const pk = Mon.meta.perks;
  if (pk.helper && !W.carriers.some((c) => c.gold)) { const cr = createCarrier(0, true); if (fx) { burst(cr.a.chest(), 16); sfx.build(); } }
  if (pk.cat && !W.cat) {
    const cz = W.register.cashZone;
    const cat = M.makeCat(); cat.position.set(cz.x + 1.15, 0, cz.z - 0.55); cat.rotation.y = -0.5;
    W.group.add(cat); W.cat = { m: cat, t: 0, hop: 0 };
    if (fx) { popIn(cat); burst(new THREE.Vector3(cat.position.x, 0.6, cat.position.z), 14); }
  }
}
// the cashier cat sweeps the cash tray into the player's pocket
let catT = 0;
function updateCat(dt) {
  const c = W.cat; if (!c) return;
  c.t += dt; c.hop = Math.max(0, c.hop - dt * 3);
  c.m.userData.tail.rotation.z = Math.sin(c.t * 3) * 0.5;
  c.m.userData.head.rotation.y = Math.sin(c.t * 0.9) * 0.35;
  c.m.position.y = Math.sin(c.hop * Math.PI) * 0.25;
  catT -= dt;
  if (catT > 0 || (W.cash.n === 0 && W.cash.extra <= 0)) return;
  catT = PREMIUM.catEvery;
  const to = () => new THREE.Vector3(c.m.position.x, 0.6, c.m.position.z);
  if (W.cash.n > 0) {
    const it = W.cash.take(); const val = it.userData.value || 0;
    flyAway(it, to, 0.22, () => { addMoney(val); if (Math.random() < 0.3) sfx.coin(); });
    if (c.hop <= 0) c.hop = 1;
  } else { addMoney(W.cash.extra); W.cash.extra = 0; }
  S.tut.cashed = true;
}
async function restorePurchases() {
  const keys = await Mon.restore();
  keys.forEach((k) => grant(k, true));
  UI.toast(keys.length ? t('restored') : t('restore_none'));
}

// ─── cosmetics ──────────────────────────────────────────────
function applyOutfit() {
  const old = player.ch;
  const ch = M.makePlayer(Mon.meta.outfit);
  ch.root.position.copy(old.root.position); ch.root.rotation.y = old.root.rotation.y;
  W.group.add(ch.root);
  for (const it of [...player.stack.items]) ch.stack.attach(it);
  player.stack.parent = ch.stack;
  old.root.removeFromParent();
  player.ch = ch; player.root = ch.root; player.pos = ch.root.position;
  popIn(ch.root);
  burst(player.chest(), 14); puff(player.chest(), 0.7, 1.2, 0xffffff);
}
function applyTheme() {
  UI.closePanel();
  S.store = serializeStores();
  const pos = player.pos.clone(), ry = player.root.rotation.y;
  UI.fadeTransition(() => {
    buildWorld();
    player.pos.copy(pos); player.root.rotation.y = ry; updateCamera(0, true);
    save();
  });
}

// ─── shop panel ─────────────────────────────────────────────
let shopSeen = false;
function shopModel() {
  const m = Mon.meta, price = Mon.priceOf;
  const need = MONEY.beachAdsNeeded;
  return {
    starter: { show: !m.starter, cash: starterCash(), price: price('starter') },
    sea: seaShown() ? Sea.shopCardHtml() : '',
    premium: S.tut.built || Mon.meta.play > 120 ? Prem.shopHtml() : '',
    piggyCard: `<div class="prCard piggy" data-popen="piggy">${UI.icon('piggy')}<div class="prTxt"><b>${t('pr_piggy_t')}</b><span>$${UI.fmt(Mon.meta.piggy)} · ${Math.floor(Prem.piggyFill() * 100)}%</span><div class="pcBar mini"><i style="width:${(Prem.piggyFill() * 100).toFixed(1)}%"></i></div></div><button class="buyBtn price ${Prem.piggyReady() ? '' : 'dim'}">${price('piggy')}</button></div>`,
    onPromo: (k) => { UI.closePanel(); Prem.openPromo(k); },
    onSea: async (act) => {
      if (act === 'buy') {
        initAudio();
        if (await Mon.buy('deepsea', productName('deepsea'))) { grant('deepsea'); UI.closePanel(); setTimeout(() => Sea.openIntro(), 350); }
      } else { UI.closePanel(); Sea.openIntro(); }
    },
    offers: [
      { key: 'noads', icon: 'noads', big: true, name: t('p_noads'), desc: t('p_noads_d'), price: price('noads'), owned: m.noAds },
      { key: 'x2', icon: 'x2', big: true, name: t('p_x2'), desc: t('p_x2_d'), price: price('x2'), owned: m.x2, ribbon: m.x2 ? '' : t('popular') },
    ],
    packs: ['cash_s', 'cash_m', 'cash_l'].map((k, i) => ({ key: k, icon: 'chest', big: i === 2, name: t('p_' + k), desc: t('cash_d', { m: '$' + UI.fmt(packAmount(k)) }), price: price(k), ribbon: i === 2 ? t('best_value') : '' })),
    warps: Object.keys(MONEY.warps).map((k) => ({ key: k, icon: 'warp', name: t('p_' + k), desc: t('warp_d', { t: UI.dur(MONEY.warps[k]), m: '$' + UI.fmt(warpAmount(k)) }), price: price(k) })),
    outfits: OUTFITS.map((o) => ({
      id: o.id, name: t('o_' + o.id), svg: UI.outfitSvg(o.id), product: o.product, price: o.product ? price(o.product) : '',
      state: m.outfit === o.id ? 'equipped' : Mon.owns(o.id) ? 'owned' : o.ads ? 'ads' : o.pass ? 'pass' : 'buy',
      progress: t('watch_n', { a: Math.min(m.ads, need), n: need }),
    })),
    themes: THEMES.map((th) => ({
      id: th.id, name: t('th_' + th.id), svg: UI.themeSvg(th.swatch), product: th.product, price: th.product ? price(th.product) : '',
      state: m.theme === th.id ? 'equipped' : Mon.owns(th.id) ? 'owned' : 'buy',
    })),
    onTab: refreshShop,
    onBuy: buyProduct,
    onOutfit: (id) => { if (!Mon.owns(id)) return; Mon.meta.outfit = id; Mon.saveMeta(); applyOutfit(); sfx.build(); refreshShop(); },
    onTheme: (id) => { if (!Mon.owns(id) || Mon.meta.theme === id) return; Mon.meta.theme = id; Mon.saveMeta(); sfx.build(); applyTheme(); },
    onWatch: () => watchAd('outfit_beach', t('o_beach'), () => sfx.coin()),
    onRestore: restorePurchases,
  };
}
function refreshShop() { if (UI.getPanelKind() === 'shop') UI.renderShop(shopModel()); }
function openShop(tab) {
  initAudio(); sfx.tap(); shopSeen = true;
  if (tab) UI.setShopTab(tab);
  UI.openPanel('shop'); refreshShop();
}

// ─── panels ─────────────────────────────────────────────────
function upgradeRows() {
  const rows = UPGRADES.map((u) => {
    const level = lvl(u.id), unlocked = !u.req || u.req(S);
    const state = !unlocked ? 'locked' : level >= u.max ? 'max' : 'buy';
    const cost = state === 'buy' ? upgradeCost(u, level, W.br) : 0;
    const row = { id: u.id, group: u.group, icon: u.icon, name: t('up_' + u.id), desc: t('up_' + u.id + '_d'), level, max: u.max, state, cost, afford: S.money >= cost };
    // a little short? an ad covers the rest (up to 30% of the price)
    if (state === 'buy' && !row.afford && S.tut.built && boosts.topupCd <= 0 && cost - S.money <= cost * MONEY.topupMaxShare) row.topup = Math.ceil(cost - S.money);
    return row;
  });
  rows.splice(rows.findIndex((r) => r.group === 'staff'), 0, tempHelperRow());
  rows.onBuy = buyUpgrade;
  rows.onAd = (id) => { if (id === 'tempHelper' && helperReady()) watchAd('helper', t('up_tempHelper') + ' · ' + UI.dur(MONEY.helperTime), () => { startTempHelper(); UI.renderUpgrades(upgradeRows()); }); };
  rows.onTopup = (id) => {
    const u = UPGRADES.find((x) => x.id === id);
    watchAd('topup', t('up_' + id), () => {
      boosts.topupCd = MONEY.topupCooldown;
      const cost = upgradeCost(u, lvl(id), W.br);
      if (S.money < cost) S.money = cost;
      buyUpgrade(id);
    });
  };
  rows.onTab = () => UI.renderUpgrades(upgradeRows());
  return rows;
}
let boughtInPanel = false;
function buyUpgrade(id) {
  const u = UPGRADES.find((x) => x.id === id); const level = lvl(id);
  if (level >= u.max || (u.req && !u.req(S))) return;
  const cost = upgradeCost(u, level, W.br);
  if (S.money < cost) { sfx.tap(); showRescue(cost - S.money, t('up_' + id), true); return; }
  S.money -= cost; S.upg[id] = level + 1; boughtInPanel = true;
  if (id === 'cashier') createCashier();
  if (id === 'carrier') createCarrier();
  if (id === 'buckets') { for (const sp of W.spots) sp.bucket.cap = bucketCap(); for (const tr of W.traps) tr.store.cap = trapCap(); }
  sfx.build(); buzz(25);
  burst(player.chest().add(new THREE.Vector3(0, 0.8, 0)), 10);
  UI.renderUpgrades(upgradeRows()); save();
}
function openSettings() {
  sfx.tap();
  UI.openPanel('settings');
  UI.renderSettings({
    lang: getLang(), sound: S.sound,
    onLang: (l) => { S.lang = l; setLang(l); relabel(); openSettings(); save(); },
    onSound: (on) => { S.sound = on; setSound(on); openSettings(); save(); },
    onRestore: restorePurchases,
    onReset: () => {
      UI.closePanel();
      UI.modal({ title: t('reset'), body: t('reset_q'), buttons: [
        { label: t('yes'), cls: 'primary', onClick: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} const keep = { lang: S.lang, sound: S.sound }; S = freshState(0, 0, keep); buildWorld(); save(); } },
        { label: t('no') },
      ] });
    },
  });
}
function relabel() {
  refreshMarkers(); Sea.relabel(); Prem.relabel(); labelShop(); seaBtnKey = ''; W.seaSignKey = null;
  W.maxTag.innerHTML = `<div class="maxTag">${t('max')}</div>`;
  for (const mk of W.markers) renderMarkerTag(mk, true);
}
UI.bindButtons({
  onUpgrades: () => { initAudio(); sfx.tap(); if (UI.getPanelKind() === 'upgrades') return UI.closePanel(); UI.openPanel('upgrades'); UI.renderUpgrades(upgradeRows()); },
  onSettings: () => { initAudio(); if (UI.getPanelKind() === 'settings') return UI.closePanel(); openSettings(); },
  onShop: () => { if (UI.getPanelKind() === 'shop') return UI.closePanel(); openShop(); },
});
document.getElementById('btnSea').onclick = () => { initAudio(); if (!Sea.isActive()) Sea.openIntro(); };
UI.setOnPanelClose((kind) => { if (kind === 'upgrades' && boughtInPanel) { boughtInPanel = false; setTimeout(naturalBreak, 500); } });

// ─── Deep Sea Expedition (paid mode, see sea.js) ────────────
const seaShown = () => S.tut.built || Sea.owned() || Sea.albumCount() > 0;
let dockNear = false, dockSparkT = 0, teaseT = SEA.teaseFirst, tease = null, pendingAway = 0;
function updateSeaDock(dt) {
  const b = W.seaBoat; if (!b) return;
  b.position.y = -0.38 + Math.sin(gameTime * 1.4) * 0.07;
  b.rotation.x = Math.sin(gameTime * 1.1) * 0.03;
  const show = seaShown();
  if (show) {
    dockSparkT -= dt;
    if (dockSparkT <= 0) { dockSparkT = 0.3; puff(new THREE.Vector3(b.position.x + (Math.random() - 0.5) * 1.4, 0.4 + Math.random() * 1.6, b.position.z + (Math.random() - 0.5) * 3.2), 0.12, 0.9, 0xffe066); }
  }
  const html = show ? `<div class="seaSign">${UI.icon('crown')}<span>${t('sea_title')}</span>${Sea.trialLeft() ? `<em>${t('free')}</em>` : ''}</div>` : '';
  if (html !== W.seaSignKey) { W.seaSign.innerHTML = html; W.seaSignKey = html; W.seaSignW = 0; }
  const sc = toScreen(b.position.x, 3.0, b.position.z);
  if (show && sc.on && !W.seaSignW) W.seaSignW = W.seaSign.offsetWidth * 0.9;
  const hw = (W.seaSignW || 0) / 2 + 6;
  // keep the whole sign on screen while the boat itself is in view
  UI.placeTag(W.seaSign, Math.min(innerWidth - hw, Math.max(hw, sc.x)), sc.y, show && sc.on, 0.9);
  // walking to the end of the pier opens the expedition
  const [sx, sz] = SEA_DOCK.stand;
  const near = Math.hypot(player.pos.x - sx, player.pos.z - sz) < 1.25;
  if (near && !dockNear && show && !UI.modalOpen() && !UI.panelOpen() && !Mon.adBusy()) Sea.openIntro();
  dockNear = near;
}
// now and then a golden fish leaps out of the sea near the pier: what was that?!
function updateSeaTease(dt) {
  if (tease) {
    tease.t += dt;
    const p = Math.min(1, tease.t / tease.dur);
    tease.yaw.position.set(THREE.MathUtils.lerp(tease.x0, tease.x1, p), -0.7 + 3.3 * Math.sin(p * Math.PI), THREE.MathUtils.lerp(tease.z0, tease.z1, p));
    tease.m.rotation.z = Math.cos(p * Math.PI) * 0.9;
    tease.sparkT -= dt;
    if (tease.sparkT <= 0) { tease.sparkT = 0.05; puff(tease.yaw.position.clone(), 0.12, 0.4, 0xffe066); }
    if (p >= 1) { for (let i = 0; i < 4; i++) puff(new THREE.Vector3(tease.x1 + (Math.random() - 0.5), -0.2, tease.z1 + (Math.random() - 0.5)), 0.35, 1.2); tease.yaw.removeFromParent(); tease = null; }
    return;
  }
  if (!seaShown() || UI.modalOpen() || UI.panelOpen() || Sea.introOpen()) return;
  teaseT -= dt;
  if (teaseT > 0) return;
  // open water that is on screen, off the pier
  let spot = null;
  for (let k = 0; k < 30 && !spot; k++) {
    const x = 10.2 + Math.random() * 22, z = -15 + Math.random() * 28;
    if (x < 26.5 && Math.abs(z + 1.5) < 2.8) continue;
    const sc = toScreen(x, 0, z);
    if (sc.on && sc.x > 36 && sc.x < innerWidth - 36 && sc.y > 120 && sc.y < innerHeight - 120) spot = [x, z];
  }
  if (!spot) { teaseT = 6; return; }
  teaseT = (Sea.owned() ? 1.6 : 1) * (SEA.teaseEvery[0] + Math.random() * (SEA.teaseEvery[1] - SEA.teaseEvery[0]));
  const m = M.makeLegend('goldtuna'); m.scale.setScalar(0.5);
  const yaw = new THREE.Group(); yaw.add(m); W.group.add(yaw);
  const dir = Math.random() < 0.5 ? 1 : -1;
  tease = { yaw, m, x0: spot[0], z0: spot[1], x1: spot[0] + 3.2 * dir, z1: spot[1] + 0.6, t: 0, dur: 1.3, sparkT: 0 };
  yaw.rotation.y = dir > 0 ? -0.18 : Math.PI + 0.18;
  for (let i = 0; i < 4; i++) puff(new THREE.Vector3(spot[0] + (Math.random() - 0.5), -0.2, spot[1] + (Math.random() - 0.5)), 0.35, 1.2);
  sfx.splash(); sfx.whoosh();
  const fuelReady = Sea.owned() && Sea.fuel().n > 0;
  if (!Sea.owned()) UI.toast(t('sea_tease'));
  else if (fuelReady) UI.toast(t('sea_tease_own'));
  seaPulse = 8;
}
let seaPulse = 0, seaBtnKey = '';
function updateSeaButton(dt) {
  seaPulse = Math.max(0, seaPulse - dt);
  const b = document.getElementById('btnSea');
  const show = seaShown();
  let chip = '';
  if (Sea.owned()) { const f = Sea.fuel(); chip = f.n > 0 ? `<span class="seaChip">${f.n}/${SEA.fuelMax}</span>` : f.bonus > 0 ? `<span class="seaChip">+${f.bonus}</span>` : `<span class="seaChip off">${UI.clock(f.next)}</span>`; }
  else if (Sea.trialLeft()) chip = `<span class="seaChip new">${t('free')}</span>`;
  const key = show + '|' + chip + '|' + (seaPulse > 0 || (Sea.trialLeft() && !Mon.meta.sea.seen));
  if (key === seaBtnKey) return; seaBtnKey = key;
  b.classList.toggle('hidden', !show);
  b.classList.toggle('pulse', seaPulse > 0 || (Sea.trialLeft() && !Mon.meta.sea.seen));
  b.innerHTML = `${UI.icon('boat')}${chip}`;
}
function seaReturned(cash, info) {
  dockNear = Math.hypot(player.pos.x - SEA_DOCK.stand[0], player.pos.z - SEA_DOCK.stand[1]) < 1.25; // do not pop the menu open again on arrival
  last = performance.now();
  updateCamera(0, true); updateTags();
  if (cash > 0) setTimeout(() => cashRain(cash), 300);
  save(); refreshShop(); seaBtnKey = '';
  if (pendingAway) { const away = pendingAway; pendingAway = 0; setTimeout(() => offlineEarnings(away), 1600); }
}
Sea.init({
  scene, camera, sun, hemi, inputVec, save,
  pointValue: () => Math.max(incomeRate() * SEA.secPerPoint, SEA.minPointValue * W.br.priceMult),
  watchAd, buy: buyProduct, onReturn: seaReturned,
  fuelRate: () => (Prem.vipActive() ? PREMIUM.vipSeaRate : 1),
  onLegend: () => Prem.addXp(PREMIUM.xp.legend),
  openShop: (k) => { Sea.closeIntro(); Prem.openPromo(k); },
});
function labelShop() {
  document.getElementById('btnShop').innerHTML = `${UI.icon('cart')}<span class="shopLbl">${t('shop')}</span><span class="saleTag">%</span><span class="badge hidden">!</span>`;
}

// ─── camera & projection ────────────────────────────────────
const camTarget = new THREE.Vector3();
const camDir = new THREE.Vector3(0, 0.82, 0.57).normalize();
function updateCamera(dt, snap = false) {
  // portrait: lean towards the shop so it stays in frame, sit the player a bit
  // low on screen (the shop is north of them), and pull back a little more
  const portrait = camera.aspect < 0.9;
  // (the lean fades out on the pier so the far fishing spots stay visible)
  const lean = portrait ? 0.45 * THREE.MathUtils.clamp((9 - player.pos.x) / 6, 0, 1) : 0;
  const tx = THREE.MathUtils.clamp(THREE.MathUtils.lerp(player.pos.x, -3, lean), -18, 21);
  const tz = THREE.MathUtils.clamp(player.pos.z - (portrait ? 1.2 : 0), -8.5, 6.5);
  if (snap) camTarget.set(tx, 0, tz); else camTarget.lerp(_v.set(tx, 0, tz), Math.min(1, dt * 5));
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
  const dist = THREE.MathUtils.clamp(8.2 / tanH, 21, portrait ? 42 : 38);
  camera.position.copy(camTarget).addScaledVector(camDir, dist);
  camera.lookAt(camTarget.x, 0, camTarget.z - 0.4);
  sun.position.set(camTarget.x - 7, 16, camTarget.z + 9);
  sun.target.position.copy(camTarget);
}
const _p = new THREE.Vector3();
function toScreen(x, y, z) {
  _p.set(x, y, z).project(camera);
  const sx = (_p.x * 0.5 + 0.5) * innerWidth, sy = (-_p.y * 0.5 + 0.5) * innerHeight;
  const behind = _p.z > 1;
  const on = !behind && sx > -20 && sx < innerWidth + 20 && sy > -20 && sy < innerHeight + 20;
  return { x: sx, y: sy, rx: sx, ry: sy, on, behind };
}
function updateTags() {
  for (const mk of W.markers) { const s = toScreen(mk.x, 1.1, mk.z); UI.placeTag(mk.tag, s.x, s.y, s.on); }
  for (const c of Object.values(W.counters)) { const s = toScreen(c.x, 1.9, c.z - 0.3); UI.placeTag(c.sign, s.x, s.y, s.on, 0.85); }
  const ck = W.cooker;
  if (ck) {
    // only when the player comes close, so it explains the idle grill without cluttering the view
    const wait = !W.counters.cooked && Math.hypot(player.pos.x - ck.x, player.pos.z - ck.z) < 3.2;
    const html = wait ? `<div class="bubble">${UI.icon(W.types.cooked)}${t('needs_counter')}</div>` : '';
    if (html !== ck.signKey) { ck.sign.innerHTML = html; ck.signKey = html; }
    const s = toScreen(ck.x, 1.9, ck.z); UI.placeTag(ck.sign, s.x, s.y, wait && s.on, 0.85);
  }
  const full = player.stack.n >= playerCap();
  const top = stackSlot(player.stack.n, player.stack.items).y;
  const s = toScreen(player.pos.x, 1.6 + top, player.pos.z);
  UI.placeTag(W.maxTag, s.x, s.y, full && s.on);
  customerTags();
}

// ─── ambient animation ──────────────────────────────────────
function updateAmbient(dt) {
  const pos = W.sea.geometry.attributes.position, b = W.seaBase;
  for (let i = 0; i < pos.count; i++) {
    const x = b[i * 3] + W.sea.position.x, z = b[i * 3 + 2];
    pos.array[i * 3 + 1] = Math.sin(x * 0.5 + gameTime * 1.4) * 0.08 + Math.cos(z * 0.42 + gameTime * 1.1) * 0.08;
  }
  pos.needsUpdate = true;
  W.foam.material.opacity = 0.45 + Math.sin(gameTime * 1.6) * 0.2;
  W.foam.position.x = 9.0 + Math.sin(gameTime * 1.6) * 0.15;
  for (const [i, b2] of W.boats.entries()) { b2.position.y = -0.35 + Math.sin(gameTime * 1.3 + i) * 0.07; b2.rotation.z = Math.sin(gameTime * 1.1 + i) * 0.03; }
  for (const g of W.gulls) {
    const a = gameTime * g.sp + g.ph;
    g.group.position.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(a * 2) * 0.3, g.cz + Math.sin(a) * g.r);
    g.group.rotation.y = -a;
    const f = Math.sin(gameTime * 10 + g.ph) * 0.5; g.pL.rotation.x = f; g.pR.rotation.x = -f;
  }
}

// ─── main loop ──────────────────────────────────────────────
let timeScale = 1;
let gameTime = 0, saveT = 4, emaT = 1, panelT = 0, last = performance.now();
function update(dt) {
  gameTime += dt; bumpT -= dt; Mon.meta.play += dt;
  updatePlayer(dt);
  updateMarkers(dt);
  updateProducers(dt);
  updateCustomers(dt);
  updateRegister(dt);
  updateCarriers(dt);
  updateFlyers(dt);
  updateEffects(dt);
  updateBoosts(dt);
  updateGolden(dt);
  updateSeaDock(dt);
  updateSeaTease(dt);
  updateCat(dt);
  checkAngry();
  Prem.update(dt, S.tut.built || Mon.meta.play > 120);
  updateAmbient(dt);
  guide();
  updateCamera(dt);
  updateTags();
  updateFloats(dt);
  UI.setMoney(S.money);

  emaT -= dt;
  if (emaT <= 0) { emaT = 1; S.ema = S.ema * 0.97 + revenueAcc * 0.03; revenueAcc = 0; }
  panelT -= dt;
  if (panelT <= 0) {
    panelT = 0.3;
    const rows = upgradeRows();
    const any = rows.some((r) => r.state === 'buy' && r.afford);
    const cashierRow = rows.find((r) => r.id === 'cashier');
    UI.setBadge(any, cashierRow.state === 'buy' && cashierRow.afford);
    if (UI.getPanelKind() === 'upgrades') UI.renderUpgrades(rows);
    refreshShop();
    UI.setShopBadge(!shopSeen && (!Mon.meta.starter || (Mon.owns('beach') && Mon.meta.outfit === 'default')) && S.tut.built);
    updateSeaButton(0.3);
  }
  saveT -= dt;
  if (saveT <= 0) { saveT = 4; save(); }
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  // the game pauses while an ad plays; balance tests raise timeScale; at sea the shop waits
  if (!Mon.adBusy()) for (let i = 0; i < timeScale; i++) { if (Sea.isActive()) Sea.update(dt); else update(dt); }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ─── boot ───────────────────────────────────────────────────
// fonts and customer models load together; neither may hold the game up for long
// load both subsets (latin + Turkish letters) before the shop sign is painted
const fontsIn = () => Promise.all(['400 40px "Titan One"', '700 20px "Fredoka"', '600 20px "Fredoka"'].map((f) => document.fonts.load(f, 'Aa İşğ').catch(() => {})));
try { await Promise.race([Promise.all([fontsIn(), M.loadCustomerModels().catch(() => {})]), new Promise((r) => setTimeout(r, 4000))]); } catch (e) {}
Mon.loadMeta();
const hadSave = load();
Prem.init({
  nice, incomeRate: () => incomeRate(), costMult: () => W.br.costMult, packAmount: (k) => packAmount(k),
  cashRain: (a) => cashRain(a), save: () => save(), toast: (x) => UI.toast(x), sfx: (k) => sfx[k] && sfx[k](),
  busy: () => Mon.adBusy(), seaOwned: () => Sea.owned(),
  seaFuel: (n) => { Mon.meta.sea.bonus += n; Mon.saveMeta(); }, seaBait: (n) => { Mon.meta.sea.bait += n; Mon.saveMeta(); },
  boost: (k, sec) => {
    if (k === 'income') { boosts.income = Math.max(boosts.income, 0) + sec; boosts.incomeCd = 0; }
    else { boosts.speed = Math.max(boosts.speed, sec); boosts.cap = Math.max(boosts.cap, sec); }
    sfx.boost();
  },
  giveOutfit: (id) => { Mon.own(id); Mon.meta.outfit = id; Mon.saveMeta(); applyOutfit(); UI.toast(t('outfit_new', { o: t('o_' + id) })); },
  applyPerks: () => applyPerks(true), grantBase: (k, r) => grantBase(k, r),
  buy: (k) => buyProduct(k), openShop: (tab) => openShop(tab), onPromoClosed: () => {},
});
setLang(S.lang); setSound(S.sound);
labelShop(); Prem.relabel();
buildWorld();
boosts.income = Math.max(0, S.bIncome || 0); boosts.incomeCd = Math.max(0, S.bIncomeCd || 0);
UI.hideLoading();
Mon.loadPrices();
Mon.syncSubs().then((c) => { if (c) Prem.refreshHud(true); });
if (hadSave) setTimeout(() => offlineEarnings(), 700);
// coming back to the app (phones keep the page alive in the background) also pays out
let hiddenAt = 0;
addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); hiddenAt = Mon.adBusy() ? 0 : Date.now(); return; }
  last = performance.now();
  if (hiddenAt) {
    const away = (Date.now() - hiddenAt) / 1000; hiddenAt = 0;
    if (away >= 60 && Sea.isActive()) pendingAway = away;
    else if (away >= 60 && !UI.modalOpen()) setTimeout(() => offlineEarnings(away), 300);
  }
});
addEventListener('pagehide', save);
requestAnimationFrame(frame);

// small hook for automated tests
if (!Mon.isNative()) window.__dfc = { Sea, Prem, showRescue, get angryAt() { return angryAt; }, seaTeaseNow() { teaseT = 0; }, get tease() { return tease; }, say, Mon, boosts, grant, naturalBreak, spawnGolden, openShop, startTempHelper, incomeMult, packAmount, warpAmount, goldenReward, offlineEarnings, set timeScale(v) { timeScale = v; }, get S() { return S; }, get W() { return W; }, get player() { return player; }, save, addMoney, buyUpgrade, upgradeRows, playerSpeed, playerCap, unlockCost, consumers, buildWorld, refreshMarkers, get time() { return gameTime; } };
