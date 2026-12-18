require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..'), OUT=require('path').resolve(__dirname,'out')+'/prem/';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  await p.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p.addInitScript(()=>{ localStorage.setItem('dfc_save_v1', JSON.stringify({v:1,branch:0,legacy:0,money:4000,totalEarned:9000,bought:['spot2','spot3','trap1','counterTrap'],upg:{cashier:1},paid:{},tut:{picked:1,stocked:1,served:1,cashed:1,built:1},store:null,lastSeen:Date.now()-30e3,ema:6,lang:'tr',sound:false}));
    localStorage.setItem('dfc_meta_v1', JSON.stringify({play:400, sea:{own:true,trial:true,fuel:0,fuelT:Date.now(),album:{},seen:true}})); });
  await p.goto('http://g/'); await p.waitForTimeout(4500);
  const ev=(f,a)=>p.evaluate(f,a);
  console.log('fuel0', JSON.stringify(await ev(()=>__dfc.Sea.fuel())));
  await ev(()=>__dfc.Sea.openIntro()); await p.waitForTimeout(600);
  await p.screenshot({path:OUT+'sea_intro_empty.png'});
  await p.click('[data-si="bfuel"]',{force:true}); await p.waitForTimeout(400); await p.click('#modalBtns button.primary',{force:true}); await p.waitForTimeout(1500);
  await p.click('[data-si="bbait"]',{force:true}); await p.waitForTimeout(400); await p.click('#modalBtns button.primary',{force:true}); await p.waitForTimeout(1500);
  console.log('after buys', JSON.stringify(await ev(()=>({f:__dfc.Sea.fuel(), bait:__dfc.Mon.meta.sea.bait}))));
  await p.screenshot({path:OUT+'sea_intro_bought.png'});
  // VIP doubles refill rate
  await ev(()=>{ __dfc.Mon.meta.vipUntil=Date.now()+86400e3; }); console.log('vip next', JSON.stringify(await ev(()=>__dfc.Sea.fuel())));
  const xp0 = await ev(()=>__dfc.Mon.meta.pass.xp);
  await p.click('[data-si="go"]',{force:true}); await p.waitForTimeout(3500);
  console.log('voyage', JSON.stringify(await ev(()=>({active:__dfc.Sea.isActive(), f:__dfc.Sea.fuel(), bait:__dfc.Mon.meta.sea.bait}))));
  await p.screenshot({path:OUT+'sea_voyage.png'});
  console.log('ERRORS', errs);
  await b.close();
})();
