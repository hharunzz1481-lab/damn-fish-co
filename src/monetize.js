// Monetization layer: rewarded ads, forced (interstitial) ads and in-app purchases.
//
// The browser build simulates everything: a fake ad screen and a test purchase
// sheet, so the whole flow can be played and tested without a phone.
// The store build (Capacitor) sets `window.DFCNative` before the game starts and
// every call below is handed to the real SDKs instead (AdMob + RevenueCat).
// See README.md, "Ads and in-app purchases", for the exact interface.
import { PRODUCTS } from './config.js';
import * as UI from './ui.js';
import { t } from './i18n.js';

// Purchases and ad stats live apart from the game save, so "Reset progress"
// never takes away something the player paid for.
const META_KEY = 'dfc_meta_v1';
export const meta = {
  noAds: false, starter: false, x2: false,
  owned: ['default', 'classic'], outfit: 'default', theme: 'classic',
  play: 0,            // seconds played in total (forced ads wait for 10 minutes)
  lastAd: -1e9,       // play time of the last ad of any kind
  ads: 0,             // rewarded ads watched (the beach outfit counts these)
  inters: 0,          // forced ads shown
  starterSeen: false, // the starter pack popup was shown once
  sea: null,          // Deep Sea Expedition: ownership, trial, voyage charges, album
  // premium extras (premium.js)
  vipUntil: 0,        // Captain's Club runs until this time (ms)
  vipGift: '',        // date of the last daily VIP gift
  piggy: 0,           // cash waiting in the piggy bank
  piggyBroken: 0,
  perks: null,        // permanent perks: helper, turbo, night, cat
  bundles: null,      // bundles bought: pro, mega
  pass: null,         // sea pass: season, xp, premium, claimed tiers
  deal: '',           // date the daily deal was last bought
  promoAt: -1e9,      // play time of the last pop-up offer
  promos: null,       // one-off pop-ups already shown
};
const perkDefaults = () => ({ helper: false, turbo: false, night: false, cat: false });
const passDefaults = () => ({ season: -1, xp: 0, prem: false, free: [], paid: [] });
const seaDefaults = () => ({ own: false, trial: false, fuel: 3, fuelT: 0, album: {}, voyages: 0, best: 0, seen: false, bonus: 0, bait: 0 });
meta.sea = seaDefaults();
export function loadMeta() {
  try {
    const d = JSON.parse(localStorage.getItem(META_KEY) || 'null');
    if (d && typeof d === 'object') Object.assign(meta, d);
  } catch (e) { /* first run or no storage */ }
  for (const base of ['default', 'classic']) if (!meta.owned.includes(base)) meta.owned.push(base);
  meta.sea = Object.assign(seaDefaults(), meta.sea && typeof meta.sea === 'object' ? meta.sea : {});
  if (!meta.sea.album || typeof meta.sea.album !== 'object') meta.sea.album = {};
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  meta.perks = Object.assign(perkDefaults(), obj(meta.perks) ? meta.perks : {});
  meta.bundles = Object.assign({ pro: false, mega: false }, obj(meta.bundles) ? meta.bundles : {});
  meta.pass = Object.assign(passDefaults(), obj(meta.pass) ? meta.pass : {});
  if (!Array.isArray(meta.pass.free)) meta.pass.free = [];
  if (!Array.isArray(meta.pass.paid)) meta.pass.paid = [];
  meta.promos = obj(meta.promos) ? meta.promos : {};
  for (const k of ['vipUntil', 'piggy', 'piggyBroken', 'promoAt']) if (!Number.isFinite(meta[k])) meta[k] = k === 'promoAt' ? -1e9 : 0;
  for (const k of ['bonus', 'bait']) if (!Number.isFinite(meta.sea[k])) meta.sea[k] = 0;
}
export const freshPass = passDefaults;
export const vipActive = () => meta.vipUntil > Date.now();
// Captain's Club members get the reward without watching the ad
export function skipAd() { meta.ads++; meta.lastAd = meta.play; saveMeta(); return true; }
export function saveMeta() {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) { /* storage may be unavailable */ }
}
export const owns = (id) => meta.owned.includes(id);
export function own(id) { if (!owns(id)) meta.owned.push(id); }

