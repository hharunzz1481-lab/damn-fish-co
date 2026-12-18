// Premium extras: the piggy bank, the Captain's Club (VIP), the Sea Pass,
// the daily deal, bundles, permanent perks and the "short on money" quick cash.
//
// This module keeps their state (in Mon.meta, so it survives "Reset progress"),
// draws their cards and HUD buttons, and hands rewards to the game through ctx.
import { PREMIUM, PRODUCTS, passReward } from './config.js';
import * as Mon from './monetize.js';
import * as UI from './ui.js';
import { t, getLang } from './i18n.js';

const $ = (id) => document.getElementById(id);
const P = PREMIUM;
const DAY = 86400000;
let ctx = null;
export function init(c) { ctx = c; buildDom(); ensureSeason(); }
const m = () => Mon.meta;
const money = (sec) => ctx.nice(ctx.incomeRate() * sec);
const price = (k) => Mon.priceOf(k);
const dateKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const hms = (sec) => { sec = Math.max(0, Math.ceil(sec)); const h = Math.floor(sec / 3600), mi = Math.floor(sec % 3600 / 60); return h + ':' + String(mi).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); };
function untilMidnight() { const d = new Date(); const n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); return (n - d) / 1000; }

// ─── Captain's Club ─────────────────────────────────────────
export const vipActive = () => Mon.vipActive();
export const vipLeft = () => Math.max(0, (m().vipUntil - Date.now()) / 1000);
export const vipGiftReady = () => vipActive() && m().vipGift !== dateKey();
export const vipIncome = () => (vipActive() ? P.vipIncome : 1);
function claimVipGift() {
  if (!vipGiftReady()) return;
  m().vipGift = dateKey(); Mon.saveMeta();
  ctx.cashRain(money(P.vipGiftSec)); ctx.sfx('boost');
}

// ─── piggy bank ─────────────────────────────────────────────
export const piggyCap = () => ctx.nice(Math.max(P.piggyMinBase * ctx.costMult(), ctx.incomeRate() * P.piggyCapSec));
export const piggyFill = () => Math.min(1, m().piggy / piggyCap());
export const piggyReady = () => piggyFill() >= P.piggyMinFill;
let piggyBump = 0;
// a share of every sale drops into the piggy bank (on top: nothing is taken away)
export function onSale(value) {
  const cap = piggyCap();
  if (m().piggy >= cap) return;
  m().piggy = Math.min(cap, m().piggy + value * P.piggyShare);
  piggyBump = 0.25;
}
function breakPiggy() {
  const amt = Math.round(m().piggy);
  m().piggy = 0; m().piggyBroken++; Mon.saveMeta();
  ctx.cashRain(amt);
}

