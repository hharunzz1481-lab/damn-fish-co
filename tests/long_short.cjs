require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
// 5-minute playtest through the real input path: keyboard events, UI clicks, collisions.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname,'..'), OUT = require('path').resolve(__dirname,'out')+'/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const AGENT = () => {
  let lastT = 0;
  const G = window.__dfc; const log = []; window.__play = { log, stuck: 0, angry: 0, maxQ: 0, offers: 0, idleWait: 0, hints: new Set() };
  const st = window.__play; const seenAngry = new WeakSet();
  const held = {};
  const key = (k, on) => { if (!!held[k] === on) return; held[k] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k })); };
  let last = { x: 0, z: 0 }, stuckT = 0, side = null, sideT = 0, lastBuilt = new Set(), upgT = 0;
  setInterval(() => {
    const W = G.W, S = G.S, P = G.player, reg = W.register;
    const now = G.time; const gdt = Math.max(0, now - lastT); lastT = now;
    // ads: ADS=1 watches every rewarded ad; ADS=0 never does, but sits through forced ads
    const ADS = window.__ADS;
    const ov = document.getElementById('adOverlay');
    const cl = document.querySelector('.adClose'); if (cl && !ov.classList.contains('hidden')) { cl.click(); log.push([now.toFixed(0), 'INTER']); }
    const md = document.getElementById('modal');
    if (!md.classList.contains('hidden') && ov.classList.contains('hidden')) {
      const title = document.getElementById('modalTitle').textContent;
      const gold = md.querySelector('#modalBtns button.gold'), prim = md.querySelector('#modalBtns button.primary'); const btns = md.querySelectorAll('#modalBtns button');
      log.push([now.toFixed(0), 'MODAL', title]);
      if (/Time to expand|Büyüme/.test(title)) { prim.click(); log.push([now.toFixed(0), 'BRANCH_GO']); }
      else if (ADS && gold) gold.click();
      else if (/Welcome|hoş geldin/.test(title) && prim) prim.click();
      else if (btns.length) btns[btns.length - 1].click();
    }
    if (ADS) {
      const off = document.getElementById('offer'); if (!off.classList.contains('hidden')) off.click();
      const ib = document.getElementById('btnIncome'); if (ib.classList.contains('ready')) ib.click();
      const gt = document.querySelector('.goldTag'); if (gt && G.W.golden && G.W.golden.state === 'wait' && !G.W.golden.asked) gt.click();
      const tb = document.getElementById('topupBtn'); if (!tb.classList.contains('hidden')) tb.click();
    }
    for (const b of S.bought) if (!lastBuilt.has(b)) { lastBuilt.add(b); log.push([now.toFixed(0), 'BUILD', b]); }
    for (const c of W.customers) if (c.mood === -2 && !seenAngry.has(c)) { seenAngry.add(c); st.angry++; }
    st.maxQ = Math.max(st.maxQ, reg.line.length);
    const h = document.getElementById('hint'); if (!h.classList.contains('hidden')) st.hints.add(h.textContent);
    // tap a boost offer when one shows up
    // upgrades through the real panel
    upgT -= gdt;
    if (upgT <= 0) {
      upgT = 3;
      const rows = G.upgradeRows().filter(r => r.state === 'buy' && r.afford).sort((a, b) => a.cost - b.cost);
      const nextMk = W.markers.filter(m => m.u.kind !== 'branch').map(m => G.unlockCost(m.u) - (S.paid[m.u.id] || 0)).sort((a, b) => a - b)[0] || 1e9;
      const pick = rows.find(r => r.id === 'cashier' || r.id === 'carrier') || rows.find(r => S.money > r.cost * 1.3 && (S.money - r.cost > nextMk * 0.6 || r.cost < nextMk * 0.5));
      if (pick) {
        document.getElementById('btnUpgrades').click();
        document.querySelector(`#tabs button[data-tab="${pick.group}"]`).click();
        setTimeout(() => { const b = document.querySelector(`[data-buy="${pick.id}"]`); if (b) { b.click(); log.push([G.time.toFixed(0), 'UPG', pick.id, pick.cost]); } document.querySelector('[data-close]').click(); }, 150);
      }
    }
    // choose a goal like a player would
    const carry = P.stack.items.filter(i => i.userData.type !== 'bag');
    const cap = G.playerCap();
    const mk = W.markers.find(m => m.u.kind !== 'branch' && S.money >= G.unlockCost(m.u) - (S.paid[m.u.id] || 0)) || W.markers.find(m => m.u.kind === 'branch' && S.money >= G.unlockCost(m.u));
    const srcList = () => [...W.spots.map(s => ({ n: s.bucket.n, x: s.x, z: -1.5, t: 'raw' })), ...W.traps.map(t => ({ n: t.store.n, x: t.x - 1, z: t.z, t: 'trap' })), ...(W.cooker ? [{ n: W.cooker.out.n, x: W.cooker.x + 1.05, z: W.cooker.z + 1, t: 'cooked' }] : [])];
    let tgt = null, why = '';
    if (W.cash.n > 6 || W.cash.extra > 0) { tgt = [reg.cashZone.x, reg.cashZone.z]; why = 'cash'; }
    else if (mk) { tgt = [mk.x, mk.z]; why = 'build'; }
    else if (!W.cashier && reg.line[0] && reg.line[0].atHead && reg.line.length >= (carry.length ? 2 : 1)) { tgt = [reg.serve.x, reg.serve.z]; why = 'serve'; }
    else if (carry.length && carry.length < cap && srcList().some(s => s.n > 0 && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 4)) { const s = srcList().filter(s => s.n > 0).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0]; tgt = [s.x, s.z]; why = 'topup'; }
    else if (carry.length) {
      const ty = carry[0].userData.type; const k = G.consumers().filter(c => c.type === ty && !c.store.full).sort((a, b) => a.store.n - b.store.n)[0];
      tgt = k ? [k.x, k.z - 0.3] : [4.6, 3.3]; why = k ? 'stock' : 'trash';
    } else if (W.cash.n > 0) { tgt = [reg.cashZone.x, reg.cashZone.z]; why = 'cash'; }
    else { const s = srcList().sort((a, b) => b.n - a.n)[0]; tgt = [s.x, s.z]; why = s.n ? 'collect' : 'wait'; if (!s.n) st.idleWait += gdt; }
    // steer with WASD, sidestep when blocked
    let dx = tgt[0] - P.pos.x, dz = tgt[1] - P.pos.z; const d = Math.hypot(dx, dz);
    const moved = Math.hypot(P.pos.x - last.x, P.pos.z - last.z); last = { x: P.pos.x, z: P.pos.z };
    if (d > 0.35 && moved < 0.02) stuckT += gdt; else stuckT = 0;
    window.__farT = (window.__farT || 0); window.__lastProg = window.__lastProg ?? d;
    // test only: a bot that dithers in one area for 25 game-seconds without reaching its goal is moved to open floor
    if (d < (window.__bestD ?? 1e9) - 0.5 || why !== window.__lastWhy) { window.__bestD = d; window.__farT = 0; window.__lastWhy = why; } else window.__farT += gdt;
    if (window.__farT > 25) { P.pos.set(4.5, 0, -3.0); window.__farT = 0; window.__bestD = 1e9; st.unstick = (st.unstick || 0) + 1; }
    if (stuckT > 0.5 * 6 && !side) { side = Math.abs(dx) > Math.abs(dz) ? (P.pos.z > tgt[1] ? 'w' : 's') : (P.pos.x > tgt[0] ? 'a' : 'd'); sideT = 0.7 * 6; st.stuck++; log.push([now.toFixed(0), 'STUCK', why, P.pos.x.toFixed(1), P.pos.z.toFixed(1)]); }
    if (side) { sideT -= gdt; if (sideT <= 0) side = null; }
    const want = { w: false, a: false, s: false, d: false };
    if (side) want[side] = true;
    else if (d > 0.35) { if (dx > 0.25) want.d = true; if (dx < -0.25) want.a = true; if (dz > 0.25) want.s = true; if (dz < -0.25) want.w = true; }
    for (const k in want) key(k, want[k]);
    st.why = why;
  }, 16);
};

