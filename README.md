# Damn Fish Co: Idle Fish Shop

A 3D idle/arcade shop game (Three.js). You run a little fish shop on a sunny pier:
catch fish → stock the ice counter → serve customers → collect cash → unlock more.

## Files

| File | What it does |
|---|---|
| `index.html`, `style.css` | Page, HUD and panels |
| `src/config.js` | **All balance numbers**: prices, timings, unlock costs, upgrade curves, branches |
| `src/i18n.js` | Texts. English is the default; Turkish can be picked in Settings |
| `src/game.js` | Game loop, player, customers, staff AI, markers, saving |
| `src/models.js` | Low-poly models built from simple shapes (no model files) |
| `src/ui.js` | HUD, upgrade & shop panels, modals, boost offers, the browser-build ad and purchase screens |
| `src/monetize.js` | **Ads and in-app purchases**: one place that talks to AdMob / RevenueCat in the store build |
| `src/premium.js` | Piggy bank, Captain's Club (VIP), Sea Pass, daily deal, forever perks, bundles and the "short on money" pop-up |
| `src/audio.js` | Synthesized sound effects |
| `native/` | App Store build only: AdMob + RevenueCat bridge (`bridge.js`) and the keys to fill in (`store-config.js`) |
| `ios/` | Xcode project (Capacitor) |
| `legal/` | Privacy policy and terms (English + Turkish), opened inside the game |
| `store/` | App Store guide, texts and screenshots |
| `lib/three.module.min.js` | Three.js r187 (MIT, see `lib/THREE-LICENSE.txt`), bundled so the game runs offline |

## Running locally

ES modules need a web server (opening the file directly will not work), for example:

```
npx serve .
```

## Ads and in-app purchases

Everything is wired and playable in the browser build: ads show a 2–3 second test screen and purchases
show a "test purchase" sheet (no money is charged). All numbers are in `MONEY` / `PRODUCTS` in `src/config.js`.

| Feature | Type | Where |
|---|---|---|
| 2× income for 3 min (then 4 min cooldown) | rewarded | yellow **2×** button under the shop button |
| Offline earnings ×3 | rewarded | "Welcome back" screen (also when the app comes back from the background) |
| Cover the missing money (≤30% of the price, 2 min cooldown) | rewarded | button over a build marker, gold button in Upgrades |
| Golden customer (every ~3–5 min, tip = 2 min of income) | rewarded | tap the crowned customer |
| Temporary helper (2 min, 3 min cooldown) | rewarded | Upgrades → Staff, and the boost bubble |
| Speed / carry / cash bag | rewarded | the boost bubble on the right (as before) |
| Forced ad | interstitial | only at natural breaks (after a build, after closing Upgrades with a purchase, after a new shop), never in the first 10 minutes, at least 4 minutes after any ad |
| Remove Ads, Starter Pack, Permanent 2× | one-time purchases | Shop → Offers (the starter pack also pops up once after 15 minutes) |
| Cash boxes, Time warp 1h / 4h / 24h | consumable purchases | Shop → Cash (amounts grow with your income) |
| Outfits (one free for watching 3 ads), shop themes | one-time purchases | Shop → Style |
| Deep Sea Expedition (`dfc_deep_sea`) | one-time purchase, first voyage free | ship button on the left, the golden boat at the end of the pier, Shop → Offers |
| Quick Cash (`dfc_quick_cash`, $0.99, 1.5× what is missing, at least 20 min of income) | consumable | **pops up by itself** 1.6 s after the player stands on a build marker without money, and when they tap an upgrade they cannot afford |
| Piggy Bank (`dfc_piggy_bank`, $2.99) | consumable | pink pig on the right: 30% of every sale fills it (up to 45 min of income), breakable from 40% |
| Captain's Club (`dfc_vip_week`, $2.99 / week) | subscription | gold crown on the right: +50% income, ads skipped with the reward, no forced ads, daily gift (30 min of income), deep sea refills 2× faster |
| Sea Pass Gold / Gold +10 tiers (`dfc_sea_pass`, `dfc_sea_pass_plus`) | per 28-day season | blue ticket on the right: 25 tiers, XP from sales, builds, golden customers and legends; free and gold reward tracks, Deep Diver outfit at tier 25 |
| Daily Deal (`dfc_daily_deal`, $0.99) | consumable, once a day | red tag on the right: chest / turbo rush / time warp / sailor kit, rotating daily |
| Golden Helper, Turbo Sneakers, Night Shift, Shop Cat | one-time purchases ($1.99–3.99) | Shop → Offers → Forever perks (also offered when customers storm out) |
| Boss Bundle ($9.99), Legend Bundle ($19.99) | one-time purchases | Shop → Offers, and timed pop-ups |
| Fuel Barrels (+5 voyages), Legend Bait (3 voyages of new legends only) | consumable | deep sea menu and Shop → Offers |

