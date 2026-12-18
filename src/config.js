// ─────────────────────────────────────────────────────────────
// Damn Fish Co: Idle Fish Shop — game balance & content config
// Every number that shapes the pacing lives here, so tuning the
// curve (fast start → bottleneck → slow grind) never needs code.
// ─────────────────────────────────────────────────────────────

export const ECON = {
  // Product base prices by role. Each branch multiplies these.
  price: { raw: 7, trap: 14, cooked: 24 },

  // Production
  catchTime: 2.0,          // seconds per catch at a fishing spot
  playerNearBoost: 2.0,    // catch speed multiplier while the player stands near
  trapTime: 3.0,           // seconds per catch at a trap
  cookTime: 1.8,           // seconds per cooked item
  bucketCap: 5,
  trapCap: 4,
  counterCap: 12,
  grillInCap: 8,
  grillOutCap: 8,

  // Player
  playerSpeed: 5.0,
  playerCap: 5,
  transferEvery: 0.08,     // seconds between single item transfers
  serveEveryPlayer: 0.22,  // seconds per scanned item (player at register)

  // Staff
  staffSpeed: 3.2,
  staffCap: 3,
  serveEveryCashier: 0.42,

  // Customers
  spawnBase: 5.2,          // seconds between customers at the start
  spawnMin: 1.7,
  customerSpeed: 3.0,
  shelfPatience: 25,       // seconds waiting at an empty counter before leaving
  newCounterRamp: 120,     // seconds until a newly opened counter draws its full share of customers
  maxCustomersBase: 6,

  // Boosts ("watch an ad" rewards — placeholder until an ad SDK is wired)
  boostSpeedMult: 2,
  boostSpeedTime: 60,
  boostCapMult: 2,
  boostCapTime: 90,
  boostOfferEvery: [70, 110], // random seconds between offers
  boostOfferLife: 20,

  // Offline earnings
  offlineMaxSeconds: 2 * 3600,
  offlineRate: 0.35,       // share of the live income rate earned while away

  legacyBonus: 0.25,       // +25% income per finished branch
};

// Each branch is a new shop that restarts the snowball with bigger numbers.
export const BRANCHES = [
  {
    id: 'pier',
    nameKey: 'branch_pier',
    priceMult: 1,
    costMult: 1,
    products: { raw: 'fish', trap: 'shrimp', cooked: 'sandwich' },
    cookerKey: 'grill',
    palette: {
      sky: 0xbfeaf3, sand: 0xf4dca6, sandDark: 0xe9c88a, road: 0xe2d2b0, grass: 0x9bd97f,
      floor: 0xf0ad6c, floorLine: 0xe39a57, wall: 0xf7f0e4, trim: 0x2fb3a6,
      sea: 0x3cc8d2, foam: 0xffffff, deck: 0xcf9358, deckDark: 0xa86f3e,
      awningA: 0xe9553f, awningB: 0xffffff, counter: 0x4fb7d6, ice: 0xdff6fb,
      register: 0x45d0cc, registerDark: 0x2a9e9b, cooker: 0x4a4a52, accent: 0xffc93c,
    },
  },
  {
    id: 'harbor',
    nameKey: 'branch_harbor',
    priceMult: 6,
    costMult: 6,
    products: { raw: 'squid', trap: 'crab', cooked: 'calamari' },
    cookerKey: 'fryer',
    palette: {
      sky: 0xcfe0ea, sand: 0xc9c3b6, sandDark: 0xb4ad9e, road: 0x9d9a94, grass: 0x8fbf86,
      floor: 0x8fb3c9, floorLine: 0x7ea2b8, wall: 0xeae6dc, trim: 0xe0663f,
      sea: 0x2f8fb3, foam: 0xe8f6ff, deck: 0x8c7660, deckDark: 0x6b5847,
      awningA: 0x2d5f8b, awningB: 0xf2efe6, counter: 0xe0663f, ice: 0xe8f3f7,
      register: 0xf2b134, registerDark: 0xc98b1c, cooker: 0x8a3b2b, accent: 0xffc93c,
    },
  },
];