// ─── Sea Pass ───────────────────────────────────────────────
const season = () => Math.floor((Date.now() - P.passEpoch) / (P.passSeasonDays * DAY));
const seasonLeft = () => Math.max(0, (P.passEpoch + (season() + 1) * P.passSeasonDays * DAY - Date.now()) / 1000);
function ensureSeason() {
  const p = m().pass, s = season();
  if (p.season !== s) { Object.assign(p, Mon.freshPass(), { season: s }); Mon.saveMeta(); }
}
export const passTier = () => Math.min(P.passTiers, Math.floor(m().pass.xp / P.passXp));
export function passClaimable() {
  ensureSeason();
  const p = m().pass, n = passTier(); let k = 0;
  for (let i = 1; i <= n; i++) { if (!p.free.includes(i)) k++; if (p.prem && !p.paid.includes(i)) k++; }
  return k;
}
export function addXp(n) {
  ensureSeason();
  const before = passTier();
  m().pass.xp = Math.min(P.passTiers * P.passXp, m().pass.xp + n);
  const after = passTier();
  if (after > before) { ctx.toast(t('pr_pass_up', { n: after })); ctx.sfx('build'); }
}
function rewardInfo(r) {
  switch (r.kind) {
    case 'cash': case 'warp': return { icon: r.kind === 'warp' ? 'warp' : 'cash', label: '$' + UI.fmt(money(r.v)) };
    case 'income': return { icon: 'x2', label: UI.dur(r.v) };
    case 'turbo': return { icon: 'bolt', label: UI.dur(r.v) };
    case 'fuel': return ctx.seaOwned() ? { icon: 'fuel', label: '+' + r.v } : { icon: 'cash', label: '$' + UI.fmt(money(600 * r.v)) };
    case 'bait': return ctx.seaOwned() ? { icon: 'bait', label: '×' + r.v } : { icon: 'cash', label: '$' + UI.fmt(money(900 * r.v)) };
    case 'piggy': return { icon: 'piggy', label: '+' + Math.round(r.v * 100) + '%' };
    case 'outfit': return { icon: null, svg: UI.outfitSvg(r.v), label: t('o_' + r.v) };
    default: return { icon: 'cash', label: '' };
  }
}
function giveReward(r) {
  switch (r.kind) {
    case 'cash': case 'warp': ctx.cashRain(money(r.v)); break;
    case 'income': ctx.boost('income', r.v); break;
    case 'turbo': ctx.boost('turbo', r.v); break;
    case 'fuel': if (ctx.seaOwned()) ctx.seaFuel(r.v); else ctx.cashRain(money(600 * r.v)); break;
    case 'bait': if (ctx.seaOwned()) ctx.seaBait(r.v); else ctx.cashRain(money(900 * r.v)); break;
    case 'piggy': m().piggy = Math.min(piggyCap(), m().piggy + piggyCap() * r.v); break;
    case 'outfit': ctx.giveOutfit(r.v); break;
  }
}
function claimTier(i, paid) {
  ensureSeason();
  const p = m().pass, list = paid ? p.paid : p.free;
  if (i > passTier() || list.includes(i) || (paid && !p.prem)) return;
  list.push(i); Mon.saveMeta();
  giveReward(passReward(i, paid)); ctx.sfx('coin'); ctx.save();
}
function claimAll() {
  const n = passTier(), p = m().pass;
  for (let i = 1; i <= n; i++) { if (!p.free.includes(i)) claimTier(i, false); if (p.prem && !p.paid.includes(i)) claimTier(i, true); }
}

// ─── daily deal ─────────────────────────────────────────────
export const dealBought = () => m().deal === dateKey();
function dealKind() {
  const kinds = ['chest', 'turbo', 'warp', 'sea'];
  let k = kinds[Math.floor(Date.now() / DAY) % kinds.length];
  if (k === 'sea' && !ctx.seaOwned()) k = 'chest';
  return k;
}
function dealInfo() {
  const k = dealKind();
  if (k === 'chest') return { k, icon: 'chest', name: t('pr_deal_chest'), desc: t('pr_deal_chest_d', { m: '$' + UI.fmt(money(10800)) }), worth: '$4.99' };
  if (k === 'turbo') return { k, icon: 'bolt', name: t('pr_deal_turbo'), desc: t('pr_deal_turbo_d'), worth: '$3.99' };
  if (k === 'warp') return { k, icon: 'warp', name: t('pr_deal_warp'), desc: t('pr_deal_warp_d', { m: '$' + UI.fmt(money(21600)) }), worth: '$5.99' };
  return { k, icon: 'fuel', name: t('pr_deal_sea'), desc: t('pr_deal_sea_d', { n: P.seaFuelPack }), worth: '$2.98' };
}
function giveDeal() {
  const k = dealKind();
  m().deal = dateKey(); Mon.saveMeta();
  if (k === 'chest') ctx.cashRain(money(10800));
  else if (k === 'turbo') { ctx.boost('income', 1800); ctx.boost('turbo', 1800); }
  else if (k === 'warp') ctx.cashRain(money(21600));
  else { ctx.seaFuel(P.seaFuelPack); ctx.seaBait(1); }
}

// ─── quick cash ("short on money") ──────────────────────────
let rescue = null; // { need, amount }
export const rescueAmount = (need) => ctx.nice(Math.max(need * P.rescueMult, ctx.incomeRate() * P.rescueMinSec));