The big gold-pink **SHOP** button on the left opens everything. Pop-ups are spaced at least 8 minutes apart, each
timed offer shows once, and none appears in the first minutes, while an ad plays or at sea.

### Deep Sea Expedition (paid mode)

A 75-second arcade voyage on a golden boat: steer through fish shoals (combo up to ×5), grab treasure chests,
and hunt 8 legendary sea creatures with a timing mini-game (tap when the needle is in the gold zone, 3 hits, 3 lives).
Every legend caught for the first time adds a permanent income bonus (+3% / +5% / +8% by rarity, +10% more for the full
album, +50% in total). The voyage pays out in cash scaled to the player's income (`SEA` in `src/config.js`).

- **Before buying:** one free voyage (always meets two legends), then the album and the mode stay visible with a
  "Unlock" button. A golden fish now and then leaps out of the sea next to the pier to make players curious.
- **After buying:** 3 voyage charges, one refills every 10 minutes; a rewarded ad refills one more.
  Leaving within the first seconds without catching anything gives the charge back.
- Album, charges and ownership live in `dfc_meta_v1` (`meta.sea`), so they survive "Reset progress".

Purchases are stored apart from the game save (`dfc_meta_v1`), so "Reset progress" keeps them.
The game pauses while an ad plays.

### App Store build (ready)

The iOS project is already set up with Capacitor 9 (`ios/`, Swift Package Manager, no CocoaPods):
`native/bridge.js` connects the game to AdMob and RevenueCat, `npm run ios` builds `www/` and copies it into
the Xcode project (needs Node 24). The step-by-step submission guide, store texts (TR/EN), product table,
privacy answers and screenshots are in **`store/APP_STORE.md`** and `store/screenshots/`.
Privacy policy and terms ship inside the app in `legal/`.

### Store build: connecting the real SDKs (how the bridge works)

Wrap the game with Capacitor and define `window.DFCNative` **before** `src/game.js` loads
(for example in a small script tag in `index.html`). `src/monetize.js` uses it automatically:

```js
window.DFCNative = {
  ads: {
    rewarded: async (placement) => true /* AdMob rewarded: resolve true only on the reward callback */,
    interstitial: async () => {} /* AdMob interstitial: resolve when it is closed */,
  },
  iap: {
    buy: async (productId) => true /* RevenueCat purchase: true when it succeeds */,
    restore: async () => ['dfc_remove_ads' /* product ids the account owns */],
    prices: async (ids) => ({ dfc_remove_ads: '₺129,99' /* localized price strings */ }),
  },
};
```

Suggested plugins: `@capacitor-community/admob` (ads, also shows Google's UMP consent form for the EU and the
iOS tracking prompt) and `@revenuecat/purchases-capacitor` (purchases and restore). Create the product ids from
`PRODUCTS` in `src/config.js` in Google Play Console and App Store Connect: `starter`, `noads`, `x2`, `deepsea`, perks,
bundles, outfits and themes as non-consumable; cash boxes, time warps, quick cash, piggy bank, daily deal, fuel and bait as
consumable; `dfc_vip_week` as an auto-renewing weekly subscription; the Sea Pass as a non-consumable per season
(or a consumable that the game ties to the season). `restore()` should also return the subscription id while it is active.

## Before the store release

- **Packaging:** wrap the folder with Capacitor (`npx cap add android` / `npx cap add ios`). iOS builds need a Mac or a cloud build service.
- **Saving:** progress is stored in `localStorage` (works inside Capacitor's WebView).
- Privacy policy, GDPR consent (UMP) and the iOS tracking prompt are required once real ads are added.
  Do not mark the game as "designed for children": ads in kids' apps follow much stricter rules.
- Apple requires the "Restore purchases" button: it is in Settings and at the bottom of the shop.

## Customer models
`assets/customers/*.json` are 10 customer types generated with Tripo (Smart Mesh, ~1k triangles,
textures shrunk to 256px webp). They are glTF files saved as `.json` with embedded data because the
artifact host does not serve `.glb`; `GLTFLoader` reads them the same way. If they fail to load,
customers fall back to the primitive characters.
