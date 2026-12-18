require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..'), OUT=require('path').resolve(__dirname,'out')+'/prem/';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
const lang=process.argv[2]||'tr';
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  await p.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p.addInitScript((lang)=>{ localStorage.setItem('dfc_save_v1', JSON.stringify({v:1,branch:0,legacy:0,money:40,totalEarned:9000,bought:['spot2','spot3','trap1','counterTrap'],upg:{cashier:1},paid:{},tut:{picked:1,stocked:1,served:1,cashed:1,built:1},store:null,lastSeen:Date.now()-30e3,ema:6,lang,sound:false})); localStorage.setItem('dfc_meta_v1', JSON.stringify({play:400})); }, lang);
  await p.goto('http://g/'); await p.waitForTimeout(4500);
  const ev=(f,a)=>p.evaluate(f,a);
  const info = await ev(()=>{ const mk=__dfc.W.markers.filter(m=>m.u.kind!=='branch').map(m=>({id:m.u.id,x:m.x,z:m.z,cost:__dfc.unlockCost(m.u)})).sort((a,b)=>a.cost-b.cost); return mk; });
  console.log('markers', JSON.stringify(info.slice(0,4)));
  const mk=info.find(m=>m.cost>100) || info[0];
  // walk onto it: teleport player
  await ev((mk)=>{ __dfc.player.pos.x=mk.x; __dfc.player.pos.z=mk.z; }, mk);
  for (let i=0;i<8;i++){ await p.waitForTimeout(500); const s=await ev(()=>({money:Math.round(__dfc.S.money), promo:document.querySelector('#promo:not(.hidden) .pcard')?.className||null})); console.log(i, JSON.stringify(s)); if(s.promo) break; }
  await p.screenshot({path:OUT+'stuck_'+lang+'.png'});
  // buy it
  await p.click('#promo [data-pbuy="rescue"]',{force:true}); await p.waitForTimeout(400); await p.click('#modalBtns button.primary',{force:true});
  await p.waitForTimeout(3500);
  console.log('after', JSON.stringify(await ev((id)=>({money:Math.round(__dfc.S.money), paid:__dfc.S.paid[id], still:__dfc.W.markers.some(m=>m.u.id===id)}), mk.id)));
  // upgrade panel: unaffordable upgrade
  await ev(()=>{ __dfc.S.money=0; }); await p.waitForTimeout(100);
  await ev(()=>{ __dfc.time; }); 
  const rows = await ev(()=>__dfc.upgradeRows ? __dfc.upgradeRows().map(r=>r.id||r.key).slice(0,3) : []);
  console.log('upg rows', rows);
  await ev(()=>{ const r=__dfc.upgradeRows()[0]; __dfc.buyUpgrade(r.id||r.key); });
  await p.waitForTimeout(600);
  console.log('upg promo', await ev(()=>document.querySelector('#promo:not(.hidden) .pcard')?.className||null), '(cooldown may block)');
  console.log('ERRORS', errs);
  await b.close();
})();
