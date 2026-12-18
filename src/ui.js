// DOM HUD: money, panels, modals, world-anchored tags, boosts and the ad placeholder.
import { t, getLang } from './i18n.js';

const S = 'stroke="#1d1d22" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
export const ICONS = {
  piggy: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="36" rx="22" ry="17" fill="#ff9fb8" ${S}/><path d="M20 24l-4-10 10 6z" fill="#ff86a6" ${S}/><ellipse cx="53" cy="36" rx="6" ry="7" fill="#ff86a6" ${S}/><circle cx="52" cy="34" r="1.6" fill="#1d1d22"/><circle cx="55" cy="38" r="1.6" fill="#1d1d22"/><circle cx="42" cy="29" r="2.6" fill="#1d1d22"/><rect x="24" y="18" width="14" height="4" rx="2" fill="#1d1d22"/><path d="M18 50v6M28 52v6M38 52v6M46 50v6" ${S}/><circle cx="31" cy="10" r="7" fill="#ffd23a" ${S}/></svg>`,
  cart: `<svg viewBox="0 0 64 64"><path d="M4 10h9l7 30h30l6-22H16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 20h34l-5 16H23z" fill="#ffd23a"/><circle cx="24" cy="52" r="5" fill="#fff"/><circle cx="46" cy="52" r="5" fill="#fff"/></svg>`,
  ticket: `<svg viewBox="0 0 64 64"><path d="M6 18h52v9a5 5 0 0 0 0 10v9H6v-9a5 5 0 0 0 0-10z" fill="#36c4d8" ${S}/><path d="M40 18v28" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/><path d="M14 38l6-12 6 12zM19 31h2" fill="#ffd23a" ${S}/><circle cx="49" cy="32" r="5" fill="#ffd23a" ${S}/></svg>`,
  vip: `<svg viewBox="0 0 64 64"><path d="M8 46 6 16l14 12 12-18 12 18 14-12-2 30z" fill="#ffd23a" ${S}/><rect x="6" y="44" width="52" height="12" rx="3" fill="#1d1d22"/><text x="32" y="54" font-size="11" font-weight="700" text-anchor="middle" fill="#ffd23a" font-family="Titan One, sans-serif">VIP</text></svg>`,
  deal: `<svg viewBox="0 0 64 64"><path d="M30 6h24v24L28 56 4 32z" fill="#ff4f6d" ${S}/><circle cx="45" cy="15" r="4" fill="#fff" ${S}/><text x="27" y="38" font-size="18" font-weight="700" text-anchor="middle" fill="#fff" font-family="Titan One, sans-serif" transform="rotate(-45 27 33)">%</text></svg>`,
  bolt: `<svg viewBox="0 0 64 64"><path d="M36 4 12 36h16l-6 24 26-34H32z" fill="#ffd23a" ${S}/></svg>`,
  moon: `<svg viewBox="0 0 64 64"><path d="M40 6a26 26 0 1 0 18 40A22 22 0 0 1 40 6z" fill="#7b8fd6" ${S}/><circle cx="46" cy="16" r="2.5" fill="#ffd23a"/><circle cx="54" cy="28" r="2" fill="#ffd23a"/></svg>`,
  cat: `<svg viewBox="0 0 64 64"><path d="M12 30 10 8l14 10h16l14-10-2 22c4 4 6 9 6 14 0 10-10 14-26 14S6 54 6 44c0-5 2-10 6-14z" fill="#f2a03d" ${S}/><ellipse cx="32" cy="44" rx="10" ry="7" fill="#fff"/><circle cx="24" cy="34" r="3" fill="#1d1d22"/><circle cx="40" cy="34" r="3" fill="#1d1d22"/><path d="M30 40h4l-2 3z" fill="#ff7a8a"/><path d="M14 40h8M42 40h8" stroke="#1d1d22" stroke-width="2"/></svg>`,
  fuel: `<svg viewBox="0 0 64 64"><path d="M14 16h26l10 10v30H14z" fill="#e5533d" ${S}/><path d="M40 16v10h10" fill="none" ${S}/><rect x="20" y="8" width="12" height="8" rx="2" fill="#ffd23a" ${S}/><path d="M22 34l16 12M38 34 22 46" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  bait: `<svg viewBox="0 0 64 64"><path d="M32 4v26c0 10 12 10 12 0" fill="none" stroke="#9aa3ad" stroke-width="5" stroke-linecap="round"/><path d="M44 30l5-4" stroke="#9aa3ad" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="8" r="5" fill="#ffd23a" ${S}/><path d="M14 48c4-8 10-8 14 0s10 8 14 0 8-6 10-2" fill="none" stroke="#ff7aa2" stroke-width="7" stroke-linecap="round"/><path d="M16 22l3-6 3 6-3 3zM48 14l2-4 2 4-2 2z" fill="#ffd23a"/></svg>`,
  diamond: `<svg viewBox="0 0 64 64"><path d="M14 10h36l10 14-28 32L4 24z" fill="#7fe0ff" ${S}/><path d="M4 24h56M24 10l-6 14 14 32 14-32-6-14" fill="none" stroke="#1d1d22" stroke-width="3"/></svg>`,
  cash: `<svg viewBox="0 0 64 64"><rect x="6" y="16" width="52" height="32" rx="5" fill="#52b85e" ${S}/><rect x="12" y="22" width="40" height="20" rx="3" fill="#7fd68a"/><circle cx="32" cy="32" r="7" fill="#e6f5c8" ${S}/><text x="32" y="36.5" font-size="11" font-weight="700" text-anchor="middle" fill="#1f7a37" font-family="sans-serif">$</text></svg>`,
  gear: `<svg viewBox="0 0 64 64"><path fill="#fff" d="M28 6h8l2 7 6 3 7-3 5 6-4 6 1 7 7 3v8l-7 2-3 6 3 7-6 5-6-4-7 1-3 7h-8l-2-7-6-3-7 3-5-6 4-6-1-7-7-3v-8l7-2 3-6-3-7 6-5 6 4 7-1z"/><circle cx="32" cy="32" r="9" fill="#8b6cf0"/></svg>`,
  upgrade: `<svg viewBox="0 0 64 64"><circle cx="24" cy="18" r="8" fill="#fff"/><path d="M10 50c0-10 6-17 14-17s14 7 14 17z" fill="#fff"/><path d="M46 46V24m-9 9 9-10 9 10" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  fish: `<svg viewBox="0 0 64 64"><path d="M8 32c8-12 22-16 34-10l12-8-3 18 3 18-12-8C30 48 16 44 8 32z" fill="#5f9ec8" ${S}/><path d="M14 34c8 6 18 8 28 4" stroke="#d9eef7" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="20" cy="29" r="3" fill="#1d1d22"/></svg>`,
  shrimp: `<svg viewBox="0 0 64 64"><path d="M48 14C30 8 12 20 14 38c1 10 10 16 20 14l-4-8c-6 0-9-4-8-9 1-10 14-15 24-12z" fill="#ff8a65" ${S}/><path d="M34 52l6 6 4-10z" fill="#ff6a4a" ${S}/><circle cx="44" cy="19" r="2.5" fill="#1d1d22"/><path d="M50 15c4-4 8-6 10-6M50 18c5-1 9 0 11 2" stroke="#ff6a4a" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`,
  sandwich: `<svg viewBox="0 0 64 64"><path d="M6 36c0-6 10-8 26-8s26 2 26 8z" fill="#f0bd70" ${S}/><rect x="8" y="35" width="48" height="5" fill="#79c95c" ${S}/><rect x="10" y="39" width="44" height="5" fill="#b8794a" ${S}/><path d="M8 44h48c0 6-10 8-24 8S8 50 8 44z" fill="#e7b062" ${S}/></svg>`,
  squid: `<svg viewBox="0 0 64 64"><path d="M32 4c10 8 12 20 10 30H22C20 24 22 12 32 4z" fill="#f4a6c4" ${S}/><path d="M24 34c-2 8-6 14-10 20M30 34c0 8-2 16-4 22M36 34c2 8 4 14 6 22M40 34c3 6 7 12 11 18" stroke="#e88db0" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="27" cy="26" r="3" fill="#1d1d22"/><circle cx="37" cy="26" r="3" fill="#1d1d22"/></svg>`,
  crab: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="38" rx="18" ry="12" fill="#e5533d" ${S}/><path d="M14 30c-6-4-8-12-4-16 2 4 6 6 10 6M50 30c6-4 8-12 4-16-2 4-6 6-10 6" fill="#f06a50" ${S}/><path d="M16 44l-8 6M18 48l-6 8M48 44l8 6M46 48l6 8" ${S} fill="none"/><circle cx="26" cy="30" r="3" fill="#1d1d22"/><circle cx="38" cy="30" r="3" fill="#1d1d22"/></svg>`,
  calamari: `<svg viewBox="0 0 64 64"><path d="M10 34h44l-6 20H16z" fill="#fff" ${S}/><path d="M12 40h40" stroke="#e0663f" stroke-width="4"/><circle cx="22" cy="26" r="8" fill="none" stroke="#e8b056" stroke-width="6"/><circle cx="38" cy="24" r="8" fill="none" stroke="#f2c467" stroke-width="6"/><circle cx="31" cy="31" r="7" fill="none" stroke="#e8b056" stroke-width="5"/></svg>`,
  shoe: `<svg viewBox="0 0 64 64"><path d="M8 44c0-8 2-18 6-24h14c2 8 8 12 18 14 8 2 12 6 12 10v4H8z" fill="#2f9bff" ${S}/><rect x="8" y="44" width="50" height="8" rx="3" fill="#fff" ${S}/><path d="M22 28l6 2M24 34l6 2" ${S}/></svg>`,
  bag: `<svg viewBox="0 0 64 64"><path d="M14 22h36l4 34H10z" fill="#ffb347" ${S}/><path d="M22 26v-6c0-6 4-10 10-10s10 4 10 10v6" fill="none" ${S}/><path d="M26 40h12M32 34v12" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>`,
  cashier: `<svg viewBox="0 0 64 64"><circle cx="32" cy="16" r="9" fill="#f2c14e" ${S}/><path d="M16 42c0-10 7-16 16-16s16 6 16 16z" fill="#f2c14e" ${S}/><rect x="10" y="40" width="44" height="16" rx="3" fill="#45d0cc" ${S}/><rect x="18" y="45" width="14" height="5" fill="#1d1d22"/></svg>`,
  carrier: `<svg viewBox="0 0 64 64"><circle cx="24" cy="16" r="9" fill="#8bd04f" ${S}/><path d="M10 54c0-14 6-24 14-24s14 10 14 24z" fill="#8bd04f" ${S}/><rect x="32" y="26" width="24" height="20" rx="2" fill="#c9a06b" ${S}/><path d="M32 34h24" ${S}/></svg>`,
  rod: `<svg viewBox="0 0 64 64"><path d="M10 56 50 8" stroke="#6b4a2b" stroke-width="5" stroke-linecap="round"/><path d="M50 8c4 12 4 26 2 36" stroke="#999" stroke-width="2" fill="none"/><circle cx="52" cy="48" r="6" fill="#ff4a3a" ${S}/><circle cx="18" cy="46" r="6" fill="#d9d9d9" ${S}/></svg>`,
  star: `<svg viewBox="0 0 64 64"><path d="M32 6l7.6 16.4 17.9 2-13.3 12.2 3.6 17.6L32 45.4l-15.8 8.8 3.6-17.6L6.5 24.4l17.9-2z" fill="#ffc93c" ${S}/></svg>`,
  fire: `<svg viewBox="0 0 64 64"><path d="M32 6c4 10 16 16 16 30 0 10-7 20-16 20s-16-10-16-20c0-8 4-12 6-16 2 6 4 8 6 8 0-10 0-16 4-22z" fill="#ff7a2a" ${S}/><path d="M32 30c4 6 8 8 8 14 0 5-4 8-8 8s-8-3-8-8c0-6 6-8 8-14z" fill="#ffd25a"/></svg>`,
  billboard: `<svg viewBox="0 0 64 64"><rect x="6" y="10" width="52" height="28" rx="3" fill="#2fb3a6" ${S}/><path d="M16 38v18M48 38v18" ${S}/><path d="M16 24c6-6 14-6 18 0-4 6-12 6-18 0zM34 24l6-4v8z" fill="#fff"/></svg>`,
  store: `<svg viewBox="0 0 64 64"><rect x="10" y="28" width="44" height="28" fill="#f7f0e4" ${S}/><path d="M6 28 12 12h40l6 16z" fill="#e9553f" ${S}/><path d="M18 12l-4 16M30 12l-2 16M38 12l2 16M48 12l4 16" stroke="#fff" stroke-width="3"/><rect x="26" y="38" width="12" height="18" fill="#2fb3a6" ${S}/></svg>`,
  pointer: `<svg viewBox="0 0 64 64"><path d="M58 32 14 8l10 24-10 24z" fill="#ffd23a" stroke="#1d1d22" stroke-width="4" stroke-linejoin="round"/></svg>`,
  ad: `<svg viewBox="0 0 64 64"><rect x="6" y="12" width="52" height="40" rx="8" fill="#1d1d22"/><path d="M26 22l16 10-16 10z" fill="#ffc93c"/></svg>`,
  smile: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#ffd23a" ${S}/><circle cx="24" cy="27" r="3" fill="#1d1d22"/><circle cx="40" cy="27" r="3" fill="#1d1d22"/><path d="M22 38c5 6 15 6 20 0" ${S} fill="none"/></svg>`,
  angry: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#ff7a5a" ${S}/><path d="M20 24l8 4M44 24l-8 4" ${S}/><circle cx="25" cy="31" r="3" fill="#1d1d22"/><circle cx="39" cy="31" r="3" fill="#1d1d22"/><path d="M23 44c5-5 13-5 18 0" ${S} fill="none"/></svg>`,
  bucket: `<svg viewBox="0 0 64 64"><path d="M12 22h40l-5 32H17z" fill="#3d86c6" ${S}/><path d="M12 22c4-6 36-6 40 0" fill="#77b5e8" ${S}/><path d="M16 22c2-14 30-14 32 0" fill="none" ${S}/><path d="M24 34c4-4 10-4 14 0-4 4-10 4-14 0zM38 34l5-3v6z" fill="#fff"/></svg>`,
  radio: `<svg viewBox="0 0 64 64"><rect x="8" y="22" width="48" height="32" rx="7" fill="#ff8a3d" ${S}/><circle cx="24" cy="38" r="9" fill="#fff" ${S}/><circle cx="24" cy="38" r="3" fill="#1d1d22"/><rect x="38" y="30" width="12" height="5" rx="2" fill="#fff"/><rect x="38" y="40" width="12" height="5" rx="2" fill="#fff"/><path d="M18 22 40 8" ${S}/><path d="M46 12c3 2 4 5 3 8M50 8c5 3 7 8 5 13" stroke="#36c45c" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  tip: `<svg viewBox="0 0 64 64"><path d="M16 16h32v6c4 2 6 6 6 12v14c0 6-4 10-10 10H20c-6 0-10-4-10-10V34c0-6 2-10 6-12z" fill="#bfe9f5" ${S}/><rect x="14" y="10" width="36" height="8" rx="3" fill="#c9a06b" ${S}/><circle cx="26" cy="44" r="7" fill="#ffc93c" ${S}/><circle cx="39" cy="38" r="7" fill="#ffc93c" ${S}/><path d="M24 28h16" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
  clock: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#fff" ${S}/><path d="M32 18v14l9 6" ${S} fill="none"/></svg>`,
  gift: `<svg viewBox="0 0 64 64"><rect x="10" y="28" width="44" height="28" rx="4" fill="#ff5a7a" ${S}/><rect x="6" y="19" width="52" height="12" rx="3" fill="#ff86a0" ${S}/><rect x="28" y="19" width="8" height="37" fill="#ffd23a" ${S}/><path d="M32 19c-5-11-19-12-17-3 1 5 11 4 17 3zM32 19c5-11 19-12 17-3-1 5-11 4-17 3z" fill="#ffd23a" ${S}/></svg>`,
  noads: `<svg viewBox="0 0 64 64"><rect x="6" y="12" width="52" height="40" rx="8" fill="#1d1d22"/><path d="M26 22l16 10-16 10z" fill="#ffc93c"/><circle cx="32" cy="32" r="25" fill="none" stroke="#ef5a4a" stroke-width="6"/><path d="M14 14l36 36" stroke="#ef5a4a" stroke-width="6" stroke-linecap="round"/></svg>`,
  x2: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#ffc93c" ${S}/><circle cx="32" cy="32" r="19" fill="#ffd96b"/><text x="32" y="41" font-size="24" font-weight="700" text-anchor="middle" fill="#1d1d22" font-family="Titan One, sans-serif">2×</text></svg>`,
  chest: `<svg viewBox="0 0 64 64"><path d="M8 30c0-12 10-18 24-18s24 6 24 18z" fill="#c9843f" ${S}/><rect x="8" y="30" width="48" height="24" rx="3" fill="#a96a2e" ${S}/><circle cx="20" cy="27" r="6" fill="#ffd23a" ${S}/><circle cx="32" cy="24" r="6" fill="#ffd23a" ${S}/><circle cx="44" cy="27" r="6" fill="#ffd23a" ${S}/><rect x="27" y="34" width="10" height="10" rx="2" fill="#ffd23a" ${S}/><path d="M8 40h48" ${S}/></svg>`,
  warp: `<svg viewBox="0 0 64 64"><path d="M16 6h32M16 58h32" ${S}/><path d="M18 6c0 14 12 18 12 26S18 44 18 58h28c0-14-12-18-12-26s12-12 12-26z" fill="#bfe9f5" ${S}/><path d="M22 54c2-8 8-10 10-14 2 4 8 6 10 14z" fill="#ffc93c"/><path d="M24 12h16c-2 6-6 8-8 10-2-2-6-4-8-10z" fill="#ffc93c"/><path d="M50 18l6-4M52 28h7M50 38l6 4" stroke="#ffc93c" stroke-width="3" stroke-linecap="round"/></svg>`,
  crown: `<svg viewBox="0 0 64 64"><path d="M8 48 6 18l14 12 12-20 12 20 14-12-2 30z" fill="#ffd23a" ${S}/><rect x="8" y="46" width="48" height="8" rx="2" fill="#ffb020" ${S}/><circle cx="32" cy="34" r="5" fill="#e5333d" ${S}/></svg>`,
  palette: `<svg viewBox="0 0 64 64"><path d="M32 6C16 6 6 18 6 32s10 26 24 26c6 0 6-6 3-9-3-4 0-8 5-8h8c8 0 12-6 12-12C58 16 46 6 32 6z" fill="#fff" ${S}/><circle cx="20" cy="26" r="5" fill="#ef5a4a"/><circle cx="32" cy="18" r="5" fill="#ffc93c"/><circle cx="44" cy="24" r="5" fill="#36c45c"/><circle cx="18" cy="40" r="5" fill="#2f9bff"/></svg>`,
  check: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#36c45c" ${S}/><path d="M20 33l8 8 16-17" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  helper: `<svg viewBox="0 0 64 64"><circle cx="24" cy="18" r="9" fill="#b57bff" ${S}/><path d="M10 54c0-14 6-24 14-24s14 10 14 24z" fill="#b57bff" ${S}/><circle cx="46" cy="40" r="13" fill="#fff" ${S}/><path d="M46 32v8l6 4" ${S} fill="none"/></svg>`,
};
ICONS.heart = `<svg viewBox="0 0 64 64"><path d="M32 56C14 44 6 34 6 22 6 13 13 7 21 7c5 0 9 3 11 7 2-4 6-7 11-7 8 0 15 6 15 15 0 12-8 22-26 34z" fill="#ef5a4a" ${S}/><path d="M16 20c0-4 3-6 6-6" stroke="#ffb0a8" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
ICONS.anchor = `<svg viewBox="0 0 64 64"><circle cx="32" cy="11" r="6" fill="none" stroke="#1d1d22" stroke-width="5"/><path d="M32 17v38M21 27h22M9 38c2 12 12 18 23 18s21-6 23-18" fill="none" stroke="#1d1d22" stroke-width="5" stroke-linecap="round"/><path d="M4 41l8-7 3 10zM60 41l-8-7-3 10z" fill="#1d1d22"/></svg>`;
ICONS.upgrade2 = `<svg viewBox="0 0 64 64"><rect x="6" y="38" width="12" height="18" rx="2" fill="#36c45c" ${S}/><rect x="26" y="28" width="12" height="28" rx="2" fill="#36c45c" ${S}/><rect x="46" y="16" width="12" height="40" rx="2" fill="#36c45c" ${S}/><path d="M8 26 26 12l8 6 16-12" stroke="#ffc93c" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
ICONS.boat = `<svg viewBox="0 0 64 64"><path d="M32 6v28" stroke="#8a5c34" stroke-width="4" stroke-linecap="round"/><path d="M34 7h16l-4 5 4 5H34z" fill="#ef5a4a" ${S}/><rect x="14" y="21" width="18" height="13" rx="2" fill="#fff" ${S}/><path d="M12 21h22" stroke="#1d1d22" stroke-width="7" stroke-linecap="round"/><path d="M12 21h22" stroke="#ef5a4a" stroke-width="3.5" stroke-linecap="round"/><path d="M3 34h58l-8 14H11z" fill="#ffc93c" ${S}/><path d="M6 40h52" stroke="#ef5a4a" stroke-width="3"/><path d="M3 55c6-4 10-4 15 0s10 4 15 0 10-4 15 0 9 4 13 1" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
export const icon = (name) => `<span class="ico">${ICONS[name] || ''}</span>`;

const $ = (id) => document.getElementById(id);
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = ICONS[el.dataset.icon] || ''; });
}

export function fmt(n) {
  n = Math.floor(n);
  if (n < 1000) return String(n);
  const u = ['K', 'M', 'B', 'T']; let i = -1;
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  return (n < 100 ? n.toFixed(1).replace(/\.0$/, '') : String(Math.floor(n))) + u[i];
}

// countdown "2:05" and long durations "3 h 12 min"
export const clock = (sec) => { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
export function dur(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  if (h >= 48) return t('dur_d', { d: Math.floor(h / 24) });
  if (h > 0) return m ? t('dur_h', { h, m }) : h === 1 ? t('dur_1h') : t('dur_hh', { h });
  if (m > 0) return t('dur_m', { m });
  return t('dur_s', { s: sec });
}

// little portraits for the outfit cards
const OUTFIT_HEX = { default: '#2f9bff', beach: '#ff8a3d', captain: '#2b3a67', pirate: '#d23b3b', shark: '#7f9fc4', gold: '#ffc93c', diver: '#24345a' };
export function outfitSvg(id) {
  const c = OUTFIT_HEX[id] || OUTFIT_HEX.default;
  const back = id === 'gold' ? `<path d="M18 40h28l4 20H14z" fill="#d8262f" ${S}/>` : id === 'shark' ? `<path d="M44 50l14-6-4 14z" fill="#6f8fb4" ${S}/>` : '';
  let body = `<ellipse cx="32" cy="51" rx="14" ry="11" fill="${c}" ${S}/>`;
  if (id === 'shark') body += `<ellipse cx="32" cy="53" rx="8" ry="7" fill="#fff"/>`;
  if (id === 'pirate') body += `<path d="M19 48h26M19 54h26" stroke="#fff" stroke-width="3"/>`;
  if (id === 'captain') body += `<circle cx="32" cy="48" r="2" fill="#ffc93c"/><circle cx="32" cy="55" r="2" fill="#ffc93c"/>`;
  if (id === 'beach') body += `<circle cx="26" cy="48" r="2.5" fill="#fff"/><circle cx="37" cy="52" r="2.5" fill="#fff07a"/><circle cx="30" cy="56" r="2.5" fill="#7fe0ff"/>`;
  let head = `<circle cx="32" cy="29" r="14" fill="${c}" ${S}/>`;
  let eyes = `<circle cx="27" cy="29" r="2.4" fill="#1d1d22"/><circle cx="37" cy="29" r="2.4" fill="#1d1d22"/>`;
  let top = '';
  if (id === 'beach') { top = `<ellipse cx="32" cy="17" rx="21" ry="4.5" fill="#f2d16b" ${S}/><rect x="22" y="6" width="20" height="11" rx="4" fill="#f2d16b" ${S}/><rect x="22" y="12" width="20" height="3" fill="#e9553f"/>`; eyes = `<rect x="22" y="26" width="9" height="6" rx="2" fill="#1d1d22"/><rect x="33" y="26" width="9" height="6" rx="2" fill="#1d1d22"/><path d="M31 28h2" stroke="#1d1d22" stroke-width="2"/>`; }
  if (id === 'captain') top = `<rect x="18" y="9" width="28" height="9" rx="4" fill="#fff" ${S}/><path d="M20 18h24l-4 4H24z" fill="#1d1d22"/><rect x="29" y="11" width="6" height="5" fill="#ffc93c"/>`;
  if (id === 'pirate') { top = `<path d="M10 18 32 4l22 14c-8-3-36-3-44 0z" fill="#1d1d22" ${S}/><circle cx="32" cy="12" r="3" fill="#fff"/>`; eyes = `<circle cx="27" cy="29" r="2.4" fill="#1d1d22"/><circle cx="37" cy="29" r="4.2" fill="#1d1d22"/><path d="M20 22l26 10" stroke="#1d1d22" stroke-width="2"/>`; }
  if (id === 'shark') { top = `<path d="M29 16 37 2l4 15z" fill="#6f8fb4" ${S}/>`; eyes += `<path d="M25 36l2 3 2-3 2 3 2-3 2 3 2-3 2 3" stroke="#fff" stroke-width="2" fill="none"/>`; }
  if (id === 'diver') { body += `<rect x="27" y="46" width="10" height="6" rx="2" fill="#ffc93c"/>`; eyes = `<rect x="19" y="23" width="26" height="12" rx="5" fill="#ffc93c" ${S}/><rect x="22" y="25" width="20" height="8" rx="3" fill="#7fe0ff"/>`; top = `<rect x="44" y="8" width="5" height="22" rx="2" fill="#ffc93c" ${S}/><circle cx="46.5" cy="8" r="4" fill="#ff5a3d" ${S}/>`; }
  if (id === 'gold') top = `<path d="M20 18 21 6l6 6 5-9 5 9 6-6 1 12z" fill="#ffd700" ${S}/><circle cx="32" cy="14" r="2.5" fill="#e5333d"/>`;
  return `<svg viewBox="0 0 64 64">${back}${body}${head}${eyes}${top}</svg>`;
}
export function themeSvg(sw) {
  const h = (n) => '#' + n.toString(16).padStart(6, '0');
  let stripes = '';
  for (let i = 0; i < 6; i++) stripes += `<rect x="${6 + i * 8.66}" y="10" width="8.66" height="16" fill="${h(i % 2 ? sw[1] : sw[0])}"/>`;
  return `<svg viewBox="0 0 64 64">${stripes}<rect x="6" y="10" width="52" height="16" fill="none" ${S}/><rect x="10" y="26" width="44" height="28" fill="#f7f0e4" ${S}/><rect x="16" y="34" width="32" height="12" rx="2" fill="${h(sw[2])}" ${S}/></svg>`;
}

// ─── basic HUD ──────────────────────────────────────────────
let shownMoney = -1;
export function setMoney(v) {
  const s = fmt(v);
  if (s !== shownMoney) { $('moneyVal').textContent = s; shownMoney = s; }
}
export function bumpMoney() { const m = $('money'); m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); }
let hintText = null;
export function setHint(text) {
  if (text === hintText) return; hintText = text;
  const h = $('hint');
  if (!text) h.classList.add('hidden'); else { h.textContent = text; h.classList.remove('hidden'); }
}
export function setBranchName(s) { $('branchName').textContent = s; }
export function setShopBadge(on) { $('btnShop').querySelector('.badge').classList.toggle('hidden', !on); }
export function setBadge(on, pulse) {
  $('btnUpgrades').querySelector('.badge').classList.toggle('hidden', !on);
  $('btnUpgrades').classList.toggle('pulse', !!pulse);
}
let toastTimer = 0;
export function toast(text) {
  const el = $('toast'); el.textContent = text; el.classList.remove('hidden');
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), 2300);
}
export function fadeTransition(midway) {
  const f = $('fade'); f.classList.remove('hidden'); f.style.animation = 'none'; void f.offsetWidth; f.style.animation = '';
  setTimeout(midway, 600); setTimeout(() => f.classList.add('hidden'), 1450);
}
export function hideLoading() { const l = $('loading'); l.classList.add('out'); setTimeout(() => l.remove(), 600); }

// ─── world-anchored tags ────────────────────────────────────
export function makeTag(cls, html) {
  const el = document.createElement('div'); el.className = 'tag ' + cls; el.innerHTML = html;
  $('tags').appendChild(el); return el;
}
export function placeTag(el, x, y, visible = true, scale = 1) {
  if (!visible) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
  if (el.style.display === 'none') el.style.display = '';
  el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${scale})`;
}
export function edgeArrow(show, x, y, angle) {
  const el = $('edgeArrow');
  if (!show) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  el.style.transform = `translate(${x}px,${y}px) rotate(${angle}rad)`;
}

