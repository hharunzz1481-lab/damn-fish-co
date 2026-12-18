// ─── Store build settings: fill these in before the App Store release ─────────
// Until they are filled in the app runs with Google's TEST ad units (safe to tap)
// and without purchases (every buy button answers "not available").
export default {
  // RevenueCat → Project settings → API keys → the "Apple App Store" public key (starts with "appl_")
  revenueCatAppleKey: '',
  // AdMob → Apps → your iOS app → Ad units. Leave empty to use Google's test units.
  admob: {
    rewardedIos: '',
    interstitialIos: '',
  },
  // true while testing on your own phone: always shows Google test ads
  testAds: true,
};
