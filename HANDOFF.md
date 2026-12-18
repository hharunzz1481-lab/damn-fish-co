# DEVİR NOTU: Damn Fish Co: Idle Fish Shop

> Bu dosya, projeyi devralacak yeni Claude oturumu için yazıldı. Önce bunu baştan sona oku.
> Son güncelleme: 18 Aralık 2026.

---

## 0. Kullanıcıyla çalışma kuralları (ÇOK ÖNEMLİ)

- **Kullanıcıya HER ZAMAN Türkçe cevap ver.** İngilizce cevap verildiğinde çok sinirlendi ("la türkçe konuş beni delirtme").
  Kod, kod yorumları, commit mesajları ve README İngilizce; kullanıcıya yazılan her şey Türkçe.
- Kullanıcı **çok özen** istiyor ("çok özen hallet bitir yoksa projeyi silicem"). İşi yarım bırakma; her değişikliği
  tarayıcıda (Playwright) dene, ekran görüntülerine bakarak kontrol et, sonra teslim et.
- Kullanıcı teknik değil ve kısa mesajlar yazıyor ("naptın", "aç"). Ne yaptığını sade Türkçe ile, kısa kısa anlat.
- Oyundaki tüm metinler **İngilizce + Türkçe** (src/i18n.js). Yeni bir metin eklersen ikisine de ekle.
- Kullanıcının tercihi: oyun/3D işlerinde **Poly Haven** (modeller, HDRI, dokular) kullanılması. Not: bu oyun şu ana
  kadar modelleri koddan (basit şekillerle) üretiyor, müşteriler ise küçük glTF-benzeri JSON + webp dokulardan geliyor.

## 1. Proje ne?

Three.js (r187) ile yapılmış, mobil öncelikli bir **idle / arcade balıkçı dükkanı** oyunu. Oyuncu sahilde balık
yakalar, tezgaha dizer, müşterilere satar, parayla yeni tezgah/tuzak/ızgara açar, çalışan tutar, yeni şubelere geçer.
Ekstra ücretli mod: **Derin Deniz Seferi** (tekneyle 75 saniyelik arcade sefer, 8 efsanevi deniz canlısı albümü).

- Derleme adımı YOK: düz ES modülleri, `index.html` içinde importmap ile `three`. Herhangi bir statik sunucuyla açılır.
- Kaydetme: `localStorage`
  - `dfc_save_v1`: oyun kaydı (S nesnesi). "İlerlemeyi sıfırla" bunu siler.
  - `dfc_meta_v1`: satın alımlar, reklam sayaçları, deniz albümü, VIP, pasaport vb. (Mon.meta). Sıfırlamada **silinmez**.

## 2. Nerede duruyor?

| Ne | Nerede |
|---|---|
| GitHub (gizli) | `hharunzz1481-lab/damn-fish-co`, dal `main` |
| Oynanabilir web hali (artifact) | https://claude.ai/artifact/TuBt9Qdk9oyvNwU7zEwkvi (slug `d9d6fcc3-2d01-4bf0-a88b-42586a7aed17`, son sürüm `1797457562-48d2`). Bu artifact kullanıcının eski Claude hesabında/oturumunda; yeni oturum erişemeyebilir. Erişemiyorsan yeni bir artifact oluştur. |
| Zip | Kullanıcıya verildi (proje kökü, `node_modules` ve `www` hariç) |

## 3. Dosyalar