// World unlocks: a marker appears on the ground once its requirements are met.
// Stand on it and money drains in; when full, the thing is built.
export const UNLOCKS = [
  // phase 1 (first ~10 min): cheap and quick
  { id: 'spot2',         kind: 'spot',      idx: 1, cost: 10,    req: [] },
  { id: 'spot3',         kind: 'spot',      idx: 2, cost: 30,    req: ['spot2'] },
  { id: 'trap1',         kind: 'trap',      idx: 0, cost: 80,    req: ['spot3'] },
  { id: 'counterTrap',   kind: 'counter',   role: 'trap', cost: 60, req: ['trap1'] },
  // phase 2: the shop grows, staff and upgrades start to matter
  { id: 'spot4',         kind: 'spot',      idx: 3, cost: 220,   req: ['counterTrap'] },
  { id: 'trap2',         kind: 'trap',      idx: 1, cost: 450,   req: ['counterTrap'] },
  { id: 'cooker',        kind: 'cooker',    cost: 900,   req: ['spot4'] },
  { id: 'counterCooked', kind: 'counter',   role: 'cooked', cost: 600, req: ['cooker'] },
  // phase 3: big-ticket items, the slow grind before the next shop
  { id: 'billboard1',    kind: 'billboard', idx: 0, cost: 2200,  req: ['counterCooked'] },
  { id: 'spot5',         kind: 'spot',      idx: 4, cost: 3200,  req: ['counterCooked'] },
  { id: 'trap3',         kind: 'trap',      idx: 2, cost: 5000,  req: ['trap2', 'counterCooked'] },
  { id: 'spot6',         kind: 'spot',      idx: 5, cost: 7500,  req: ['spot5'] },
  { id: 'billboard2',    kind: 'billboard', idx: 1, cost: 14000, req: ['billboard1', 'spot6'] },
  { id: 'nextBranch',    kind: 'branch',    cost: 32000, req: ['spot6', 'trap3', 'billboard2'] },
];

// Panel upgrades. cost(level) = base * growth^level, or an explicit list.
export const UPGRADES = [
  { id: 'pSpeed',  group: 'you',   icon: 'shoe',    base: 45,  growth: 2.7, max: 5 },
  { id: 'pCap',    group: 'you',   icon: 'bag',     base: 60,  growth: 2.6, max: 6 },
  // staff: one cashier and at most two helpers; the second helper is a long-term goal
  { id: 'cashier', group: 'staff', icon: 'cashier', costs: [150], max: 1, req: s => s.bought.has('spot3') },
  { id: 'carrier', group: 'staff', icon: 'carrier', costs: [500, 12000], max: 2, req: s => s.upg.cashier > 0 },
  { id: 'sSpeed',  group: 'staff', icon: 'shoe',    base: 600, growth: 2.8, max: 4, req: s => s.upg.carrier > 0 },
  { id: 'sCap',    group: 'staff', icon: 'bag',     base: 750, growth: 2.8, max: 4, req: s => s.upg.carrier > 0 },
  { id: 'rods',    group: 'shop',  icon: 'rod',     base: 120, growth: 2.6, max: 5, req: s => s.bought.has('spot2') },
  { id: 'buckets', group: 'shop',  icon: 'bucket',  base: 250, growth: 2.9, max: 3, req: s => s.bought.has('trap1') },
  { id: 'radio',   group: 'shop',  icon: 'radio',   base: 400, growth: 2.8, max: 3, req: s => s.bought.has('counterTrap') },
  { id: 'quality', group: 'shop',  icon: 'star',    base: 700, growth: 2.9, max: 4, req: s => s.bought.has('counterTrap') },
  { id: 'tips',    group: 'shop',  icon: 'tip',     base: 1200, growth: 3.0, max: 3, req: s => s.upg.cashier > 0 && s.bought.has('cooker') },
  { id: 'cookSpd', group: 'shop',  icon: 'fire',    base: 1100, growth: 2.7, max: 3, req: s => s.bought.has('cooker') },
];

export function upgradeCost(u, level, branch) {
  const raw = u.costs ? u.costs[level] : u.base * Math.pow(u.growth, level);
  return Math.round(raw * branch.costMult);
}

