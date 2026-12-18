require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..'), OUT=require('path').resolve(__dirname,'out')+'/sea/';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2','.glb':'model/gltf-binary'};
const lang = process.argv[2] || 'tr';
const W = +(process.argv[3]||390), H = +(process.argv[4]||844);
const tag = process.argv[5] || 'p';
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:true});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  await p.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,decodeURIComponent(f));if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p.addInitScript((lang)=>{ localStorage.setItem('dfc_save_v1', JSON.stringify({v:1,branch:0,legacy:0,money:800,totalEarned:5000,bought:['spot2','spot3','trap1','counterTrap'],upg:{cashier:1},paid:{},tut:{picked:1,stocked:1,served:1,cashed:1,built:1},store:null,lastSeen:Date.now(),ema:6,lang,sound:false})); }, lang);
  await p.goto('http://g/'); await p.waitForTimeout(4500);
  const shot=async(n)=>{ await p.screenshot({path:OUT+tag+'_'+lang+'_'+n+'.png'}); };
  await shot('01_shop');
  await p.click('#btnSea',{force:true}); await p.waitForTimeout(700); await shot('02_intro_trial');
  await p.click('#seaIntro [data-si="album"]',{force:true}); await p.waitForTimeout(400); await shot('03_album_empty');
  await p.click('#seaIntro [data-si="main"]',{force:true}); await p.waitForTimeout(300);
  const money0 = await p.evaluate(()=>__dfc.S.money);
  await p.click('#seaIntro [data-si="go"]',{force:true}); await p.waitForTimeout(1800); await shot('04_at_sea');
  // bot: steer to legend / chest / nearest shoal; reel when the needle is in the zone
  await p.evaluate(()=>{
    const D=__dfc.Sea.dbg;
    window.__bot=setInterval(()=>{
      const r=D.run; if(!r) return;
      const b=D.boat; let tg=null;
      if (D.reel) { const R=D.reel; if (R.lock<=0 && Math.abs(R.needle-R.c) < R.w*0.3) __dfc.Sea.reelTap(); D.input=null; return; }
      if (D.legend && D.legend.state==='swim') tg=D.legend;
      else if (D.chests.length) tg=D.chests[0];
      else { let best=1e9; for (const s of D.shoals) if (s.alive) { const d=Math.hypot(s.x-b.x,s.z-b.z); if(d<best){best=d;tg=s;} } }
      if (!tg) { D.input=null; return; }
      const dx=tg.x-b.x, dz=tg.z-b.z, l=Math.hypot(dx,dz)||1;
      D.input={x:dx/l,z:dz/l,m:1};
    },40);
  });
  let cards=0, t0=Date.now(), shots=0;
  while (Date.now()-t0 < 150000) {
    await p.waitForTimeout(250);
    const st = await p.evaluate(()=>{ const D=__dfc.Sea.dbg; return { phase:D.run&&D.run.phase, card:D.cardOpen, sum:D.sumOpen, reel:!!D.reel, leg:!!D.legend, left:D.run&&D.run.left }; });
    if (st.reel && shots===0) { shots++; await shot('05_reel'); }
    if (st.phase==='leap' && !st.card && shots===1) { shots++; await p.waitForTimeout(250); await shot('06_leap'); }
    if (st.card) { cards++; await p.waitForTimeout(900); await shot('07_card'+cards); await p.click('#legendCard .lcBtn',{force:true}); }
    if (shots<3 && st.left<40 && st.phase==='sail') { shots=3; await shot('08_sailing_mid'); }
    if (st.sum) break;
  }
  await p.waitForTimeout(800); await shot('09_summary');
  const res = await p.evaluate(()=>{ const r=__dfc.Sea.dbg.run; return { fish:r.fish, cash:Math.round(r.cash), points:r.points, legends:r.legends, chests:r.chests, best:r.bestCombo, pv: null }; });
  console.log('voyage', JSON.stringify(res));
  await p.evaluate(()=>{ clearInterval(window.__bot); __dfc.Sea.dbg.input=null; });
  await p.click('#seaSum [data-sum="collect"]',{force:true}); await p.waitForTimeout(2600); await shot('10_back');
  const after = await p.evaluate(()=>({ money:__dfc.S.money, active:__dfc.Sea.isActive(), album:__dfc.Mon.meta.sea.album, bonus:__dfc.Sea.incomeBonus(), mult:__dfc.incomeMult(), worldVis:__dfc.W.group.visible }));
  console.log('money before', money0, 'after', JSON.stringify(after));
  await p.click('#btnSea',{force:true}); await p.waitForTimeout(700); await shot('11_intro_locked');
  await p.click('#seaIntro [data-si="album"]',{force:true}); await p.waitForTimeout(400); await shot('12_album_after');
  await p.click('#seaIntro [data-si="close"]',{force:true}); await p.waitForTimeout(300);
  // buy from the shop card
  await p.click('#btnShop',{force:true}); await p.waitForTimeout(500); await shot('13_shop_card');
  await p.click('.seaShopCard [data-sea]',{force:true}); await p.waitForTimeout(500); await shot('14_buy_sheet');
  await p.click('#modalBtns button.primary',{force:true}); await p.waitForTimeout(1500);
  console.log('owned', await p.evaluate(()=>({own:__dfc.Mon.meta.sea.own, fuel:__dfc.Sea.fuel()})));
  await shot('15_intro_owned');
  await p.click('#seaIntro [data-si="go"]',{force:true}); await p.waitForTimeout(3000);
  console.log('owned voyage', await p.evaluate(()=>({active:__dfc.Sea.isActive(), fuel:__dfc.Sea.fuel()})));
  await shot('16_owned_sea');
  await p.click('#seaExit',{force:true}); await p.waitForTimeout(500); await shot('17_exit_ask');
  const sec = await p.$('#modalBtns button:not(.primary)'); if (sec) { await sec.click({force:true}); }
  await p.waitForTimeout(2500);
  console.log('after exit', await p.evaluate(()=>({active:__dfc.Sea.isActive(), money:__dfc.S.money})));
  await shot('18_back_owned');
  console.log('errors', errs.length, errs.slice(0,8).join('\n'));
  await b.close();
})();