| Dosya | Görev |
|---|---|
| `index.html`, `style.css` | Sayfa, HUD, paneller, tüm CSS (tek dosya) |
| `src/config.js` | **Tüm denge sayıları**: ECON, BRANCHES, UNLOCKS, UPGRADES, MONEY (reklam ayarları), PRODUCTS (30 ürün), PREMIUM, passReward(), OUTFITS, THEMES, SEA, LEGENDS, RARITY |
| `src/game.js` (~1870 satır) | Ana döngü, oyuncu, müşteriler, çalışan yapay zekası, inşa noktaları (marker), kayıt, reklam/satın alma akışları, teklif tetikleyicileri |
| `src/premium.js` | Kumbara, Kaptanlar Kulübü (VIP), Deniz Pasaportu, Günün Fırsatı, kalıcı avantajlar, paketler, "Biraz mı eksik?" kurtarma kartı; `#promo` kartı ve sağdaki 4 HUD butonu |
| `src/monetize.js` | Reklam + satın alma soyutlaması (`Mon.*`). Tarayıcıda sahte reklam/satın alma ekranı, mağaza derlemesinde `window.DFCNative` |
| `src/sea.js`, `src/sea-art.js` | Derin Deniz Seferi modu |
| `src/ui.js` | HUD, yükseltme/mağaza/ayarlar panelleri, modallar, ikonlar (SVG), kıyafet çizimleri, gizlilik/şartlar penceresi |
| `src/models.js` | Basit şekillerden low-poly modeller (oyuncu, kıyafetler, kedi, tezgahlar…) |
| `src/i18n.js` | Metinler `STRINGS.en` / `STRINGS.tr`; `t(key, vars)` → `{n}` gibi değişkenler |
| `src/audio.js` | Sentezlenmiş sesler |
| `lib/` | three.module.min.js (r187) ve glTF yükleyici |
| `assets/customers/` | 10 müşteri modeli (json + webp) |
| `fonts/` | Titan One + Fredoka (OFL), dışarıdan istek yok |
| `native/bridge.js` | **Sadece mağaza derlemesi**: AdMob + RevenueCat köprüsü → `window.DFCNative` |
| `native/store-config.js` | Doldurulacak anahtarlar (RevenueCat, AdMob birimleri, testAds) |
| `scripts/build-web.mjs` | `www/` üretir, esbuild ile `native.js` paketler, index.html'e ekler |
| `capacitor.config.json` | appId `com.damnfishco.idlefishshop`, webDir `www` |
| `ios/` | Capacitor 9 Xcode projesi (Swift Package Manager, CocoaPods yok). Yalnızca iPhone (TARGETED_DEVICE_FAMILY=1) |
| `legal/` | privacy.html, terms.html (EN+TR, `#tr`/`#en` ile dil seçilir), oyun içinde iframe ile açılır |
| `resources/` | icon-only.png (1024, alfa yok), splash.png (2732) → `@capacitor/assets` ile iOS'a üretildi |
| `store/APP_STORE.md` | **App Store gönderim rehberi** (Türkçe): hesaplar, anahtarlar, Xcode, ürün tablosu, gizlilik anketi, metinler TR/EN, inceleme notu, kontrol listesi |
| `store/screenshots/` | tr-1..5, en-1..5 (1320×2868, iPhone 6.9") |
| `tests/*.cjs` | Playwright test betikleri (aşağıda) |
| `README.md` | İngilizce teknik README (monetizasyon tablosu dahil) |

## 4. Önemli kod kalıpları

- Ana döngü: `if (Sea.isActive()) Sea.update(dt) else update(dt)`.
- game.js yardımcıları: `watchAd(placement, label, onReward)`, `cashRain(amount)`, `addMoney`, `nice()` (yuvarlama),
  `incomeRate()`, `packAmount(k)`, `boosts {speed, cap, income, incomeCd, helperCd, topupCd}`, `grant(key, restore)`
  (satın alma sonrası ödül; önce `Prem.grant` dener), `grantBase`, `applyPerks`, `buyProduct(key)`.
- UI: `UI.modal`, `UI.toast`, `UI.fmt` (1.2K), `UI.dur(sec)`, `UI.clock` (sadece m:ss; premium.js'in kendi `hms()`'i var).
- `Mon.buy(key, title)` → Promise<bool>. `Mon.rewarded`, `Mon.interstitial`, `Mon.priceOf`, `Mon.restore`,
  `Mon.syncSubs` (abonelik bitiş tarihini mağazadan alır), `Mon.isNative()`, `Mon.skipAd()` (VIP için).
- `Prem.init(ctx)` game.js açılışında çağrılır; ctx ile game.js fonksiyonlarını alır (nice, incomeRate, cashRain,
  boost, seaFuel, seaBait, giveOutfit, applyPerks, grantBase, buy, openShop…).
- Test kancası: tarayıcı derlemesinde `window.__dfc` (S, W, player, Mon, Prem, Sea, boosts, timeScale, showRescue,
  angryAt, offlineEarnings, buyUpgrade…). **Mağaza (native) derlemesinde kapalı.**
- Dil değiştirince `relabel()` zinciri: `Sea.relabel(); Prem.relabel(); labelShop();`.

## 5. Monetizasyon (hepsi çalışıyor ve test edildi)

**Reklamlar:** 2× gelir (3 dk), çevrimdışı kazanç ×3, eksik parayı tamamla, altın müşteri, geçici yardımcı,
hız/taşıma/para çantası baloncuğu; zorunlu (interstitial) reklam yalnızca doğal molalarda, ilk 10 dk yok, en az 4 dk arayla.

**30 ürün** (`PRODUCTS` in config.js; kimlikler `dfc_…`): başlangıç paketi, reklamları kaldır, kalıcı 2×,
para kutuları, zaman atlama, kıyafetler, temalar, Derin Deniz, VIP (haftalık abonelik), Deniz Pasaportu (+10 seviyeli
versiyon), Kumbara, Hızlı Para, Günün Fırsatı, 4 kalıcı avantaj (Altın Çırak, Turbo Ayakkabı, Gece Vardiyası,
Dükkan Kedisi), Patron Paketi, Efsane Paket, Yakıt Varili, Efsane Yemi. Tam tablo: `store/APP_STORE.md` §5.

**Oyuncu takılınca anında teklif** (kullanıcının özel isteği):
- Parası yetmeyen bir inşa noktasında 1,6 sn durursa "Biraz mı eksik?" kartı (`showRescue`, 75 sn bekleme).
- Pahalı yükseltmeye dokununca aynı kart, beklemesiz (`fromPanel=true`).
- 90 sn'de 3 müşteri kızıp giderse Altın Çırak → Turbo → VIP teklifi (`checkAngry`, 300 sn arayla).
- Zamanlı teklifler (`showPromo`): kumbara dolunca, pasaport, Patron Paketi (25. dk), VIP (40. dk), Efsane Paket (60. dk),
  günün fırsatı (20. dk); her biri bir kez, aralarında en az 8 dk (`PREMIUM.promoEvery`), ilk dakikalarda yok.
- Mağaza butonu büyük, parlayan, "MAĞAZA" yazılı; paranın altında 4 yuvarlak buton (kumbara, pasaport, VIP, fırsat).

## 6. Bilinen tuzaklar (bunlara takıldım, tekrar takılma)

- **Katman sırası:** `#promo` z-index **8** olmalı. `#modal` (satın alma penceresi) 10, `#adOverlay` 20, panel 5,
  deniz menüsü 9, `#legal` 15. Promo modalın üstünde olursa satın alma onayı tıklanamaz.
- **Promo kartı yeniden çizimi:** kart her 0,25 sn'de yeniden üretilir. Yapı aynıysa (sadece sayı/süre/çubuk değiştiyse)
  DOM yerinde yamalanır (`renderPromo` içindeki `shape()` karşılaştırması). Bunu bozma: aksi halde butona/linke dokunuş kaybolur.
- `labelShop()` mutlaka `setLang()`'den SONRA çağrılmalı (yoksa TR'de "Shop" yazar).
- `showRescue` oyunun ilk 60 sn'sinde (`Mon.meta.play < 60`) ve `S.tut.built` yokken çalışmaz. Testte `Mon.meta.play=300` yap.
- "Tekrar hoş geldin" penceresinde en alttaki buton artık **Gece Vardiyası satın alma** butonu (class `night`).
  Testte "son butona tıkla" yaparsan satın alma ekranı açılır.