// ─── Monetization: rewarded ads, forced ads and in-app purchases ───
// Ad rewards are tuned so a player who watches every ad still needs
// roughly an hour per shop (instead of ~1.5–2 hours without ads).
export const MONEY = {
  // "2× income" button: watch an ad, every sale pays double for a while
  incomeBoostMult: 2,
  incomeBoostTime: 180,      // seconds of 2× income per ad
  incomeBoostCooldown: 240,  // seconds after it ends before it can be watched again
  // offline earnings screen: watch an ad to multiply what you earned while away
  offlineAdMult: 3,
  // "short on money": an ad covers the rest, up to this share of the price
  topupMaxShare: 0.3,
  topupCooldown: 120,
  // golden customer: walks in every few minutes, tap for an ad and a big tip
  goldenEvery: [190, 300],
  goldenStay: 30,            // seconds it waits before walking off
  goldenRewardSec: 120,      // tip = this many seconds of current income
  goldenMinReward: 60,       // … but never less than this (× branch prices)
  // temporary helper: an extra carrier for a short time
  helperTime: 120,
  helperCooldown: 180,
  // forced (interstitial) ads: only at natural breaks
  interFirstAfter: 600,      // never in the first 10 minutes of play
  interEvery: 240,           // at least 4 minutes apart (any ad resets this)
  // starter pack pops up once, after this much play
  starterAfter: 900,
  starterCash: 5000,         // × branch cost multiplier
  // cash packs: a base amount, or this many seconds of income if bigger
  cashPacks: {
    cash_s: { base: 2000, sec: 7200 },     // ~2 hours of income
    cash_m: { base: 9000, sec: 28800 },    // ~8 hours
    cash_l: { base: 40000, sec: 172800 },  // ~2 days
  },
  // time warp: income of this many seconds, instantly
  warps: { warp_1: 3600, warp_4: 14400, warp_24: 86400 },
  // free outfit for watching ads
  beachAdsNeeded: 3,
};

// Store products. `id` is the product id to create in Google Play Console /
// App Store Connect; `price` is only shown in the browser build (the store
// build shows the store's localized price instead).
export const PRODUCTS = {
  starter:        { id: 'dfc_starter_pack',  price: '$1.99', type: 'once' },
  noads:          { id: 'dfc_remove_ads',    price: '$3.99', type: 'once' },
  x2:             { id: 'dfc_income_x2',     price: '$5.99', type: 'once' },
  cash_s:         { id: 'dfc_cash_small',    price: '$1.99', type: 'consumable' },
  cash_m:         { id: 'dfc_cash_medium',   price: '$4.99', type: 'consumable' },
  cash_l:         { id: 'dfc_cash_big',      price: '$9.99', type: 'consumable' },
  warp_1:         { id: 'dfc_warp_1h',       price: '$0.99', type: 'consumable' },
  warp_4:         { id: 'dfc_warp_4h',       price: '$2.99', type: 'consumable' },
  warp_24:        { id: 'dfc_warp_24h',      price: '$6.99', type: 'consumable' },
  outfit_captain: { id: 'dfc_outfit_captain', price: '$0.99', type: 'once' },
  outfit_pirate:  { id: 'dfc_outfit_pirate',  price: '$1.99', type: 'once' },
  outfit_shark:   { id: 'dfc_outfit_shark',   price: '$1.99', type: 'once' },
  outfit_gold:    { id: 'dfc_outfit_gold',    price: '$2.99', type: 'once' },
  theme_candy:    { id: 'dfc_theme_candy',    price: '$1.49', type: 'once' },
  theme_night:    { id: 'dfc_theme_night',    price: '$1.49', type: 'once' },
  deepsea:        { id: 'dfc_deep_sea',       price: '$4.99', type: 'once' },
  // ── premium extras (see premium.js) ──
  vip:            { id: 'dfc_vip_week',       price: '$2.99', type: 'sub' },        // 7-day Captain's Club
  pass:           { id: 'dfc_sea_pass',       price: '$4.99', type: 'season' },     // premium pass track
  pass_plus:      { id: 'dfc_sea_pass_plus',  price: '$9.99', type: 'season' },     // premium + 10 tiers
  piggy:          { id: 'dfc_piggy_bank',     price: '$2.99', type: 'consumable' }, // break the piggy bank
  rescue:         { id: 'dfc_quick_cash',     price: '$0.99', type: 'consumable' }, // "short on money" pop-up
  deal:           { id: 'dfc_daily_deal',     price: '$0.99', type: 'consumable' }, // once a day
  perk_helper:    { id: 'dfc_perk_helper',    price: '$3.99', type: 'once' },
  perk_turbo:     { id: 'dfc_perk_turbo',     price: '$1.99', type: 'once' },
  perk_night:     { id: 'dfc_perk_night',     price: '$2.99', type: 'once' },
  perk_cat:       { id: 'dfc_perk_cat',       price: '$2.99', type: 'once' },
  bundle_pro:     { id: 'dfc_bundle_boss',    price: '$9.99', type: 'once' },
  bundle_mega:    { id: 'dfc_bundle_legend',  price: '$19.99', type: 'once' },
  sea_fuel:       { id: 'dfc_sea_fuel',       price: '$0.99', type: 'consumable' },
  sea_bait:       { id: 'dfc_sea_bait',       price: '$1.99', type: 'consumable' },
};

