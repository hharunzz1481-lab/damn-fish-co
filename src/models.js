// Low-poly models built from primitives. Static props are merged into one
// vertex-coloured mesh each, so the whole scene stays light on phones.
import * as THREE from 'three';

const _c = new THREE.Color();
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x1d1d22, side: THREE.BackSide });

const matCache = new Map();
export function solid(color) {
  if (!matCache.has(color)) matCache.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  return matCache.get(color);
}

// part(geometry, color, [x,y,z], [rx,ry,rz], [sx,sy,sz])
export function P(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) { return { geo, color, pos, rot, scl }; }

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function merge(parts) {
  const list = []; let total = 0;
  for (const p of parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    _m.compose(_v.set(...p.pos), _q.setFromEuler(_e.set(...p.rot)), _s.set(...p.scl));
    g.applyMatrix4(_m);
    list.push([g, p.color]); total += g.attributes.position.count;
  }
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0;
  for (const [g, c] of list) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    _c.set(c);
    for (let i = 0; i < n; i++) { col[(o + i) * 3] = _c.r; col[(o + i) * 3 + 1] = _c.g; col[(o + i) * 3 + 2] = _c.b; }
    o += n; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}
export function mesh(parts, { shadow = true, receive = false } = {}) {
  const m = new THREE.Mesh(merge(parts), MAT);
  m.castShadow = shadow; m.receiveShadow = receive;
  return m;
}

// Shared primitives
const BOX = new THREE.BoxGeometry(1, 1, 1);
const SPH = new THREE.SphereGeometry(0.5, 10, 7);
const SPH_LO = new THREE.SphereGeometry(0.5, 7, 5);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const CYL6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
const CONE = new THREE.ConeGeometry(0.5, 1, 8);
const TORUS = new THREE.TorusGeometry(0.5, 0.16, 5, 12);
export const G = { BOX, SPH, CYL, CONE };

// ─── Products ───────────────────────────────────────────────
const ITEM = {};
export const ITEM_H = { fish: 0.2, shrimp: 0.17, sandwich: 0.24, squid: 0.2, crab: 0.19, calamari: 0.22, cash: 0.1, bag: 0.3 };
function buildItems() {
  ITEM.fish = merge([
    P(SPH, 0x5f9ec8, [0, 0.1, 0], [0, 0, 0], [0.46, 0.2, 0.18]),
    P(SPH, 0xd9eef7, [0.02, 0.07, 0], [0, 0, 0], [0.36, 0.1, 0.16]),
    P(CONE, 0x467fa6, [-0.27, 0.1, 0], [0, 0, Math.PI / 2], [0.2, 0.14, 0.06]),
    P(SPH_LO, 0x1d1d22, [0.15, 0.13, 0.08], [0, 0, 0], [0.045, 0.045, 0.03]),
    P(SPH_LO, 0x1d1d22, [0.15, 0.13, -0.08], [0, 0, 0], [0.045, 0.045, 0.03]),
  ]);
  const sh = [];
  for (let i = 0; i < 5; i++) {
    const a = -0.3 + i * 0.5, r = 0.13;
    sh.push(P(SPH, i === 0 ? 0xff7a5a : 0xff9a76, [Math.cos(a) * r, 0.08 + Math.sin(a) * r * 0.25, Math.sin(a) * r], [0, 0, 0], [0.13 - i * 0.012, 0.12 - i * 0.01, 0.13 - i * 0.012]));
  }
  sh.push(P(CONE, 0xff6a4a, [-0.1, 0.08, 0.12], [Math.PI / 2, 0, 0.6], [0.1, 0.14, 0.04]));
  ITEM.shrimp = merge(sh);
  ITEM.sandwich = merge([
    P(SPH, 0xe7b062, [0, 0.07, 0], [0, 0, 0], [0.52, 0.12, 0.22]),
    P(BOX, 0x79c95c, [0, 0.13, 0], [0, 0, 0], [0.42, 0.03, 0.2]),
    P(BOX, 0xb8794a, [0, 0.16, 0], [0, 0, 0], [0.4, 0.05, 0.16]),
    P(SPH, 0xf0bd70, [0, 0.21, 0], [0, 0, 0], [0.5, 0.11, 0.21]),
  ]);
  ITEM.squid = merge([
    P(CONE, 0xf4a6c4, [0.06, 0.1, 0], [0, 0, -Math.PI / 2], [0.2, 0.36, 0.2]),
    P(CONE, 0xe88db0, [0.27, 0.1, 0], [0, 0, -Math.PI / 2], [0.22, 0.08, 0.06]),
    P(BOX, 0xe88db0, [-0.2, 0.08, 0.05], [0, 0.2, 0], [0.18, 0.03, 0.03]),
    P(BOX, 0xe88db0, [-0.2, 0.08, -0.05], [0, -0.2, 0], [0.18, 0.03, 0.03]),
    P(BOX, 0xe88db0, [-0.22, 0.1, 0], [0, 0, 0], [0.2, 0.03, 0.03]),
    P(SPH_LO, 0x1d1d22, [-0.07, 0.15, 0.08], [0, 0, 0], [0.05, 0.05, 0.03]),
    P(SPH_LO, 0x1d1d22, [-0.07, 0.15, -0.08], [0, 0, 0], [0.05, 0.05, 0.03]),
  ]);
  const crab = [P(SPH, 0xe5533d, [0, 0.1, 0], [0, 0, 0], [0.38, 0.15, 0.3])];
  for (const s of [-1, 1]) {
    crab.push(P(SPH, 0xf06a50, [0.22, 0.1, s * 0.16], [0, 0, 0], [0.12, 0.1, 0.1]));
    for (let i = 0; i < 3; i++) crab.push(P(BOX, 0xc84332, [-0.05 + i * 0.08 - 0.05, 0.06, s * 0.17], [0, s * 0.5, 0], [0.04, 0.03, 0.14]));
    crab.push(P(SPH_LO, 0x1d1d22, [0.14, 0.2, s * 0.05], [0, 0, 0], [0.05, 0.06, 0.05]));
  }
  ITEM.crab = merge(crab);
  ITEM.calamari = merge([
    P(BOX, 0xffffff, [0, 0.05, 0], [0, 0, 0], [0.42, 0.1, 0.3]),
    P(BOX, 0xe0663f, [0, 0.05, 0.151], [0, 0, 0], [0.42, 0.04, 0.005]),
    P(TORUS, 0xf2c467, [-0.1, 0.13, 0], [Math.PI / 2, 0, 0], [0.13, 0.13, 0.13]),
    P(TORUS, 0xeab656, [0.08, 0.14, 0.03], [Math.PI / 2.4, 0, 0.3], [0.13, 0.13, 0.13]),
    P(TORUS, 0xf2c467, [0.02, 0.17, -0.06], [Math.PI / 2, 0.3, 0], [0.12, 0.12, 0.12]),
  ]);
  ITEM.cash = merge([
    P(BOX, 0x52b85e, [0, 0.05, 0], [0, 0, 0], [0.38, 0.09, 0.22]),
    P(BOX, 0xe6f5c8, [0, 0.05, 0], [0, 0, 0], [0.1, 0.095, 0.225]),
  ]);
  ITEM.bag = merge([
    P(BOX, 0xc9a06b, [0, 0.15, 0], [0, 0, 0], [0.26, 0.3, 0.17]),
    P(BOX, 0xb08550, [0, 0.31, 0], [0, 0, 0], [0.26, 0.03, 0.17]),
  ]);
}
buildItems();
export function makeItem(type) {
  const m = new THREE.Mesh(ITEM[type], MAT);
  m.userData.type = type;
  return m;
}