// ─── perks and bundles ──────────────────────────────────────
export const PERKS = ['helper', 'turbo', 'night', 'cat'];
const PERK_ICON = { helper: 'helper', turbo: 'bolt', night: 'moon', cat: 'cat' };
export const hasPerk = (id) => !!m().perks[id];
const BUNDLE_PARTS = {
  bundle_pro: ['x2', 'noads', 'perk_turbo', 'perk_cat', 'cash'],
  bundle_mega: ['x2', 'noads', 'deepsea', 'perk_helper', 'perk_turbo', 'perk_night', 'perk_cat', 'outfit_gold', 'cash'],
};
const partOwned = (k) => k === 'cash' ? false : k === 'x2' ? m().x2 : k === 'noads' ? m().noAds : k === 'deepsea' ? ctx.seaOwned()
  : k.startsWith('perk_') ? hasPerk(k.slice(5)) : k.startsWith('outfit_') ? Mon.owns(k.slice(7)) : false;
// a bundle stays on sale while at least two of its lasting parts are missing
export const bundleShown = (key) => !m().bundles[key === 'bundle_pro' ? 'pro' : 'mega'] && BUNDLE_PARTS[key].filter((k) => k !== 'cash' && !partOwned(k)).length >= 2;
const bundleCash = (key) => key === 'bundle_pro' ? ctx.packAmount('cash_m') : ctx.packAmount('cash_l');
function partLine(k, key) {
  if (k === 'cash') return `<div>${UI.icon('cash')}<span>$${UI.fmt(bundleCash(key))}</span></div>`;
  const ic = k === 'x2' ? 'x2' : k === 'noads' ? 'noads' : k === 'deepsea' ? 'boat' : k.startsWith('perk_') ? PERK_ICON[k.slice(5)] : null;
  const art = ic ? UI.icon(ic) : `<span class="ico">${UI.outfitSvg('gold')}</span>`;
  const name = k === 'x2' ? t('p_x2') : k === 'noads' ? t('p_noads') : k === 'deepsea' ? t('p_deepsea') : k.startsWith('perk_') ? t('pr_perk_' + k.slice(5)) : t('o_gold');
  return `<div class="${partOwned(k) ? 'own' : ''}">${art}<span>${name}</span>${partOwned(k) ? UI.icon('check') : ''}</div>`;
}
// grant: returns true when the key was one of ours
export function grant(key, restore) {
  const mm = m();
  if (key === 'vip') { mm.vipUntil = restore ? Math.max(mm.vipUntil, Date.now() + DAY) : Math.max(mm.vipUntil, Date.now()) + P.vipDays * DAY; }
  else if (key === 'pass' || key === 'pass_plus') {
    ensureSeason(); mm.pass.prem = true;
    if (key === 'pass_plus' && !restore) mm.pass.xp = Math.min(P.passTiers * P.passXp, mm.pass.xp + P.passPlusSkip * P.passXp);
  } else if (key === 'piggy') { if (!restore) breakPiggy(); }
  else if (key === 'rescue') { if (!restore) ctx.cashRain(rescue ? rescue.amount : rescueAmount(0)); rescue = null; }
  else if (key === 'deal') { if (!restore) giveDeal(); }
  else if (key.startsWith('perk_')) { mm.perks[key.slice(5)] = true; ctx.applyPerks(); }
  else if (key === 'bundle_pro' || key === 'bundle_mega') {
    mm.bundles[key === 'bundle_pro' ? 'pro' : 'mega'] = true;
    for (const k of BUNDLE_PARTS[key]) {
      if (k === 'cash') { if (!restore) ctx.cashRain(bundleCash(key)); }
      else if (k.startsWith('perk_')) mm.perks[k.slice(5)] = true;
      else ctx.grantBase(k, restore);
    }
    ctx.applyPerks();
  } else if (key === 'sea_fuel') { if (!restore) ctx.seaFuel(P.seaFuelPack); }
  else if (key === 'sea_bait') { if (!restore) ctx.seaBait(P.seaBaitVoyages); }
  else return false;
  Mon.saveMeta();
  // the club and the pass stay open: the gift and the gold rewards are right there to take
  if (promoKind && !restore) { if (['vip', 'pass', 'pass_plus'].includes(key) && promoKind === (key === 'pass_plus' ? 'pass' : key)) renderPromo(true); else closePromo(); }
  refreshHud(true);
  return true;
}

