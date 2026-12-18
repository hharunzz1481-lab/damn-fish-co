require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..'), OUT=require('path').resolve(__dirname,'out')+'/mon/';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
const lang = process.argv[2] || 'tr';
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  await p.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p.addInitScript((lang)=>{ localStorage.setItem('dfc_save_v1', JSON.stringify({v:1,branch:0,legacy:0,money:3000,totalEarned:5000,bought:['spot2','spot3','trap1','counterTrap'],upg:{cashier:1},paid:{},tut:{picked:1,stocked:1,served:1,cashed:1,built:1},store:null,lastSeen:Date.now()-2*3600e3,ema:6,lang,sound:false})); }, lang);
  await p.goto('http://g/'); await p.waitForTimeout(5000);
  const shot=async(n)=>{ await p.screenshot({path:OUT+lang+'_'+n+'.png'}); };
  await shot('01_offline');
  // collect x3 with ad
  await p.click('#modalBtns button.gold',{force:true}); await p.waitForTimeout(800); await shot('02_fakead');
  await p.waitForTimeout(2600); await p.waitForTimeout(1500); await shot('03_after_offline');
  const m1 = await p.evaluate(()=>({money:__dfc.S.money, ads:__dfc.Mon.meta.ads}));
  console.log('after offline x3', m1);
  // 2x income
  await p.click('#btnIncome',{force:true}); await p.waitForTimeout(3200);
  console.log('income', await p.evaluate(()=>({inc:__dfc.boosts.income, mult:__dfc.incomeMult()})));
  await shot('04_income_active');
  // shop
  await p.click('#btnShop',{force:true}); await p.waitForTimeout(400); await shot('05_shop_offers');
  await p.click('[data-stab="cash"]',{force:true}); await p.waitForTimeout(300); await shot('06_shop_cash');
  await p.click('[data-stab="style"]',{force:true}); await p.waitForTimeout(300); await shot('07_shop_style');
  await p.click('[data-stab="offers"]',{force:true}); await p.waitForTimeout(300);
  await p.click('.starterCard [data-iap="starter"]',{force:true}); await p.waitForTimeout(400); await shot('08_buy_sheet');
  await p.click('#modalBtns button.primary',{force:true}); await p.waitForTimeout(1500); await shot('09_starter_done');
  console.log('after starter', await p.evaluate(()=>({money:__dfc.S.money, meta:__dfc.Mon.meta})));
  await p.click('#modalBtns button',{force:true}); await p.waitForTimeout(300);
  // style tab: wear default/captain buy
  await p.click('[data-stab="style"]',{force:true}); await p.waitForTimeout(300); await shot('10_style_after');
  await p.click('[data-iap="theme_candy"]',{force:true}); await p.waitForTimeout(300); await p.click('#modalBtns button.primary',{force:true}); await p.waitForTimeout(2200); await shot('11_theme_candy');
  // golden customer
  await p.evaluate(()=>{ __dfc.spawnGolden(); __dfc.timeScale=4; }); await p.waitForTimeout(2600); await p.evaluate(()=>{ __dfc.timeScale=1; });
  await shot('12_golden');
  await p.evaluate(()=>{ const g=__dfc.W.golden; console.log(g&&g.state); });
  await p.click('.goldTag',{force:true}); await p.waitForTimeout(400); await shot('13_golden_modal');
  await p.click('#modalBtns button.gold',{force:true}); await p.waitForTimeout(3500); await shot('14_golden_paid');
  // temp helper via upgrades
  await p.click('#btnUpgrades',{force:true}); await p.waitForTimeout(300); await p.click('[data-tab="staff"]',{force:true}); await p.waitForTimeout(300); await shot('15_upg_staff');
  await p.click('[data-ad="tempHelper"]',{force:true}); await p.waitForTimeout(3300); await shot('16_helper_started');
  await p.click('[data-close]',{force:true}); await p.waitForTimeout(1500); await shot('17_helper_world');
  // top-up in upgrades: set money just short of an upgrade
  await p.evaluate(()=>{ const rows=__dfc.upgradeRows(); const r=rows.find(x=>x.id==='pSpeed'); __dfc.S.money = Math.ceil(r.cost*0.8); __dfc.boosts.topupCd=0; });
  await p.click('#btnUpgrades',{force:true}); await p.waitForTimeout(300); await p.click('[data-tab="you"]',{force:true}); await p.waitForTimeout(500); await shot('18_topup_row');
  // interstitial (fresh meta without noAds)
  await p.click('[data-close]',{force:true});
  await p.evaluate(()=>{ __dfc.Mon.meta.noAds=false; __dfc.Mon.meta.play=700; __dfc.Mon.meta.lastAd=-1e9; __dfc.naturalBreak(); });
  await p.waitForTimeout(1500); await shot('19_inter_playing'); await p.waitForTimeout(2500); await shot('20_inter_close');
  await p.click('.adClose',{force:true}); await p.waitForTimeout(300);
  console.log('meta', await p.evaluate(()=>__dfc.Mon.meta));
  console.log(errs.length? errs.join('\n') : 'no errors');
  await b.close();
})();