// ─── Characters ─────────────────────────────────────────────
const BODY = new THREE.CapsuleGeometry(0.26, 0.3, 4, 10);
const HEAD = new THREE.SphereGeometry(0.27, 14, 10);
const LIMB = new THREE.CapsuleGeometry(0.075, 0.2, 3, 6);
const EYE = new THREE.SphereGeometry(0.045, 6, 5);
const CAP = merge([P(CYL, 0xffffff, [0, 0.1, 0], [0, 0, 0], [0.56, 0.14, 0.56]), P(BOX, 0xffffff, [0, 0.04, 0.27], [0, 0, 0], [0.4, 0.03, 0.22])]);
export function makeCharacter(color, { hat = null, hatColor = 0xffffff, apron = null } = {}) {
  const root = new THREE.Group();
  const bodyMat = solid(color);
  const body = new THREE.Mesh(BODY, bodyMat); body.position.y = 0.62; body.castShadow = true;
  const bodyO = new THREE.Mesh(BODY, OUTLINE); bodyO.position.y = 0.62; bodyO.scale.setScalar(1.12);
  const head = new THREE.Group(); head.position.y = 1.16;
  const headM = new THREE.Mesh(HEAD, bodyMat); headM.castShadow = true;
  const headO = new THREE.Mesh(HEAD, OUTLINE); headO.scale.setScalar(1.11);
  const eyeMat = solid(0x1d1d22);
  const e1 = new THREE.Mesh(EYE, eyeMat); e1.position.set(0.1, 0.03, 0.235);
  const e2 = new THREE.Mesh(EYE, eyeMat); e2.position.set(-0.1, 0.03, 0.235);
  head.add(headM, headO, e1, e2);
  if (hat) {
    const h = new THREE.Mesh(CAP, solid(hatColor));
    h.position.y = 0.17; head.add(h);
  }
  if (apron) {
    const a = new THREE.Mesh(BOX, solid(apron)); a.scale.set(0.36, 0.34, 0.05); a.position.set(0, 0.55, 0.255); root.add(a);
  }
  const limbMat = bodyMat;
  const mkLimb = (x, y) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0);
    const l = new THREE.Mesh(LIMB, limbMat); l.position.y = -0.15; l.castShadow = true;
    const lo = new THREE.Mesh(LIMB, OUTLINE); lo.position.y = -0.15; lo.scale.setScalar(1.25);
    pivot.add(l, lo); root.add(pivot); return pivot;
  };
  const legL = mkLimb(0.12, 0.36), legR = mkLimb(-0.12, 0.36);
  const armL = mkLimb(0.31, 0.84), armR = mkLimb(-0.31, 0.84);
  const stack = new THREE.Group(); stack.position.set(0, 0.7, 0.44);
  root.add(body, bodyO, head, stack);
  return { root, body, bodyO, head, legL, legR, armL, armR, stack, walk: 0, carrying: false };
}
// ─── Player outfits (cosmetics) ─────────────────────────────
const TRI = new THREE.ConeGeometry(0.5, 1, 3);
const OUTFIT_COLOR = { default: 0x2f9bff, beach: 0xff8a3d, captain: 0x2b3a67, pirate: 0xd23b3b, shark: 0x7f9fc4, gold: 0xffc93c, diver: 0x24345a };
export function makePlayer(id = 'default') {
  const ch = makeCharacter(OUTFIT_COLOR[id] || OUTFIT_COLOR.default);
  const head = [], body = [];
  // head parts are relative to the head centre (radius 0.27, eyes at z 0.235);
  // body parts are relative to the feet
  if (id === 'beach') {
    head.push(
      P(CYL, 0xf2d16b, [0, 0.2, 0], [0, 0, 0], [0.8, 0.04, 0.8]),
      P(CYL, 0xf2d16b, [0, 0.3, 0], [0, 0, 0], [0.42, 0.18, 0.42]),
      P(CYL, 0xe9553f, [0, 0.245, 0], [0, 0, 0], [0.44, 0.05, 0.44]),
      P(BOX, 0x1d1d22, [0.1, 0.04, 0.25], [0, 0, 0], [0.15, 0.1, 0.04]),
      P(BOX, 0x1d1d22, [-0.1, 0.04, 0.25], [0, 0, 0], [0.15, 0.1, 0.04]),
      P(BOX, 0x1d1d22, [0, 0.06, 0.262], [0, 0, 0], [0.08, 0.025, 0.02]),
    );
    for (const [x, y, c] of [[0.1, 0.72, 0xffffff], [-0.12, 0.6, 0xfff07a], [0.05, 0.5, 0x7fe0ff], [-0.06, 0.78, 0x7fe0ff]]) body.push(P(SPH_LO, c, [x, y, 0.235], [0, 0, 0], [0.09, 0.09, 0.04]));
  } else if (id === 'captain') {
    head.push(
      P(CYL, 0xffffff, [0, 0.22, 0], [0, 0, 0], [0.5, 0.16, 0.5]),
      P(CYL, 0xffffff, [0, 0.31, 0], [0, 0, 0], [0.6, 0.06, 0.6]),
      P(CYL, 0x1d1d22, [0, 0.17, 0], [0, 0, 0], [0.52, 0.06, 0.52]),
      P(BOX, 0x1d1d22, [0, 0.15, 0.24], [0.2, 0, 0], [0.36, 0.03, 0.18]),
      P(BOX, 0xffc93c, [0, 0.24, 0.255], [0, 0, 0], [0.1, 0.08, 0.02]),
    );
    body.push(
      P(SPH_LO, 0xffc93c, [0, 0.72, 0.255], [0, 0, 0], [0.06, 0.06, 0.03]),
      P(SPH_LO, 0xffc93c, [0, 0.58, 0.262], [0, 0, 0], [0.06, 0.06, 0.03]),
      P(BOX, 0xffffff, [0, 0.86, 0.17], [0.5, 0, 0], [0.3, 0.06, 0.12]),
    );
  } else if (id === 'pirate') {
    head.push(
      P(TRI, 0x1d1d22, [0, 0.27, 0], [0, Math.PI, 0], [0.82, 0.22, 0.82]),
      P(SPH_LO, 0xffffff, [0, 0.29, 0.2], [0, 0, 0], [0.09, 0.08, 0.04]),
      P(BOX, 0x1d1d22, [-0.1, 0.03, 0.245], [0, 0, 0], [0.13, 0.12, 0.04]),
      P(BOX, 0x1d1d22, [0, 0.1, 0], [0, 0, 0.35], [0.58, 0.03, 0.58]),
    );
    body.push(
      P(CYL, 0xffffff, [0, 0.52, 0], [0, 0, 0], [0.55, 0.05, 0.55]),
      P(CYL, 0xffffff, [0, 0.68, 0], [0, 0, 0], [0.55, 0.05, 0.55]),
      P(BOX, 0x3a2a1a, [0, 0.42, 0], [0, 0, 0], [0.56, 0.07, 0.56]),
      P(BOX, 0xffc93c, [0, 0.42, 0.28], [0, 0, 0], [0.1, 0.08, 0.02]),
    );
  } else if (id === 'shark') {
    head.push(
      P(CONE, 0x6f8fb4, [0, 0.38, -0.06], [-0.35, 0, 0], [0.07, 0.34, 0.3]),
      P(SPH_LO, 0xffffff, [0, -0.1, 0.1], [0, 0, 0], [0.38, 0.22, 0.34]),
    );
    for (let i = 0; i < 5; i++) head.push(P(CONE, 0xffffff, [-0.12 + i * 0.06, -0.06, 0.245], [Math.PI, 0, 0], [0.05, 0.07, 0.05]));
    body.push(
      P(SPH, 0xffffff, [0, 0.6, 0.12], [0, 0, 0], [0.4, 0.52, 0.3]),
      P(CONE, 0x6f8fb4, [0, 0.42, -0.34], [-Math.PI / 2.4, 0, 0], [0.08, 0.36, 0.3]),
      P(CONE, 0x6f8fb4, [0, 0.72, -0.27], [-0.6, 0, 0], [0.06, 0.24, 0.2]),
    );
  } else if (id === 'gold') {
    head.push(P(CYL, 0xffd700, [0, 0.25, 0], [0, 0, 0], [0.4, 0.14, 0.4]));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      head.push(P(CONE, 0xffd700, [Math.sin(a) * 0.17, 0.39, Math.cos(a) * 0.17], [0, 0, 0], [0.09, 0.15, 0.09]));
    }
    head.push(P(SPH_LO, 0xe5333d, [0, 0.26, 0.2], [0, 0, 0], [0.07, 0.07, 0.05]));
    body.push(
      P(BOX, 0xd8262f, [0, 0.62, -0.27], [0.12, 0, 0], [0.5, 0.62, 0.04]),
      P(BOX, 0xffffff, [0, 0.9, -0.08], [0, 0, 0], [0.56, 0.08, 0.36]),
    );
  } else if (id === 'diver') {
    // deep-sea diver: mask, snorkel and an air tank (Sea Pass reward)
    head.push(
      P(BOX, 0x7fe0ff, [0, 0.03, 0.235], [0, 0, 0], [0.4, 0.17, 0.06]),
      P(BOX, 0xffc93c, [0, 0.03, 0.215], [0, 0, 0], [0.46, 0.23, 0.05]),
      P(BOX, 0x24345a, [0, 0.03, 0.0], [0, 0, 0], [0.56, 0.06, 0.52]),
      P(CYL, 0xffc93c, [0.23, 0.2, 0.06], [0, 0, 0], [0.06, 0.34, 0.06]),
      P(SPH_LO, 0xff5a3d, [0.23, 0.38, 0.06], [0, 0, 0], [0.09, 0.07, 0.09]),
    );
    body.push(
      P(CYL, 0xffc93c, [-0.11, 0.62, -0.3], [0, 0, 0], [0.18, 0.5, 0.18]),
      P(CYL, 0xffc93c, [0.11, 0.62, -0.3], [0, 0, 0], [0.18, 0.5, 0.18]),
      P(BOX, 0xff5a3d, [0, 0.7, 0.25], [0, 0, 0], [0.5, 0.06, 0.04]),
      P(BOX, 0xffc93c, [0, 0.52, 0.255], [0, 0, 0], [0.1, 0.1, 0.03]),
    );
  }
  if (head.length) { const m = mesh(head); ch.head.add(m); }
  if (body.length) { const m = mesh(body); ch.root.add(m); }
  return ch;
}

