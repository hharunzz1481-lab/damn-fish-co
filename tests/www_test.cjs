require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
// loads www/ like the app would (native.js present, but not native platform) and checks legal pages + VIP card
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..','www'), OUT=require('path').resolve(__dirname,'out')+'/prem/';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  await p.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p.addInitScript(()=>{ localStorage.setItem('dfc_save_v1', JSON.stringify({v:1,branch:0,legacy:0,money:400,totalEarned:9000,bought:['spot2','spot3','trap1','counterTrap'],upg:{cashier:1},paid:{},tut:{picked:1,stocked:1,served:1,cashed:1,built:1},store:null,lastSeen:Date.now()-30e3,ema:6,lang:'tr',sound:false})); });
  await p.goto('http://g/'); await p.waitForTimeout(4500);
  console.log('native?', await p.evaluate(()=>!!window.DFCNative), 'hook', await p.evaluate(()=>!!window.__dfc));
  await p.click('#btnVip',{force:true}); await p.waitForTimeout(500); await p.screenshot({path:OUT+'w_vip.png'});
  await p.click('#promo [data-legal="privacy"]',{force:true}); await p.waitForTimeout(800); await p.screenshot({path:OUT+'w_privacy.png'});
  await p.click('.lgClose',{force:true}); await p.waitForTimeout(200);
  await p.evaluate(()=>document.querySelector('#promo .pcClose').click());
  await p.click('#btnSettings',{force:true}); await p.waitForTimeout(500); await p.screenshot({path:OUT+'w_settings.png'});
  console.log('ERRORS', errs);
  await b.close();
})();