const ADS = +(process.argv[2] || 0); const MAXMIN = +(process.argv[3] || 170); const TAG = process.argv[4] || ('full' + ADS);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 420, height: 860 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('http://game.local/**', (route) => { const f = path.join(ROOT, new URL(route.request().url()).pathname); if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.route(/fonts\./, (r) => r.abort());
  await p.goto('http://game.local/index.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__dfc.timeScale = 6; });
  await p.evaluate(() => { let n = 0, t = performance.now(); const f = () => { n++; const now = performance.now(); if (now - t > 2000) { window.__fps = Math.round(n * 1000 / (now - t)); n = 0; t = now; } requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await p.evaluate((a) => { window.__ADS = a; }, ADS);
  await p.evaluate(AGENT);
  let lastMin = -1, shotN = 0, branchAt = null, t0 = Date.now();
  for (;;) {
    await p.waitForTimeout(5000);
    const r = await p.evaluate(() => { const G = __dfc, S = G.S; const mk = G.W.markers.find(m => m.u.kind === 'branch'); return { min: +(G.time / 60).toFixed(1), branch: S.branch, money: Math.round(S.money), earned: Math.round(S.totalEarned), built: S.bought.size, angry: __play.angry, cust: G.W.customers.length, queue: G.W.register.line.length, branchReady: !!(mk && S.money >= G.unlockCost(mk.u)), stuck: __play.stuck, unstick: __play.unstick || 0, fps: window.__fps || 0 }; });
    if (Math.floor(r.min / 5) !== lastMin) { lastMin = Math.floor(r.min / 5); console.log(JSON.stringify(r)); }
    if (Math.floor(r.min / 10) >= shotN) { await p.screenshot({ path: OUT + 'mon/' + TAG + '_' + String(shotN * 10).padStart(3, '0') + '.png' }); shotN++; }
    if (r.branch === 1 && branchAt === null) { branchAt = r.min; console.log('BRANCH2 at', r.min); await p.waitForTimeout(3000); await p.screenshot({ path: OUT + 'mon/full' + ADS + '_branch2.png' }); }
    if ((branchAt !== null && r.min > branchAt + 15) || r.min > MAXMIN || Date.now() - t0 > 40 * 60e3) { console.log('END', JSON.stringify(r), JSON.stringify(await p.evaluate(() => ({ ads: __dfc.Mon.meta.ads, inters: __dfc.Mon.meta.inters, upg: __dfc.S.upg, bought: [...__dfc.S.bought] })))); break; }
  }
  const st = await p.evaluate(() => __play.log.map(x => x.join(' ')));
  console.log(st.filter(l => /BUILD|UPG|BRANCH|INTER/.test(l)).map(l => { const [t, ...rest] = l.split(' '); return (t / 60).toFixed(1) + 'm ' + rest.join(' '); }).join('\n'));
  console.log(errs.join('\n') || 'no page errors');
  await b.close();
})();