// golden customer extras: a crown over the head and a glowing ring on the ground
export function makeGoldenFx() {
  const crown = new THREE.Group();
  const parts = [P(CYL, 0xffd700, [0, 0, 0], [0, 0, 0], [0.42, 0.16, 0.42])];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; parts.push(P(CONE, 0xffd700, [Math.sin(a) * 0.18, 0.15, Math.cos(a) * 0.18], [0, 0, 0], [0.1, 0.17, 0.1])); }
  parts.push(P(SPH_LO, 0xe5333d, [0, 0.01, 0.21], [0, 0, 0], [0.08, 0.08, 0.05]));
  crown.add(mesh(parts));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.85, 28), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.7, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
  return { crown, ring };
}

// ─── Customer models (generated with Tripo, ~1k tris, 256px textures) ───
// They load in the background; until they are ready (or if loading fails)
// customers fall back to the primitive characters above.
export const CUSTOMER_MODELS = ['tourist', 'fisherman', 'sunhat', 'surfer', 'businessman', 'grandma', 'kid', 'lifeguard', 'hipster', 'jogger'];
const customerTemplates = [];
export const customersReady = () => customerTemplates.length > 0;
export async function loadCustomerModels() {
  const { GLTFLoader, MeshoptDecoder } = await import('../lib/gltf.module.min.js');
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  // The page may not open data: addresses, so the model's buffer (base64 inside the
  // .json) is decoded here and handed to the loader as an in-memory .glb; textures
  // are plain .webp files next to it.
  const loadOne = async (n) => {
    const j = await (await fetch(`assets/customers/${n}.json`)).json();
    const bin = Uint8Array.from(atob(j.buffers[0].uri.split(',')[1]), (c) => c.charCodeAt(0));
    delete j.buffers[0].uri;
    const enc = new TextEncoder().encode(JSON.stringify(j));
    const jLen = (enc.length + 3) & ~3, bLen = (bin.length + 3) & ~3;
    const glb = new ArrayBuffer(12 + 8 + jLen + 8 + bLen), dv = new DataView(glb), u8 = new Uint8Array(glb);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.byteLength, true);
    dv.setUint32(12, jLen, true); dv.setUint32(16, 0x4E4F534A, true); u8.fill(0x20, 20, 20 + jLen); u8.set(enc, 20);
    const o = 20 + jLen; dv.setUint32(o, bLen, true); dv.setUint32(o + 4, 0x004E4942, true); u8.set(bin, o + 8);
    return loader.parseAsync(glb, 'assets/customers/');
  };
  const got = await Promise.all(CUSTOMER_MODELS.map((n) => loadOne(n).catch((e) => { console.warn('customer model', n, e); return null; })));
  for (const g of got) {
    if (!g) continue;
    const o = g.scene;
    o.traverse((m) => {
      if (!m.isMesh) return;
      const map = m.material.map || null;
      if (map) map.colorSpace = THREE.SRGBColorSpace;
      m.material = new THREE.MeshLambertMaterial({ map, color: map ? 0xffffff : m.material.color });
      m.castShadow = true;
    });
    // models face +x and come in at 1 unit tall: stand them on the ground,
    // facing +z like the rest of the cast, at the same height as the staff
    const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3());
    const k = 1.45 / size.y;
    o.scale.setScalar(k);
    o.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k);
    const pivot = new THREE.Group(); pivot.rotation.y = -Math.PI / 2; pivot.add(o);
    customerTemplates.push(pivot);
  }
}
export function makeCustomerCharacter(i) {
  const root = new THREE.Group();
  const model = new THREE.Group();
  model.add(customerTemplates[i % customerTemplates.length].clone());
  root.add(model);
  const stack = new THREE.Group(); stack.position.set(0, 0.7, 0.44);
  root.add(stack);
  return { root, model, stack, walk: 0, carrying: false, tripo: true };
}

export function animateCharacter(ch, speed, dt) {
  const moving = speed > 0.2;
  ch.walk += dt * (moving ? 11 : 0);
  if (ch.tripo) { // single rigid mesh: a bouncy waddle instead of swinging limbs
    const tz = moving ? Math.sin(ch.walk) * 0.11 : 0;
    ch.model.rotation.z = THREE.MathUtils.lerp(ch.model.rotation.z, tz, 0.35);
    ch.model.position.y = moving ? Math.abs(Math.sin(ch.walk)) * 0.07 : 0;
    return;
  }
  const sw = moving ? Math.sin(ch.walk) * 0.7 : 0;
  ch.legL.rotation.x = THREE.MathUtils.lerp(ch.legL.rotation.x, sw, 0.4);
  ch.legR.rotation.x = THREE.MathUtils.lerp(ch.legR.rotation.x, -sw, 0.4);
  const armTarget = ch.carrying ? -1.35 : 0;
  ch.armL.rotation.x = THREE.MathUtils.lerp(ch.armL.rotation.x, ch.carrying ? armTarget : -sw * 0.8, 0.3);
  ch.armR.rotation.x = THREE.MathUtils.lerp(ch.armR.rotation.x, ch.carrying ? armTarget : sw * 0.8, 0.3);
  const b = moving ? Math.abs(Math.sin(ch.walk)) * 0.05 : 0;
  ch.body.position.y = ch.bodyO.position.y = 0.62 + b; ch.head.position.y = 1.16 + b;
}

