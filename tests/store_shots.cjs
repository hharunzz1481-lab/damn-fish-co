const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const ROOT=require('path').resolve(__dirname,'..'), RAW=require('path').resolve(__dirname,'out')+'/raw/', OUT=ROOT+'/store/screenshots/';
fs.mkdirSync(RAW,{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
const CAP={ en:['Build your fish empire!','Catch, cook, sell, get rich','Sail the deep sea for legends','Hire staff, grow your shop','Earn even while you are away'],
            tr:['Balık imparatorluğunu kur!','Yakala, pişir, sat, zengin ol','Efsaneler için derin denize açıl','Çalışan tut, dükkanını büyüt','Sen yokken bile kazan'] };
const font=(f)=>'data:font/woff2;base64,'+fs.readFileSync(ROOT+'/fonts/'+f).toString('base64');
async function raw(b, lang){
  const ctx=await b.newContext({viewport:{width:440,height:956},deviceScaleFactor:3,hasTouch:true});
  const p=await ctx.newPage();
  await p.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p.addInitScript((lang)=>{ localStorage.setItem('dfc_save_v1', JSON.stringify({v:1,branch:0,legacy:0,money:900000,totalEarned:2e6,bought:[],upg:{cashier:1,carrier:2,sSpeed:2,sCap:2,pSpeed:3,pCap:3},paid:{},tut:{picked:1,stocked:1,served:1,cashed:1,built:1},store:null,lastSeen:Date.now()-30e3,ema:40,lang,sound:false})); localStorage.setItem('dfc_meta_v1', JSON.stringify({play:200,promoAt:200,starterSeen:true,noAds:true})); }, lang);
  await p.goto('http://g/'); await p.waitForTimeout(4500);
  const ev=(f,a)=>p.evaluate(f,a);
  await ev(()=>{ document.querySelector('#modalBtns button:last-child')?.click(); }); await p.waitForTimeout(500);
  // buy every marker by standing on it
  for (let k=0;k<40;k++){
    const mk=await ev(()=>{ const m=__dfc.W.markers.find(m=>m.u.kind!=='branch'); return m?{x:m.x,z:m.z}:null; }); if(!mk) { await p.waitForTimeout(1500); const again=await ev(()=>__dfc.W.markers.some(m=>m.u.kind!=='branch')); if(!again) break; continue; }
    await ev((m)=>{ __dfc.S.money=Math.max(__dfc.S.money,900000); __dfc.player.pos.x=m.x; __dfc.player.pos.z=m.z; }, mk); await p.waitForTimeout(1400);
  }
  await ev(()=>{ __dfc.player.pos.x=-2; __dfc.player.pos.z=-1; __dfc.S.money=184250; __dfc.timeScale=4; }); await p.waitForTimeout(30000); await ev(()=>{ __dfc.timeScale=1; }); await p.waitForTimeout(800);
  await ev(()=>{ document.querySelector('#modalBtns button:last-child')?.click(); document.querySelector('#promo .pcClose')?.click(); });
  await p.screenshot({path:RAW+lang+'_1.png'});
  await ev(()=>{ __dfc.timeScale=3; }); await p.waitForTimeout(5000); await ev(()=>{ __dfc.timeScale=1; }); await p.waitForTimeout(500);
  await ev(()=>{ document.querySelector('#modalBtns button:last-child')?.click(); document.querySelector('#promo .pcClose')?.click(); });
  await p.screenshot({path:RAW+lang+'_2.png'});
  const saved = await ev(()=>{ __dfc.save(); const s=JSON.parse(localStorage.getItem('dfc_save_v1')); s.lastSeen=Date.now()-4*3600e3; s.ema=Math.max(s.ema,60); return JSON.stringify(s); });
  // 4: upgrades panel
  await p.click('#btnUpgrades',{force:true}); await p.waitForTimeout(700); await p.screenshot({path:RAW+lang+'_4.png'});
  await ev(()=>{ document.querySelector('#panelClose, .sheetHead button')?.click(); }); await p.waitForTimeout(400);
  // 3: deep sea voyage
  await ev(()=>{ __dfc.Mon.meta.sea.own=true; __dfc.Mon.meta.sea.fuel=3; }); await ev(()=>__dfc.Sea.startVoyage()); await p.waitForTimeout(9000);
  await p.screenshot({path:RAW+lang+'_3.png'});
  await ev(()=>{ __dfc.Sea.isActive() && __dfc.Sea.endVoyage && __dfc.Sea.endVoyage(); });
  await ctx.close();
  // 5: welcome back (fresh page, same shop, 4 hours away)
  const c2=await b.newContext({viewport:{width:440,height:956},deviceScaleFactor:3,hasTouch:true}); const p2=await c2.newPage();
  await p2.route('http://g/**',r=>{let f=new URL(r.request().url()).pathname;if(f==='/')f='/index.html';const fp=path.join(ROOT,f);if(!fs.existsSync(fp))return r.fulfill({status:404});r.fulfill({body:fs.readFileSync(fp),contentType:T[path.extname(fp)]||'application/octet-stream'});});
  await p2.addInitScript((st)=>{ localStorage.setItem('dfc_save_v1', st); }, saved);
  await p2.goto('http://g/'); await p2.waitForTimeout(4500);
  await p2.screenshot({path:RAW+lang+'_5.png'}); await c2.close();
}
async function frame(b, lang){
  const p=await b.newPage({viewport:{width:1320,height:2868}});
  for (let i=1;i<=5;i++){
    const img='data:image/png;base64,'+fs.readFileSync(RAW+lang+'_'+i+'.png').toString('base64');
    await p.setContent(`<style>@font-face{font-family:T;src:url(${font('titan-one-latin-400-normal.woff2')})}@font-face{font-family:T;src:url(${font('titan-one-latin-ext-400-normal.woff2')});unicode-range:U+0100-02BA}
      body{margin:0;width:1320px;height:2868px;background:linear-gradient(#ffe36b,#ffb347 40%,#3cc8d2 40.1%,#1fa7c4);display:flex;flex-direction:column;align-items:center;overflow:hidden}
      h1{font-family:T;font-weight:400;font-size:112px;line-height:1.08;text-align:center;color:#fff;-webkit-text-stroke:20px #1d1d22;paint-order:stroke fill;margin:150px 70px 80px;letter-spacing:1px}
      img{width:1090px;border-radius:80px;border:16px solid #1d1d22;box-shadow:0 30px 0 rgba(0,0,0,.25)}</style>
      <h1>${CAP[lang][i-1]}</h1><img src="${img}">`);
    await p.waitForTimeout(300);
    await p.screenshot({path:OUT+`${lang}-${i}.png`});
  }
  await p.close();
}
(async()=>{ const b=await chromium.launch(); for (const l of ['tr','en']) { await raw(b,l); await frame(b,l); } await b.close(); console.log('done'); })();
