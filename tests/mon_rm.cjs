require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844}}); const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p.addInitScript(()=>{ localStorage.setItem('dfc_save_v1', JSON.stringify({v:1,branch:0,legacy:0,money:100,totalEarned:500,bought:['spot2'],upg:{},paid:{},tut:{picked:1,stocked:1,served:1,cashed:1,built:1},store:null,lastSeen:Date.now(),ema:2,lang:'tr',sound:false})); localStorage.setItem('dfc_meta_v1', JSON.stringify({play:700})); });
  await p.goto('http://g/'); await p.waitForTimeout(4000);
  await p.evaluate(()=>__dfc.naturalBreak()); await p.waitForTimeout(4500);
  await p.click('.adRemove',{force:true}); await p.waitForTimeout(500);
  console.log('modal:', await p.textContent('#modalTitle'), '| visible', await p.isVisible('#modal'));
  await p.click('#modalBtns button.primary',{force:true}); await p.waitForTimeout(500);
  console.log('noAds', await p.evaluate(()=>__dfc.Mon.meta.noAds));
  // reset progress keeps purchases
  await p.evaluate(()=>{ __dfc.grant('x2'); }); 
  await p.click('#btnSettings',{force:true}); await p.click('#btnReset',{force:true}); await p.click('#modalBtns button.primary',{force:true}); await p.waitForTimeout(500);
  console.log('after reset', await p.evaluate(()=>({money:__dfc.S.money, x2:__dfc.Mon.meta.x2, noAds:__dfc.Mon.meta.noAds, mult:__dfc.incomeMult()})));
  console.log('stored meta', await p.evaluate(()=>localStorage.getItem('dfc_meta_v1')));
  console.log(errs.join('\n')||'no errors'); await b.close();
})();