// ─── Text signs ─────────────────────────────────────────────
export function textTexture(lines, { w = 512, h = 128, bg = '#ffffff', fg = '#1d1d22', font = 'bold 64px sans-serif', accent = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (accent) { g.fillStyle = accent; g.fillRect(0, h - 14, w, 14); g.fillRect(0, 0, w, 8); }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lh = h / (lines.length + 0.3);
  lines.forEach((l, i) => g.fillText(l, w / 2, lh * (i + 0.65) + 4));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
function drawFishLogo(g, x, y, s, col) {
  g.fillStyle = col;
  g.beginPath(); g.ellipse(x, y, s, s * 0.5, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(x - s * 0.8, y); g.lineTo(x - s * 1.5, y - s * 0.5); g.lineTo(x - s * 1.5, y + s * 0.5); g.closePath(); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x + s * 0.5, y - s * 0.1, s * 0.14, 0, 7); g.fill();
}
export function logoTexture(sub, colors) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = colors.bg; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = colors.stripe; g.fillRect(0, 226, 1024, 30);
  drawFishLogo(g, 120, 118, 58, colors.fg);
  g.fillStyle = colors.fg; g.font = '400 96px "Titan One", "Fredoka", "Arial Rounded MT Bold", system-ui, sans-serif';
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('DAMN FISH CO.', 215, 104);
  g.font = '700 42px "Fredoka", system-ui, sans-serif'; g.fillStyle = colors.sub; g.fillText(sub, 220, 190);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// ─── Stations ───────────────────────────────────────────────
export function makeCounter(pal) {
  return mesh([
    P(BOX, pal.counter, [0, 0.38, 0], [0, 0, 0], [2.6, 0.76, 1.0]),
    P(BOX, 0xffffff, [0, 0.55, 0.505], [0, 0, 0], [2.6, 0.08, 0.02]),
    P(BOX, pal.ice, [0, 0.79, 0], [0, 0, 0], [2.44, 0.08, 0.86]),
    P(BOX, 0xbfe6f0, [0, 0.84, -0.44], [0, 0, 0], [2.5, 0.14, 0.06]),
    P(BOX, 0xbfe6f0, [0, 0.84, 0.44], [0, 0, 0], [2.5, 0.07, 0.06]),
  ], { receive: true });
}
export function makeRegister(pal) {
  return mesh([
    P(BOX, pal.registerDark, [0, 0.2, 0], [0, 0, 0], [1.52, 0.4, 0.74]),
    P(BOX, pal.register, [0, 0.6, 0], [0, 0, 0], [1.6, 0.42, 0.8]),
    P(BOX, 0x2b2b33, [-0.35, 0.96, 0.05], [-0.35, 0, 0], [0.5, 0.36, 0.06]),
    P(BOX, 0x8fd3ff, [-0.35, 0.96, 0.085], [-0.35, 0, 0], [0.42, 0.28, 0.01]),
    P(BOX, 0x3a3a44, [-0.35, 0.83, -0.05], [0, 0, 0], [0.12, 0.08, 0.12]),
    P(BOX, 0x3a3a44, [0.4, 0.86, 0.1], [0, 0, 0], [0.4, 0.1, 0.34]),
    P(BOX, 0xff5a5a, [0.4, 0.92, 0.1], [0, 0, 0], [0.28, 0.02, 0.06]),
  ], { receive: true });
}
export function makeSpot(pal, side) {
  const g = new THREE.Group();
  g.add(mesh([
    P(CYL, 0x3d86c6, [0, 0.22, 0], [0, 0, 0], [0.62, 0.44, 0.62]),
    P(CYL, 0x2f6fa6, [0, 0.45, 0], [0, 0, 0], [0.66, 0.04, 0.66]),
    P(CYL, 0x77b5e8, [0, 0.42, 0], [0, 0, 0], [0.54, 0.02, 0.54]),
    P(BOX, 0x8a5a33, [0.55, 0.18, side * 0.15], [0, 0, 0], [0.42, 0.36, 0.36]),
  ]));
  const rod = new THREE.Group(); rod.position.set(0.55, 0.4, side * 0.2);
  const rodMesh = mesh([
    P(CYL6, 0x3a3a44, [0, 0.0, 0], [0, 0, 0], [0.06, 0.25, 0.06]),
    P(CYL6, 0x6b4a2b, [0, 0.95, 0], [0, 0, 0], [0.04, 1.9, 0.04]),
    P(CYL6, 0xd9d9d9, [0.07, 0.2, 0], [0, 0, Math.PI / 2], [0.08, 0.08, 0.08]),
  ]);
  rod.add(rodMesh); rod.rotation.x = side * 0.9;
  g.add(rod);
  const line = new THREE.Mesh(CYL6, solid(0xf2f2f2)); line.scale.set(0.012, 1, 0.012);
  g.add(line);
  const bob = mesh([P(SPH, 0xff4a3a, [0, 0.05, 0], [0, 0, 0], [0.16, 0.16, 0.16]), P(SPH, 0xffffff, [0, 0.12, 0], [0, 0, 0], [0.12, 0.08, 0.12])], { shadow: false });
  g.add(bob);
  return { group: g, rod, line, bob };
}
export function makeTrap(pal, kind) {
  const g = new THREE.Group();
  const crate = mesh([
    P(BOX, 0xa8743f, [0, 0.25, 0], [0, 0, 0], [0.9, 0.5, 0.75]),
    P(BOX, 0x8a5a2e, [0, 0.25, 0.38], [0, 0, 0], [0.92, 0.08, 0.02]),
    P(BOX, 0x8a5a2e, [0, 0.25, -0.38], [0, 0, 0], [0.92, 0.08, 0.02]),
    P(BOX, 0xd8c79a, [0.45, 0.08, 0], [0, 0, 0.35], [0.8, 0.03, 0.03]),
  ]);
  g.add(crate);
  const cageCol = kind === 'crab' ? 0x4f5d6b : 0x5a8f6a;
  const cage = [];
  const cw = 0.8, ch = 0.5;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cage.push(P(BOX, cageCol, [x * cw / 2, 0, z * cw / 2], [0, 0, 0], [0.05, ch, 0.05]));
  for (const y of [-ch / 2, ch / 2]) {
    cage.push(P(BOX, cageCol, [0, y, cw / 2], [0, 0, 0], [cw, 0.05, 0.05]), P(BOX, cageCol, [0, y, -cw / 2], [0, 0, 0], [cw, 0.05, 0.05]));
    cage.push(P(BOX, cageCol, [cw / 2, y, 0], [0, 0, 0], [0.05, 0.05, cw]), P(BOX, cageCol, [-cw / 2, y, 0], [0, 0, 0], [0.05, 0.05, cw]));
  }
  cage.push(P(SPH, 0xff8a3d, [0, ch / 2 + 0.35, 0], [0, 0, 0], [0.32, 0.32, 0.32]));
  cage.push(P(CYL6, 0xd8c79a, [0, ch / 2 + 0.12, 0], [0, 0, 0], [0.03, 0.3, 0.03]));
  const cageMesh = mesh(cage); cageMesh.position.set(2.4, -0.3, 0);
  g.add(cageMesh);
  return { group: g, cage: cageMesh };
}
export function makeCooker(pal, kind) {
  const g = new THREE.Group();
  const parts = [
    P(BOX, 0x8a8f99, [-1.05, 0.35, 0], [0, 0, 0], [0.8, 0.7, 0.8]),
    P(BOX, 0xb5bac4, [-1.05, 0.72, 0], [0, 0, 0], [0.84, 0.05, 0.84]),
    P(BOX, 0x8a8f99, [1.05, 0.35, 0], [0, 0, 0], [0.8, 0.7, 0.8]),
    P(BOX, 0xb5bac4, [1.05, 0.72, 0], [0, 0, 0], [0.84, 0.05, 0.84]),
  ];
  if (kind === 'grill') {
    parts.push(P(BOX, pal.cooker, [0, 0.4, 0], [0, 0, 0], [1.2, 0.8, 0.9]));
    parts.push(P(BOX, 0x2b2b30, [0, 0.82, 0], [0, 0, 0], [1.1, 0.04, 0.8]));
    for (let i = 0; i < 6; i++) parts.push(P(BOX, 0x9a9aa2, [-0.45 + i * 0.18, 0.86, 0], [0, 0, 0], [0.04, 0.03, 0.78]));
    parts.push(P(CYL6, 0x3a3a40, [0.4, 1.3, -0.35], [0, 0, 0], [0.16, 0.9, 0.16]));
  } else {
    parts.push(P(BOX, pal.cooker, [0, 0.4, 0], [0, 0, 0], [1.2, 0.8, 0.9]));
    parts.push(P(CYL, 0x5a5a62, [0, 0.9, 0], [0, 0, 0], [0.9, 0.2, 0.7]));
    parts.push(P(CYL, 0xf2c14e, [0, 0.98, 0], [0, 0, 0], [0.78, 0.03, 0.6]));
    parts.push(P(BOX, 0x3a3a40, [0, 1.15, -0.3], [0.5, 0, 0], [0.5, 0.03, 0.3]));
  }
  g.add(mesh(parts));
  const glowMat = new THREE.MeshBasicMaterial({ color: kind === 'grill' ? 0xff6a2a : 0xffd25a, transparent: true, opacity: 0.8 });
  const glow = new THREE.Mesh(BOX, glowMat);
  glow.scale.set(1.0, 0.02, 0.7); glow.position.y = kind === 'grill' ? 0.83 : 0.995;
  g.add(glow);
  return { group: g, glow };
}
export function makeShop(pal, tex) {
  const g = new THREE.Group();
  const floorParts = [P(BOX, pal.floor, [-3, 0.03, -3], [0, 0, 0], [14, 0.06, 10.2])];
  for (let i = 0; i < 7; i++) floorParts.push(P(BOX, pal.floorLine, [-10 + i * 2 + 1, 0.061, -3], [0, 0, 0], [0.04, 0.005, 10.2]));
  const floor = mesh(floorParts, { shadow: false, receive: true });
  g.add(floor);
  const walls = [
    P(BOX, pal.wall, [-3, 1.0, -8.2], [0, 0, 0], [14.4, 2.0, 0.4]),
    P(BOX, pal.trim, [-3, 2.03, -8.2], [0, 0, 0], [14.5, 0.12, 0.5]),
    P(BOX, pal.trim, [-3, 0.1, -7.98], [0, 0, 0], [14.4, 0.2, 0.05]),
    // west wall with a door gap (z -3.7 .. -0.5)
    P(BOX, pal.wall, [-10.2, 1.0, -5.95], [0, 0, 0], [0.4, 2.0, 4.9]),
    P(BOX, pal.wall, [-10.2, 1.0, 0.85], [0, 0, 0], [0.4, 2.0, 2.7]),
    P(BOX, pal.trim, [-10.2, 2.03, -5.95], [0, 0, 0], [0.5, 0.12, 4.9]),
    P(BOX, pal.trim, [-10.2, 2.03, 0.85], [0, 0, 0], [0.5, 0.12, 2.7]),
    // windows on the back wall
    P(BOX, 0x9fdcf0, [-8, 1.15, -7.99], [0, 0, 0], [1.4, 0.8, 0.02]),
    P(BOX, 0x9fdcf0, [2, 1.15, -7.99], [0, 0, 0], [1.4, 0.8, 0.02]),
    // door mat
    P(BOX, pal.awningA, [-9.4, 0.07, -2.1], [0, 0, 0], [1.2, 0.02, 2.4]),
  ];
  g.add(mesh(walls, { receive: true }));
  // striped awning over the counters
  const aw = [];
  for (let i = 0; i < 14; i++) aw.push(P(BOX, i % 2 ? pal.awningB : pal.awningA, [-9.5 + i + 0.5, 2.45, -7.72], [0.7, 0, 0], [1.0, 0.06, 0.95]));
  for (let i = 0; i < 14; i++) aw.push(P(CYL6, i % 2 ? pal.awningB : pal.awningA, [-9.5 + i + 0.5, 2.13, -7.36], [0, 0, Math.PI / 2], [0.14, 1.0, 0.14]));
  g.add(mesh(aw));
  // logo sign on the back wall
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: tex }));
  sign.position.set(-3, 3.45, -8.15);
  const signBack = mesh([P(BOX, pal.trim, [-3, 3.45, -8.25], [0, 0, 0], [6.3, 1.75, 0.15]), P(BOX, 0x6b4a2b, [-5.5, 2.6, -8.25], [0, 0, 0], [0.12, 0.8, 0.12]), P(BOX, 0x6b4a2b, [-0.5, 2.6, -8.25], [0, 0, 0], [0.12, 0.8, 0.12])]);
  g.add(sign, signBack);
  return g;
}
export function makeBillboard(pal, tex) {
  const g = new THREE.Group();
  g.add(mesh([
    P(BOX, 0x6b4a2b, [-1.4, 1.5, 0], [0, 0, 0], [0.2, 3, 0.2]),
    P(BOX, 0x6b4a2b, [1.4, 1.5, 0], [0, 0, 0], [0.2, 3, 0.2]),
    P(BOX, pal.trim, [0, 3.1, -0.06], [0, 0, 0], [4.4, 1.3, 0.12]),
  ]));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1), new THREE.MeshBasicMaterial({ map: tex }));
  board.position.set(0, 3.1, 0.01);
  g.add(board);
  return g;
}
export function makeTrash() {
  return mesh([
    P(CYL, 0xe5533d, [0, 0.38, 0], [0, 0, 0], [0.7, 0.76, 0.7]),
    P(CYL, 0x3a3a44, [0, 0.79, 0], [0, 0, 0], [0.78, 0.08, 0.78]),
    P(BOX, 0xffffff, [0, 0.45, 0.35], [0, 0, 0], [0.22, 0.28, 0.02]),
  ]);
}
export function makePalm(h = 3.2) {
  const parts = [];
  const seg = 5;
  for (let i = 0; i < seg; i++) parts.push(P(CYL6, i % 2 ? 0x9c6b3f : 0x8a5c34, [Math.sin(i * 0.4) * 0.15, (i + 0.5) * h / seg, 0], [0, 0, 0.05], [0.28 - i * 0.025, h / seg, 0.28 - i * 0.025]));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    parts.push(P(BOX, i % 2 ? 0x4fae54 : 0x5fc061, [Math.cos(a) * 0.75 + 0.2, h + 0.05, Math.sin(a) * 0.75], [0, -a, -0.35], [1.6, 0.05, 0.45]));
  }
  parts.push(P(SPH, 0x6b4a2b, [0.25, h - 0.1, 0.1], [0, 0, 0], [0.22, 0.22, 0.22]));
  return mesh(parts);
}
export function makeUmbrella(col) {
  const parts = [P(CYL6, 0xeeeeee, [0, 1.1, 0], [0, 0, 0], [0.06, 2.2, 0.06])];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    parts.push(P(CONE, i % 2 ? col : 0xffffff, [Math.cos(a) * 0.35, 2.1, Math.sin(a) * 0.35], [0, -a, 0], [0.9, 0.5, 0.9]));
  }
  return mesh(parts);
}
export function makeRock(s = 1) {
  return mesh([P(SPH_LO, 0xb0aaa0, [0, 0.15 * s, 0], [0, 0, 0], [0.9 * s, 0.5 * s, 0.7 * s]), P(SPH_LO, 0x9d978d, [0.35 * s, 0.1 * s, 0.2 * s], [0, 0, 0], [0.5 * s, 0.35 * s, 0.45 * s])]);
}
export function makeCrates() {
  return mesh([
    P(BOX, 0xb07d48, [0, 0.3, 0], [0, 0.2, 0], [0.6, 0.6, 0.6]),
    P(BOX, 0xa06d3a, [0.65, 0.25, 0.1], [0, -0.1, 0], [0.5, 0.5, 0.5]),
    P(BOX, 0xb88752, [0.2, 0.82, 0.05], [0, 0.5, 0], [0.45, 0.45, 0.45]),
  ]);
}
export function makeLamp() {
  return mesh([
    P(CYL6, 0x3a3a44, [0, 1.3, 0], [0, 0, 0], [0.1, 2.6, 0.1]),
    P(SPH, 0xfff2b0, [0, 2.7, 0], [0, 0, 0], [0.35, 0.35, 0.35]),
    P(CONE, 0x3a3a44, [0, 2.95, 0], [0, 0, 0], [0.45, 0.2, 0.45]),
  ]);
}
export function makeBoat(col) {
  return mesh([
    P(BOX, col, [0, 0.25, 0], [0, 0, 0], [3.2, 0.5, 1.2]),
    P(CONE, col, [1.9, 0.25, 0], [0, 0, -Math.PI / 2], [1.2, 0.7, 0.5]),
    P(BOX, 0xffffff, [0, 0.52, 0], [0, 0, 0], [3.0, 0.06, 1.0]),
    P(BOX, 0xf7f0e4, [-0.4, 0.85, 0], [0, 0, 0], [1.0, 0.6, 0.8]),
    P(BOX, 0x8fd3ff, [-0.4, 0.95, 0.41], [0, 0, 0], [0.7, 0.25, 0.02]),
  ]);
}
export function makeGull() {
  const g = new THREE.Group();
  const body = mesh([P(SPH, 0xffffff, [0, 0, 0], [0, 0, 0], [0.4, 0.18, 0.18]), P(CONE, 0xffb030, [0.25, 0, 0], [0, 0, -Math.PI / 2], [0.07, 0.14, 0.07])], { shadow: false });
  const wL = new THREE.Mesh(BOX, solid(0xe8eef2)); wL.scale.set(0.22, 0.02, 0.6); wL.position.z = 0.3;
  const wR = new THREE.Mesh(BOX, solid(0xe8eef2)); wR.scale.set(0.22, 0.02, 0.6); wR.position.z = -0.3;
  const pL = new THREE.Group(); pL.add(wL); const pR = new THREE.Group(); pR.add(wR);
  g.add(body, pL, pR);
  return { group: g, pL, pR };
}