const native = () => (typeof window !== 'undefined' && window.DFCNative) || null;
// true inside the App Store / Play build (Capacitor)
export const isNative = () => !!(native() && native().native);
let busy = false;
export const adBusy = () => busy;

// ─── ads ────────────────────────────────────────────────────
// Resolves true only when the reward was earned.
export async function rewarded(placement, rewardLabel) {
  if (busy) return false;
  busy = true;
  let ok = false;
  try {
    const n = native();
    if (n && n.ads && n.ads.rewarded) ok = !!(await n.ads.rewarded(placement));
    else ok = await UI.fakeAd({ rewarded: true, reward: rewardLabel });
  } catch (e) { ok = false; }
  busy = false;
  if (ok) { meta.ads++; meta.lastAd = meta.play; saveMeta(); }
  else UI.toast(t('ad_fail'));
  return ok;
}
// Forced ad between natural breaks. Resolves 'remove' when the player tapped
// "Remove ads" on the (browser build) ad screen.
export async function interstitial() {
  if (busy || meta.noAds || meta.vipUntil > Date.now()) return null;
  busy = true;
  let r = null;
  try {
    const n = native();
    if (n && n.ads && n.ads.interstitial) await n.ads.interstitial();
    else r = await UI.fakeAd({ rewarded: false, removeAds: true });
  } catch (e) { /* no fill: just carry on */ }
  busy = false;
  meta.inters++; meta.lastAd = meta.play; saveMeta();
  return r;
}

// ─── purchases ──────────────────────────────────────────────
export const priceOf = (key) => PRODUCTS[key].price;
// Resolves true when the store confirms the purchase.
export async function buy(key, title) {
  if (busy) return false;
  const p = PRODUCTS[key]; if (!p) return false;
  busy = true;
  let ok = false;
  try {
    const n = native();
    if (n && n.iap && n.iap.buy) {
      if (n.iap.available && !n.iap.available()) UI.toast(t('store_off'));
      else ok = !!(await n.iap.buy(p.id));
    } else ok = await UI.fakePurchase({ title, price: p.price });
  } catch (e) { ok = false; }
  busy = false;
  return ok;
}
// Returns the keys of one-time products the store says this account owns.
export async function restore() {
  const n = native();
  if (!(n && n.iap && n.iap.restore)) return [];
  try {
    const ids = await n.iap.restore();
    // one-time products, plus a subscription the store still reports as active
    return Object.keys(PRODUCTS).filter((k) => (PRODUCTS[k].type === 'once' || PRODUCTS[k].type === 'sub') && ids.includes(PRODUCTS[k].id));
  } catch (e) { return []; }
}
// Store build: a running subscription sets the club's end to the store's own date
// (renewals keep it going without the player doing anything).
export async function syncSubs() {
  const n = native();
  if (!(n && n.iap && n.iap.subscriptions)) return false;
  try {
    const subs = await n.iap.subscriptions();
    let changed = false;
    for (const k in PRODUCTS) if (PRODUCTS[k].type === 'sub' && subs[PRODUCTS[k].id] > Date.now()) { meta.vipUntil = subs[PRODUCTS[k].id]; changed = true; }
    if (changed) saveMeta();
    return changed;
  } catch (e) { return false; }
}
// The store build replaces the browser prices with the store's localized ones.
export async function loadPrices() {
  const n = native();
  if (!(n && n.iap && n.iap.prices)) return;
  try {
    const list = await n.iap.prices(Object.values(PRODUCTS).map((p) => p.id));
    for (const k in PRODUCTS) if (list && list[PRODUCTS[k].id]) PRODUCTS[k].price = list[PRODUCTS[k].id];
  } catch (e) { /* keep the defaults */ }
}
