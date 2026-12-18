require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..'), OUT=require('path').resolve(__dirname,'out')+'/prem/';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
const lang=process.argv[2]||'tr', W=+(process.argv[3]||390), H=+(process.argv[4]||844), tag=process.argv[5]||'p';
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:true});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n')[1])); p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  await p.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p.addInitScript((lang)=>{ localStorage.setItem('dfc_save_v1', JSON.stringify({v:1,branch:0,legacy:0,money:200,totalEarned:9000,bought:['spot2','spot3','trap1','counterTrap'],upg:{cashier:1},paid:{},tut:{picked:1,stocked:1,served:1,cashed:1,built:1},store:null,lastSeen:Date.now()-30e3,ema:6,lang,sound:false})); }, lang);
  await p.goto('http://g/'); await p.waitForTimeout(4500);
  const shot=async(n)=>{ await p.screenshot({path:OUT+tag+'_'+lang+'_'+n+'.png'}); };
  const ev=(f,a)=>p.evaluate(f,a);
  const closeModal=async()=>{ for(let i=0;i<3;i++){ if(await ev(()=>!document.getElementById('modal').classList.contains('hidden'))) { await p.click('#modalBtns button:last-child',{force:true}); await p.waitForTimeout(300);} } };
  await closeModal();
  await ev(()=>{ __dfc.Mon.meta.play=300; });
  await shot('01_hud');
  const st=async(l)=>console.log(l, JSON.stringify(await ev(()=>({money:Math.round(__dfc.S.money), promo:!document.getElementById('promo').classList.contains('hidden') && document.querySelector('#promo .pcard')?.className, meta:{vip:__dfc.Mon.meta.vipUntil>Date.now(),piggy:Math.round(__dfc.Mon.meta.piggy),perks:__dfc.Mon.meta.perks,pass:{xp:__dfc.Mon.meta.pass.xp,prem:__dfc.Mon.meta.pass.prem,free:__dfc.Mon.meta.pass.free.length,paid:__dfc.Mon.meta.pass.paid.length},sea:__dfc.Mon.meta.sea&&{bonus:__dfc.Mon.meta.sea.bonus,bait:__dfc.Mon.meta.sea.bait,own:__dfc.Mon.meta.sea.own}}}))));
  await st('start');
  const buy=async(sel)=>{ await p.click(sel,{force:true}); await p.waitForTimeout(400); await p.click('#modalBtns button.primary',{force:true}); await p.waitForTimeout(1600); };
  // each side button promo
  for (const k of ["Piggy","Pass","Vip","Deal"]) { await p.click("#btn"+k,{force:true}); await p.waitForTimeout(500); await shot("02_promo_"+k); await p.evaluate(()=>document.querySelector("#promo .pcClose").click()); await p.waitForTimeout(300); }
  // rescue: walk to unaffordable marker — call directly
  await ev(()=>__dfc.showRescue(1500,'Tezgah',false,{amount:300,onAd:()=>{}}));
  await p.waitForTimeout(500); await shot('03_rescue'); 
  await buy('#promo [data-pbuy="rescue"]'); await closeModal(); await st('after rescue');
  // VIP buy
  await p.click('#btnVip',{force:true}); await p.waitForTimeout(400); await buy('#promo [data-pbuy="vip"]'); await shot('04_vip_owned'); await st('after vip');
  await p.click('#promo [data-pact="vipgift"]',{force:true}); await p.waitForTimeout(1200); await st('after vipgift'); await p.click('#promo .pcClose',{force:true});
  // pass: add xp, buy pass, claim all
  await ev(()=>__dfc.Prem.addXp(700)); await p.click('#btnPass',{force:true}); await p.waitForTimeout(400); await shot('05_pass');
  await buy('#promo [data-pbuy="pass"]'); await p.waitForTimeout(300);
  await p.click('#promo [data-pact="claimall"]',{force:true}); await p.waitForTimeout(1500); await shot('06_pass_claimed'); await st('after pass'); await p.click('#promo .pcClose',{force:true});
  // piggy: fill + break
  await ev(()=>{ for(let i=0;i<400;i++) __dfc.Prem.onSale(200); }); await p.click('#btnPiggy',{force:true}); await p.waitForTimeout(400); await shot('07_piggy_full');
  await buy('#promo [data-pbuy="piggy"]'); await st('after piggy'); await closeModal(); await p.evaluate(()=>{const c=document.querySelector('#promo .pcClose'); if(c) c.click();});
  // deal
  await p.click('#btnDeal',{force:true}); await p.waitForTimeout(400); await buy('#promo [data-pbuy="deal"]'); await st('after deal'); await p.evaluate(()=>{const c=document.querySelector('#promo .pcClose'); if(c) c.click();});
  // shop tabs
  await closeModal();
  await p.click('#btnShop',{force:true}); await p.waitForTimeout(500); await shot('08_shop_offers');
  await p.evaluate(()=>{ const l=document.querySelector('.sheetBody, #panelBody, .panelBody'); if(l) l.scrollTop=600; }); await p.waitForTimeout(200); await shot('09_shop_offers_scroll');
  await p.evaluate(()=>{ const l=document.querySelector('.sheetBody, #panelBody, .panelBody'); if(l) l.scrollTop=5000; }); await p.waitForTimeout(200); await shot('10_shop_offers_end');
  // buy perks from shop
  for (const k of ['perk_helper','perk_turbo','perk_cat','perk_night']) { const sel=`[data-iap="${k}"]`; if(await p.$(sel)){ await buy(sel);} else console.log('no btn',k); }
  await st('after perks');
  await p.evaluate(()=>{const c=document.querySelector('#promo .pcClose'); if(c) c.click();});
  await p.click('[data-stab="cash"]',{force:true}); await p.waitForTimeout(300); await shot('11_shop_cash');
  await p.click('[data-stab="style"]',{force:true}); await p.waitForTimeout(300); await shot('12_shop_style');
  await ev(()=>{ document.querySelector('.sheetHead button, .closeBtn, #panelClose')?.click(); });
  await p.waitForTimeout(500); await ev(()=>{ __dfc.timeScale=3; }); await p.waitForTimeout(6000); await ev(()=>{ __dfc.timeScale=1; });
  await shot('13_world_helper_cat');
  console.log('cat', await ev(()=>!!__dfc.W.cat), 'gold carriers', await ev(()=>__dfc.W.carriers ? __dfc.W.carriers.filter(c=>c.gold).length : 'n/a'));
  // angry promo
  await ev(()=>{ __dfc.Mon.meta.perks.helper=false; __dfc.Mon.meta.perks.turbo=false; const n=performance.now()/1000; __dfc.angryAt.push(n,n,n,n); });
  await p.waitForTimeout(1500); await st('angry'); await shot('14_angry');
  console.log('ERRORS', errs.length, errs.slice(0,10));
  await b.close();
})();
