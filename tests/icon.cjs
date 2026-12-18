require('fs').mkdirSync(require('path').resolve(__dirname,'out','mon'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','sea'),{recursive:true});require('fs').mkdirSync(require('path').resolve(__dirname,'out','prem'),{recursive:true});
const { chromium } = require('playwright'); const fs=require('fs');
const OUT=require('path').resolve(__dirname,'..','resources')+'/';
const font=(f)=>'data:font/woff2;base64,'+fs.readFileSync(require('path').resolve(__dirname,'..','fonts')+'/'+f).toString('base64');
const fish = `
 <g transform="translate(512 560)">
  <ellipse cx="0" cy="250" rx="300" ry="40" fill="#000" opacity=".16"/>
  <path d="M250 0 L410 -120 Q430 0 410 120 Z" fill="#ff8a1f" stroke="#1d1d22" stroke-width="22" stroke-linejoin="round"/>
  <path d="M-80 -160 Q20 -300 130 -160 Z" fill="#ff8a1f" stroke="#1d1d22" stroke-width="20" stroke-linejoin="round"/>
  <ellipse cx="0" cy="0" rx="300" ry="205" fill="#ffb02e" stroke="#1d1d22" stroke-width="24"/>
  <path d="M-150 120 Q0 200 120 110" fill="none" stroke="#e8771a" stroke-width="18" stroke-linecap="round"/>
  <path d="M40 -150 Q80 0 40 150" fill="none" stroke="#e8771a" stroke-width="18" stroke-linecap="round"/>
  <circle cx="-150" cy="-40" r="62" fill="#fff" stroke="#1d1d22" stroke-width="18"/>
  <circle cx="-138" cy="-34" r="30" fill="#1d1d22"/><circle cx="-128" cy="-46" r="10" fill="#fff"/>
  <path d="M-270 40 Q-235 75 -200 50" fill="none" stroke="#1d1d22" stroke-width="16" stroke-linecap="round"/>
 </g>`;
const awning = (w)=>{ let s=''; const n=7, sw=w/n; for(let i=0;i<n;i++){ s+=`<path d="M${i*sw} 0 h${sw} v150 a${sw/2} ${sw/2.4} 0 0 1 ${-sw} 0z" fill="${i%2?'#fff':'#ef4a4a'}" stroke="#1d1d22" stroke-width="16"/>`; } return s; };
const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
 <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fe0e8"/><stop offset="1" stop-color="#1fa7c4"/></linearGradient></defs>
 <rect width="1024" height="1024" fill="url(#bg)"/>
 <path d="M0 860 Q128 820 256 860 T512 860 T768 860 T1024 860 V1024 H0Z" fill="#fff" opacity=".35"/>
 <g transform="translate(0 -12)">${awning(1024)}</g>
 ${fish}
 <g transform="translate(800 830)"><circle r="92" fill="#ffd84d" stroke="#1d1d22" stroke-width="18"/><text y="38" text-anchor="middle" font-family="T" font-size="118" fill="#1f7a37">$</text></g>
</svg>`;
const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
 <rect width="2732" height="2732" fill="#3cc8d2"/>
 <g transform="translate(1366 1250) scale(1.05) translate(-512 -560)">${fish}</g>
 <text x="1366" y="1720" text-anchor="middle" font-family="T" font-size="150" fill="#fff" stroke="#1d1d22" stroke-width="26" paint-order="stroke">DAMN FISH CO.</text>
 <text x="1366" y="1840" text-anchor="middle" font-family="F" font-weight="700" font-size="76" fill="#1d1d22" opacity=".75">IDLE FISH SHOP</text>
</svg>`;
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage();
  const css=`<style>@font-face{font-family:T;src:url(${font('titan-one-latin-400-normal.woff2')})}@font-face{font-family:F;font-weight:700;src:url(${font('fredoka-latin-700-normal.woff2')})}body{margin:0}</style>`;
  await p.setViewportSize({width:1024,height:1024}); await p.setContent(css+icon); await p.waitForTimeout(400); await p.screenshot({path:OUT+'icon-only.png', omitBackground:false});
  await p.setViewportSize({width:2732,height:2732}); await p.setContent(css+splash); await p.waitForTimeout(400); await p.screenshot({path:OUT+'splash.png'});
  await b.close();
})();