// ─── UI-ish 3D bits ─────────────────────────────────────────
export function makeMarker() {
  const g = new THREE.Group();
  const fillMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), fillMat); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.07;
  const progMat = new THREE.MeshBasicMaterial({ color: 0x3fdc6a, transparent: true, opacity: 0.85, depthWrite: false });
  const prog = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), progMat); prog.rotation.x = -Math.PI / 2; prog.position.y = 0.075;
  prog.geometry.translate(0, 0.85, 0); prog.position.z = 0.85; prog.scale.y = 0.001;
  const corners = [];
  const s = 1.0, l = 0.55, w = 0.12;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    corners.push(P(BOX, 0xffffff, [sx * (s - l / 2), 0.08, sz * s], [0, 0, 0], [l, 0.05, w]));
    corners.push(P(BOX, 0xffffff, [sx * s, 0.08, sz * (s - l / 2)], [0, 0, 0], [w, 0.05, l]));
  }
  const c = mesh(corners, { shadow: false });
  g.add(fill, prog, c);
  return { group: g, fill, prog, corners: c };
}
export function makeArrow() {
  const g = new THREE.Group();
  const m = solid(0xffd23a);
  const head = new THREE.Mesh(CONE, m); head.rotation.x = Math.PI; head.scale.set(0.9, 0.7, 0.9); head.position.y = 0.35;
  const shaft = new THREE.Mesh(CYL, m); shaft.scale.set(0.38, 0.7, 0.38); shaft.position.y = 1.0;
  const ho = new THREE.Mesh(CONE, OUTLINE); ho.rotation.x = Math.PI; ho.scale.set(1.02, 0.8, 1.02); ho.position.y = 0.36;
  const so = new THREE.Mesh(CYL, OUTLINE); so.scale.set(0.46, 0.76, 0.46); so.position.y = 1.0;
  g.add(head, shaft, ho, so);
  return g;
}
export function makePuff() {
  return new THREE.Mesh(SPH_LO, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
}

// ─── Deep Sea Expedition ────────────────────────────────────
// the golden boat (bow along +x); userData.rodTip = fishing rod tip in boat space
export function makeGoldenBoat() {
  const g = new THREE.Group();
  const parts = [
    P(BOX, 0xffc93c, [0, 0.3, 0], [0, 0, 0], [3.4, 0.6, 1.4]),
    P(CONE, 0xffc93c, [2.2, 0.3, 0], [0, 0, -Math.PI / 2], [0.6, 1.0, 1.4]),
    P(BOX, 0xc98f2a, [0, 0.04, 0], [0, 0, 0], [3.3, 0.08, 1.3]),
    P(BOX, 0xe5333d, [0, 0.42, 0], [0, 0, 0], [3.44, 0.1, 1.44]),
    P(BOX, 0xffffff, [0, 0.63, 0], [0, 0, 0], [3.42, 0.07, 1.46]),
    P(BOX, 0xb07d48, [0.1, 0.6, 0], [0, 0, 0], [3.2, 0.04, 1.24]),
    // cabin
    P(BOX, 0xffffff, [-0.45, 0.98, 0], [0, 0, 0], [1.1, 0.72, 1.0]),
    P(BOX, 0xe5333d, [-0.45, 1.38, 0], [0, 0, 0], [1.34, 0.1, 1.22]),
    P(BOX, 0x8fd3ff, [-0.45, 1.04, 0.505], [0, 0, 0], [0.72, 0.26, 0.02]),
    P(BOX, 0x8fd3ff, [-0.45, 1.04, -0.505], [0, 0, 0], [0.72, 0.26, 0.02]),
    P(BOX, 0x8fd3ff, [0.105, 1.04, 0], [0, 0, 0], [0.02, 0.26, 0.7]),
    // crown on the roof
    P(CYL, 0xffd700, [-0.45, 1.53, 0], [0, 0, 0], [0.5, 0.18, 0.5]),
    P(SPH_LO, 0xe5333d, [-0.2, 1.54, 0], [0, 0, 0], [0.1, 0.1, 0.08]),
    // mast and flag
    P(CYL6, 0x8a5c34, [0.75, 1.55, 0], [0, 0, 0], [0.08, 1.9, 0.08]),
    P(BOX, 0xe5333d, [0.45, 2.3, 0], [0, 0, 0], [0.56, 0.34, 0.03]),
    P(BOX, 0xffffff, [0.45, 2.3, 0], [0, 0, 0], [0.22, 0.12, 0.04]),
    // bow lantern
    P(CYL6, 0x3a3a44, [1.75, 0.85, 0], [0, 0, 0], [0.05, 0.45, 0.05]),
    P(SPH, 0xfff2b0, [1.75, 1.12, 0], [0, 0, 0], [0.22, 0.26, 0.22]),
    // fishing rod and reel at the stern
    P(CYL6, 0x6b4a2b, [-1.55, 1.5, 0.7], [0.45, 0, 0.5], [0.05, 2.0, 0.05]),
    P(CYL6, 0xd9d9d9, [-1.25, 1.05, 0.56], [0, 0, 0], [0.16, 0.08, 0.16]),
  ];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; parts.push(P(CONE, 0xffd700, [-0.45 + Math.sin(a) * 0.2, 1.71, Math.cos(a) * 0.2], [0, 0, 0], [0.11, 0.2, 0.11])); }
  g.add(mesh(parts));
  g.userData.rodTip = new THREE.Vector3(-2.03, 2.29, 1.08);
  return g;
}