// ─── boosts ─────────────────────────────────────────────────
export function renderBoosts(active) {
  const box = $('boosts');
  const html = active.map((b) => `<div class="boostChip ${b.cls || ''}">${icon(b.icon)}${b.left >= 60 ? clock(b.left) : Math.ceil(b.left) + 's'}</div>`).join('');
  if (box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html; }
}
let offerEnd = 0, offerLife = 1;
export function showOffer(o, onAccept) {
  const el = $('offer');
  el.innerHTML = `${icon(o.icon)}<div class="lbl">${o.label}</div><div class="adBadge">${icon('ad')}${t('ad')}</div><div class="timer"><i></i></div>`;
  el.classList.remove('hidden');
  el.onclick = () => { hideOffer(); onAccept(); };
  offerEnd = performance.now() + o.life * 1000; offerLife = o.life * 1000;
}
export function tickOffer() {
  const el = $('offer'); if (el.classList.contains('hidden')) return false;
  const left = offerEnd - performance.now();
  if (left <= 0) { hideOffer(); return false; }
  const bar = el.querySelector('.timer i'); if (bar) bar.style.width = (left / offerLife * 100).toFixed(1) + '%';
  return true;
}
export function hideOffer() { $('offer').classList.add('hidden'); }

// ─── ad & purchase screens for the browser build ───────────
// The store build never shows these: monetize.js hands ads and purchases to
// the native SDKs instead (see README, "Ads and in-app purchases").
export function fakeAd({ rewarded, reward = '', removeAds = false }) {
  return new Promise((resolve) => {
    const o = $('adOverlay'); o.classList.remove('hidden'); o.classList.toggle('inter', !rewarded);
    $('adText').textContent = rewarded ? t('ad_playing') : t('ad_break');
    $('adReward').innerHTML = rewarded && reward ? t('ad_reward', { r: reward }) : '';
    $('adNote').textContent = t('ad_note');
    const btns = $('adBtns'); btns.innerHTML = '';
    const fill = $('adFill'); const start = performance.now(), len = rewarded ? 2600 : 2200;
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / len);
      fill.style.width = (k * 100) + '%';
      if (k < 1) { requestAnimationFrame(step); return; }
      if (rewarded) { o.classList.add('hidden'); resolve(true); return; }
      // a forced ad waits for the close button, and offers to remove ads
      const close = document.createElement('button'); close.className = 'adClose'; close.textContent = '✕ ' + t('ad_close');
      close.onclick = () => { o.classList.add('hidden'); resolve(true); };
      btns.appendChild(close);
      if (removeAds) {
        const rm = document.createElement('button'); rm.className = 'adRemove'; rm.innerHTML = `${icon('noads')} ${t('ad_remove')}`;
        rm.onclick = () => { o.classList.add('hidden'); resolve('remove'); };
        btns.appendChild(rm);
      }
    };
    requestAnimationFrame(step);
  });
}
export function fakePurchase({ title, price }) {
  return new Promise((resolve) => {
    modal({
      title: t('buy_title'),
      body: `<div class="buyName">${title}</div><div class="big">${price}</div><div class="buyNote">${t('buy_note')}</div>`,
      buttons: [
        { label: t('buy_ok'), cls: 'primary', onClick: () => resolve(true) },
        { label: t('cancel'), onClick: () => resolve(false) },
      ],
    });
  });
}

