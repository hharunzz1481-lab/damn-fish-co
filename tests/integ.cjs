require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..'), OUT=require('path').resolve(__dirname,'out')+'/mon/';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844}});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{ if(m.type()==='error'||m.type()==='warning') errs.push(m.type()+' '+m.text()); });
  await p.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p.addInitScript(()=>{ if (sessionStorage.getItem('inj')) return; sessionStorage.setItem('inj','1'); localStorage.setItem('dfc_save_v1', JSON.stringify({v:1,branch:0,legacy:0,money:5000,totalEarned:40000,bought:['spot2','spot3','trap1','counterTrap','spot4','trap2','cooker','counterCooked','billboard1'],upg:{cashier:1,carrier:2,pSpeed:2,pCap:2,rods:2,buckets:1},paid:{spot5:1000},tut:{picked:1,stocked:1,served:1,cashed:1,built:1},store:{spots:[3,4,2,1],traps:[2,3],counters:{raw:6,trap:4,cooked:2},cookIn:3,cookOut:2,cash:120},lastSeen:Date.now(),ema:20,lang:'tr',sound:true})); localStorage.removeItem('dfc_meta_v1'); });
  await p.goto('http://g/'); await p.waitForTimeout(4000);
  const snap = () => p.evaluate(()=>{ const G=__dfc, W=G.W, S=G.S; return { money: Math.round(S.money), bought: S.bought.size, paid: JSON.stringify(S.paid), upg: JSON.stringify(S.upg), carriers: W.carriers.length, cashier: !!W.cashier, spots: W.spots.map(s=>s.bucket.n).join(','), traps: W.traps.map(t=>t.store.n).join(','), counters: Object.values(W.counters).map(c=>c.role+':'+c.store.n).join(','), cook: W.cooker? W.cooker.in.n+'/'+W.cooker.out.n : '-', pile: W.cash.n, billboards: W.billboards.length, markers: W.markers.map(m=>m.u.id).join(','), caps: W.spots[0].bucket.cap+'/'+W.traps[0].store.cap }; });
  console.log('loaded   ', JSON.stringify(await snap()));
  // joystick: drag on the canvas
  const before = await p.evaluate(()=>({x:__dfc.player.pos.x, z:__dfc.player.pos.z}));
  await p.mouse.move(200,600); await p.mouse.down(); await p.mouse.move(260,600,{steps:5}); await p.waitForTimeout(800); await p.mouse.up();
  const after = await p.evaluate(()=>({x:__dfc.player.pos.x, z:__dfc.player.pos.z}));
  console.log('joystick moved dx', (after.x-before.x).toFixed(2), 'dz', (after.z-before.z).toFixed(2));
  // play 20 s, save, reload, compare
  await p.waitForTimeout(20000);
  await p.evaluate(()=>__dfc.save());
  const s1 = await snap();
  await p.reload(); await p.waitForTimeout(4000);
  const s2 = await snap();
  console.log('saved    ', JSON.stringify(s1)); console.log('reloaded ', JSON.stringify(s2));
  for (const k in s1) if (k!=='money' && s1[k]!==s2[k]) console.log('  DIFF', k, s1[k], '->', s2[k]);
  // orientation change
  await p.setViewportSize({width:844,height:390}); await p.waitForTimeout(800); await p.screenshot({path:OUT+'integ_land.png'});
  await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(800); await p.screenshot({path:OUT+'integ_port.png'});
  // language switch with panel open
  await p.click('#btnSettings',{force:true}); await p.click('[data-l="en"]',{force:true}); await p.waitForTimeout(300);
  await p.click('#btnUpgrades',{force:true}); await p.waitForTimeout(300); await p.screenshot({path:OUT+'integ_lang_en.png'});
  console.log('lang', await p.evaluate(()=>[document.getElementById('panelTitle').textContent, document.getElementById('branchName').textContent]));
  // tiny phone
  await p.setViewportSize({width:320,height:568}); await p.waitForTimeout(600); await p.screenshot({path:OUT+'integ_small_upg.png'});
  await p.click('#btnShop',{force:true}); await p.waitForTimeout(300); await p.screenshot({path:OUT+'integ_small_shop.png'});
  await p.click('[data-close]',{force:true}); await p.waitForTimeout(300); await p.screenshot({path:OUT+'integ_small_world.png'});
  console.log(errs.length? errs.join('\n') : 'no errors/warnings');
  await b.close();
})();