// ─── premium extras ─────────────────────────────────────────
export const PREMIUM = {
  // Captain's Club (weekly)
  vipDays: 7, vipIncome: 1.5, vipGiftSec: 1800, vipSeaRate: 2,
  // piggy bank: a share of every sale drops in, up to a cap; break it to get it all
  piggyShare: 0.3, piggyCapSec: 2700, piggyMinBase: 3000, piggyMinFill: 0.4,
  // quick cash ("short on money"): covers what is missing with room to spare
  rescueMult: 1.5, rescueMinSec: 1200, stuckAfter: 1.6, stuckCooldown: 75,
  // permanent perks
  turboSpeed: 1.35, turboCap: 4, nightCap: 12 * 3600, nightRate: 2, catEvery: 0.12,
  // bundle values shown on the cards (what the parts cost on their own)
  bundleValue: { bundle_pro: '$24.95', bundle_mega: '$49.89' },
  // sea pass
  passTiers: 25, passXp: 120, passSeasonDays: 28, passEpoch: Date.UTC(2026, 11, 1), passPlusSkip: 10,
  xp: { sale: 1, golden: 10, legend: 25, build: 15 },
  // deep sea shop
  seaFuelPack: 5, seaBaitVoyages: 3,
  // pop-up offers: at most one this often (seconds of play)
  promoEvery: 480,
};
// pass rewards per tier (1-based). kinds: cash (sec of income), income (2× boost sec),
// turbo (speed + carry boost sec), warp (sec), fuel (voyages), bait (voyages), piggy (share of cap), outfit
export function passReward(tier, paid) {
  if (!paid) {
    if (tier === 25) return { kind: 'cash', v: 3600 };
    if (tier === 7 || tier === 19) return { kind: 'fuel', v: 1 };
    if (tier % 5 === 0) return { kind: 'income', v: 600 };
    return { kind: 'cash', v: 90 };
  }
  if (tier === 25) return { kind: 'outfit', v: 'diver' };
  if (tier === 24) return { kind: 'cash', v: 7200 };
  if (tier === 10) return { kind: 'warp', v: 14400 };
  if (tier === 12) return { kind: 'piggy', v: 0.5 };
  if (tier === 5 || tier === 15) return { kind: 'fuel', v: 3 };
  if (tier === 20) return { kind: 'bait', v: 2 };
  if (tier % 5 === 3) return { kind: 'turbo', v: 900 };
  return { kind: 'cash', v: 900 };
}