// ─── 2× income button, "cover the missing cash" button ─────
let incomeKey = '';
export function renderIncome(st, onClick) {
  const b = $('btnIncome');
  if (st.mode === 'hidden') { b.classList.add('hidden'); incomeKey = ''; return; }
  b.classList.remove('hidden');
  const lbl = st.mode === 'ready' ? t('income2') : clock(st.left);
  const key = st.mode + '|' + lbl;
  if (key === incomeKey) return; incomeKey = key;
  b.className = 'incomeBtn ' + st.mode;
  b.innerHTML = `<span class="x2">2×</span><span class="lbl">${lbl}</span>${st.mode === 'ready' ? `<span class="adMini">${icon('ad')}</span>` : ''}`;
  b.onclick = onClick;
}
let topupKey = '';
export function showTopup(text, onClick) {
  const b = $('topupBtn');
  if (!text) { if (topupKey) { b.classList.add('hidden'); topupKey = ''; } return; }
  if (text !== topupKey) { b.innerHTML = `${icon('ad')}<span>${text}</span>`; topupKey = text; b.classList.remove('hidden'); }
  b.onclick = onClick;
}

// ─── modal ──────────────────────────────────────────────────
export function modal({ title, body, buttons }) {
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = body;
  const btns = $('modalBtns'); btns.innerHTML = '';
  for (const b of buttons) {
    const el = document.createElement('button');
    el.className = b.cls || ''; el.innerHTML = b.html || b.label;
    el.onclick = () => { closeModal(); b.onClick && b.onClick(); };
    btns.appendChild(el);
  }
  $('modal').classList.remove('hidden');
}
export function closeModal() { $('modal').classList.add('hidden'); }
export const modalOpen = () => !$('modal').classList.contains('hidden');