- `package.json` `"type": "module"` → test betikleri `.cjs` uzantılı olmalı.
- **Capacitor CLI Node 24 ister.** Bu ortamda `/opt/node24/bin` vardı: `export PATH=/opt/node24/bin:$PATH`.
- `npx cap add ios` Linux'ta çalışıyor (SPM), ama **derleme/arşiv için macOS + Xcode** şart.

## 7. Testler

Hepsi Playwright (Chromium) ile, proje dosyalarını `http://g/` adresine yönlendirerek çalışır. Çıktı görüntüleri `tests/out/`.

```bash
node tests/prem_test.cjs tr 390 844 p    # tüm premium ürünler: satın al + etkisi (dil, genişlik, yükseklik, etiket)
node tests/prem_test.cjs tr 844 390 l    # yatay ekran
node tests/stuck_test.cjs                # inşa noktasında takılınca teklif + pahalı yükseltme
node tests/seaprem.cjs                   # yakıt varili, efsane yemi, VIP ile 2× yakıt dolumu
node tests/www_test.cjs                  # www/ (mağaza paketi) yükleniyor mu, VIP kartı, gizlilik, ayarlar
node tests/first.cjs tr | integ | mon_test | mon_rm | grill2 | br2 | branch_test | dock_test | sea_test   # eski regresyonlar
node tests/store_shots.cjs               # App Store ekran görüntülerini yeniden üretir → store/screenshots
node tests/icon.cjs                      # ikon ve splash'ı yeniden çizer → resources/
node tests/long_short.cjs                # uzun otomatik oynanış (25+ dk sürer)
```
Son çalıştırmada hepsi hatasız geçti.

