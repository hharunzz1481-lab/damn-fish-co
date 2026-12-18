require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
// Branch 2 (Old Harbor) look: fully built, each theme, a few outfits, TR + EN, golden customer, shop.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname,'..'), OUT = require('path').resolve(__dirname,'out')+'/mon/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.route('http://game.local/**', (route) => { const f = path.join(ROOT, new URL(route.request().url()).pathname); if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.route(/fonts\./, (r) => r.abort());
  await p.goto('http://game.local/index.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const G = window.__dfc, S = G.S;
    S.branch = 1; S.legacy = 1; S.tut.built = true; S.tut.done = true;
    S.bought = new Set(['spot2', 'spot3', 'trap1', 'counterTrap', 'spot4', 'trap2', 'cooker', 'counterCooked', 'billboard1', 'spot5', 'trap3']);
    S.upg = { cashier: 1, carrier: 2, pSpeed: 2, pCap: 2 };
    S.money = 54321; S.store = null;
    G.buildWorld(); G.refreshMarkers();
  });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { window.__dfc.timeScale = 4; }); await p.waitForTimeout(6000); await p.evaluate(() => { window.__dfc.timeScale = 1; });
  await p.screenshot({ path: OUT + 'br2_classic.png' });
  // golden customer in the harbor
  await p.evaluate(() => window.__dfc.spawnGolden()); await p.evaluate(() => { window.__dfc.timeScale = 4; }); await p.waitForTimeout(3500); await p.evaluate(() => { window.__dfc.timeScale = 1; });
  await p.screenshot({ path: OUT + 'br2_golden.png' });
  for (const th of ['candy', 'night']) {
    await p.evaluate((th) => { const G = window.__dfc; G.Mon.own(th); G.Mon.meta.theme = th; G.S.store = null; G.buildWorld(); G.refreshMarkers(); }, th);
    await p.waitForTimeout(2500);
    await p.screenshot({ path: OUT + 'br2_' + th + '.png' });
  }
  await p.evaluate(() => { const G = window.__dfc; G.Mon.meta.theme = 'classic'; G.buildWorld(); G.refreshMarkers(); });
  await p.waitForTimeout(1500);
  for (const o of ['shark', 'gold']) { await p.evaluate((o) => window.__dfc.grant('outfit_' + o), o); await p.waitForTimeout(1600); await p.screenshot({ path: OUT + 'br2_o_' + o + '.png', clip: { x: 0, y: 200, width: 400, height: 460 } }); }
  // shop in the harbor (prices scale with the branch)
  await p.evaluate(() => window.__dfc.openShop('cash')); await p.waitForTimeout(700);
  await p.screenshot({ path: OUT + 'br2_shop.png' });
  const info = await p.evaluate(() => { const G = window.__dfc; return { pack: ['cash_s', 'cash_m', 'cash_l'].map(G.packAmount), warp: ['warp_1', 'warp_4', 'warp_24'].map(G.warpAmount), golden: G.goldenReward(), branch: G.S.branch, markers: G.W.markers.map((m) => m.u.id) }; });
  console.log(JSON.stringify(info));
  console.log(errs.join('\n') || 'no page errors');
  await b.close();
})();