// ─── panels ─────────────────────────────────────────────────
let panelKind = null, tab = 'you';
export const panelOpen = () => panelKind !== null;
let onClose = null;
export function setOnPanelClose(fn) { onClose = fn; }
export function closePanel() { const k = panelKind; panelKind = null; $('panel').classList.add('hidden'); if (k && onClose) onClose(k); }
export function openPanel(kind) { panelKind = kind; $('panel').classList.remove('hidden'); }
export function getPanelKind() { return panelKind; }

export function renderUpgrades(rows) {
  $('panelTitle').textContent = t('upgrades');
  const tabs = $('tabs'); tabs.classList.remove('hidden');
  const tabKeys = ['you', 'staff', 'shop'];
  const tabsHtml = tabKeys.map((k) => {
    const hasNew = rows.some((r) => r.group === k && r.state === 'buy' && r.afford);
    return `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${t('tab_' + k)}${hasNew ? ' •' : ''}</button>`;
  }).join('');
  if (tabs.dataset.h !== tabsHtml) {
    tabs.innerHTML = tabsHtml; tabs.dataset.h = tabsHtml;
    tabs.querySelectorAll('button').forEach((b) => b.onclick = () => { tab = b.dataset.tab; rows.onTab && rows.onTab(); });
  }
  const body = $('panelBody');
  const html = rows.filter((r) => r.group === tab).map((r) => {
    let btn;
    let desc = r.state === 'locked' ? t('locked') : r.desc;
    if (r.state === 'locked') btn = `<button class="buyBtn done" disabled>🔒</button>`;
    else if (r.state === 'max') btn = `<button class="buyBtn done" disabled>${r.max > 1 ? t('max') : t('hired')}</button>`;
    else if (r.state === 'ad') btn = `<button class="buyBtn gold" data-ad="${r.id}">${icon('ad')}${t('free')}</button>`;
    else if (r.state === 'wait') btn = `<button class="buyBtn done" disabled>${r.waitLabel}</button>`;
    else if (r.topup) { btn = `<button class="buyBtn gold" data-topup="${r.id}">${icon('ad')}${fmt(r.cost)}</button>`; desc = `<b class="topupTxt">${t('topup_d', { m: '$' + fmt(r.topup) })}</b>`; }
    else btn = `<button class="buyBtn ${r.afford ? '' : 'off'}" data-buy="${r.id}">${icon('cash')}${fmt(r.cost)}</button>`;
    const pips = r.max > 1 ? `<div class="lv">${Array.from({ length: r.max }, (_, i) => `<i class="${i < r.level ? 'f' : ''}"></i>`).join('')}</div>` : '';
    return `<div class="urow ${r.state === 'locked' ? 'locked' : ''} ${r.special ? 'special' : ''}"><div class="uico">${icon(r.icon)}</div><div class="utxt"><div class="uname">${r.name}</div><div class="udesc">${desc}</div>${pips}</div>${btn}</div>`;
  }).join('');
  if (body.dataset.h !== html) {
    body.innerHTML = html; body.dataset.h = html;
    body.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => rows.onBuy(b.dataset.buy));
    body.querySelectorAll('[data-ad]').forEach((b) => b.onclick = () => rows.onAd(b.dataset.ad));
    body.querySelectorAll('[data-topup]').forEach((b) => b.onclick = () => rows.onTopup(b.dataset.topup));
  }
}