// legendary sea creatures: each faces +x, about 3–5 units long
const HEMI = new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const LEG_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x161616 });
const JELLY_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0xff3fa8, emissiveIntensity: 0.4 });
const eyes = (x, y, z, r) => [
  P(SPH_LO, 0xffffff, [x, y, z], [0, 0, 0], [r, r, r * 0.6]),
  P(SPH_LO, 0xffffff, [x, y, -z], [0, 0, 0], [r, r, r * 0.6]),
  P(SPH_LO, 0x1d1d22, [x + r * 0.18, y, z + r * 0.2], [0, 0, 0], [r * 0.55, r * 0.55, r * 0.35]),
  P(SPH_LO, 0x1d1d22, [x + r * 0.18, y, -z - r * 0.2], [0, 0, 0], [r * 0.55, r * 0.55, r * 0.35]),
];
const forkTail = (x, col, len = 1.0, w = 0.42) => [
  P(CONE, col, [x - 0.35, 0.38 * len, 0], [0, 0, Math.PI / 4], [w, len, 0.1]),
  P(CONE, col, [x - 0.35, -0.38 * len, 0], [0, 0, 3 * Math.PI / 4], [w, len, 0.1]),
];
const LEGEND_PARTS = {
  goldtuna: () => [
    P(SPH, 0xffc93c, [0, 0, 0], [0, 0, 0], [3.0, 1.1, 0.95]),
    P(SPH, 0xfff0b0, [0.15, -0.2, 0], [0, 0, 0], [2.5, 0.68, 0.86]),
    P(SPH, 0xf0a020, [-0.1, 0.28, 0], [0, 0, 0], [2.4, 0.5, 0.62]),
    P(SPH, 0xf0a020, [-1.35, 0, 0], [0, 0, 0], [0.7, 0.36, 0.3]),
    ...forkTail(-1.6, 0xf0a020),
    P(CONE, 0xf0a020, [0.0, 0.8, 0], [0, 0, 0.55], [0.5, 0.75, 0.08]),
    P(CONE, 0xf0a020, [-0.1, -0.66, 0], [0, 0, Math.PI - 0.5], [0.36, 0.5, 0.08]),
    P(SPH, 0xf0a020, [0.45, -0.12, 0.47], [0, -0.5, 0], [0.7, 0.08, 0.3]),
    P(SPH, 0xf0a020, [0.45, -0.12, -0.47], [0, 0.5, 0], [0.7, 0.08, 0.3]),
    ...eyes(1.05, 0.12, 0.33, 0.28),
  ],
  rainbow: () => {
    const p = [P(SPH, 0xc77dff, [0, 0, 0], [0, 0, 0], [2.4, 1.6, 0.8])];
    const cols = [0xff5a5a, 0xff9f43, 0xffd23a, 0x5fd35f, 0x3fa7ff, 0xb57bff];
    cols.forEach((c, i) => { const x = -0.75 + i * 0.3, f = Math.sqrt(1 - (x / 1.2) ** 2); p.push(P(SPH, c, [x, 0, 0], [0, 0, 0], [0.34, 1.6 * f, 0.8 * f * 1.08])); });
    p.push(
      P(CONE, 0xb57bff, [-1.55, 0, 0], [0, 0, -Math.PI / 2], [1.2, 0.8, 0.12]),
      P(CONE, 0xff9f43, [0, 0.95, 0], [0, 0, 0.4], [0.9, 0.6, 0.08]),
      P(CONE, 0x3fa7ff, [-0.1, -0.9, 0], [0, 0, Math.PI - 0.4], [0.7, 0.45, 0.08]),
      P(SPH, 0xff9f43, [1.18, -0.08, 0], [0, 0, 0], [0.22, 0.18, 0.2]),
      ...eyes(0.72, 0.2, 0.34, 0.3),
    );
    return p;
  },
  swordfish: () => [
    P(SPH, 0x2f6fd6, [0, 0, 0], [0, 0, 0], [3.2, 0.9, 0.8]),
    P(SPH, 0xdfe9ff, [0.15, -0.17, 0], [0, 0, 0], [2.7, 0.52, 0.72]),
    P(CONE, 0x1d3f8a, [2.45, 0.08, 0], [0, 0, -Math.PI / 2], [0.18, 1.8, 0.18]),
    P(CONE, 0x1d3f8a, [-0.1, 1.02, 0], [0, 0, 0.3], [1.3, 1.4, 0.08]),
    P(SPH, 0x2f6fd6, [-1.5, 0, 0], [0, 0, 0], [0.6, 0.3, 0.26]),
    ...forkTail(-1.75, 0x1d3f8a, 1.1, 0.4),
    P(SPH, 0x1d3f8a, [0.6, -0.18, 0.42], [0, -0.5, 0], [0.8, 0.07, 0.28]),
    P(SPH, 0x1d3f8a, [0.6, -0.18, -0.42], [0, 0.5, 0], [0.8, 0.07, 0.28]),
    ...eyes(1.15, 0.1, 0.27, 0.24),
  ],
  kingcrab: () => {
    const p = [
      P(SPH, 0xd8342b, [0, 0.45, 0], [0, 0, 0], [1.9, 0.9, 1.7]),
      P(SPH, 0xf06a50, [0.05, 0.62, 0], [0, 0, 0], [1.3, 0.5, 1.15]),
      P(CYL, 0xffd700, [-0.05, 1.02, 0], [0, 0, 0], [0.7, 0.24, 0.7]),
      P(SPH_LO, 0xe5333d, [0.3, 1.03, 0], [0, 0, 0], [0.12, 0.12, 0.1]),
    ];
    for (const [x, z] of [[0.2, 0.3], [-0.25, -0.2], [0.3, -0.35], [-0.1, 0.4]]) p.push(P(SPH_LO, 0xffd1c4, [x, 0.86, z], [0, 0, 0], [0.18, 0.08, 0.18]));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; p.push(P(CONE, 0xffd700, [-0.05 + Math.sin(a) * 0.28, 1.26, Math.cos(a) * 0.28], [0, 0, 0], [0.15, 0.26, 0.15])); }
    for (const s of [-1, 1]) {
      p.push(
        P(SPH, 0xe5533d, [0.85, 0.45, s * 0.8], [0, -s * 0.6, 0], [0.8, 0.32, 0.32]),
        P(SPH, 0xf06a50, [1.4, 0.55, s * 1.05], [0, 0, 0], [0.85, 0.6, 0.55]),
        P(CONE, 0xd8342b, [1.95, 0.66, s * 1.05], [0, 0, -Math.PI / 2], [0.26, 0.5, 0.24]),
        P(CONE, 0xd8342b, [1.9, 0.42, s * 1.05], [0, 0, -Math.PI / 2 - 0.3], [0.2, 0.4, 0.2]),
        P(CYL6, 0xd8342b, [0.75, 0.95, s * 0.28], [0, 0, 0], [0.09, 0.4, 0.09]),
        P(SPH_LO, 0xffffff, [0.75, 1.2, s * 0.28], [0, 0, 0], [0.22, 0.22, 0.22]),
        P(SPH_LO, 0x1d1d22, [0.84, 1.22, s * 0.3], [0, 0, 0], [0.12, 0.12, 0.12]),
      );
      for (let i = 0; i < 3; i++) p.push(P(BOX, 0xc84332, [-0.5 + i * 0.42, 0.25, s * 1.05], [s * 0.5, 0, 0], [0.14, 0.12, 0.9]));
    }
    return p;
  },
  octopus: () => {
    const p = [
      P(SPH, 0x9b59d0, [-0.2, 1.15, 0], [0, 0, 0.25], [1.7, 2.0, 1.7]),
      P(SPH, 0x8e4cc4, [0, 0.4, 0], [0, 0, 0], [1.5, 0.6, 1.5]),
    ];
    for (const [x, y, z] of [[-0.5, 1.7, 0.5], [0.05, 1.95, -0.3], [-0.75, 1.3, -0.6], [-0.05, 1.55, 0.72]]) p.push(P(SPH_LO, 0xc490ef, [x, y, z], [0, 0, 0], [0.26, 0.26, 0.26]));
    for (const s of [-1, 1]) p.push(P(SPH, 0xffffff, [0.6, 0.78, s * 0.38], [0, 0, 0], [0.42, 0.5, 0.32]), P(SPH_LO, 0x1d1d22, [0.78, 0.78, s * 0.42], [0, 0, 0], [0.2, 0.26, 0.14]));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      p.push(
        P(CYL6, 0x8e4cc4, [Math.cos(a) * 0.95, 0.15, Math.sin(a) * 0.95], [0, -a, -Math.PI / 2 - 0.2], [0.3, 1.0, 0.3]),
        P(CYL6, 0x8e4cc4, [Math.cos(a) * 1.8, 0.24, Math.sin(a) * 1.8], [0, -a, -Math.PI / 2 + 0.5], [0.22, 0.8, 0.22]),
        P(SPH_LO, 0xc490ef, [Math.cos(a) * 2.18, 0.45, Math.sin(a) * 2.18], [0, 0, 0], [0.2, 0.2, 0.2]),
      );
    }
    return p;
  },
  manta: () => {
    const p = [
      P(BOX, 0x22304a, [0, 0, 0], [0, Math.PI / 4, 0], [2.7, 0.18, 2.7]),
      P(BOX, 0xf0f4f8, [0, -0.07, 0], [0, Math.PI / 4, 0], [2.3, 0.1, 2.3]),
      P(SPH, 0x2a3a58, [0.2, 0.08, 0], [0, 0, 0], [1.7, 0.5, 1.0]),
      P(CYL6, 0x22304a, [-2.4, 0.04, 0], [0, 0, Math.PI / 2], [0.06, 2.0, 0.06]),
    ];
    for (const s of [-1, 1]) {
      p.push(P(CONE, 0x22304a, [1.75, 0.05, s * 0.35], [0, 0, -Math.PI / 2], [0.26, 0.6, 0.14]));
      p.push(P(SPH_LO, 0xffffff, [1.1, 0.24, s * 0.42], [0, 0, 0], [0.2, 0.2, 0.14]), P(SPH_LO, 0x1d1d22, [1.16, 0.26, s * 0.46], [0, 0, 0], [0.1, 0.1, 0.08]));
      for (const [x, z] of [[0.0, 0.9], [-0.6, 0.5], [0.5, 0.55], [-0.2, 1.4], [-0.9, 0.95]]) p.push(P(SPH_LO, 0x7fe0ff, [x, 0.13, s * z], [0, 0, 0], [0.2, 0.08, 0.2]));
    }
    return p;
  },
  jelly: () => {
    const p = [
      P(HEMI, 0xff9ad5, [0, 0.9, 0], [0, 0, 0], [2.0, 2.2, 2.0]),
      P(CYL, 0xff7cc4, [0, 0.9, 0], [0, 0, 0], [2.0, 0.1, 2.0]),
      P(BOX, 0x1d1d22, [0.97, 1.12, 0], [0, 0, 0], [0.04, 0.05, 0.22]),
      ...eyes(0.86, 1.36, 0.3, 0.24),
    ];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.push(P(SPH_LO, 0xff7cc4, [Math.cos(a) * 1.0, 0.86, Math.sin(a) * 1.0], [0, 0, 0], [0.3, 0.2, 0.3])); }
    for (const [x, y, z] of [[-0.3, 1.75, 0.3], [0.2, 1.8, -0.35], [-0.5, 1.45, -0.55], [0.35, 1.6, 0.6]]) p.push(P(SPH_LO, 0xffd6ee, [x, y, z], [0, 0, 0], [0.24, 0.18, 0.24]));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      for (let k = 0; k < 5; k++) { const r = 0.7 + 0.1 * Math.sin(k * 1.3 + i); p.push(P(SPH_LO, k % 2 ? 0xffb3e0 : 0xff9ad5, [Math.cos(a) * r, 0.7 - k * 0.36, Math.sin(a) * r], [0, 0, 0], [0.16, 0.34, 0.16])); }
    }
    for (let j = 0; j < 3; j++) { const b = (j / 3) * Math.PI * 2; p.push(P(BOX, 0xffd6ee, [Math.cos(b) * 0.22, 0.25, Math.sin(b) * 0.22], [0, -b, 0.15], [0.12, 1.3, 0.3])); }
    return p;
  },
  whaleshark: () => {
    const p = [
      P(SPH, 0x2e5f8a, [0, 0, 0], [0, 0, 0], [5.0, 1.4, 1.5]),
      P(SPH, 0x2e5f8a, [1.9, -0.05, 0], [0, 0, 0], [1.8, 1.05, 1.55]),
      P(SPH, 0xe8f1f8, [0.4, -0.3, 0], [0, 0, 0], [4.4, 0.85, 1.36]),
      P(BOX, 0x1d2f45, [2.78, -0.18, 0], [0, 0, 0], [0.08, 0.12, 1.0]),
      P(CONE, 0x244d72, [-0.32, 1.0, 0], [0, 0, 0.45], [0.9, 1.0, 0.1]),
      P(CONE, 0x244d72, [-1.6, 0.55, 0], [0, 0, 0.6], [0.4, 0.45, 0.08]),
      P(SPH, 0x2e5f8a, [-2.6, 0.05, 0], [0, 0, 0], [1.2, 0.55, 0.5]),
      P(CONE, 0x244d72, [-3.58, 0.66, 0], [0, 0, Math.PI / 4 + 0.15], [0.5, 1.7, 0.12]),
      P(CONE, 0x244d72, [-3.32, -0.42, 0], [0, 0, 3 * Math.PI / 4], [0.4, 0.9, 0.1]),
      P(CONE, 0x244d72, [0.8, -0.4, 1.1], [Math.PI / 2, 0, 0], [0.7, 1.0, 0.1]),
      P(CONE, 0x244d72, [0.8, -0.4, -1.1], [-Math.PI / 2, 0, 0], [0.7, 1.0, 0.1]),
      ...eyes(2.25, 0.18, 0.62, 0.2),
    ];
    for (let x = -1.8; x <= 1.81; x += 0.6) for (const z of [-0.45, 0, 0.45]) {
      const y = 0.7 * Math.sqrt(Math.max(0, 1 - (x / 2.5) ** 2 - (z / 0.75) ** 2));
      p.push(P(SPH_LO, 0xf4f8ff, [x + (z ? 0.25 : 0), y, z], [0, 0, 0], [0.2, 0.12, 0.2]));
    }
    return p;
  },
  dolphin: () => [
    P(SPH, 0x8aa4bf, [0, 0, 0], [0, 0, 0], [2.4, 0.75, 0.7]),
    P(SPH, 0xe8eef5, [0.15, -0.14, 0], [0, 0, 0], [1.9, 0.45, 0.6]),
    P(CYL6, 0x8aa4bf, [1.35, -0.06, 0], [0, 0, Math.PI / 2], [0.16, 0.5, 0.16]),
    P(CONE, 0x6f8aa6, [-0.1, 0.5, 0], [0, 0, 0.6], [0.4, 0.55, 0.08]),
    P(SPH, 0x6f8aa6, [-1.4, 0.02, 0.25], [0, 0.6, 0], [0.6, 0.08, 0.3]),
    P(SPH, 0x6f8aa6, [-1.4, 0.02, -0.25], [0, -0.6, 0], [0.6, 0.08, 0.3]),
    P(SPH, 0x6f8aa6, [0.35, -0.25, 0.35], [0, -0.6, 0.3], [0.5, 0.06, 0.2]),
    P(SPH, 0x6f8aa6, [0.35, -0.25, -0.35], [0, 0.6, 0.3], [0.5, 0.06, 0.2]),
    P(SPH_LO, 0x1d1d22, [0.85, 0.08, 0.25], [0, 0, 0], [0.1, 0.1, 0.06]),
    P(SPH_LO, 0x1d1d22, [0.85, 0.08, -0.25], [0, 0, 0], [0.1, 0.1, 0.06]),
  ],
};
const legendGeo = new Map();
export function makeLegend(id) {
  if (!legendGeo.has(id)) legendGeo.set(id, merge(LEGEND_PARTS[id]()));
  const m = new THREE.Mesh(legendGeo.get(id), id === 'jelly' ? JELLY_MAT : LEG_MAT);
  m.castShadow = true;
  if (id === 'manta') m.scale.set(0.8, 1, 1.2);
  const g = new THREE.Group(); g.add(m);
  return g;
}
export function makeChest() {
  return mesh([
    P(BOX, 0xa96a2e, [0, 0.3, 0], [0, 0, 0], [1.0, 0.6, 0.7]),
    P(CYL, 0xc9843f, [0, 0.6, 0], [0, 0, Math.PI / 2], [0.7, 1.0, 0.7]),
    P(BOX, 0xffd23a, [-0.3, 0.45, 0], [0, 0, 0], [0.1, 0.62, 0.72]),
    P(BOX, 0xffd23a, [0.3, 0.45, 0], [0, 0, 0], [0.1, 0.62, 0.72]),
    P(CYL, 0xffd23a, [-0.3, 0.6, 0], [0, 0, Math.PI / 2], [0.74, 0.1, 0.74]),
    P(CYL, 0xffd23a, [0.3, 0.6, 0], [0, 0, Math.PI / 2], [0.74, 0.1, 0.74]),
    P(BOX, 0xffd23a, [0, 0.5, 0.36], [0, 0, 0], [0.18, 0.2, 0.04]),
    P(CYL, 0xffe066, [0.1, 0.97, 0.05], [0.3, 0, 0.2], [0.22, 0.04, 0.22]),
    P(CYL, 0xffe066, [-0.15, 0.95, -0.08], [-0.2, 0, -0.3], [0.22, 0.04, 0.22]),
  ]);
}
export function makeLighthouse() {
  const parts = [P(CYL, 0x8f8a80, [0, 0.35, 0], [0, 0, 0], [1.6, 0.7, 1.6])];
  for (let i = 0; i < 5; i++) { const r = 1.1 - i * 0.1; parts.push(P(CYL, i % 2 ? 0xffffff : 0xe5333d, [0, 0.95 + i * 0.6, 0], [0, 0, 0], [r, 0.6, r])); }
  parts.push(
    P(CYL, 0x3a3a44, [0, 3.95, 0], [0, 0, 0], [0.95, 0.12, 0.95]),
    P(CYL, 0xfff2b0, [0, 4.3, 0], [0, 0, 0], [0.6, 0.6, 0.6]),
    P(CONE, 0xe5333d, [0, 4.85, 0], [0, 0, 0], [0.95, 0.55, 0.95]),
  );
  return mesh(parts);
}

