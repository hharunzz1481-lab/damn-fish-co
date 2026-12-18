// Store build only: connects src/monetize.js to AdMob (ads) and RevenueCat (purchases).
// Bundled by scripts/build-web.mjs into www/native.js, which runs before the game starts.
import { Capacitor } from '@capacitor/core';
import { AdMob, RewardAdPluginEvents, InterstitialAdPluginEvents, AdmobConsentStatus, MaxAdContentRating } from '@capacitor-community/admob';
import { Purchases, PRODUCT_CATEGORY } from '@revenuecat/purchases-capacitor';
import CFG from './store-config.js';

// Google's public test ad units for iOS
const TEST = { rewarded: 'ca-app-pub-3940256099942544/1712485313', interstitial: 'ca-app-pub-3940256099942544/4411468910' };
const SUBS = ['dfc_vip_week'];

if (Capacitor.isNativePlatform()) {
  const ios = Capacitor.getPlatform() === 'ios';
  const unit = (k) => (CFG.testAds ? '' : (ios ? CFG.admob[k + 'Ios'] : '')) || TEST[k];

  // ─── ads ─────────────────────────────────────────────────
  // consent (GDPR / UMP) first, then the iOS tracking question, then the SDK
  const adsReady = (async () => {
    try {
      const info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) await AdMob.showConsentForm();
    } catch (e) { /* no consent form needed or offline */ }
    try {
      if (ios) { const s = await AdMob.trackingAuthorizationStatus(); if (s.status === 'notDetermined') await AdMob.requestTrackingAuthorization(); }
    } catch (e) { /* older iOS */ }
    await AdMob.initialize({ initializeForTesting: !!CFG.testAds, maxAdContentRating: MaxAdContentRating.General });
  })().catch(() => {});

  // one ad at a time: wait for the "closed" event, remember whether the reward came
  function showAd(prepare, show, ev) {
    return new Promise(async (resolve) => {
      let rewarded = false, done = false; const hs = [];
      const finish = () => { if (done) return; done = true; hs.forEach((h) => h.remove()); resolve(rewarded); };
      try {
        await adsReady;
        if (ev.reward) hs.push(await AdMob.addListener(ev.reward, () => { rewarded = true; }));
        hs.push(await AdMob.addListener(ev.closed, finish));
        hs.push(await AdMob.addListener(ev.failed, finish));
        await prepare();
        await show();
      } catch (e) { finish(); }
    });
  }

  // ─── purchases ───────────────────────────────────────────
  const storeOn = !!CFG.revenueCatAppleKey && ios;
  const storeReady = storeOn ? Purchases.configure({ apiKey: CFG.revenueCatAppleKey }).catch(() => {}) : Promise.resolve();
  const products = {};
  async function loadProducts(ids) {
    await storeReady;
    const subs = ids.filter((i) => SUBS.includes(i)), rest = ids.filter((i) => !SUBS.includes(i));
    const lists = await Promise.all([
      rest.length ? Purchases.getProducts({ productIdentifiers: rest, type: PRODUCT_CATEGORY.NON_SUBSCRIPTION }) : { products: [] },
      subs.length ? Purchases.getProducts({ productIdentifiers: subs, type: PRODUCT_CATEGORY.SUBSCRIPTION }) : { products: [] },
    ]);
    for (const l of lists) for (const p of l.products || []) products[p.identifier] = p;
  }
  // product ids the account owns: one-time purchases ever made + subscriptions still running
  const owned = (ci) => [...new Set([...(ci.nonSubscriptionTransactions || []).map((t) => t.productIdentifier), ...(ci.activeSubscriptions || [])])];

  window.DFCNative = {
    native: true,
    ads: {
      rewarded: () => showAd(
        () => AdMob.prepareRewardVideoAd({ adId: unit('rewarded'), isTesting: !!CFG.testAds }),
        () => AdMob.showRewardVideoAd(),
        { reward: RewardAdPluginEvents.Rewarded, closed: RewardAdPluginEvents.Dismissed, failed: RewardAdPluginEvents.FailedToShow }),
      interstitial: () => showAd(
        () => AdMob.prepareInterstitial({ adId: unit('interstitial'), isTesting: !!CFG.testAds }),
        () => AdMob.showInterstitial(),
        { closed: InterstitialAdPluginEvents.Dismissed, failed: InterstitialAdPluginEvents.FailedToShow }),
    },
    iap: {
      available: () => storeOn,
      buy: async (id) => {
        if (!storeOn) return false;
        try {
          if (!products[id]) await loadProducts([id]);
          const p = products[id]; if (!p) return false;
          await Purchases.purchaseStoreProduct({ product: p });
          return true;
        } catch (e) { return false; } // cancelled or failed: nothing is granted
      },
      restore: async () => {
        if (!storeOn) return [];
        await storeReady;
        const { customerInfo } = await Purchases.restorePurchases();
        return owned(customerInfo);
      },
      // silent check at start (no Apple ID prompt): running subscriptions and when they end
      subscriptions: async () => {
        if (!storeOn) return {};
        await storeReady;
        const { customerInfo } = await Purchases.getCustomerInfo();
        const out = {};
        for (const id of customerInfo.activeSubscriptions || []) { const d = (customerInfo.allExpirationDates || {})[id]; out[id] = d ? Date.parse(d) : Date.now() + 86400e3; }
        return out;
      },
      prices: async (ids) => {
        if (!storeOn) return {};
        try { await loadProducts(ids); } catch (e) { return {}; }
        const out = {}; for (const id of ids) if (products[id]) out[id] = products[id].priceString;
        return out;
      },
    },
    privacyOptions: async () => { try { await adsReady; await AdMob.showPrivacyOptionsForm(); } catch (e) { /* not required here */ } },
  };
}
