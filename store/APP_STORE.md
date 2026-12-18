# App Store'a çıkış rehberi: Damn Fish Co: Idle Fish Shop

Bu klasördeki her şey App Store Connect'e girilecek bilgiler ve gönderim adımlarıdır.
Proje tarafında yapılabilecek her şey hazır: iOS Xcode projesi (`ios/`), reklam ve satın alma köprüsü
(`native/`), ikon ve açılış ekranı, gizlilik politikası ve kullanım şartları (`legal/`), ekran görüntüleri
(`store/screenshots/`). Aşağıda **senin yapman gerekenler** sırayla yazıyor.

---

## 1. Hesaplar (bir kere)

1. **Apple Developer Program** üyeliği (yıllık 99 $): developer.apple.com/programs
2. **App Store Connect → Agreements, Tax, and Banking:** "Paid Apps" sözleşmesini imzala, banka ve vergi
   bilgilerini gir. **Bu bitmeden uygulama içi satın alımlar çalışmaz.**
3. **Google AdMob** hesabı: admob.google.com → "Apps → Add app → iOS".
   - Uygulama kimliğini (`ca-app-pub-…~…`) not al.
   - İki reklam birimi oluştur: **Rewarded** (ödüllü) ve **Interstitial** (geçiş). Kimliklerini (`ca-app-pub-…/…`) not al.
   - "Privacy & messaging" bölümünden **GDPR mesajını** ve **IDFA açıklama mesajını** oluştur ve yayınla.
   - App Store'a çıktıktan sonra AdMob'da uygulamayı App Store kaydına bağla (app-ads.txt için bir web sitesi gerekir).
4. **RevenueCat** hesabı (ücretsiz başlar): app.revenuecat.com → yeni proje → iOS uygulaması ekle.
   - App Store Connect'ten "In-App Purchase Key" (P8) oluşturup RevenueCat'e yükle.
   - Aşağıdaki tablodaki tüm ürünleri RevenueCat'e de ekle.
   - "API keys" bölümündeki **Apple public key**'i (`appl_…`) not al.

## 2. Projeye girilecek 4 bilgi