// the cashier cat (perk): sits by the cash tray and sweeps the money to the player
export function makeCat() {
  const g = new THREE.Group();
  const body = mesh([
    P(SPH, 0xf2a03d, [0, 0.26, 0], [0, 0, 0], [0.42, 0.42, 0.56]),
    P(SPH, 0xffffff, [0, 0.22, 0.12], [0, 0, 0], [0.28, 0.3, 0.3]),
    P(SPH_LO, 0xf2a03d, [0.12, 0.08, 0.2], [0, 0, 0], [0.12, 0.1, 0.16]),
    P(SPH_LO, 0xf2a03d, [-0.12, 0.08, 0.2], [0, 0, 0], [0.12, 0.1, 0.16]),
    P(CYL, 0xffc93c, [0, 0.42, 0.06], [0.3, 0, 0], [0.26, 0.04, 0.26]),
  ]);
  const head = new THREE.Group(); head.position.set(0, 0.6, 0.08);
  head.add(mesh([
    P(SPH, 0xf2a03d, [0, 0, 0], [0, 0, 0], [0.36, 0.32, 0.32]),
    P(CONE, 0xf2a03d, [0.11, 0.17, -0.02], [0, 0, -0.25], [0.11, 0.16, 0.08]),
    P(CONE, 0xf2a03d, [-0.11, 0.17, -0.02], [0, 0, 0.25], [0.11, 0.16, 0.08]),
    P(CONE, 0xff9fb2, [0.11, 0.16, 0.0], [0, 0, -0.25], [0.06, 0.1, 0.03]),
    P(CONE, 0xff9fb2, [-0.11, 0.16, 0.0], [0, 0, 0.25], [0.06, 0.1, 0.03]),
    P(SPH_LO, 0xffffff, [0, -0.05, 0.13], [0, 0, 0], [0.18, 0.12, 0.1]),
    P(SPH_LO, 0x1d1d22, [0.07, 0.03, 0.15], [0, 0, 0], [0.05, 0.07, 0.03]),
    P(SPH_LO, 0x1d1d22, [-0.07, 0.03, 0.15], [0, 0, 0], [0.05, 0.07, 0.03]),
    P(SPH_LO, 0xff7a8a, [0, -0.02, 0.18], [0, 0, 0], [0.04, 0.03, 0.03]),
  ]));
  const tail = new THREE.Group(); tail.position.set(0, 0.12, -0.24);
  tail.add(mesh([P(CYL, 0xf2a03d, [0, 0.18, -0.02], [-0.3, 0, 0], [0.07, 0.4, 0.07]), P(SPH_LO, 0xffffff, [0, 0.38, -0.08], [0, 0, 0], [0.09, 0.09, 0.09])]));
  g.add(body, head, tail);
  g.userData = { head, tail };
  return g;
}
