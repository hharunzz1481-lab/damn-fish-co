require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname,'..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 400, height: 820 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('http://game.local/**', (route) => { const f = path.join(ROOT, new URL(route.request().url()).pathname); if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' }); route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.route(/fonts\./, (r) => r.abort());
  await p.goto('http://game.local/index.html'); await p.waitForTimeout(1500);
  const r0 = await p.evaluate(async () => {
    const G = window.__dfc, S = G.S, sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    S.tut.built = true; S.bought = new Set(['spot2', 'spot3', 'trap1', 'counterTrap', 'spot4', 'cooker']); S.store = null; G.buildWorld(); G.refreshMarkers(); G.player.pos.set(3.6, 0, -4.6); await sleep(1200); return 1; });
  await p.screenshot({ path: require('path').resolve(__dirname,'out')+'/mon/grill_sign.png' });
  const r = await p.evaluate(async () => {
    const G = window.__dfc, S = G.S, sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    S.tut.built = true;
    S.bought = new Set(['spot2', 'spot3', 'trap1', 'counterTrap', 'spot4', 'cooker']); S.store = null;
    G.buildWorld(); G.refreshMarkers(); await sleep(300);
    const W = G.W, P = G.player, ck = W.cooker;
    // give the player fish, stand on the grill's input
    for (let i = 0; i < 4; i++) P.stack.spawn(W.types.raw);
    P.pos.set(ck.x - 1.05, 0, ck.z + 1.0); await sleep(1500);
    await sleep(200); window.__shot = true; const before = { carry: P.stack.n, grillIn: ck.in.n, consumers: G.consumers().map((c) => c.key) };
    // now build the sandwich counter
    S.bought.add('counterCooked'); S.store = null; G.buildWorld(); G.refreshMarkers(); await sleep(300);
    const W2 = G.W, P2 = G.player, ck2 = W2.cooker;
    for (let i = 0; i < 4; i++) P2.stack.spawn(W2.types.raw);
    P2.pos.set(ck2.x - 1.05, 0, ck2.z + 1.0); await sleep(1500);
    const after = { carry: P2.stack.n, grillIn: ck2.in.n, consumers: G.consumers().map((c) => c.key) };
    return { before, after };
  });
  console.log(JSON.stringify(r)); console.log(errs.join('\n') || 'no page errors'); await b.close();
})();