| Nereye | Ne |
|---|---|
| `native/store-config.js` → `revenueCatAppleKey` | RevenueCat Apple public key (`appl_…`) |
| `native/store-config.js` → `admob.rewardedIos`, `admob.interstitialIos` | AdMob reklam birimi kimlikleri |
| `native/store-config.js` → `testAds` | Kendi telefonunda denerken `true`, **mağazaya gönderirken `false`** |
| `ios/App/App/Info.plist` → `GADApplicationIdentifier` | AdMob **uygulama** kimliği (şu an Google'ın test kimliği yazılı) |

Ayrıca:
- **Paket kimliği (Bundle ID):** `com.damnfishco.idlefishshop`. Değiştirmek istersen hem `capacitor.config.json` → `appId`
  hem de Xcode → App target → Signing & Capabilities kısmında değiştir. Apple'da bir kere kayıt olunca değişmez.
- `legal/privacy.html` ve `legal/terms.html` içindeki sarı işaretli **[GELİŞTİRİCİ ADI]** ve **[İLETİŞİM E-POSTASI]**
  yerlerini doldur.
- **Gizlilik politikasını internette yayınla** (App Store Connect bir adres ister). En kolayı: GitHub Pages,
  Netlify veya kendi siten. `legal/` klasörünü olduğu gibi yükle; adres `…/privacy.html` olur.
  (Oyun içinde aynı sayfalar uygulamanın içinden açılıyor, internet gerekmiyor.)

## 3. Derleme (Mac + Xcode gerekir)

iOS uygulamaları yalnızca macOS'ta Xcode ile derlenip imzalanabilir. Mac yoksa bulut derleme servisleri
(Codemagic, Ionic Appflow, ya da GitHub Actions'ın macOS makineleri) aynı işi yapar.

```bash
npm install
npm run ios          # www/ klasörünü hazırlar ve ios/ projesine kopyalar (Node 24 gerekir)
npx cap open ios     # Xcode'u açar
```

Xcode'da:
1. **App** target → **Signing & Capabilities** → Team: kendi geliştirici hesabın. "Automatically manage signing" açık kalsın.
2. Aynı ekranda **+ Capability → In-App Purchase** ekle.
3. Üstte cihaz olarak **Any iOS Device (arm64)** seç → **Product → Archive**.
4. Organizer açılınca **Distribute App → App Store Connect → Upload**.
5. Birkaç dakika sonra yapı App Store Connect → TestFlight'ta görünür. Önce **TestFlight ile kendi telefonunda dene**:
   reklamlar (test reklamı), satın alma (Sandbox hesabıyla), "Satın alımları geri yükle".

Sürüm numarası: Xcode → App target → General → Version (1.0) ve Build (her yüklemede 1 artır).

## 4. App Store Connect: uygulama kaydı

- **Apps → + → New App:** Platform iOS, ad, birincil dil, paket kimliği, SKU (ör. `dfc-ios-1`).
- **Kategori:** Games → birincil **Simulation**, ikincil **Casual**.
- **Fiyat:** Ücretsiz.
- **Yaş derecelendirmesi** (anket cevapları): hepsi "None", sadece
  "Profanity or Crude Humor": **Infrequent/Mild** (isimde "Damn" geçiyor). Reklamlar "General" içerikle sınırlı.
  "Unrestricted web access": No. "Gambling": No. "Loot boxes / contests": No. Sonuç büyük ihtimalle **9+** olur.
- **Gizlilik politikası URL'si:** 2. adımda yayınladığın adres.
- **Destek URL'si:** gizlilik sayfasıyla aynı site olabilir (bir iletişim e-postası yazan sayfa yeterli).

### App Privacy (Uygulama Gizliliği) anketi

"Do you or your third-party partners collect data?" → **Yes**. İşaretlenecekler:

| Veri türü | Kullanım | Kimliğe bağlı mı | İzleme (tracking) için mi |
|---|---|---|---|
| Identifiers → **Device ID** (IDFA) | Third-Party Advertising | Hayır | **Evet** |
| Usage Data → **Advertising Data** | Third-Party Advertising, Analytics | Hayır | **Evet** |
| Location → **Coarse Location** | Third-Party Advertising | Hayır | **Evet** |
| Diagnostics → **Crash Data**, **Performance Data** | App Functionality, Analytics | Hayır | Hayır |
| Purchases → **Purchase History** | App Functionality | Hayır | Hayır |
| Identifiers → **User ID** (RevenueCat rastgele kimliği) | App Functionality | Hayır | Hayır |

(Bu, Google AdMob ve RevenueCat'in kendi beyanlarına göre hazırlandı. İkisinin güncel "App Store privacy"
sayfalarına bir kez göz at; değişiklik olursa ona uy.)

## 5. Uygulama içi satın alımlar

App Store Connect → uygulaman → **Monetization → In-App Purchases** (ve abonelik için **Subscriptions**).
Kimlikler **birebir aynı** olmalı. Her ürüne en az İngilizce ad + açıklama ve bir **inceleme ekran görüntüsü**
(o ürünün oyundaki kartı) gerekir.

| Ürün kimliği (Product ID) | Fiyat | Apple türü |
|---|---|---|
| `dfc_starter_pack` | $1.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_remove_ads` | $3.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_income_x2` | $5.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_cash_small` | $1.99 | Consumable (Tüketilebilir) |
| `dfc_cash_medium` | $4.99 | Consumable (Tüketilebilir) |
| `dfc_cash_big` | $9.99 | Consumable (Tüketilebilir) |
| `dfc_warp_1h` | $0.99 | Consumable (Tüketilebilir) |
| `dfc_warp_4h` | $2.99 | Consumable (Tüketilebilir) |
| `dfc_warp_24h` | $6.99 | Consumable (Tüketilebilir) |
| `dfc_outfit_captain` | $0.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_outfit_pirate` | $1.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_outfit_shark` | $1.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_outfit_gold` | $2.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_theme_candy` | $1.49 | Non-Consumable (Tüketilmeyen) |
| `dfc_theme_night` | $1.49 | Non-Consumable (Tüketilmeyen) |
| `dfc_deep_sea` | $4.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_vip_week` | $2.99 | Auto-Renewable Subscription (Otomatik yenilenen abonelik), süre: 1 hafta |
| `dfc_sea_pass` | $4.99 | Consumable (Tüketilebilir) – sezonluk |
| `dfc_sea_pass_plus` | $9.99 | Consumable (Tüketilebilir) – sezonluk |
| `dfc_piggy_bank` | $2.99 | Consumable (Tüketilebilir) |
| `dfc_quick_cash` | $0.99 | Consumable (Tüketilebilir) |
| `dfc_daily_deal` | $0.99 | Consumable (Tüketilebilir) |
| `dfc_perk_helper` | $3.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_perk_turbo` | $1.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_perk_night` | $2.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_perk_cat` | $2.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_bundle_boss` | $9.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_bundle_legend` | $19.99 | Non-Consumable (Tüketilmeyen) |
| `dfc_sea_fuel` | $0.99 | Consumable (Tüketilebilir) |
| `dfc_sea_bait` | $1.99 | Consumable (Tüketilebilir) |

- **Abonelik:** önce bir "Subscription Group" oluştur (ör. "Captain's Club"), `dfc_vip_week` ürününü içine
  koy, süre **1 Week**. Abonelik ekranında fiyat, süre, otomatik yenileme açıklaması ve Gizlilik/Kullanım Şartları
  linkleri oyunda zaten var (Apple'ın 3.1.2 kuralı).
- App Store Connect → uygulama bilgileri → **License Agreement**: Apple'ın standart EULA'sı kalabilir
  (oyundaki "Kullanım Şartları" sayfası ona link veriyor). Abonelik olduğu için açıklama metninin sonuna
  Kullanım Şartları linkini de ekle (aşağıdaki metinde var, adresi doldur).
- **İlk sürümde** satın alımları sürümle birlikte incelemeye gönder: sürüm sayfasında "In-App Purchases and
  Subscriptions" bölümünden hepsini seç.

## 6. Ekran görüntüleri

`store/screenshots/` → `tr-1…5.png` ve `en-1…5.png`, boyut **1320 × 2868** (iPhone 6.9").
App Store Connect'te Türkçe sayfaya `tr-*`, İngilizce sayfaya `en-*` yüklenir. Diğer iPhone boyutlarını Apple
bunlardan otomatik üretir. Uygulama **yalnızca iPhone** olarak ayarlı (iPad ekran görüntüsü gerekmez;
iPad'lerde iPhone uygulaması olarak çalışır).

## 7. Mağaza metinleri

### Türkçe

**Ad (30):** Damn Fish Co: Idle Fish Shop
**Alt başlık (30):** Dükkanını büyüt, zengin ol
**Tanıtım metni (170):** Sahilin en çılgın balıkçısı ol! Balık yakala, pişir, sat; çalışan tut, yeni dükkanlar aç. Derin denizde 8 efsanevi canlı seni bekliyor!
**Anahtar kelimeler (100):** balık,dükkan,idle,boşta,tycoon,patron,simülasyon,balıkçı,deniz,kasa,restoran,zengin,market,iş

**Açıklama:**
```
Küçük bir sahil tezgahından koca bir balık imparatorluğuna!

Damn Fish Co'da balıkları yakala, tezgaha diz, müşterilere sat ve paraları topla. Kazandıkça yeni tezgahlar, tuzaklar ve ızgaralar aç, çalışanlar tut, dükkanını büyüt. Sen yokken bile çalışanların satış yapmaya devam eder!

• Rahatlatıcı ve bağımlılık yapan "idle tycoon" oynanış
• Balık yakala, pişir, sat: her şey tek parmakla
• Kasiyer ve taşıyıcı tut, hızlarını ve kapasitelerini yükselt
• Yeni şubeler aç: her biri daha büyük, daha kazançlı
• Altın müşteriler, sürpriz bonuslar ve günlük fırsatlar
• Derin Deniz Seferi: altın teknenle açık denize çık, kombo yap ve 8 efsanevi deniz canlısını albümüne ekle
• Kıyafetler ve dükkan temalarıyla tarzını yansıt
• İnternet olmadan da oynanır

Oyun ücretsizdir; isteğe bağlı uygulama içi satın alımlar ve reklamlar içerir.

Kaptanlar Kulübü haftalık otomatik yenilenen bir aboneliktir. Ödeme Apple Kimliği hesabından alınır, dönem bitmeden en az 24 saat önce iptal edilmezse yenilenir. App Store hesap ayarlarından yönetebilir veya iptal edebilirsin.
Gizlilik Politikası: [GİZLİLİK ADRESİ]
Kullanım Şartları: https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
```

**Bu sürümdeki yenilikler:** İlk sürüm! Sahilin en lezzetli balık dükkanına hoş geldin.

### English

**Name (30):** Damn Fish Co: Idle Fish Shop
**Subtitle (30):** Grow your fish shop empire
**Promotional text (170):** Become the wildest fishmonger on the beach! Catch, cook and sell fish, hire staff and open new shops. 8 legendary sea creatures await in the deep sea!
**Keywords (100):** fish,shop,idle,tycoon,store,simulator,fishing,restaurant,cashier,manager,business,beach,money,market

**Description:**
```
From a tiny beach stall to a fish empire!

In Damn Fish Co you catch fish, stock the counter, sell to customers and collect the cash. Unlock new counters, traps and grills, hire staff and grow your shop. Your staff keep selling even while you are away!

• Relaxing, satisfying idle tycoon gameplay
• Catch, cook and sell, all with one finger
• Hire cashiers and carriers, upgrade their speed and capacity
• Open new branches, each bigger and richer than the last
• Golden customers, surprise boosts and daily deals
• Deep Sea Expedition: sail your golden boat into the open sea, chain combos and collect 8 legendary sea creatures
• Outfits and shop themes to show your style
• Plays offline

The game is free to play and contains optional in-app purchases and ads.

Captain's Club is a weekly auto-renewing subscription. Payment is charged to your Apple ID account and it renews unless cancelled at least 24 hours before the end of the period. Manage or cancel it in your App Store account settings.
Privacy Policy: [PRIVACY URL]
Terms of Use: https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
```

**What's New:** First release! Welcome to the tastiest fish shop on the beach.

## 8. İnceleme notu (App Review Information → Notes)

```
No account or login is needed. All in-app purchases can be found in the pink "SHOP" button on the left
(Offers / Cash / Style tabs) and in the four round buttons under the money counter (Piggy Bank, Sea Pass,
Captain's Club subscription, Daily Deal). The Deep Sea Expedition can be tried once for free from the ship
button on the left. "Restore purchases" is in Settings (gear button) and at the bottom of the shop.
Ads are shown with Google AdMob; the App Tracking Transparency prompt appears at first launch.
```

## 9. Göndermeden önce son kontrol

- [ ] `native/store-config.js` doldu, `testAds: false`
- [ ] `Info.plist` içinde kendi `GADApplicationIdentifier`'ın var
- [ ] `legal/` sayfalarındaki sarı yerler dolduruldu ve gizlilik sayfası internette
- [ ] Paid Apps sözleşmesi, banka ve vergi bilgileri tamam
- [ ] Tüm satın alım ürünleri App Store Connect'te ve RevenueCat'te aynı kimliklerle var, durumları "Ready to Submit"
- [ ] TestFlight'ta: reklam izlenince ödül geliyor, Sandbox hesabıyla bir satın alım ve "Geri yükle" çalışıyor,
      abonelik alınınca VIP açılıyor
- [ ] Ekran görüntüleri, metinler, yaş derecelendirmesi, App Privacy anketi girildi
- [ ] Sürüm sayfasında satın alımlar seçildi → **Submit for Review**