// ─── shop panel ─────────────────────────────────────────────
let shopTab = 'offers';
export function setShopTab(k) { shopTab = k; }
export function renderShop(m) {
  $('panelTitle').textContent = t('shop');
  const tabs = $('tabs'); tabs.classList.remove('hidden');
  const tabsHtml = ['offers', 'cash', 'style'].map((k) => `<button data-stab="${k}" class="${k === shopTab ? 'on' : ''}">${t('tab_' + k)}</button>`).join('');
  if (tabs.dataset.h !== tabsHtml) {
    tabs.innerHTML = tabsHtml; tabs.dataset.h = tabsHtml;
    tabs.querySelectorAll('button').forEach((b) => b.onclick = () => { shopTab = b.dataset.stab; m.onTab(); });
  }
  const priceBtn = (key, price, owned) => owned ? `<button class="buyBtn done" disabled>${icon('check')}${t('owned')}</button>` : `<button class="buyBtn price" data-iap="${key}">${price}</button>`;
  const row = (it) => `<div class="urow shopRow ${it.owned ? 'owned' : ''}">${it.ribbon ? `<div class="ribbon">${it.ribbon}</div>` : ''}<div class="uico ${it.big ? 'big' : ''}">${icon(it.icon)}</div><div class="utxt"><div class="uname">${it.name}</div><div class="udesc">${it.desc}</div></div>${priceBtn(it.key, it.price, it.owned)}</div>`;
  let html = '';
  if (shopTab === 'offers') {
    if (m.premium) html += m.premium;
    if (m.sea) html += m.sea;
    const sp = m.starter;
    if (sp.show) {
      html += `<div class="starterCard"><div class="ribbon">${t('best_deal')}</div>
        <div class="stHead">${icon('gift')}<div><div class="stName">${t('p_starter')}</div><div class="stSub">${t('once_only')}</div></div></div>
        <div class="stItems"><div>${icon('noads')}<span>${t('starter_i1')}</span></div><div>${icon('cash')}<span>${t('starter_i2', { m: '$' + fmt(sp.cash) })}</span></div><div><span class="ico">${outfitSvg('pirate')}</span><span>${t('starter_i3')}</span></div></div>
        <button class="buyBtn price wide" data-iap="starter">${sp.price}</button></div>`;
    }
    html += m.offers.map(row).join('');
  } else if (shopTab === 'cash') {
    if (m.piggyCard) html += m.piggyCard;
    html += `<div class="secHead">${t('sec_packs')}</div>` + m.packs.map(row).join('');
    html += `<div class="secHead">${t('sec_warps')}</div>` + m.warps.map(row).join('');
  } else {
    const card = (it, kind) => {
      let btn;
      if (it.state === 'equipped') btn = `<button class="cardBtn on" disabled>${kind === 'outfit' ? t('equipped') : t('in_use')}</button>`;
      else if (it.state === 'owned') btn = `<button class="cardBtn" data-${kind}="${it.id}">${kind === 'outfit' ? t('equip') : t('use')}</button>`;
      else if (it.state === 'ads') btn = `<button class="cardBtn gold" data-watch="${it.id}">${icon('ad')}${it.progress}</button>`;
      else if (it.state === 'pass') btn = `<button class="cardBtn gold" data-popen="pass">${icon('ticket')}${t('pr_pass_t')}</button>`;
      else btn = `<button class="cardBtn price" data-iap="${it.product}">${it.price}</button>`;
      return `<div class="styleCard ${it.state}"><div class="pic">${it.svg}</div><div class="cname">${it.name}</div>${btn}</div>`;
    };
    html += `<div class="secHead">${t('outfits')}</div><div class="styleGrid">${m.outfits.map((o) => card(o, 'outfit')).join('')}</div>`;
    html += `<div class="secHead">${t('themes')}</div><div class="styleGrid">${m.themes.map((o) => card(o, 'theme')).join('')}</div>`;
  }
  html += `<button class="linkBtn" data-restore>${t('restore')}</button>${legalLinks()}`;
  const body = $('panelBody');
  if (body.dataset.h !== html) {
    body.innerHTML = html; body.dataset.h = html;
    body.querySelectorAll('[data-iap]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); m.onBuy(b.dataset.iap); });
    body.querySelectorAll('[data-popen]').forEach((b) => b.onclick = () => m.onPromo(b.dataset.popen));
    body.querySelectorAll('[data-outfit]').forEach((b) => b.onclick = () => m.onOutfit(b.dataset.outfit));
    body.querySelectorAll('[data-theme]').forEach((b) => b.onclick = () => m.onTheme(b.dataset.theme));
    body.querySelectorAll('[data-watch]').forEach((b) => b.onclick = () => m.onWatch(b.dataset.watch));
    body.querySelectorAll('[data-restore]').forEach((b) => b.onclick = () => m.onRestore());
    bindLegal(body);
    body.querySelectorAll('[data-sea]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); m.onSea(b.dataset.sea); });
  }
}

export function renderSettings({ lang, sound, onLang, onSound, onReset, onRestore }) {
  $('panelTitle').textContent = t('settings');
  const tabs = $('tabs'); tabs.classList.add('hidden'); tabs.dataset.h = '';
  const body = $('panelBody'); body.dataset.h = '';
  body.innerHTML = `
    <div class="setRow"><span>${t('language')}</span><div class="seg"><button data-l="en" class="${lang === 'en' ? 'on' : ''}">English</button><button data-l="tr" class="${lang === 'tr' ? 'on' : ''}">Türkçe</button></div></div>
    <div class="setRow"><span>${t('sound')}</span><div class="seg"><button data-s="1" class="${sound ? 'on' : ''}">${t('on')}</button><button data-s="0" class="${!sound ? 'on' : ''}">${t('off')}</button></div></div>
    <button class="linkBtn" id="btnRestore">${t('restore')}</button>
    ${window.DFCNative && window.DFCNative.privacyOptions ? `<button class="linkBtn" id="btnPrivacyOpt">${t('privacy_choices')}</button>` : ''}
    <button class="dangerBtn" id="btnReset">${t('reset')}</button>
    ${legalLinks()}
    <div class="ver">Damn Fish Co: Idle Fish Shop · v1.0</div>`;
  const po = $('btnPrivacyOpt'); if (po) po.onclick = () => window.DFCNative.privacyOptions();
  bindLegal(body);
  body.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => onLang(b.dataset.l));
  body.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => onSound(b.dataset.s === '1'));
  $('btnReset').onclick = onReset;
  $('btnRestore').onclick = onRestore;
}

export function bindButtons({ onUpgrades, onSettings, onShop }) {
  hydrateIcons();
  $('btnUpgrades').onclick = onUpgrades;
  $('btnSettings').onclick = onSettings;
  $('btnShop').onclick = onShop;
  document.querySelectorAll('[data-close]').forEach((b) => b.onclick = closePanel);
}

// ─── privacy policy and terms (shipped inside the app, work offline) ───
export const legalLinks = () => `<div class="legalLinks"><button data-legal="privacy">${t('privacy')}</button><span>·</span><button data-legal="terms">${t('terms')}</button></div>`;
export function bindLegal(root) { root.querySelectorAll('[data-legal]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); openLegal(b.dataset.legal); }); }
export function openLegal(kind) {
  let el = $('legal');
  if (!el) { el = document.createElement('div'); el.id = 'legal'; document.body.appendChild(el); }
  el.className = '';
  el.innerHTML = `<div class="lgCard"><button class="lgClose" aria-label="Close">✕</button><iframe src="legal/${kind}.html#${getLang()}" title="${t(kind)}"></iframe></div>`;
  el.querySelector('.lgClose').onclick = () => { el.className = 'hidden'; el.innerHTML = ''; };
}