## 8. Mağaza (App Store) durumu

**Hazır:** iOS projesi, köprü, ikon/splash, Info.plist (AdMob test app id, izleme izni metni, SKAdNetwork listesi,
`ITSAppUsesNonExemptEncryption=false`, durum çubuğu gizli, arm64), abonelik açıklaması + Gizlilik/Şartlar linkleri
(Apple 3.1.2), "Aboneliği yönet" linki, "Satın alımları geri yükle", "Gizlilik tercihleri (reklam)", ekran görüntüleri,
metinler, gizlilik anketi cevapları.

**Kullanıcının yapması gerekenler** (rehberde detaylı, `store/APP_STORE.md`):
1. Apple Developer (99 $/yıl), Paid Apps sözleşmesi + banka/vergi; AdMob hesabı + 2 reklam birimi; RevenueCat projesi.
2. `native/store-config.js`: `revenueCatAppleKey`, `admob.rewardedIos`, `admob.interstitialIos`, gönderirken `testAds:false`.
3. `ios/App/App/Info.plist` → `GADApplicationIdentifier` (şu an Google test kimliği).
4. `legal/*.html` içindeki **[GELİŞTİRİCİ ADI]** ve **[İLETİŞİM E-POSTASI]**; gizlilik sayfasını internette yayınla.
5. Mac/Xcode (veya Codemagic gibi bulut) ile: `npm install && npm run ios && npx cap open ios` → Signing, In-App Purchase
   capability → Archive → Upload → TestFlight'ta dene → gönder.

Satın alma tarafı gerçek mağazayla **denenemedi** (ürünler henüz bağlı değil). Köprü, eklentilerin gerçek tip
tanımlarına göre yazıldı (AdMob 9.1, RevenueCat 15.3, Capacitor 9.2). TestFlight'ta doğrulanmalı.

Sezon pasaportu App Store'da **Consumable** olarak önerildi; VIP **Auto-Renewable (1 hafta)**; kalıcı şeyler **Non-Consumable**.

## 9. Geçmiş (kısaca, sırayla)

1. Oyun yapıldı (dükkan, müşteriler, çalışanlar, şubeler, yükseltmeler, kıyafet/tema, TR/EN).
2. Denge ayarları; reklamlar ve 16 satın alım; oyun test edildi, rapor verildi.
3. Ücretli mod: Derin Deniz Seferi (sefer, kombolar, efsaneler, albüm, kalıcı gelir bonusu, 1 ücretsiz deneme).
4. Hata düzeltmesi: şube değişiminde çift taşınma (`branchMoving` koruması).
5. Kullanıcı "para kazandıracak satın alım yok, takılınca anında teklif çıksın, mağaza görünmüyor" dedi →
   premium.js ve 14 yeni ürün, anında teklifler, büyük mağaza butonu, sağ butonlar.
6. App Store hazırlığı (Capacitor iOS, köprü, yasal sayfalar, ikon, ekran görüntüleri, rehber).
7. GitHub deposuna yüklendi.

## 10. Olası sonraki işler (kullanıcı henüz istemedi, önerebilirsin)

- Google Play (Android) sürümü: `npx cap add android`, köprüde Android reklam birimleri (`store-config.js` şu an sadece iOS alanları içeriyor).
- iPad desteği (şu an kapalı; açılırsa iPad ekran görüntüleri gerekir).
- Oyun içi analitik (ör. hangi teklif ne kadar satıyor), uzaktan fiyat/teklif ayarı.
- Push bildirimleri ("Kumbaran doldu!", "Yeni sefer hazır").