// Player outfits: how each one is unlocked
export const OUTFITS = [
  { id: 'default', free: true },
  { id: 'beach',   ads: true },               // watch MONEY.beachAdsNeeded ads
  { id: 'captain', product: 'outfit_captain' },
  { id: 'pirate',  product: 'outfit_pirate' }, // also in the starter pack
  { id: 'shark',   product: 'outfit_shark' },
  { id: 'gold',    product: 'outfit_gold' },
  { id: 'diver',   pass: true },                // Sea Pass: last premium reward
];
// Shop themes recolour the shop (palette overrides)
export const THEMES = [
  { id: 'classic', free: true, swatch: [0xe9553f, 0xffffff, 0x2fb3a6], pal: {} },
  { id: 'candy', product: 'theme_candy', swatch: [0xff7eb6, 0xfff4fa, 0x7fd8c4],
    pal: { awningA: 0xff7eb6, awningB: 0xfff4fa, trim: 0x6fcfba, floor: 0xffc6dc, floorLine: 0xf5adca, counter: 0x8fd8f0, register: 0xb79cff, registerDark: 0x8a6fe0 } },
  { id: 'night', product: 'theme_night', swatch: [0x2b3a67, 0xffc93c, 0x6c7aa8],
    pal: { awningA: 0x2b3a67, awningB: 0xffc93c, trim: 0x2b3a67, floor: 0x7d8bb8, floorLine: 0x6b79a6, counter: 0xffb42e, register: 0x7b8fd6, registerDark: 0x5466a8 } },
];

// ─── Deep Sea Expedition (paid mode, see sea.js) ────────────
// A short voyage on the golden boat: sail through fish shoals for combos and
// reel in legendary creatures for an album that adds income for good.
// Free players get one trial voyage; the `deepsea` product unlocks the mode.
export const SEA = {
  voyageTime: 75,          // seconds of sailing per voyage
  fuelMax: 3,              // voyages stored up
  fuelEvery: 600,          // one voyage refills every 10 minutes (offline too)
  arena: 54,               // radius of open sea the boat can sail
  speed: 10.5, accel: 1.7, turn: 3.0,
  shoals: 10,              // fish shoals on the water at once
  goldenShoal: 0.15,       // chance that a new shoal is golden
  shoalFish: [7, 11],
  goldenPoints: 4,         // a golden fish is worth this many fish
  catchR: 2.5,
  comboWindow: 4,          // seconds to reach the next shoal and keep the combo
  comboMax: 5,
  chestAt: [24, 50],       // treasure chests float up at these voyage times
  chestPoints: 45,
  // cash: every point pays this many seconds of current income,
  // but never less than minPointValue (× branch prices)
  secPerPoint: 0.22,
  minPointValue: 1,
  legendAt: [14, 44],      // legends surface at these voyage times …
  trialLegendAt: [8, 40],  // … sooner on the free trial
  legendSpeed: 1.6, legendFlee: 3.6, legendReach: 4.2,
  legendPoints: 160,       // first catch of a legend pays this many points …
  legendDupPoints: 240,    // … and catching it again pays more cash instead
  reelHits: 3, reelLives: 3,
  albumBonus: 0.10,        // extra income once the album is complete
  teaseFirst: 90,          // a golden fish leaps near the pier to tease the mode
  teaseEvery: [160, 260],
};
// The album. bonus = extra income forever once caught.
export const LEGENDS = [
  { id: 'goldtuna',   rarity: 'rare',   bonus: 0.03, weight: 10 },
  { id: 'rainbow',    rarity: 'rare',   bonus: 0.03, weight: 10 },
  { id: 'swordfish',  rarity: 'rare',   bonus: 0.03, weight: 9 },
  { id: 'kingcrab',   rarity: 'epic',   bonus: 0.05, weight: 6 },
  { id: 'octopus',    rarity: 'epic',   bonus: 0.05, weight: 6 },
  { id: 'manta',      rarity: 'epic',   bonus: 0.05, weight: 5 },
  { id: 'jelly',      rarity: 'mythic', bonus: 0.08, weight: 3 },
  { id: 'whaleshark', rarity: 'mythic', bonus: 0.08, weight: 2 },
];
// reel mini-game: gold zone width (share of the bar) and needle speed (bars per second)
export const RARITY = {
  rare:   { zone: 0.27, speed: 0.85 },
  epic:   { zone: 0.21, speed: 1.05 },
  mythic: { zone: 0.17, speed: 1.25 },
};