// ─── the promo card (one overlay for every offer) ───────────
let promoKind = null, promoOpts = null, promoKey = '';
export const promoOpen = () => !!promoKind;
export function openPromo(kind, opts = {}) {
  if (ctx.busy()) return;
  ensureSeason();
  promoKind = kind; promoOpts = opts; promoKey = '';
  $('promo').classList.remove('hidden');
  renderPromo(true);
  ctx.sfx('tap');
}
export function closePromo() {
  if (!promoKind) return;
  promoKind = null; promoOpts = null; rescue = null;
  $('promo').classList.add('hidden'); $('promo').innerHTML = '';
  ctx.onPromoClosed();
}
const btnBuy = (key, label, cls = 'gold big') => `<button class="pcBtn ${cls}" data-pbuy="${key}">${label}</button>`;
const later = () => `<button class="pcLater" data-pact="close">${t('starter_later')}</button>`;
function head(ribbon, title, art, sub) {
  return `<button class="pcClose" data-pact="close" aria-label="Close">✕</button>
    ${ribbon ? `<div class="pcRibbon">${ribbon}</div>` : ''}<div class="pcArt">${art}</div>
    <div class="pcTitle">${title}</div>${sub ? `<div class="pcSub">${sub}</div>` : ''}`;
}
function promoHtml() {
  const k = promoKind, mm = m();
  if (k === 'vip') {
    const act = vipActive();
    const perks = ['pr_vip_1', 'pr_vip_2', 'pr_vip_3', 'pr_vip_4', 'pr_vip_5', 'pr_vip_6'].map((s, i) => `<div>${UI.icon(['x2', 'ad', 'noads', 'gift', 'boat', 'vip'][i])}<span>${t(s, { p: Math.round((P.vipIncome - 1) * 100), m: '$' + UI.fmt(money(P.vipGiftSec)) })}</span></div>`).join('');
    let cta;
    if (act) {
      cta = `<div class="pcNote gold">${t('pr_vip_left', { t: UI.dur(vipLeft()) })}</div>`
        + (vipGiftReady() ? `<button class="pcBtn green big" data-pact="vipgift">${UI.icon('gift')}${t('pr_vip_gift')}</button>` : `<div class="pcNote">${t('pr_vip_gift_done', { t: hms(untilMidnight()) })}</div>`)
        + `<button class="pcLink" data-pact="managesub">${t('manage_sub')}</button>`;
    } else cta = btnBuy('vip', t('pr_vip_buy', { p: price('vip') })) + `<div class="pcNote small">${t('pr_vip_note', { p: price('vip') })}</div>` + UI.legalLinks() + later();
    return `<div class="pcard vip">${head(act ? t('pr_vip_member') : t('pr_vip_rib'), t('pr_vip_t'), UI.icon('vip'), t('pr_vip_sub'))}<div class="pcList">${perks}</div>${cta}</div>`;
  }
  if (k === 'piggy') {
    const cap = piggyCap(), f = piggyFill(), amt = Math.round(mm.piggy), ready = piggyReady();
    return `<div class="pcard piggy">${head(f >= 1 ? t('pr_piggy_full') : t('pr_piggy_rib'), t('pr_piggy_t'), UI.icon('piggy'), t('pr_piggy_sub', { p: Math.round(P.piggyShare * 100) }))}
      <div class="pcBig">${UI.icon('cash')}${UI.fmt(amt)}</div>
      <div class="pcBar"><i style="width:${(f * 100).toFixed(1)}%"></i><span>${Math.floor(f * 100)}% · ${t('pr_piggy_cap', { m: '$' + UI.fmt(cap) })}</span></div>
      ${ready ? btnBuy('piggy', `${t('pr_piggy_break')} · ${price('piggy')}`) : `<button class="pcBtn off" disabled>${t('pr_piggy_min', { p: Math.round(P.piggyMinFill * 100) })}</button>`}
      <div class="pcNote">${t('pr_piggy_note')}</div>${later()}</div>`;
  }
  if (k === 'deal') {
    const d = dealInfo();
    if (dealBought()) return `<div class="pcard deal">${head(t('pr_deal_rib'), t('pr_deal_t'), UI.icon('deal'), '')}<div class="pcNote">${t('pr_deal_done', { t: hms(untilMidnight()) })}</div>${later()}</div>`;
    return `<div class="pcard deal">${head(t('pr_deal_rib'), t('pr_deal_t'), UI.icon(d.icon), `<b>${d.name}</b><br>${d.desc}`)}
      <div class="pcWorth"><s>${d.worth}</s> → <b>${price('deal')}</b></div>
      ${btnBuy('deal', `${t('pr_buy')} · ${price('deal')}`)}<div class="pcNote" id="pcTimer">${t('pr_deal_ends', { t: hms(untilMidnight()) })}</div>${later()}</div>`;
  }
  if (k === 'bundle_pro' || k === 'bundle_mega') {
    const parts = BUNDLE_PARTS[k].map((x) => partLine(x, k)).join('');
    return `<div class="pcard bundle ${k}">${head(t('pr_save', { p: 60 }), t('p_' + k), UI.icon(k === 'bundle_pro' ? 'chest' : 'diamond'), t('p_' + k + '_d'))}
      <div class="pcList two">${parts}</div>
      <div class="pcWorth"><s>${P.bundleValue[k]}</s> → <b>${price(k)}</b></div>
      ${btnBuy(k, price(k))}${later()}</div>`;
  }
  if (k.startsWith('perk_')) {
    const id = k.slice(5);
    return `<div class="pcard perk">${head(promoOpts.reason ? t('pr_reason_' + promoOpts.reason) : t('pr_perk_rib'), t('pr_perk_' + id), UI.icon(PERK_ICON[id]), t('pr_perk_' + id + '_d', perkVars()))}
      ${btnBuy(k, `${t('pr_forever')} · ${price(k)}`)}${bundleShown('bundle_pro') && BUNDLE_PARTS.bundle_pro.includes(k) ? `<button class="pcLink" data-pact="bundle_pro">${t('pr_also_bundle', { p: price('bundle_pro') })}</button>` : ''}${later()}</div>`;
  }
  if (k === 'rescue') {
    const o = promoOpts; rescue = { need: o.need, amount: rescueAmount(o.need) };
    return `<div class="pcard rescue">${head(t('pr_rescue_rib'), t('pr_rescue_t'), UI.icon('cash'), t('pr_rescue_sub', { m: '$' + UI.fmt(o.need), w: o.what || '' }))}
      ${btnBuy('rescue', `${t('pr_rescue_buy', { m: '$' + UI.fmt(rescue.amount) })} · ${price('rescue')}`, 'green big')}
      ${o.adOk ? `<button class="pcBtn gold" data-pact="rescuead">${UI.icon('ad')}${t('pr_rescue_ad', { m: '$' + UI.fmt(o.adAmount) })}</button>` : ''}
      <div class="pcRow">${bundleShown('bundle_pro') ? `<button class="pcMini" data-pact="bundle_pro">${UI.icon('chest')}<b>${t('p_bundle_pro')}</b><span>${price('bundle_pro')}</span></button>` : ''}<button class="pcMini" data-pact="shopcash">${UI.icon('chest')}<b>${t('pr_more_cash')}</b><span>${t('pr_from', { p: price('cash_s') })}</span></button>${!piggyReady() ? '' : `<button class="pcMini" data-pact="piggy">${UI.icon('piggy')}<b>${t('pr_piggy_t')}</b><span>$${UI.fmt(mm.piggy)}</span></button>`}</div>
      ${later()}</div>`;
  }
  if (k === 'pass') return passHtml();
  return '';
}
const perkVars = () => ({ s: Math.round((P.turboSpeed - 1) * 100), c: P.turboCap, h: P.nightCap / 3600, r: P.nightRate });
function passHtml() {
  const p = m().pass, n = passTier(), xpIn = p.xp - n * P.passXp, max = n >= P.passTiers;
  const rows = [];
  for (let i = 1; i <= P.passTiers; i++) {
    const cell = (paid) => {
      const r = passReward(i, paid), info = rewardInfo(r), list = paid ? p.paid : p.free;
      const st = list.includes(i) ? 'done' : i > n ? 'lock' : paid && !p.prem ? 'prem' : 'ready';
      const art = info.svg ? `<span class="ico">${info.svg}</span>` : UI.icon(info.icon);
      return `<button class="psCell ${paid ? 'paid' : 'free'} ${st}" ${st === 'ready' ? `data-pclaim="${i}:${paid ? 1 : 0}"` : 'disabled'}>${art}<span>${info.label}</span>${st === 'done' ? UI.icon('check') : st === 'ready' ? `<em>${t('pr_claim')}</em>` : st === 'prem' ? '<i>🔒</i>' : ''}</button>`;
    };
    rows.push(`<div class="psRow ${i <= n ? 'on' : ''}"><div class="psNum">${i}</div>${cell(false)}${cell(true)}</div>`);
  }
  const claim = passClaimable();
  return `<div class="pcard pass">${head(t('pr_pass_season', { n: season() + 1, t: UI.dur(seasonLeft()) }), t('pr_pass_t'), UI.icon('ticket'), '')}
    <div class="psLevel"><b>${t('pr_pass_tier', { a: n, n: P.passTiers })}</b><div class="pcBar"><i style="width:${max ? 100 : (xpIn / P.passXp * 100).toFixed(1)}%"></i><span>${max ? t('pr_pass_max') : `${xpIn}/${P.passXp} XP`}</span></div></div>
    <div class="pcNote">${t('pr_pass_how')}</div>
    ${p.prem ? `<div class="pcNote gold">${UI.icon('crown')} ${t('pr_pass_owned')}</div>` : `<div class="psBuy">${btnBuy('pass', `${t('pr_pass_buy')} · ${price('pass')}`, 'gold')}${btnBuy('pass_plus', `${t('pr_pass_plus', { n: P.passPlusSkip })} · ${price('pass_plus')}`, 'pink')}</div><div class="pcNote">${t('pr_pass_pitch')}</div><div class="pcNote small">${t('pr_pass_note', { d: P.passSeasonDays })}</div>${UI.legalLinks()}`}
    ${claim > 1 ? `<button class="pcBtn green" data-pact="claimall">${t('pr_claim_all', { n: claim })}</button>` : ''}
    <div class="psHead"><span></span><span>${t('pr_free')}</span><span class="g">${UI.icon('crown')}${t('pr_gold')}</span></div>
    <div class="psList">${rows.join('')}</div></div>`;
}
function renderPromo(force) {
  if (!promoKind) return;
  const html = promoHtml();
  if (!force && html === promoKey) return;
  // same buttons, only numbers moved (clocks, amounts, bars): patch them in place,
  // so a finger already on a button or link never loses its tap
  const shape = (h) => h.replace(/>[^<]*</g, '><').replace(/ style="[^"]*"/g, '');
  if (!force && promoKey && shape(html) === shape(promoKey)) {
    const tpl = document.createElement('template'); tpl.innerHTML = html;
    const walk = (a, b) => {
      if (!a || !b) return;
      if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
      if (a.nodeType === 1 && a.getAttribute('style') !== b.getAttribute('style')) a.setAttribute('style', b.getAttribute('style') || '');
      for (let i = 0; i < a.childNodes.length; i++) walk(a.childNodes[i], b.childNodes[i]);
    };
    const box0 = $('promo'); for (let i = 0; i < box0.childNodes.length; i++) walk(box0.childNodes[i], tpl.content.childNodes[i]);
    promoKey = html; return;
  }
  const box = $('promo'), list = box.querySelector('.psList'), st = list ? list.scrollTop : 0, card = box.querySelector('.pcard'), cs = card ? card.scrollTop : 0;
  promoKey = html; box.innerHTML = html;
  const nl = box.querySelector('.psList'); if (nl) nl.scrollTop = st;
  const nc = box.querySelector('.pcard'); if (nc && !force) nc.scrollTop = cs;
  box.querySelectorAll('[data-pbuy]').forEach((b) => b.onclick = () => ctx.buy(b.dataset.pbuy));
  box.querySelectorAll('[data-pclaim]').forEach((b) => b.onclick = () => { const [i, pd] = b.dataset.pclaim.split(':'); claimTier(+i, pd === '1'); renderPromo(); refreshHud(true); });
  box.querySelectorAll('[data-pact]').forEach((b) => b.onclick = () => onAct(b.dataset.pact));
  UI.bindLegal(box);
}
function onAct(a) {
  if (a === 'close') { ctx.sfx('tap'); closePromo(); }
  else if (a === 'vipgift') { claimVipGift(); renderPromo(); refreshHud(true); }
  else if (a === 'claimall') { claimAll(); renderPromo(); refreshHud(true); }
  else if (a === 'rescuead') { const o = promoOpts; closePromo(); o.onAd(); }
  else if (a === 'managesub') window.open('https://apps.apple.com/account/subscriptions', '_blank');
  else if (a === 'shopcash') { closePromo(); ctx.openShop('cash'); }
  else if (a === 'piggy' || a === 'bundle_pro') openPromo(a);
}

// ─── shop: the premium part of the Offers tab ───────────────
export function shopHtml() {
  const mm = m();
  let h = '';
  // daily deal
  if (!dealBought()) {
    const d = dealInfo();
    h += `<div class="prCard deal" data-popen="deal"><div class="ribbon">${t('pr_deal_rib')}</div>${UI.icon(d.icon)}<div class="prTxt"><b>${d.name}</b><span>${d.desc}</span><small id="dealTimer">${t('pr_deal_ends', { t: hms(untilMidnight()) })}</small></div><button class="buyBtn price" data-iap="deal"><s>${d.worth}</s>${price('deal')}</button></div>`;
  }
  // captain's club
  h += `<div class="prCard vip" data-popen="vip"><div class="ribbon">${vipActive() ? t('pr_vip_member') : t('pr_vip_rib')}</div>${UI.icon('vip')}<div class="prTxt"><b>${t('pr_vip_t')}</b><span>${vipActive() ? t('pr_vip_left', { t: UI.dur(vipLeft()) }) : t('pr_vip_short', { p: Math.round((P.vipIncome - 1) * 100) })}</span></div><button class="buyBtn price">${vipActive() && vipGiftReady() ? t('pr_vip_gift_s') : vipActive() ? t('pr_open') : price('vip') + t('pr_week')}</button></div>`;
  // sea pass
  const cl = passClaimable();
  h += `<div class="prCard pass" data-popen="pass"><div class="ribbon">${t('pr_pass_rib')}</div>${UI.icon('ticket')}<div class="prTxt"><b>${t('pr_pass_t')}</b><span>${t('pr_pass_tier', { a: passTier(), n: P.passTiers })} · ${mm.pass.prem ? t('pr_pass_owned') : t('pr_pass_short')}</span></div><button class="buyBtn price">${cl ? t('pr_claim_n', { n: cl }) : mm.pass.prem ? t('pr_open') : price('pass')}</button></div>`;
  // piggy bank
  h += `<div class="prCard piggy" data-popen="piggy">${UI.icon('piggy')}<div class="prTxt"><b>${t('pr_piggy_t')}</b><span>$${UI.fmt(mm.piggy)} · ${Math.floor(piggyFill() * 100)}%</span><div class="pcBar mini"><i style="width:${(piggyFill() * 100).toFixed(1)}%"></i></div></div><button class="buyBtn price ${piggyReady() ? '' : 'dim'}">${price('piggy')}</button></div>`;
  // bundles
  for (const k of ['bundle_mega', 'bundle_pro']) if (bundleShown(k)) {
    h += `<div class="prBundle ${k}" data-popen="${k}"><div class="ribbon">${t('pr_save', { p: 60 })}</div><div class="pbHead">${UI.icon(k === 'bundle_pro' ? 'chest' : 'diamond')}<div><b>${t('p_' + k)}</b><span>${t('p_' + k + '_d')}</span></div></div><div class="pcList two">${BUNDLE_PARTS[k].map((x) => partLine(x, k)).join('')}</div><button class="buyBtn price wide" data-iap="${k}"><s>${P.bundleValue[k]}</s> ${price(k)}</button></div>`;
  }
  // permanent perks
  h += `<div class="secHead">${t('pr_perks')}</div>`;
  for (const id of PERKS) {
    const own = hasPerk(id);
    h += `<div class="urow shopRow ${own ? 'owned' : ''}"><div class="uico big">${UI.icon(PERK_ICON[id])}</div><div class="utxt"><div class="uname">${t('pr_perk_' + id)}</div><div class="udesc">${t('pr_perk_' + id + '_d', perkVars())}</div></div>${own ? `<button class="buyBtn done" disabled>${UI.icon('check')}${t('owned')}</button>` : `<button class="buyBtn price" data-iap="perk_${id}">${price('perk_' + id)}</button>`}</div>`;
  }
  // deep sea supplies
  if (ctx.seaOwned()) {
    h += `<div class="secHead">${t('p_deepsea')}</div>`;
    h += `<div class="urow shopRow"><div class="uico big">${UI.icon('fuel')}</div><div class="utxt"><div class="uname">${t('p_sea_fuel')}</div><div class="udesc">${t('p_sea_fuel_d', { n: P.seaFuelPack })}</div></div><button class="buyBtn price" data-iap="sea_fuel">${price('sea_fuel')}</button></div>`;
    h += `<div class="urow shopRow"><div class="uico big">${UI.icon('bait')}</div><div class="utxt"><div class="uname">${t('p_sea_bait')}</div><div class="udesc">${t('p_sea_bait_d', { n: P.seaBaitVoyages })}</div></div><button class="buyBtn price" data-iap="sea_bait">${price('sea_bait')}</button></div>`;
  }
  return h;
}

// ─── HUD buttons (right side) ───────────────────────────────
function buildDom() {
  if (!$('promo')) { const d = document.createElement('div'); d.id = 'promo'; d.className = 'hidden'; document.body.appendChild(d); }
  if (!$('rightBtns')) {
    const r = document.createElement('div'); r.id = 'rightBtns'; r.className = 'hidden';
    r.innerHTML = `<button id="btnPiggy" class="sideBtn piggy" aria-label="Piggy bank">${UI.icon('piggy')}<span class="sbBar"><i></i></span><span class="sbLbl"></span></button>
      <button id="btnPass" class="sideBtn pass" aria-label="Sea Pass">${UI.icon('ticket')}<span class="sbLbl"></span><span class="badge hidden"></span></button>
      <button id="btnVip" class="sideBtn vip" aria-label="Captain's Club">${UI.icon('vip')}<span class="sbLbl"></span><span class="badge hidden">!</span></button>
      <button id="btnDeal" class="sideBtn deal" aria-label="Daily deal">${UI.icon('deal')}<span class="sbLbl"></span></button>`;
    $('topbar').insertBefore(r, $('boosts'));
    $('btnPiggy').onclick = () => openPromo('piggy');
    $('btnPass').onclick = () => openPromo('pass');
    $('btnVip').onclick = () => openPromo('vip');
    $('btnDeal').onclick = () => openPromo('deal');
  }
}
let hudKey = '', hudT = 0;
export function refreshHud(force) { if (force) hudKey = ''; hudT = 0; }
export function update(dt, show) {
  piggyBump = Math.max(0, piggyBump - dt);
  hudT -= dt;
  if (hudT > 0) return;
  hudT = 0.25;
  const r = $('rightBtns');
  r.classList.toggle('hidden', !show);
  if (!show) return;
  const f = piggyFill(), cl = passClaimable(), vip = vipActive();
  const key = [Math.floor(f * 100), cl, passTier(), vip, vipGiftReady(), dealBought(), Math.floor(untilMidnight() / 60), Math.floor(vipLeft() / 3600), getLang()].join('|');
  $('btnPiggy').classList.toggle('full', f >= 1);
  $('btnPiggy').classList.toggle('bump', piggyBump > 0);
  if (promoKind && promoKind !== 'rescue') renderPromo();
  if (key === hudKey) return;
  hudKey = key;
  $('btnPiggy').querySelector('.sbBar i').style.width = (f * 100).toFixed(1) + '%';
  $('btnPiggy').querySelector('.sbLbl').textContent = f >= 1 ? t('pr_full') : Math.floor(f * 100) + '%';
  $('btnPass').querySelector('.sbLbl').textContent = t('pr_lv', { n: passTier() });
  const pb = $('btnPass').querySelector('.badge'); pb.textContent = cl; pb.classList.toggle('hidden', !cl);
  $('btnPass').classList.toggle('pulse', cl > 0);
  $('btnVip').classList.toggle('on', vip);
  $('btnVip').querySelector('.sbLbl').textContent = vip ? UI.dur(vipLeft()) : 'VIP';
  $('btnVip').querySelector('.badge').classList.toggle('hidden', !vipGiftReady());
  $('btnDeal').classList.toggle('hidden', dealBought());
  $('btnDeal').querySelector('.sbLbl').textContent = hms(untilMidnight()).replace(/:\d\d$/, '');
  const dt2 = $('dealTimer'); if (dt2) dt2.textContent = t('pr_deal_ends', { t: hms(untilMidnight()) });
}
export function relabel() { refreshHud(true); if (promoKind) renderPromo(true); }
