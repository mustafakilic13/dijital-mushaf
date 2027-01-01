# Geliştirici belgesi — Mushaf (Dijital Kur'an-ı Kerim)

Bu belge projeyi okuyacak, değiştirecek, test edecek ya da yayımlayacak kişiler
içindir: mimari, her özelliğin ayrıntılı davranışı ve kodu, erişilebilirlik
ölçümleri, çevrimdışı önbellekleme, proje yapısı, testler ve CI, veri üretimi ve
açık işler. Uygulamayı kullanmak için [README.tr.md](README.tr.md) (İngilizcesi:
[README.md](README.md)); lisans, telif ve atıflar için README.tr.md'deki
"Lisans ve telif" bölümü ve [VERI_KAYNAKLARI.md](VERI_KAYNAKLARI.md). Katkı
vermek isteyenler için kısa bir İngilizce rehber de var:
[CONTRIBUTING.md](CONTRIBUTING.md); kodun kısa bir İngilizce haritası da
[ARCHITECTURE.md](ARCHITECTURE.md)'de.

QUL (Quranic Universal Library) verileriyle, `digitalkhatt.org/digitalmushaf`
ile aynı teknikle birebir sayfa görünümlü bir mushaf okuyucu. Derleme adımı
yok — düz HTML/CSS/JS, GitHub Pages'te doğrudan çalışır.

Canlı: https://mustafakilic13.github.io/dijital-mushaf/

**Özellikler.** 604 sayfalık matbu mushaf görünümü (metin seçilip
kopyalanabiliyor); Cüz / Hizb / Rub / Menzil / Sure / Sayfa gezinmesi ve ayet
seçimi ("Gezinme"); ayet panelinde kelime meali, meal ve Sa'dî tefsiri
("Ayet detay paneli"); Konu Fihristi; Sure Bilgisi; arama ("Arama"); kelime
vurgulu sesli okuma ("Sesli okuma"); ezber -- dinle / oku / yaz ("Ezber");
klavye ve ekran okuyucu erişimi ("Erişilebilirlik"); kurulabilir, çevrimdışı
çalışan bir PWA ("PWA ve çevrimdışı önbellekleme").

**İçindekiler**

- [Nasıl çalışır (mimari)](#nasıl-çalışır-mimari)
- [Modül haritası](#modül-haritası)
- [Arayüz dili](#arayüz-dili)
- [Gezinme](#gezinme)
- [Ayet detay paneli (kelime meali, meal, tefsir)](#ayet-detay-paneli-kelime-meali-meal-tefsir)
- [Konu Fihristi](#konu-fihristi)
- [Arama](#arama)
- [Sesli okuma (Oynat)](#sesli-okuma-oynat)
- [Ezber (Dinle / Oku / Yaz)](#ezber-dinle--oku--yaz)
- [Erişilebilirlik](#erişilebilirlik)
- [PWA ve çevrimdışı önbellekleme](#pwa-ve-çevrimdışı-önbellekleme)
- [Proje yapısı](#proje-yapısı)
- [Çalıştırma](#çalıştırma)
- [Testler ve CI](#testler-ve-ci)
- [Sayfa boyutlandırma mantığı](#sayfa-boyutlandırma-mantığı)
- [Veriyi güncellemek](#veriyi-güncellemek)
- [Yapılacaklar](#yapılacaklar)

## Nasıl çalışır (mimari)

Bu iş göründüğünden çok daha karmaşık, çünkü **tarayıcının normal metin
dizgisi kullanılmıyor.** Sebep: Uthmani mushaf satırları, harflerin arasına
"kaşide" (kalligrafik uzatma) eklenerek tam olarak sütun genişliğine
oturtuluyor — CSS'in `text-align: justify`'ı bunu yapamaz, çünkü hangi harf
çiftinin uzayabileceği Arapça hüsn-i hat kurallarına bağlı.

Bunun yerine, `digitalkhatt-js` (MIT lisanslı, `digitalkhatt.org`'un kendi
kaynak kodu) referans alınarak şu boru hattı kuruldu:

1. **HarfBuzz → WebAssembly** (`vendor/hb.wasm` + `hbjs.js`, resmi
   `harfbuzzjs` paketinden, değiştirilmeden) tarayıcıda satırı diziyor.
2. **`js/justify.js`** — hangi harflerin kaşide alabileceğini bulan,
   DigitalKhattV2 fontunun özel OpenType feature'larını (`cv01`–`cv18`,
   `shr1`, `shr2`…) karakter bazında açıp kapatarak satırı deneme-yanılmayla
   tam genişliğe oturtan algoritma. `digitalkhatt-js`'nin
   `just.service.ts` dosyasından (1100+ satır, MIT) sadakatle uyarlandı.
3. **`js/render.js`** — HarfBuzz'tan her glyph'in outline'ını SVG path
   olarak çekip elle konumlandırıyor (`page_view.ts`'den uyarlandı).
   Tarayıcının kendi font dizgisi hiç devreye girmiyor; bu yüzden özel
   feature'lar (kaşideler) güvenilir şekilde uygulanabiliyor.
4. Görünmez, gerçek bir metin katmanı her satırın üzerine tam oturacak
   şekilde ekleniyor (PDF.js'nin metin katmanıyla aynı fikir) — böylece
   görünen harfler SVG path olmasına rağmen parmakla basılı tutup seçme/
   kopyalama normal metin gibi çalışıyor.
5. Sure başlığı kutuları (`QCF_SurahHeader_COLOR.woff2`, renkli bir COLR
   fontu) tarayıcıda font olarak yüklenmiyor — derleme sırasında
   (`tools/build_data.py`) katmanları SVG path + renge çevrilip
   `data/surah-headers/*.json`'a gömülüyor, uygulama bunları ana metinle
   birebir aynı teknikle çiziyor. Bu sayede CSS/font boyutlandırma
   belirsizliği tamamen ortadan kalkıyor.

Ayet sonu işaretlerinin içindeki numaralar rükûya göre dönüşümlü renkleniyor:
bir surenin 1., 3., 5. rükûsu normal mürekkeple, 2., 4., 6. rükûsu ikinci
renkle (`--gold-deep`) çiziliyor. Hangi ayetin hangi rükûda olduğu
`data/ruku.json`'dan geliyor (114 sure, toplam 558 rükû; her sure için
`[başlangıç ayeti, surenin kaçıncı rükûsu]` çiftleri); karar `js/lookup.js`
`isAltRuku`'da, boyama `js/render.js`'te yalnızca ayetin son kelimesinin
sonundaki işaret ve numara glyph'leri üzerinde yapılıyor.

Bkz. `THIRD_PARTY_NOTICES.md` — üçüncü taraf kod ve yazı tiplerinin atıf ve
lisans metinleri; lisans durumunun tamamı için README.tr.md'deki "Lisans ve telif".

Sonuç: 604 sayfanın tamamı Node.js üzerinden render edilip ölçülüyor (bkz.
`test/full_corpus_test.mjs` ve "Testler ve CI"): hiçbir sayfa hata vermiyor;
hizalanan 8.790 satırın yalnızca 5'i sütun genişliğinden (16.200 birim) 150
birimden (≈ %1) fazla sapıyor -- 4'ü kısa, 1'i uzun kalıyor ve testte tek tek,
bilinen istisna olarak listeli.

## Modül haritası

`js/app.js` bir zamanlar tek dosyaydı (≈ 3.850 satır); artık yalnızca açılışı içeriyor, uygulama kodu `js/` altındaki odaklı ES
modüllerinde (derleme adımı yok: tarayıcı `import`'ları olduğu gibi yüklüyor). Bölme, her ifadeyi olduğu gibi (metin olarak birebir)
yeni yerine taşıyarak yapıldı; davranış değişmedi (tek bilinçli fark: `escapeHtml` tek kopyaya indi, aşağıya bakın).

Bu bölümün kısa bir İngilizce özeti [ARCHITECTURE.md](ARCHITECTURE.md)'de: modül grupları, bağımlılık kuralları, veri tablosu,
çevrimdışı katman ve testlerin haritası. `test/mimari_rehber_test.mjs` o özeti gerçek içe aktarma grafiğine, `data/` klasörüne ve
`sw.js`'e karşı sınıyor.

**Giriş ve ortak yapı taşları**

- `js/app.js` -- giriş noktası (`index.html` bunu yükler): `main()` önce arayüz dilini seçer (`initLanguage`), sonra verileri yükler, her
  modülün `setup*` işlevini çağırır, ilk sayfayı gösterir; `registerServiceWorker()`.
- `js/state.js` -- paylaşılan durum `state` ve DOM öğe tablosu `els`. Yaprak modül: hiçbir şey içe aktarmaz.
- `js/html.js` -- `escapeHtml` (TEK kopya). Yaprak modül.
- `js/i18n.js` -- arayüz dili (Türkçe / İngilizce): `initLanguage`, `setLang`, `t`, `withAblative` (Türkçe ayrılma eki), `applyStaticTexts`, `setupLangSwitch` (bkz. "Arayüz dili").
  Kütüphane modülü: yalnızca iki metin tablosunu içe aktarır.
- `js/strings-tr.js`, `js/strings-en.js` -- iki dilin metin tabloları (`STRINGS_TR`, `STRINGS_EN`): aynı anahtarlar, aynı sırada. Hiçbir şey içe aktarmazlar.
- `js/lang-data.js` -- dile göre ayrı JSON dosyası olan içeriğin yükleyicisi: `createLangData({ tr: "...", en: "..." })` `load` / `get` / `isReady` /
  `fileFor` döndürür (bkz. "Arayüz dili", "Dile göre veri"). Kütüphane modülü: yalnızca `i18n.js`'e bağlanır.
- `js/surah-names.js` -- `surahName(kayıt, dil)`: sure adını arayüz dilinde verir (İngilizce `nameSimple`, "Al-Fatihah"; Türkçe `nameTurkish`, "Fâtiha"; eksik
  olan yerine öbürü). Konu Fihristi, Sure Bilgisi ve arama pencereleri kullanır (bkz. "Arayüz dili"). Kütüphane modülü: yalnızca `i18n.js`'e bağlanır.
- `js/data-load.js` -- `loadJSON`, `loadHarfBuzzAndFont`; sayfa -> sure/cüz/hizb/rub/menzil tabloları (`buildPageLookups`).
- `js/lookup.js` -- salt okunur sorgular: ayetin/sayfanın cüzü, hizbi, rubu, menzili; `ayahBounds`, `ayahPage`, `isAltRuku`...

**Sayfa ve gezinme**

- `js/page.js` -- sayfa gösterimi: üst çubuk, `buildPage`, ayet/kelime vurgusu, `showPage` (tüm gezinmenin tek hunisi), `goTo*`
  işlevleri, adres çubuğu (`#sayfa`), son kalınan konum.
- `js/page-layout.js` -- sayfa kabının boyutlandırılması (`layoutPageContainer`) ve kapalı sayfanın yerine takılması (`mountClosedPage`).
- `js/page-nav.js` -- `setupNav`: ok düğmeleri, sayfaya dokunma (`pointToAyah`), Sol/Sağ ok tuşları (`onPageTurnKeydown`), kaydırma
  hareketi, adres çubuğu değişimi, yeniden boyutlandırma.
- `js/announce.js` -- ekran okuyucu anonsları: `announce`, `announceNavigation` (tek canlı bölge `#nav-announcer`).
- `js/ayah-nav.js` -- ayet gezgini bağlantısı (`js/ayet-gezgini.js`, `#ayah-nav`).
- `js/wake-lock.js` -- uygulama açıkken ekranın kararmasını önleyen Screen Wake Lock.

**Modallar ve paneller**

- `js/modals.js` -- `openModal` / `closeModal` / `closeAllModals` (odak yönetimi `js/modal-odak.js` ile), etkin satır işaretleme, tüm
  modalların düğme / Esc / arka plan kablolaması (`setupModals`).
- `js/modal-lists.js` -- Sure ve Cüz/Hizb/Rub/Menzil listeleri, (tembel kurulan) ayet düğmeleri ızgarası, Cüz sekmeleri.
- `js/ayah-panel.js` -- ayet detay paneli: kelime meali, meal, tefsir, konu etiketleri (`openWordMeal`, `closeWordMeal`,
  `onAyahTextClick`).
- `js/surahinfo-modal.js` -- Sure Bilgisi modalı (istatistik şeridi, bölümler, modal içi ayrıntı görünümü).
- `js/topics-modal.js` -- Konu Fihristi modalı (çipler, konu ayrıntısı, geri yığını).

**Ses ve Ezber**

- `js/playback.js` -- sesli okuma: `RECITERS`, `recitationAudioUrl`, ayet / besmele / istiâze klipleri, kelime vurgusu, Oynat
  (`setupPlayback`).
- `js/ezber-modal.js` -- Ezber modalı: sekmeler, kayıtlı ayarlar, Sure / Kârî seçicileri, aralık doğrulama, başlat düğmeleri.
- `js/ezber-play.js` -- Ezber > Dinle: birikimli tekrarlı çalma.
- `js/ezber-study.js` -- Ezber > Oku / Yaz: kapaklar, kelime/harf birimleri, ekran ve fiziksel klavye, oturumun başlaması/bitmesi.

Kendi başına duran kütüphane modülleri (`js/justify.js`, `render.js`, `wordmeal.js`, `meal.js`, `tafsir.js`, `surahinfo.js`,
`topics.js`, `search.js`, `arama.js`, `modal-odak.js`, `sekme-gezintisi.js`, `liste-gezintisi.js`, `izgara-gezintisi.js`,
`ayet-gezgini.js`, `i18n.js`, `strings-tr.js`, `strings-en.js`, `lang-data.js`, `surah-names.js`) uygulama durumuna (`state` / `els`) bağlanmaz; ortak
bağımlılıkları `js/html.js` ve dil katmanıdır (`i18n.js` yalnızca iki metin tablosuna, `lang-data.js`, `surah-names.js` ve `ayet-gezgini.js` yalnızca `i18n.js`'e, `tafsir.js` ayrıca
`i18n.js`'e, `wordmeal.js`, `meal.js` ve `topics.js` ayrıca `i18n.js` ve `lang-data.js`'e, `surahinfo.js` yalnızca `lang-data.js`'e, `arama.js` ayrıca `i18n.js` ve `surah-names.js`'e bağlanır). Bir işlevin yerini bulmak için: `grep -n "function ad(" js/*.js`.

**Çevrimsel içe aktarma ve tek kural.** Uygulama modülleri birbirini kısmen karşılıklı kullanıyor (ör. `page.js` <-> `ayah-panel.js`
<-> `modals.js`); şu an 10 modül (`ayah-nav`, `ayah-panel`, `ezber-modal`, `ezber-play`, `ezber-study`, `modals`, `page`, `playback`,
`surahinfo-modal`, `topics-modal`) tek bir çevrimsel grup oluşturuyor ve her birinin başlık yorumunda "Çevrimsel içe aktarma" notu var.
Bu güvenli, çünkü içe aktarılan adlar yalnızca işlev gövdelerinde (çağrı anında) kullanılıyor: işlev bildirimleri yükleme sırasından
bağımsız olarak hazır, `const`'lar ise bir işlev çağrılana dek çoktan değerlendirilmiş oluyor. **Kural: modül yüklenirken (üst
düzeyde) başka bir uygulama modülünden ad OKUMAYIN;** yalnızca yaprak modüllerden (`state.js`: `state`, `els`; `html.js`) okumak
güvenli, çünkü onlar her yoldan önce ve eksiksiz değerlendirilir. Bu kuralı ve modül yapısını `test/modul_siniri_test.mjs` denetler:

- her uygulama modülü, jsdom'da (gerçek `index.html`) AYRI bir Node sürecinde İLK modül olarak içe aktarılıyor -- değerlendirme sırası
  her seferinde farklı olduğundan, üst düzeyde başka bir modülün henüz değerlendirilmemiş `const`'unu okuyan kod "Cannot access ...
  before initialization" ile kırılıyor;
- her içe aktarma var olan bir `js/` dosyasına ve onun gerçekten dışa aktardığı bir ada gidiyor (tarayıcıda olmayan bir ad bütün
  uygulamanın yüklenmesini engeller); hiçbir modül `app.js`'i içe aktarmıyor (yüklenince `main()` çalışır); uygulama modüllerinin
  dışa aktardığı her ad başka bir modülce kullanılıyor; yaprak modüller hiçbir şey içe aktarmıyor; kütüphane modülleri uygulama
  modüllerine (`js/html.js` dışında) bağlanmıyor;
- başlık notları gerçek döngüyle uyumlu (döngüdeki modülde not var, değilde yok);
- eksik import taraması: bir modül başka bir modülün dışa aktardığı bir adı içe aktarmadan kullanıyorsa bildirilir (yalnızca o yola
  girilince "X is not defined" olarak patlayacak hata önceden yakalanır); taramanın dayanağı olarak her dışa aktarılan ad yalnızca
  BİR modülde bulunur (aynı adı iki modül dışa aktarırsa test söyler);
- `escapeHtml` yalnızca `js/html.js`'te tanımlı; `app.js` yalnızca `main()` ve `registerServiceWorker()`'ı içeriyor.

**Yeni modül eklerken.** (1) `js/` altına dosya + başlık yorumu (ilk satır `// ad.js -- ne yaptığı`); çevrimsel gruba girerse test notu
istetir. (2) `sw.js` `PRECACHE_URLS`'e ekleyin (alfabetik; `test/sw_test.mjs`, `app.js`'ten erişilen her dosyanın listede olmasını
ister). (3) `test/uygulama_kaynagi.mjs`'teki `APP_MODULES` (eski `app.js`'in parçasıysa) ya da `LIBRARY_MODULES` (kendi başına duran
kütüphaneyse) listesine ekleyin. (4) Bu belgedeki "Proje yapısı" ağacına ve bu bölüme birer satır ekleyin. (5)
`ARCHITECTURE.md`'nin "Modules" bölümünde modülü grubuna ekleyin (`test/mimari_rehber_test.mjs` eksiği söyler). İçe aktarma
biçimi yalnızca `import { a, b } from "./x.js";`; bölünen modüllerde dışa aktarmalar dosya sonundaki tek `export { a, b };`
içinde, bildirimlerin kendisi `export`suz (varsayılan/yıldızlı ihraç desteklenmez; test söyler).

**Testler uygulama kaynağını nasıl okuyor.** Birçok test bir işlevi ya da `// <ezber-picker> ... // </ezber-picker>` gibi işaretli bir
bloğu kaynak metinden çıkarıp Node'da çalıştırıyor. Eskiden tek bir `js/app.js` okunuyordu; şimdi `test/uygulama_kaynagi.mjs`
modüllerin birleşik metnini `appSource` olarak veriyor (import/export satırları atılmış, bildirimler olduğu gibi), tek modül için
`moduleSource(ad)`, bir modülün aldığı adlar için `importedNames(ad, "./x.js")` / `appImportedNames("./x.js")`. Kontrol adları ve
yorumlar ilgili modülü adıyla anar (`ayah-panel.js: ...`); birden çok modülü kapsayan sayımlar `uygulama modülleri:` ile başlar.

**`escapeHtml` tek kopya.** Önceden dört yerde ayrı ayrı tanımlıydı (`app.js`, `meal.js`, `wordmeal.js`: yalnızca `& < >`; `search.js`:
tırnaklar da); şimdi hepsi `js/html.js`'teki tek, sıkı sürümü (`& < > " '`) kullanıyor: hem metin hem öznitelik bağlamında güvenli. Bir
metin düğümünde ham tırnak ile `&quot;` / `&#39;` aynı DOM'u verir; fark yalnızca üretilen HTML dizgesinde.

**Bölmenin doğrulanması ve sınırları.** Taşıma bir betikle yapıldı ve her ifadenin metni eski dosyayla karşılaştırıldı (yalnızca başlık
yorumu, import/export satırı ve 9 bağıl-konum yorumu değişti); TypeScript derleyicisiyle "tanımsız ad / olmayan ihraç" taramasında eski ve
yeni ağaç 0 hata verdi. Gerçek Chromium'da eski ve yeni ağaç 56 adımlık bir senaryoyla karşılaştırıldı (sayfa gezinmesi, modallar, ayet
paneli, arama, Ezber, klavye): DOM, odak, anons bölgesi, `localStorage`, ses günlüğü ve konsol iletileri birebir aynı çıktı.
`test/modul_siniri_test.mjs` de bilerek bozulmuş kopyalarda denendi: 37 bozucu değişikliğin (eksik / yanlış / olmayan import, `app.js`'i
içe aktarma, yaprak ve kütüphane kuralı ihlalleri, eksik ya da yalan çevrimsel not, ikinci bir döngü, üst düzeyde başka modülün
`const`'unu okuma, çift `escapeHtml`, `app.js`'e fazladan işlev, belge eksikleri) hepsi yakalandı; 4 masum değişiklik (yorum/dizge/şablon
metni içinde ad anma, yerel gölge, `state.js`'ten üst düzey okuma, geçerli yeni import) yanlış alarm vermedi. Bir ders: üst düzeyde
`RECITERS` okuyan bir `ezber-modal.js` yalnızca `playback.js` İLK modül olarak yüklenince patlıyor, gerçek giriş `app.js` bunu görmüyor;
her modülün ayrı süreçte ilk giriş yapmasının nedeni bu. Sınırlar: ses sahte bir `Audio` ile denendi (gerçek ses sunucusuna ve canlı
siteye sandbox'tan erişilemedi); yalnızca Chromium (Firefox ve Safari denenmedi); gerçek bir ekran okuyucuyla (NVDA, JAWS, VoiceOver,
TalkBack) denenmedi; bu doğrulama araçları depoda yok -- depoda kalan koruma `test/modul_siniri_test.mjs` ve mevcut testlerdir.

## Arayüz dili

Uygulama Türkçe doğdu; dışarıdan gelecek katkıcılar ve test edenler de kullanabilsin diye ikinci bir arayüz dili (İngilizce) ekleniyor. Bu
bölüm altyapıyı anlatır: `index.html`'deki sabit metinler -- başlıklar, düğme adları, `aria-label`'lar, yer tutucular, belge başlığı -- ve dile
göre ayrı veri dosyalarının yüklenmesi (`js/lang-data.js`; kullanıcıları kelime meali, Konu Fihristi, meal ve Sure Bilgisi). Öteki veri (tefsir) ve
modüllerin çalışma anında yazdığı metinler sonraki yamaların işi (sınır "Şu an ne var, ne yok"ta, iş listesi "Yapılacaklar"da). Kısa İngilizce özeti
[ARCHITECTURE.md](ARCHITECTURE.md)'de ("Interface language"); kod `js/i18n.js`, `js/strings-tr.js`, `js/strings-en.js`, `js/lang-data.js`; koruma
`test/i18n_test.mjs`, `test/lang_data_test.mjs`, `test/word_meal_en_test.mjs`, `test/topics_en_test.mjs`, `test/meal_en_test.mjs`, `test/surahinfo_en_test.mjs`.

**Tasarım: Türkçe metin yerinde kalır.** `index.html` Türkçe metni olduğu gibi taşır; çevrilecek öğeye bir işaret konur: `data-i18n="anahtar"`
(öğenin metni) ya da `data-i18n-aria-label`, `data-i18n-title`, `data-i18n-placeholder`, `data-i18n-content` (o öznitelik). `applyStaticTexts`
işaretleri etkin dilin tablosundan yazar. Türkçe için yapılacak iş yok: varsayılan kullanıcının DOM'u HİÇ değişmez (test, `index.html`'e Türkçeyi
uygulayıp çıktının bayt bayt aynı kaldığını sınar); İngilizce üstüne yazılır; Türkçeye dönülünce dosyanın kendi metni geri gelir (tr -> en -> tr
gidiş-dönüşü de bayt bayt sınanır). Kurallar: `data-i18n` taşıyan öğe yalnız metin içerir (alt öğe yok: `textContent` yazılır); metnin
çevresindeki boşluk korunur; `lang="tr"` ya da `lang="en"` taşıyan işaretli öğenin `lang`'ı dili izler (Yaz klavyesinin harf adları böyle: ekran
okuyucu adı doğru dilin sesiyle okusun).

**Tablolar.** `js/strings-tr.js` (`STRINGS_TR`) ve `js/strings-en.js` (`STRINGS_EN`): düz `"anahtar": "metin"` tabloları, elle düzenlenir. İki dilde
AYNI anahtarlar AYNI sırada durur (satır satır karşılaştırılabilsin); anahtar `alan.ad` biçimindedir (`common.close`, `ezber.tab.dinle`,
`yaz.letter.alef`); metinde `{ad}` imi olabilir (`t()` doldurur); değer boş olmaz, başında ve sonunda boşluk taşımaz. Türkçe tablo
`index.html`'deki Türkçe metinle aynıdır (biri düzeltilip öteki unutulursa test söyler). İngilizce tabloda Türkçe harf bulunmaz ve İngilizce
Türkçenin kopyası olmaz (iki dilde de aynı yazılan "Hizb", "Rub" gibi birkaç terim testte bilinen istisna olarak listeli). Anahtarlar şimdilik
`index.html`'deki 87 sabit metni, açılış hatası iletisini (`loading.error`), ayet panelindeki iki kelime meali metnini (`wordmeal.label`,
`wordmeal.empty`), Konu Fihristi'nin on üç metnini
(`topics.label`, `topics.title`, `topics.missing`, `topics.ontology`, `topics.thematic`, `topics.general`, `topics.description`, `topics.parent`,
`topics.related`, `topics.children`, `topics.verses`, `topics.noverses` ve ortak `common.gotoverse`), meal'in üç metnini (`meal.label`,
`meal.empty`, `meal.notes`), Sure Bilgisi penceresinin on bir metnini (`info.title`, `info.verses`, `info.place`, `info.place.makkah`,
`info.place.madinah`, `info.notfound`, `info.surahlabel`, `info.surahlabel.unknown` ve ortak `common.gotosurah`, `common.loading`,
`common.loadfailed`), Ezber ile Oynat'ın yirmi üç metnini (`ezber.button`, `ezber.button.finish`,
`ezber.range.order`, `ezber.range.count`, on dört `ezber.say.*` duyurusu, `ezber.hint.none`, `play.play`, `play.pause`, `reciter.husary`,
`reciter.abdulsamad`) ve sure ile cüz pencerelerinin beş metnini (`list.surah.expand`, `list.surah.grid`, `list.unit.start` ve ortak
`common.versecount`, `common.ayahname`; ayet sayısını Ezber'in Sure seçicisi de kullanır), ayet adı yazan yerlerin beş metnini
(`ayahnav.surah`, `nav.location`, `panel.label`, `panel.opened`, `panel.closed`; ayet düğmelerinin adı ortak `common.ayahname`),
tefsir bölümünün altı metnini (`tafsir.label`, `tafsir.saadi`, `tafsir.soon`, `tafsir.empty`, `tafsir.credit.source`,
`tafsir.credit.version`) ve arama penceresinin çalışma anında yazdığı elli bir metni (`search.recent.*`, `search.popular`,
`search.hint`, `search.jump.*`, `search.section.*`, `search.count.*`, `search.verses.*`, `search.collapse`, `search.seeall`,
`search.more`, `search.truncated`, `search.tafsir.*`, `search.meal.*`, `search.partial.*`, `search.empty.*`,
`search.status.*`; sure satırlarındaki ayet sayısı ortak `common.versecount`) kapsıyor (toplam 207).

**Çalışma anında yazılan metin: `t()`.** Ekrana Türkçe bir dizgi yazan modül onu `t("anahtar", { ad: değer })` ile yazar. Anahtar sırayla etkin
dilin tablosunda, Türkçe tabloda, en sonunda anahtarın kendisi olarak çözülür: eksik bir İngilizce metin Türkçe görünür, eksik anahtar ekranda
anahtar olarak görünür (ikisini de test yayına çıkmadan yakalar). Dil değişince `document` üzerinde `mushaf:langchange` olayı (`detail.lang`)
gönderilir; ekranda duran bir görünüm kendini yeniden çizmek için bunu dinler. Şimdilik on beş modül `t()` kullanıyor: `js/app.js` (açılış başarısız olursa
yükleme ekranındaki ileti `loading.error`), `js/wordmeal.js` (boş kart iletisi, `wordmeal.empty`), `js/meal.js` (boş meal iletisi `meal.empty`
ve dipnot listesinin adı `meal.notes`), `js/ayah-panel.js` (panelin "Kelime Meali"
bölüm etiketi `wordmeal.label`, "Meal" bölüm etiketi `meal.label`, konu etiketi satırının adı `topics.label` ve "Yükleniyor…" iletisi `common.loading` (`loadingHTML()`; konu ve Sure Bilgisi
pencereleri de kullanır; panelin adı ve açılış / kapanış anonsu `panel.label` / `panel.opened` / `panel.closed`, kapatma düğmesi
`common.close`, tefsir bölümünün adı `tafsir.label` ile "yakında eklenecek" ve "bulunamadı" iletileri `tafsir.soon` /
`tafsir.empty`), `js/tafsir.js` (tefsir kaynağının düğmedeki adı `tafsir.saadi`: `label` bir getter'dır; atıf satırının
etiketleri `tafsir.credit.source` / `tafsir.credit.version`),
`js/topics-modal.js` (Konu Fihristi penceresinin başlığı, bölüm başlıkları, boş durum iletileri ve "Mushaf'ta Ayete Git" düğmesi: `topics.*`,
`common.gotoverse`), `js/topics.js` (rozet adları `topics.ontology` / `topics.thematic` / `topics.general`, `topicCategoryLabel`),
`js/surahinfo-modal.js` (Sure Bilgisi penceresi: başlık `info.title`, istatistik şeridi `info.verses` / `info.place` / `info.place.makkah` / `info.place.madinah` /
`unit.juz`, boş durum ve hata iletileri `info.notfound` / `common.loadfailed`, bağlantı etiketleri `info.surahlabel` / `info.surahlabel.unknown`, düğmeler
`common.gotosurah` / `common.gotoverse`), `js/playback.js` (Oynat düğmesinin eylem sözcüğü `play.play` / `play.pause`, "Yükleniyor…" düğme metni
`common.loading` ve kârî adları `reciter.*`: `RECITERS[…].label` bir getter'dır, ad okunduğu andaki dilde gelir), `js/ezber-modal.js` (Sure seçici
satırının ayet sayısı `common.versecount`, aralık hata iletileri `ezber.range.*`), `js/ezber-study.js` (Ezber düğmesi `ezber.button` /
`ezber.button.finish`, Oku / Yaz'ın ekran okuyucu duyuruları `ezber.say.*`, karşılığı olmayan ipucu `ezber.hint.none`), `js/announce.js`
(konum anonsu `nav.location`), `js/ayet-gezgini.js` (sure başlığı düğmesi `ayahnav.surah`, ayet düğmeleri `common.ayahname`), `js/modal-lists.js`
(Sure penceresinin satırındaki ayet sayısı `common.versecount`, "ayetlerini listele" düğmesi `list.surah.expand`, ayet ızgarasının adı
`list.surah.grid`, ayet düğmelerinin adı `common.ayahname`, Cüz / Hizb / Rub / Menzil satırları `list.unit.start`; bu metnin `{from}` imine ayet adresi Türkçede ayrılma ekiyle birlikte gelir: `withAblative(metin, sayı)` eki sayının
okunuşuna göre 'den / 'dan / 'ten / 'tan yazar, öteki dillerde ek yoktur) ve `js/arama.js` (arama penceresinin ilk ekranı, hedef satırları, bölüm
başlıkları ve sayaçları, iletileri ve ekran okuyucunun durum satırı `search.*`, sure satırlarındaki ayet sayısı `common.versecount`; bkz. "Arama",
"Dil"). Sure adını `js/surah-names.js`'in `surahName(kayıt, dil)` işlevi arayüz dilinde verir (İngilizce:
`data/surahs.json`'daki `nameSimple`, "Al-Fatihah"; Türkçe: `nameTurkish`, "Fâtiha"); Konu Fihristi, Sure Bilgisi, Sure ve arama pencereleri, Ezber seçicileri,
ayet panelinin başlığı, ayet gezgini (adları `js/ayah-nav.js` verir) ve konum anonsu onu kullanır. `getLang()`'i ayrıca
`js/ayah-panel.js` (konu etiketlerinin sıralaması: `localeCompare(…, dil)`), `js/tafsir.js` (tefsir metninin dili arayüz
dilinden farklıysa metni `lang` ile işaretlemek için: `tafsirTextHTML`), `js/arama.js` (aramanın popüler konu çipleri `popularTopics`,
Türkçe meal ve tefsir özetlerinin dil işareti `searchedTextLang`)
ve `js/ayet-gezgini.js` (dil değişmişse bir sonraki eşitlemede düğmeleri yeniden kurmak için) doğrudan okuyor. Öteki modüllerin geçişi ayrı yamalarda, kümeler hâlinde yapılacak.

**Dile göre veri: `js/lang-data.js`.** Bazı içerik arayüz diline göre AYRI bir JSON dosyasında durur (şimdilik kelime meali: `data/word-meal.json`
Türkçe, `data/word-meal-en.json` İngilizce; Konu Fihristi: `data/topics-tr.json` Türkçe, `data/topics-en.json` İngilizce; meal: `data/meal.json`
Türkçe, `data/meal-en.json` İngilizce; Sure Bilgisi: `data/surah-info-tr.json` Türkçe, `data/surah-info-en.json` İngilizce). İçeriğin sahibi modül bir
yükleyici kurar, `createLangData({ tr: "data/x.json", en: "data/x-en.json" })`, ve `loadXData()`, `getCachedXData()`, `isXDataReady()` adlı ince
sarmalayıcılar dışa aktarır; uygulamanın geri kalanı bunları ARGÜMANSIZ çağırır ve arayüz dilinin dosyasını alır (`js/wordmeal.js`, `js/topics.js`, `js/meal.js` ve `js/surahinfo.js`
böyle yazıldı; çağıran kodlar -- ayet paneli, arama, Ezber, konu penceresi -- değişmedi; tek bilinçli istisna aramanın meali: `js/app.js`
`loadMealData("tr")` verir, bkz. "Meal verisi"). Yükleyicinin sözleşmesi:

- `load(lang)`, `get(lang)`, `isReady(lang)`, `fileFor(lang)`: `lang` verilmezse `getLang()` (arayüz dili) kullanılır; açık bir dil argümanı arayüz
  dilini geçersiz kılar;
- önbellek DOSYA başınadır: her dosya bir kez indirilir (aynı anda gelen iki çağrı AYNI sözü paylaşır) ve bir dilin verisi öbür dil için asla
  dönmez (`get`, yüklenmemişse `null` verir: Türkçe veri İngilizce arayüze sızmaz, tersi de);
- kendi dosyası olmayan dil, varsayılan dilin (Türkçe) dosyasına düşer (`t()`'nin Türkçe yedeğiyle aynı mantık); dil adı yalnız tablonun KENDİ
  anahtarlarıyla eşleşir (`constructor` gibi bir ad dosya sayılmaz); varsayılan dilin dosyası olmayan tablo kuruluşta reddedilir;
- başarısız indirme (HTTP hatası ya da ağ hatası) önbelleğe GİRMEZ: söz reddedilir, sonraki çağrı yeniden dener; eşzamanlı çağıranlar aynı hatayı görür;
- veri dosyaları `sw.js` `PRECACHE_URLS`'te DEĞİL (yalnız `js/lang-data.js` modülü var): her dosya ilk kullanımda indirilir ve servis worker `data/`
  dosyalarını ilk kullanımdan sonra önbellekte tutar (bkz. "PWA ve çevrimdışı önbellekleme").

Dosyadan türetilen yapılar da dosya başına kurulur ve dile göre karışmaz: `js/topics.js`'te `getTopicsIndex(lang)` (`buildTopicsIndex`: kimlikten kayda,
ayetten konulara, ana konudan alt konulara) dizini, yüklenen dosyanın dizisine bağlı bir `WeakMap`'te tutar; her dilin dizini bir kez kurulur, bir
dilin dizini öbür dile asla verilmez (tek `let cachedIndex` olsaydı ilk açılan dilin dizini öbür dilin kayıtlarına bakardı). Arama modalındaki konu
dizini (`buildTopicsSearchIndex`, `js/arama.js`'te `lazy`) ise ilk aramadaki dilin dosyasından bir kez kurulur ("Bilinen sınırlar" 4).

Yeni bir içeriği iki dile açmak için: ikinci dosyayı `data/` altına koyun, sahibi modüldeki tek önbellek değişkenini (`cachedData`, `dataPromise`)
`createLangData` yükleyicisine ve üç sarmalayıcıya çevirin, `VERI_KAYNAKLARI.md`'ye satırı ve `ARCHITECTURE.md`'nin veri tablosuna satırı ekleyin,
dosyayı `sw.js`'te `PRECACHE_URLS`'e koymayın ama `test/sw_test.mjs`'teki "PRECACHE_URLS ikincil/büyük verileri İÇERMİYOR" denetiminin `secondary` listesine yazın, `test/lang_data_test.mjs`'e kablo kontrolü ve
`word_meal_en_test.mjs` / `topics_en_test.mjs` / `meal_en_test.mjs` / `surahinfo_en_test.mjs` gibi bir veri testi ekleyin.

**Dil seçimi.** `initLanguage()`, `main()`'in ilk işi (`js/app.js`): veri yüklenmeden önce çalışır ve hiçbir koşulda fırlatmaz (dil, Kur'an'ın
açılmasını durduramaz; erişilemeyen ya da bozuk `localStorage` normal sayılır). Öncelik sırası:

1. adresteki `?lang=en` (ya da `?lang=tr`): yalnız O ziyaret için geçerli, depolanmaz;
2. saklanmış seçim (`localStorage`, anahtar `mushaf:lang`; bunu yalnız bir dil düğmesi yazar, düğme de yok);
3. tarayıcının dili -- yalnız `AUTO_DETECT` doğruyken; şimdi `false`;
4. Türkçe.

`AUTO_DETECT` kapalı, çünkü İngilizce arayüz henüz yarım: arama mealde yalnız Türkçe dosyada arıyor, tefsir de yalnız Türkçe. Açmak, tarayıcısı İngilizce
isteyen herkese yarı İngilizce bir uygulama göstermek olur; ikisi tamamlanınca açılır ("Yapılacaklar", madde 5) ve README.md, README.tr.md,
CONTRIBUTING.md'deki "yalnız Türkçe" notları ile onları sınayan testler birlikte güncellenir. `?lang=` kalıcı değil, çünkü dil düğmesi olmadan kalıcı
bir seçim kullanıcıyı İngilizceye kilitler, geri dönüş yolu bırakmazdı.

**Dil düğmesi yok, eklenmeyecek (karar: 2026-12-30).** Uygulama, `AUTO_DETECT` açıldığında tarayıcının diline göre açılacak; ayrı bir düğme ya da
ayar penceresi eklenmeyecek. `AUTO_DETECT`'i açan yama algılama kuralını da değiştirecek: bugünkü `detectLang` listedeki ilk desteklenen dili seçiyor
(hiçbiri yoksa Türkçe); yeni kural, tarayıcının dil listesinin herhangi bir yerinde Türkçe varsa Türkçe, yoksa İngilizce. Uygulamanın asıl dili
Türkçe ve listesine Türkçe eklemiş biri onu okuyabiliyordur. Bedeli: listesinde Türkçe hiç olmayan bir Türkçe okur İngilizce görür; o ziyaret için
`?lang=tr` ile Türkçeye döner. `setupLangSwitch` (`.lang-switch-btn[data-lang]` düğmelerini bağlar: `<html lang>`, işaretli metinler,
`aria-pressed`, olay, depolama) kodda duruyor ve sınanıyor; `index.html`'de düğmesi yok. İlk denemede görünür bir düğme iki yeni Tab durağı ekleyip
Ezber seçici ile liste gezinti testlerinin Tab sayımlarını bozmuştu. Şimdilik İngilizceyi denemek için adrese `?lang=en` ekleyin.

**Metni modüllerin yazdığı öğeler (`JS_MANAGED`).** Sekiz öğenin metnini JavaScript yazar; bunlar işaretsizdir: `#ezber-btn` ("Ezber" /
"Bitir"), `#play-btn-action` ("Oynat" / "Duraklat"), `#surah-info-modal-title`, `#topics-modal-title` ve dört Ezber seçici düğme metni
(`#ezber-{dinle,oku,yaz}-surah-btn-text`, `#ezber-dinle-reciter-btn-text`). İşaretlenseler dil değişince modülün yazdığı duruma değil tablodaki
metne dönerlerdi. Sekizi de dili izler: `#ezber-btn` ve `#play-btn-action` metinlerini durumdan alır ve `t()` ile yazar (`setEzberButton`,
`setPlayActive`); ikisi açılışta da yazılır (`setupEzberReveal`, `setupPlayback`), böylece `index.html`'deki Türkçe metin İngilizce arayüzde
hemen değişir. Ezber'in Sure düğmeleri sure adını `surahName` ile, Kârî düğmesi adı `RECITERS` getter'ı ile yazar. `js/surahinfo-modal.js` Sure Bilgisi'nin başlığını sure numarası ve
sure adıyla ("1. Fâtiha" / "1. Al-Fatihah"; `surahName`) ya da sure bilinmiyorsa `t("info.title")` ile ("Sure Bilgisi" / "Surah Information") yazar;
`js/topics-modal.js` konu penceresinin başlığını açık konunun adıyla (İngilizce arayüzde İngilizce ad) ya da konu seçili değilse `t("topics.title")`
ile ("Konu" / "Topic") yazar; ikisinin de metni her açılışta değiştiği için işaretlenemez ve listede kalır. Liste `test/i18n_test.mjs`'te `JS_MANAGED` adıyla durur; her satır, öğeyi yazan kodun satırını tanıyan bir desen de taşır (kod taşınırsa ya da
silinirse test söyler). Metni hiç değişmeyen bir öğe `t()`'ye geçince listeden çıkarılır, işaretlenir ve tablolara anahtarı eklenir; metni duruma, seçime ya da açılışa
göre değişen öğe (Ezber ve Oynat düğmeleri, seçici düğmeleri, pencere başlıkları) `t()` kullansa da listede kalır.

**Yaz klavyesi harf adları.** 29 harf düğmesinin erişilebilir adı harf + okunuş (örn. "ا elif"); okunuş `yaz.letter.*` anahtarlarında: Türkçede
Türkçe okunuşlar ("elif", "be", "te"), İngilizcede Unicode harf adları ("alef", "beh", "teh"). Bir ad değişirse 29 ad iki dilde de birbirinden ayrı
kalmalı (ekran okuyucu kullanıcısı benzer harfleri kulakla ayırır; test sınar).

**Yeni sabit metin eklemek.** (1) Öğeye `data-i18n="alan.ad"` (öznitelik için `data-i18n-aria-label="alan.ad"` vb.) koyun, Türkçe metni öğede
bırakın. (2) `js/strings-tr.js`'e AYNI Türkçe metni, `js/strings-en.js`'e İngilizcesini, iki dosyada da aynı yere aynı anahtarla ekleyin. (3)
`node test/i18n_test.mjs`: işaretsiz metin, tabloda olmayan anahtar, ayrışan Türkçe ve ölü anahtar hataları buradan çıkar. Metnini JavaScript
yazan bir öğeyi işaretlemeyin: `JS_MANAGED` listesine ekleyin ya da doğrudan `t()` kullanın.

**Yeni dil eklemek.** `js/strings-en.js`'i `js/strings-xx.js`'e kopyalayıp değerleri çevirin (anahtarlar ve sıra aynı); `js/i18n.js`'te `"xx"`'i
`SUPPORTED_LANGS`'a, tabloyu `TABLES`'a ekleyin; dil düğmesi varsa `data-lang="xx"` düğmesini ekleyin; yeni dosyayı `sw.js` `PRECACHE_URLS`'e,
`test/uygulama_kaynagi.mjs` `LIBRARY_MODULES`'a, bu belgenin "Proje yapısı" ağacına ve `ARCHITECTURE.md`'ye kaydedin; `test/i18n_test.mjs` şimdi
iki dil varsayıyor (`SUPPORTED_LANGS` ve tablo karşılaştırmaları), yeni dil için o da güncellenir.

**Şu an ne var, ne yok.** Var: altyapı; `index.html`'in tüm sabit metinleri iki dilde (75 metin ve 34 öznitelik işareti, 87 anahtar); ayet panelinde
kelime meali etiketi ve boş iletisi (2 anahtar); dile göre veri yükleyicisi (`js/lang-data.js`) ve İngilizce kelime meali (`data/word-meal-en.json`):
`?lang=en` ile ayet panelinde Arapça kelimelerin altında İngilizce karşılıklar görünür, kelime meali araması İngilizce karşılıklarda arar; İngilizce
Konu Fihristi (`data/topics-en.json`, 13 anahtar): `?lang=en` ile ayet panelinin konu etiketleri ve satır adı, konu penceresi (başlık, rozetler,
açıklama, ana / ilişkili / alt konular, "Go to Verse in the Mushaf" düğmesi, boş durum iletileri), aramanın konu sonuçları ve aramanın ilk ekranındaki
popüler konu çipleri İngilizcedir; Türkçe arayüzün değişmemesi. İngilizce meal (`data/meal-en.json`, 3 anahtar): `?lang=en` ile ayet panelinin
"Translation" bölümü ile konu ve Sure Bilgisi pencerelerinin ayet listelerindeki meal İngilizcedir; dipnotlar ayetin altında numaralı bir listedir ve her
İngilizce metnin altında QuranEnc atfı ("English Translation - Noor International Center · Source: QuranEnc.com · Version 1.1.2") durur. İngilizce Sure Bilgisi (`data/surah-info-en.json`, 11 anahtar): `?lang=en` ile sure başlığı kutusuna dokununca açılan pencere (başlık, istatistik
şeridi, bölümler, bağlantıların ayrıntı görünümü, düğmeler, yükleniyor / yüklenemedi / bulunamadı iletileri) İngilizcedir; sure adları ("Al-Fatihah";
pencerenin başlığı, bağlantı etiketleri, ayet satırları ve konu penceresinin ayet listesi) `surahName` ile arayüz dilindedir. Ezber ve Oynat (24
anahtar): `?lang=en` ile alt çubuktaki Oynat ("Play" / "Pause") ve Ezber ("Memorize" / "Finish") düğmeleri, sesli okumanın "Loading…" düğme
metni, kârî adları, Ezber seçicilerindeki sure adları ve ayet sayıları, aralık hata iletileri, Oku / Yaz'ın ekran okuyucu duyuruları ve ipucu
İngilizcedir; Türkçe metinler değişmedi. Sure ve cüz pencereleri (5 anahtar): `?lang=en` ile sure satırları (İngilizce ad ve "7 verses"), ayet
listesini açan düğmenin, ayet ızgarasının ve ayet düğmelerinin adları, Cüz / Hizb / Rub / Menzil satırları ("Starts at 2:142 · page 22")
İngilizcedir; Türkçe metinler değişmedi. Ayet adı yazan yerler (5 anahtar): `?lang=en` ile ayet panelinin başlığı ("Al-Baqarah 255"),
panelin adı, "Close" düğmesi ve açıldı / kapandı anonsları, ayet gezgininin düğmeleri ("Surah Al-Baqarah, verse 255",
"Information about Surah Al-Baqarah") ve konum anonsu ("Page 42, Surah Al-Baqarah, verse 255") İngilizcedir; Türkçe metinler
değişmedi. Tefsir bölümü (6 anahtar): `?lang=en` ile bölümün adı ("Tafsir"), kaynağın düğmesi ("Tafsir al-Sa'di (Turkish)"),
"yakında eklenecek" ve "bulunamadı" iletileri ve atıf satırının etiketleri ("Source", "Version"; arama sonuçlarındaki satır
da) İngilizcedir; tefsir metninin kendisi Türkçe kalır ve ekran okuyucu Türkçe sesle okusun diye `lang="tr"` ile
işaretlenir; Türkçe metinler değişmedi. Arama penceresi (51 anahtar): `?lang=en` ile ilk ekran (son aramalar, "Popular
Topics", ipucu), hedef satırları ("Surah Al-Baqarah, verse 255"), bölüm başlıkları, sayaçlar ve düğmeler, boş durum,
yükleniyor / yüklenemedi iletileri ve ekran okuyucunun durum satırı İngilizcedir; sure adları arayüz dilindedir. Arama yine
Türkçe mealde ve tefsirde arar: bölüm adları bunu söyler ("Verses (Turkish)", "Tafsir al-Sa'di (Turkish)") ve gösterilen
Türkçe özetler `lang="tr"` ile işaretlenir; Türkçe metinler değişmedi. Açılış hatası
(1 anahtar): `?lang=en` ile uygulama açılamazsa yükleme ekranındaki ileti İngilizcedir ("Loading error: …"; iki noktadan sonrası hatanın
kendi teknik metni, iki dilde de aynı). Yok: dil düğmesi (eklenmeyecek, yukarıda); tefsir metni Türkçe (İngilizce tefsir henüz yok); arama mealde yalnız Türkçe
dosyada arar ve Türkçe meal gösterir; tarayıcı dilinden otomatik seçim; İngilizce metinlerin bir insan tarafından gözden geçirilmesi.

**Bilinen sınırlar.** (1) HTML Türkçe geldiği için `?lang=en` ile açılışta, modül çalışana kadar çok kısa bir Türkçe görünüm ("Mushaf
yükleniyor…") olabilir (`<script type="module">` ertelenir ve uygulama modülleri indirilmeden dil seçilemez); yavaş bağlantıda göze çarpar,
ölçülmedi. (2) Gerçek Chromium'da denendi (aşağıda, "Testler ve CI"): servis worker kurulduktan sonra çevrimdışıyken `/?lang=en` açılıyor ve
İngilizce; Firefox ve Safari denenmedi. (3) `test/i18n_test.mjs` mantığı ve tutarlılığı sınar; İngilizce metnin kalitesini (anlam, ton, terim
seçimi) ve gerçek ekran okuyucudaki okunuşunu sınayamaz: İngilizce metni bir insan okumalı. (4) Dil yalnız açılışta seçildiği için (dil düğmesi yok)
dile bağlı yedi yer çalışma anındaki bir dil değişimini işlemez: açık ayet paneli kendini yeniden çizmez (kartlar, konu etiketleri ve tefsir sekmesi eski dilde kalır), açık
konu penceresi kendini yeniden çizmez (başlık ve metinler eski dilde kalır; içinde bir çipe tıklamak, yeni dilin konu dosyası yüklenmemişse
"Konu bulunamadı." gösterir), açık Sure Bilgisi penceresi kendini yeniden çizmez (başlık, istatistik şeridi ve metin eski dilde kalır) ve arama
penceresi kelime meali ile konu dizinlerini ilk kullanımdaki dille
bir kez kurar (`js/arama.js`, `lazy`; konu dizinindeki rozet adları dahil), Ezber'in seçici listeleri kurulumda bir kez doldurulur (seçici düğme metinleri yeni bir seçime kadar eski
dilde kalır), sure ve cüz pencerelerinin listeleri de kurulumda bir kez doldurulur (ayet ızgaraları ilk açılışta: kurulmuş ızgara eski dilde kalır)
ve Oynat ile Ezber düğmeleri ancak bir sonraki durum değişiminde yeniden yazılır; çalışma anında dili değiştirecek bir öğe henüz yok
(`setLang`'i yalnız açılışta `initLanguage` ve testler çağırıyor) ve eklenmesi planlanmıyor. Karar değişip bir dil düğmesi eklenirse o yama
`mushaf:langchange` olayını bu yedi yer için de dinlemeli (ya da sayfayı yeniden yüklemeli). Ayet gezgini bir sonraki eşitlemede (sayfa ya da panel değişince) yeni dilde yeniden kurulur;
ekran okuyucu anonsları söylendiği andaki dildedir. (5) İngilizce arayüzde hâlâ Türkçe görünenler: tefsir metni ve
aramanın meal ve tefsir özetleri (arama yalnız Türkçe metinlerde arar): İngilizce kullanıcı yine karışık bir ekran görebilir. Meal
araması sonraki yamalarda, tefsir İngilizce tefsir eklenince kapanacak. (6) İngilizce kelime meali verisinin kaynağı ve
izni doğrulanamadı (`VERI_KAYNAKLARI.md`, bölüm 4). (7) İngilizce Sure Bilgisi metni (`data/surah-info-en.json`) QUL'un kendi metni: bir insan tarafından gözden geçirilmedi, kaynağın iki başlık hatası
(22. ve 101. sure) dışında değiştirilmedi ve QUL'un tutarsızlıklarını taşıyor; yazarı ve izni doğrulanamadı, metin Mevdûdî'nin sure girişleriyle
örtüşüyor (`VERI_KAYNAKLARI.md`, bölüm 7; açık işler, madde 1). 13. surenin metnindeki "/13/34-48" bağlantısı surenin sonunu (43. ayet) aşıyor; uygulama
ayet listesini son ayette keser. Sure adları Sure Bilgisi, Konu Fihristi, Sure ve arama pencereleri, Ezber seçicileri, ayet panelinin başlığı, ayet gezgini ve
ekran okuyucu anonslarında arayüz dilindedir (`surahName`). (8) İngilizce
konu metni QUL'un kendi İngilizce ihracatı: bir insan tarafından gözden geçirilmedi, adlardaki fazla boşluk dışında değiştirilmedi ve QUL'un yazım
hataları bilerek bırakıldı ("Issac", "Muhammd"; konu 2314 "Job the Baptist (ﷺ)" adını taşıyor, Türkçe dosyada Eyyub); kaynağı ve izni doğrulanamadı,
tematik konuların İngilizce adları Clear Quran'a ait olabilir (`VERI_KAYNAKLARI.md`, bölüm 6; açık işler, madde 3 ve 12). (9) Bazı adlardaki özel
karakterlerin görünmesi cihazın yazı tipine bağlı: 19 adda U+FDFA ("ﷺ", örneğin 2070 "Muḥammad (ﷺ)") ve konu 2379'un adında ("Ⱬul-Qarnain") Latin
Genişletilmiş-C harfi U+2C6B var; yazı tipinde yoksa kutu çıkabilir (gerçek cihazlarda denenmedi). (10) İngilizce meal (`data/meal-en.json`): QuranEnc'in listesindeki "V1.1.3" etiketi
açıklanmadı (geliştirici bölümündeki en son dosya elimizdeki 1.1.2 ile aynı), çevirmen adı doğrulanamadı, bulunan farklar (3:32 "you", 4:12 ve
7:143 dipnotları) QuranEnc'e bildirildi ama düzeltilip düzeltilmeyeceği bilinmiyor (`VERI_KAYNAKLARI.md`, bölüm 3 ve açık iş 13); metinde 145 yerde U+FDFA ("ﷺ") var, görünümü cihazın yazı tipine bağlı; arama
İngilizce mealde aramıyor ("Yapılacaklar", madde 4); dipnot numaraları kitap boyunca sürdüğü için (2'den 2017'ye) liste `<ol>` ve `value`
özniteliğiyle numaralanır, ekran okuyucunun listeyi nasıl okuduğu gerçek bir okuyucuyla denenmedi.

## Gezinme

Üst çubukta üç buton var: **Cüz** (sol) — **Sayfa** (orta) — **Sure** (sağ),
her biri o an neredeysen onu gösteriyor ve dokununca ilgili listeyi/sayfa
girişini açıyor (Sure/Cüz listeleri açılınca mevcut konumu otomatik
ortalıyor). Sure modalında bir sureye/ayete dokunmak açık olan tüm ayet
akordeonlarını da kapatır.

**Cüz düğmesi dört birimi birden gösteriyor:** cüz numarasının yanında o anki
**hizb**, **rub'** (hizbin dörtte biri) ve **menzil** numarası da küçük
göstergeler olarak duruyor (`#hizb-btn-value`, `#rub-btn-value`,
`#manzil-btn-value`; 360 px'ten dar ekranlarda üç temel düğme rahat sığsın
diye gizleniyor). Düğmeye dokununca
açılan modalde dört sekme var -- Cüz (30), Hizb (60), Rub (240), Menzil (7);
her satır numarayı, birimin başladığı sureyi ve "S:A'den başlar · sayfa N"
bilgisini gösteriyor (ek ayet numarasının okunuşuna göre değişir: 2:26'dan,
2:44'ten, 2:60'tan; `js/i18n.js` `withAblative`), dokununca o birimin ilk ayeti seçilip sayfasına gidiliyor
(`goToJuzNum` / `goToHizbNum` / `goToRubNum` / `goToManzilNum`, hepsi ortak
`goToUnitNum`'a çıkıyor). Göstergeler seçili ayetin birimini izliyor (henüz
ayet seçilmemişse sayfanın birimini); modal açılınca geçerli birim her sekmede
listenin ortasına kaydırılıyor, kapanınca modal Cüz sekmesine dönüyor. Dört
veri dosyası (`data/juz.json`, `hizb.json`, `rub.json`, `manzil.json`) aynı
şekle sahip -- `{ "n": { "firstVerseKey": "S:A", "page": N } }` -- bu yüzden
tek bir kod yolu hepsine yetiyor (`unitForAyah`, `populateUnitList`).
**Sayfa** düğmesi ise bir sayfa numarası alanı, − / + düğmeleri ve bir sayfa
kaydırıcısı olan modal açıyor. `test/juz_subdivisions_test.mjs` bu verinin
tutarlılığını ve gezinme mantığını doğruluyor.

**Sayfa çevirme yönü** iki farklı girdi için kasıtlı olarak farklı: parmakla
**kaydırma** gerçek bir mushaf sayfasını çevirme hareketini taklit ediyor
(parmak sağa = ileri/sayfa numarası artar, sola = geri) — 604'te ileri
gidince 1'e, 1'de geri gidince 604'e sarar. Ekranın **kenarındaki ok
butonları** ile klavye okları ise nereye gideceğini gösteriyor: soldaki
(sol yönlü) ok ileri, sağdaki (sağ yönlü) ok geri götürür — sonraki sayfa
mushafta kavramsal olarak sola doğru olduğu için. `js/page.js`'te
`goToNextPage`/`goToPrevPage` ortak, sadece hangi girdinin hangisini
tetiklediği farklı.

**Ayet seçimi:** Ekrandaki sayfada her zaman bir ayet "seçili" (altın renkte
vurgulu) durur — varsayılan olarak o sayfadaki ilk ayet. Sure modalında her
sure satırının yanındaki ok ikonuna dokunmak o surenin tüm ayet numaralarını
listeler (`js/modal-lists.js`, `toggleAyahGrid` — ilk açılışta o anda oluşturulur,
114 sure için baştan oluşturulmaz; akordeon mantığıyla çalışır, biri açılınca
açık olan diğeri kapanır); bir ayete dokunmak o ayetin bulunduğu sayfaya
gidip onu vurgular. Sure satırının kendisine (ok değil) dokunmak o surenin
1. ayetini, Cüz/Sayfa modallarında bir öğeye dokunmak da ilgili cüzün/
sayfanın ilk ayetini seçer. **Sayfadaki bir ayetin metnine doğrudan
dokunmak** da onu seçer — tıklama noktası SVG koordinatına çevrilip
(`getScreenCTM`), o sayfa render edilirken çıkarılan ayet segmentleriyle
(`{surah,ayah,baselineY,xMin,xMax}`) eşleştiriliyor (`js/page-nav.js`,
`pointToAyah`); iki satırın sınırındaki belirsiz noktalarda en yakın
satırın baseline'ı tercih ediliyor. Seçim nereden yapılırsa yapılsın (sayfa
üzerinden, herhangi bir modalden), Sure modalindeki ilgili ayet ızgarası —
o an açık olmasa bile, daha önce bir kez açılıp oluşturulmuşsa — anında
güncellenir (`syncAyahGridHighlight`).

Vurgu, `js/render.js`'te satırın hangi kelimelerinin (`data/ayahs.json`'daki
`[sayfa, ilkKelimeId, sonKelimeId]` aralığına göre) seçili ayete ait olduğu
hesaplanıp o kelimelerin gerçek glyph pozisyonlarının arkasına bir dikdörtgen
çizilerek yapılıyor — bir ayet birden fazla satıra yayılıyorsa (uzun
ayetlerde normal) her satırda ayrı vurgu çiziliyor. Aynı segment hesabı hem
vurguyu hem de sayfa üzerindeki tıklanabilir alanları besliyor.

**Sure Bilgisi:** Sayfadaki sure başlığı kutusuna dokununca (`js/render.js`
`drawSurahHeader`'ın çizdiği görünmez tam-kutu `.surah-header-hit` hedefi;
kutu görsel olarak süslemeli bir COLR glifi olduğu ve çoğu zaman boşluktan
ibaret olduğu için hit-test'i tek başına çizilen path'lere değil, glifin
tüm bbox'unu kaplayan görünmez bir `<rect>`'e yaptırıyoruz) bir modal açılır
(`js/surahinfo-modal.js` `openSurahInfo`/`setupSurahInfoModal`): üstte ayet sayısı/nüzul
yeri/cüz bilgisini gösteren küçük bir istatistik şeridi (zaten yüklü olan
`data/surahs.json` + `data/surah-pages.json`/cüz eşlemesinden), altında
sure hakkında bir akordeon. Akordeonun bölüm sayısı ve başlıkları sureden
sureye değişiyor (İsim ve İniş Dönemi hep var, ama Tarihî Arka Plan, adlı
yan sorular vb. bazı surelerde de geliyor — en fazla 11 bölümlü sureler
var); bu yüzden sabit bir şemaya göre değil, `js/surahinfo.js`
`splitInfoSections`'ın kaynağın kendi `<h2>` sınırlarından çıkardığı
listeye göre kuruluyor.

İçerik `data/surah-info-tr.json`'dan geliyor — QUL'un (qul.tarteel.ai)
surah-info exportunun İslami terimlere uygun şekilde Türkçeye çevirisi, bu
projede hazırlandı (arayüz İngilizceyken `data/surah-info-en.json` gösterilir: aşağıda, "İngilizce Sure Bilgisi"). Bu, özelliğin İKİNCİ veri kaynağı: ilki Diyanet Kur'an
Yolu tefsiriydi (`data/sura-info.json`, farklı bir şema: toplam ayet/mushaf
sırası/nüzul sırası/cüz kartları + Hakkında/Nüzul/Konusu/Fazileti
akordeonları), Diyanet'e üçüncü parti bir uygulamada kullanım izni
sorulduğunda kaynak dosyaların paylaşılamayacağı yanıtı geldiği için
verisiyle birlikte kaldırılmıştı (bkz. hemen altındaki Tefsir bölümü — aynı
gerekçe). `sources`'ın (tıpkı tefsirdeki gibi) ileride başka bir kaynak
eklenmesine açık bir sözlük olması burada da mümkündü, ama şimdilik tek
kaynak olduğu için `getSurahInfoEntry`'nin doğrudan sure numarasıyla arama
yapması yeterli.

Metnin içindeki `<a href="...">` linkleri QUL'un kendi site-içi path'leri
(`/{sure}`, `/{sure}/{ayet}[-{ayet}]`, dipnotlarda `/{sure}:{ayet}[-{ayet}]
?font=...&translations=...`) — çeviri onları olduğu gibi korudu, ama bu
uygulamada karşılıkları yok. `js/surahinfo-modal.js`'teki `setupSurahInfoModal` bu
yüzden info body'deki her tıklamayı yakalayıp (`e.preventDefault()`)
`js/surahinfo.js` `parseInfoLink`'e yönlendiriyor: salt sure linki bir
"Mushaf'a Sureye Git" teklifine (`goToSurah`), ayet/aralık/dipnot linkleri
(dipnotun kendi numarası karşılıksız olduğu için bağlı olduğu ayete
indirgenir) aralıktaki her ayetin kendi Arapça metni (`ayahArabicText`,
Konu Fihristi'nin ayet listesiyle aynı, bkz. aşağısı) + Elmalılı meali +
kendi "Mushaf'ta Ayete Git" butonuna (`goToAyah`) dönüşür — ikisi de
`#surah-info-detail` alt-panelinde, `.ezber-picker`'la aynı
geri-gidilebilir düzende (bkz. `js/surahinfo-modal.js`'teki
`openSurahInfoLink`/`closeSurahInfoDetail`; odak yönetimi için bkz. "Erişilebilirlik").
`test/surah_info_links_test.mjs`,
`parseInfoLink`'i güncel `surah-info-tr.json`'daki linklerin tamamına
karşı doğruluyor; ayrıca `splitInfoSections`'ın `<h2>` başlığı metnini
(akordeon sekmelerinin etiketi) olası gömülü etiketlerden ve görünmez
Unicode karakterlerinden ayıklayan `cleanTitle` adımını da (2512 kayıttan
2'sinde -- 22. ve 101. sure -- gerçekten karşılaşılmış, kaynağında da
düzeltilmiş bir yapışma kalıntısı) hem birim testleriyle hem de güncel
verideki 396 başlığın tamamına karşı bir taramayla doğruluyor.

**İngilizce Sure Bilgisi (`data/surah-info-en.json`).** QUL'un kendi İngilizce metnidir (Türkçe dosya bunun çevirisi); `?lang=en` ile pencere onu gösterir.
`js/surahinfo.js` iki dosyayı `createLangData` ile dile göre yükler (`loadSurahInfoData(lang)`, `isSurahInfoDataReady(lang)`,
`getCachedSurahInfoData(lang)`; `lang` verilmezse arayüz dili); dosya servis workerın `PRECACHE_URLS`'inde değil, ilk açılışta önbelleğe girer (Türkçe
dosya gibi). Pencerenin sabit metinleri `t()`'de (`info.*`, `common.gotosurah`, `common.loading`, `common.loadfailed`), sure adı `js/surah-names.js`'in
`surahName`'indedir: başlık "1. Al-Fatihah" (Türkçede "1. Fâtiha"), bağlantı etiketi "Surah 2: Al-Baqarah" (Türkçede "2. Bakara Sûresi"), ayet satırı
"Al-Baqarah 255". Yükleme sırasında `loadingHTML()` ("Loading…" / "Yükleniyor…"), yükleme başarısız olursa `common.loadfailed` görünür. Dosya `text` alanı
`innerHTML` olarak verildiği için içeriğini `tools/build_surah_info_en.py` denetler: yalnız bilinen etiketler, öznitelikler, varlıklar ve bağlantı biçimleri
(betiğin başında sayılı); bunun dışında bir şey çıkarsa betik durur. Metne dokunulmaz; yalnız kaynağın iki başlık hatası düzeltilir (22. surede "xName",
101. surede boş bir `<em>` içindeki görünmez karakter; Türkçe dosyada da ikisi düzeltilmişti). Bilinen kaynak hatası: 13. surenin metnindeki "/13/34-48"
bağlantısı surenin sonunu (43. ayet) aşıyor, iki dosyada da var; `surahInfoDetailAyahHTML` ayet listesini surenin son ayetinde keser (34-43), böylece olmayan
44-48. ayetler için kart çizilmez. Bu, Türkçe pencerede de görünen tek davranış değişikliğidir: 114 surenin ana görünümü ve öteki 445 bağlantının ayrıntı görünümü
Yama 36'daki modülün çıktısıyla bayt bayt aynıdır (jsdom'da ve Chromium'da karşılaştırıldı; "yükleniyor", "bulunamadı" ve "yüklenemedi" iletileri jsdom'da).
Kaynağı ve izni doğrulanamadı: `VERI_KAYNAKLARI.md`, bölüm 7.

## Ayet detay paneli (kelime meali, meal, tefsir)

Sayfadaki bir ayetin metnine dokunmak, o ayetin **son satırından hemen
sonra** bir panel açar; aynı ayete (veya başka bir ayete) tekrar dokunmak
kapatır. Panelde sırayla konu etiketleri (varsa), kelime meali, meal ve tefsir var (bkz. `js/ayah-panel.js`,
"Ayet detay paneli (kelime meali, meal, ...)" başlıklı yorum bloğu ve
`ayahPanelBodyHTML`). Klavyeyle ve ekran okuyucuyla aynı panel ayet
gezgininden (Enter/Space) açılıyor, bkz. "Erişilebilirlik".

**Neden bu kadar dolambaçlı:** Sayfa tek parça bir SVG olduğu için ("Nasıl
çalışır" bölümüne bakın), paneli normal bir HTML akışının arasına sokmak
mümkün değil. Bunun yerine sayfa görsel olarak ikiye "dilimleniyor":

- **üst dilim** — sayfanın gerçek, önbellekteki SVG'si, `overflow:hidden`
  bir kutu içinde, sadece dokunulan ayetin son satırına kadar görünecek
  yükseklikte,
- panel,
- **alt dilim** — aynı SVG'nin bir *klonu*, yukarı kaydırılmış, sadece
  kesim noktasından sonrası görünecek şekilde. Sayfa metni ekran okuyucuya
  iki kez gitmesin diye erişilebilirlik ağacından saklı (`aria-hidden`;
  `inert` değil, tıklanabilir kalıyor), bkz. "Erişilebilirlik".

İki dilim de tek parça sayfanın birebir aynı piksellerini gösteriyor —
kesim, panel araya girmeden önce görünmüyor. Kesim noktası (`cutY`), iki
komşu satırın harekelerine (üstteki satırın vurgu/hareke alt sınırı ile
alttaki satırın vurgu/hareke üst sınırı) göre hesaplanıyor. Bu iki sınır
normal satır aralığında birbirine hafifçe giriyor (harekelerin ihtiyaç
duyduğu boşluk, satırlar arası mesafeden biraz daha geniş tasarlanmış),
bu yüzden `cutY` her iki tarafa da tam bitişik olamıyor; ortalarını alarak
her iki komşu satırın da harekelerinin panelin arkasında kalma riskini
en aza indiriyor (`js/ayah-panel.js`, `openWordMeal`).

Dokunulan ayet bir surenin sayfadaki son ayetiyse, "alttaki satır" aslında
bir sonraki surenin başlık afişi olabilir — düz bir metin satırı değil,
kendi payına düşen boşluğu (`GAP_BEFORE_HEADER`/`GAP_AFTER_HEADER`, bkz.
`js/render.js`) olan, genelde bir satırdan belirgin biçimde daha uzun bir
öge. `nextSeg` (bir sonraki gerçek metin satırı) o zaman görünüşte
olduğundan çok daha aşağıda kalabiliyor, ikisi arasına ortalama alan eski
formül de kesimi afişin ortasına ya da tamamen ötesine düşürüp *bir
sonraki* surenin başlığını panelin üstünde bırakabiliyordu. `computeLayout`
artık sayfadaki her başlığın üst kenarını da (`surahHeaderTopYs`) döndürüyor;
`lastSeg` ile `nextSeg` arasında böyle bir başlık varsa `openWordMeal`
`nextSeg`'i tamamen görmezden gelip sayfanın son ayeti durumundaymış gibi
davranıyor — kesim sadece dokunulan satırın kendisini temizliyor, başlık
(ve ondan sonraki her şey) bütünüyle alt dilimde kalıyor.

Açılma/kapanma animasyonu CSS Grid'in `grid-template-rows: 0fr` → `1fr`
tekniğiyle yapılıyor (`css/style.css`, `.word-meal-panel`) — JS ile
yükseklik ölçmeye gerek kalmadan, içerik ister kısa bir ayet ister 2:282
gibi 100'den fazla kelimelik bir ayet olsun orantılı, akıcı bir açılma
sağlıyor. Alt dilim ayrıca animasyonlanmıyor: panel büyüdükçe normal DOM
akışıyla kendiliğinden aşağı itiliyor — "sayfanın geri kalanının itilmesi"
hissini tamamen CSS veriyor, JS sadece kesim noktasını hesaplayıp dilimleri
bir kere kuruyor.

Panelin içeriği, her çeviri türü için ayrı, etiketli bir `.wm-section`
olacak şekilde kuruluyor (`js/ayah-panel.js`, `ayahPanelBodyHTML`) — yeni bir
bölüm eklemek (tefsir gibi) bu fonksiyona bir `.wm-section` daha eklemek
kadar basit.

**İndirilemeyen dosya.** Panelin dört veri dosyasından biri (kelime meali, meal,
tefsir, konular) indirilemezse (çevrimdışı, sunucu hatası) o bölüm
"Yüklenemedi, lütfen tekrar deneyin." yazar (`common.loadfailed`, Sure Bilgisi
penceresiyle aynı; `loadFailedHTML`). "Bulunamadı" iletisi yalnızca dosya
geldiği hâlde ayetin girdisi yoksa gösterilir. Kelime meali dosyası gelmezse
Arapça kelimeler yine, çevirisiz, bu satırın altında durur; konular dosyası
gelmezse "Konular" başlığı satırla birlikte görünür (konusu olmayan ayette
bölüm hiç yoktur). Başarısız indirme hatırlanmadığından (`js/lang-data.js`,
`js/tafsir.js`) panel (tefsirde sekme) kapatılıp açılınca yeniden denenir.
Bu davranış yalnız ayet panelinde: Konular penceresi meali indiremezse ayetlerin
altında hâlâ "Bu ayet için meal bulunamadı." yazar (`js/topics-modal.js`), Ezber >
Yaz'ın 💡 ipucu "(anlam bulunamadı)" der (`js/ezber-study.js`) ve arama, kelime
meali ya da konu dosyasını indiremezse o sonuçları sessizce atlar (`js/arama.js`).
Test: `test/ayet_paneli_indirme_test.mjs`.

**Kelime meali verisi** (`data/word-meal.json`, QUL'un "word by word
translation" exportu) `"sure:ayet:pozisyon" → "Türkçe metin"` şeklinde düz
bir sözlük; sadece ilk kullanımda çekiliyor (~1.6MB, `js/wordmeal.js`,
`loadWordMealData`). Her Arapça kelimenin ayrı bir girişi olmayabilir: bir
pozisyon eksikse, o kelimenin metni bir önceki (var olan) pozisyonun
kartına eklenir — Türkçe'de çoğu zaman yalın bir edatın ayrı bir karşılığı
olmadığından, anlamı sonraki kelimenin çevirisine karışıyor (örn.
`10:2:6` → "bir adama", hem *"إِلَىٰ"* (-e) hem *"رَجُلٍ"* (bir adam)
kelimelerini birlikte karşılıyor; `10:2:7`'nin kendi girişi yok). Bu
gruplama mantığı (`js/wordmeal.js`, `buildWordMealCards`) 6236 ayetin
tamamına (77.432 kelime) karşı test edildi.

QUL'un kendi exportunda en az bir bilinen hata var: **2:267**'de
`"مِنْهُ تُنفِقُونَ"` (pozisyon 17-18) sonrasındaki her Türkçe karşılık bir
pozisyon erken kaymış -- ayetin son kelimesi (`حَمِيدٌ`) bu yüzden hiç
karşılıksız kalıyordu (kullanıcı tarafından fark edilip QUL'daki doğru
hizalamayla bildirildi). `tools/patch_word_meal.py` bunu düzeltiyor --
güvenli, tek kurallı bir mantıkla: yalnızca dosyada hâlâ hatalı
(bulunduğu haliyle) değer varsa uygular, hedef zaten doğruysa dokunmaz,
ne biri ne öbürüyse uyarıp durur. Bu sınıf bir hatayı (birkaç ardışık
kelimenin kayması) veri setinin tamamında yapısal olarak (pozisyon/boşluk
desenine bakarak) güvenilir şekilde taramanın bir yolunu bulamadım --
denedim, ama "son kelimenin ayrı karşılığı yok" deseni edat+fiil
birleşmesi gibi tamamen normal durumlarda da sürekli çıkıyor, yanlış
pozitif oranı çok yüksek. Başka bir yerde benzer bir kayma fark edilirse,
aynı şekilde (kaynağı doğrulayıp bu script'e ekleyerek) düzeltilebilir.

**İngilizce kelime meali** (`data/word-meal-en.json`, QUL translation id 92 "English Word by Word Translation") Türkçe dosyayla AYNI biçimde ve aynı
sözleşmeyle (yukarıdaki) durur; arayüz dili İngilizceyken `js/wordmeal.js` Türkçe yerine onu yükler (`js/lang-data.js`, bkz. "Arayüz dili", "Dile göre
veri"). Farkları: İngilizce dosyada hemen her Arapça kelimenin kendi karşılığı var (karşılığı olmayan yalnız üç gerçek konum: `2:181:4`, `8:6:5`,
`13:37:9`, üçü de "ba'da" + "ma": QUL ikisini "after what" diye tek karşılıkla veriyor; kart bir öncekine katılır), karşılıklar araya eklenen sözcükleri
parantezle gösterir ("In (the) name", "(of) Allah") ve yalnız ASCII içerir. QUL'un dosyası sözleşmeyi kendiliğinden sağlamadığı için kopyalanmadı:
`tools/build_word_meal_en.py` her ayetin sonundaki "(N)" girdisini (6236 tane: ayet sonu işareti, sözleşmeye göre girdisi olmaz) atar, 497 karşılığın
baş/son boşluğunu kırpar, anahtarları sayısal sırayla sıkıştırılmış yazar ve çıktıyı `mushaf.json` / `ayahs.json`'a karşı doğrular (var olmayan ayet
ya da konum, ilk konum, beklenmeyen eksik karşılık, kayma şüphesi). `test/word_meal_en_test.mjs` aynı sözleşmeyi betikten bağımsız ikinci bir yazımla,
QUL dosyası olmadan, depodaki dosyaya karşı sınar.

Kayma taraması sezgiseldir: her konumun karşılığı dosyanın geri kalanıyla karşılaştırılır (o Arapça kelime -- harekesiz, yalnız ünsüz iskeleti --
başka yerlerde bu karşılıkla geçiyor mu; geçmiyor ama komşu kelime geçiyorsa konum "şüpheli"); yan yana iki şüpheli konum üretimi durdurur. Yapay
kaymalarla ölçüldü (ayetin bir parçası bir konum kaydırıldı; ≥ 14 kelimelik 500 rastgele ayet): 12 konumluk parçaların %97-99'u, 6 konumluk parçaların
%83-89'u bulundu; 6236 gerçek ayette yanlış alarm yok. Dosyada 87 tek başına şüpheli konum var (çoğu QUL'un iki komşu kelimede birden yinelediği ifade
karşılıkları), yan yana çift yok. Sınırları: yalnız bir kez geçen kelimeyi, tek bir yanlış karşılığı ve yapay olmayan hata biçimlerini görmez; sessiz bir
sonuç hizalamanın doğru olduğunu kanıtlamaz. Türkçe dosyada bu tarama denenmedi (yukarıdaki "bir yolunu bulamadım" notu, pozisyon / boşluk desenine bakan başka bir yöntem içindi).
Kaynak ve izin durumu `VERI_KAYNAKLARI.md`'de (bölüm 4): QUL bu kaynağın lisansını doğrulamadığını söylüyor ve metin Quranic Arabic Corpus'un kelime
çevirisiyle büyük ölçüde örtüşüyor ("Kısmen doğrulandı"). Arama arayüz dilindeki dosyayı arıyor (`js/search.js` düz alt dize eşleşmesi yapar ve yalnız Türkçe ek kurallarını bilir, `termVariants`;
İngilizce çekimlerde -- "believe" / "believing" -- kök bulma yok, bkz. "Yapılacaklar", madde 4). Ad hoc denendi: "merciful" 120 ayet, "Seat" 2:255 dahil 3 ayet.

**Meal verisi** (`data/meal.json`, Elmalılı Muhammed Hamdi Yazır'ın
sadeleştirilmiş mealinin QUL exportu) `"sure:ayet" → {"t": "..."}`
şeklinde, ayet başına tek girişli düz bir sözlük; kelime meali gibi sadece
ilk kullanımda çekiliyor (~1MB, `js/meal.js`, `loadMealData`) ve panel
ilk açıldığında ikisi paralel yükleniyor (`js/ayah-panel.js`, `openWordMeal`) --
biri başarısız olursa diğerinin görünümünü etkilemiyor. Meal metninin
sağ altında kaynak olarak "Elmalılı Muhammed Hamdi Yazır" gösteriliyor
(`js/meal.js`, `renderMealHTML`). Arayüz dili İngilizceyken `js/meal.js` bunun yerine `data/meal-en.json`'ı yükler (aşağıda); yükleyici
`createLangData`'dır ve `loadMealData(lang)` / `getCachedMealData(lang)` / `isMealDataReady(lang)` dil verilmezse arayüz dilinin dosyasını alır.

**İngilizce meal** (`data/meal-en.json`, ~1,1MB; QuranEnc.com çeviri kimliği `english_saheeh`, Saheeh International, sürüm 1.1.2) Türkçe dosyayla aynı
biçimde durur, iki eklemeyle: `{"_info": "...", "1:1": {"t": "In the name of Allāh,[2] ... Merciful.[3]", "f": {"2": "...", "3": "..."}}, "1:2": {"t": "..."}}`.

- `_info`: QuranEnc'in bilgi bloğu, karakter karakter (QuranEnc'in şartı: çeviri bilgisi belgede korunacak). Uygulama yalnız "sure:ayet" anahtarlarını
  okur; ayet olmayan bu anahtarı bilmeyen kod `Object.keys` ile gezerken ayet sanmasın: `js/search.js` `mealEntries` onu atlar.
- `t`: metin, dipnot işaretleriyle ("[2]"); `f`: yalnız dipnotlu ayette var, anahtarları o ayetteki işaretlerin numaraları. Numaralar sure ya da ayet
  başına yeniden başlamaz, kitap boyunca sürer (2'den 2017'ye; numara dipnotun kimliğidir). Metindeki "[All]", "[due]" gibi köşeli parantezli
  sözcükler çevirmenin eklemesidir, dipnot değildir: yalnız `f`'de karşılığı olan "[n]" işaretleri dipnot sayılır.
- Okuma: `getMealText(veri, sure, ayet)` (Türkçeyle aynı; metin işaretleriyle gelir), `getMealNotes(veri, sure, ayet)` (`[{ n, text }]`; dipnotsuz
  ayette boş dizi) ve `mealCredit(lang)` (İngilizce için `ENGLISH_CREDIT`'in kopyası, Türkçe için `null`).
- Çizim: `renderMealHTML(text, notes, lang)`. İşaretler `<sup class="wm-fn-ref">` olur, dipnotlar metnin altında `<ol class="wm-meal-notes">` içinde
  `<li value="n">` olarak durur, en altta atıf satırı çıkar (`<p class="wm-meal-source">`: "English Translation - Noor International Center · Source:
  QuranEnc.com · Version 1.1.2"; "QuranEnc.com" kaynağa yeni sekmede açılan bir bağlantıdır, "Source: " etiketi bağlantının dışındadır). Türkçe çıktı değişmedi: aynı `<p class="wm-meal-text">` ve
  aynı kaynak satırı. Üç yerde kullanılıyor: ayet paneli (`ayahPanelBodyHTML`), Konu Fihristi ayet listesi (`topicAyahListHTML`) ve Sure Bilgisi ayet
  listesi (`surahInfoDetailAyahHTML`).
- Arama: `js/app.js`, `setupArama`'ya `loadMealData: () => loadMealData("tr")` verir; yani arama şimdilik Türkçe mealde arar ve Türkçe meal gösterir.
  İngilizce metni sonuçlarda QuranEnc atfı olmadan göstermemek için bu bilinçli bir sınır ("Yapılacaklar", madde 4). `mealEntries` İngilizce dosyaya
  şimdiden hazır (`_info`'yu atlar, dipnot işaretlerini dizinden çıkarır).
- Konu penceresi ve yükleme: ayet panelinden açılan konu penceresinde meal hazırdır (panel üç veriyi bekleyip açılır). Aramadan (konu sonucu, popüler
  konu çipi) açılınca ise arama yalnız Türkçe mealı yüklediği için İngilizce arayüzde İngilizce dosya henüz yoktur; gerçek tarayıcıda bulunan hata
  buydu: "Patience" konusunun 87 ayetinin hepsi "No translation was found for this verse." gösteriyordu. Şimdi `openTopicsModal`, dosya hazır değilse
  (`isMealDataReady()`) ayet listesinin yerine tek bir "yükleniyor" satırı (`[data-verses-pending]`) koyar, `loadMealData()` ile dosyayı ister ve gelince
  `fillTopicVerses` o satırı yığının TEPESİNDEKİ konunun ayetleriyle değiştirir (gövdeyi baştan basmaz: odak ve kaydırma yerinde kalır; pencere bu arada
  kapandıysa hiçbir şey yapmaz, başka konuya gidildiyse o konunun satırını doldurur). İndirme başarısız olursa (`state.topicsModal.mealFailed`) ayetler
  mealsız, "No translation was found for this verse." satırlarıyla gelir, hata konsola yazılır ve pencere her açılışta indirmeyi yeniden dener. Meal
  hazırken (Türkçe arayüzde olağan yol) çıktı eskisiyle bayt bayt aynıdır. Aynı boşluk Türkçede de ilke olarak vardı (aramanın ısınma yüklemesi bitmeden
  bir konu çipine basılırsa meal boş görünürdü; yerel sunucuda yakalanamayacak kadar kısa, ölçülmedi) ve aynı düzeltmeyle kapandı.
- Kaynak ve şartlar: `VERI_KAYNAKLARI.md`, bölüm 3 (QuranEnc'in yedi şartı, sürüm çelişkisi, karşılaştırmada bulunan farklar). Üretim:
  `tools/build_meal_en.py`, bkz. "Veriyi güncellemek". Sınama: `test/meal_en_test.mjs`.

**Tefsir** tek bir kaynak butonu olarak gösteriliyor ("Tefsîr-i Sa'dî"):
butona basmak ortak alanı açar; tekrar basmak kapatır (bkz. `js/ayah-panel.js`,
`onTafsirTabClick` ve `animateTafsirClosed`); düğmenin durumu `aria-expanded`
ile bildiriliyor ve kapanış bitince metin DOM'dan kaldırılıyor (bkz.
"Erişilebilirlik", "Tefsir sekme düğmesi"). `sources` (`js/tafsir.js`)
bir sözlük olarak tasarlandı ki yeni bir kaynak eklenmek istenirse tek
yapılacak şey oraya bir `file` yolu eklemek olsun --
`isTafsirSourceAvailable` sayesinde, veri dosyası henüz hazır olmayan bir
kaynak, buton listede dursa bile tıklanınca "yakında eklenecek" gösterir,
hata vermez. (İkinci bir kaynak -- Diyanet Kur'an Yolu Tefsiri -- burada
kısa süre vardı; Diyanet'e üçüncü parti kullanım izni sorulduğunda kaynak
dosyaların paylaşılamayacağı yanıtı geldiği için verisiyle birlikte
kaldırıldı, bkz. yukarıdaki "Sure Bilgisi" notu. `sources`'ın sözlük
olarak kalması tam da böyle bir kaynağın kaybolmasının -- ya da telif
sorunu olmayan bir tanesinin yeniden eklenmesinin -- tek satırlık bir
değişiklik olması için.)

Tefsir verisi şu normalize edilmiş şekilde saklanıyor: `"sure:ayet" →
{"text": "<html>..."}`, ama **ortak tefsiri olan ayet grupları** için
farklı -- grubun asıl yorumu tek bir "çapa" ayette duruyor, gruptaki diğer
her ayet ise değeri o çapa ayetin anahtarı olan düz bir metin (ör.
`"1:2": "1:1"` -- Fâtiha'nın 1-7. ayetleri tek bir tefsirde birleşiyor).
`resolveTafsirText` (`js/tafsir.js`) bu tek adımlık yönlendirmeyi takip
ediyor; 6236 ayetlik tam korpusa karşı test edildi, kırık referans veya
zincirleme yönlendirme yok.

**Tefsîr-i Sa'dî** (`data/tafsir-saadi.json`, QUL exportu, ~8.7MB) zaten
bu şekilde geliyor. `.text` içindeki `<span class="green/brown/blue">`
gibi biçimlendirme etiketleri **kaçışsız (escape edilmeden)** DOM'a
yazılıyor -- veri önceden HTML enjeksiyonuna karşı tarandı (yalnızca
`p`/`div`/`span`, yalnızca `class`/`lang` öznitelikleri; `<script>`,
olay-işleyici özniteliği (`onclick` vb.) yok) ve kullanıcı girdisi
içermiyor. Çizim anında yalnızca dil işaretleri düzeltiliyor
(`markTafsirLanguages`, `js/tafsir.js`; bkz. "Sa'dî tefsirinin dil
işaretleri"): metin ve diğer etiketler olduğu gibi geçiyor.

**Kaynağa atıf.** Sa'dî tefsirinin Türkçe metni QuranEnc.com'dan (bkz. "Lisans
ve telif"); QuranEnc, çevirilerin yeniden yayımını yayıncıya ve kaynağa açık
atıf, sürüm numarası ve değişiklik yapmama şartlarına bağlıyor. Bu yüzden
tefsir metninin hemen altında, `.wm-tafsir-content`'in içinde ayrı bir
`<p class="tafsir-kaynak">` olarak
"الترجمة التركية - تفسير السعدي · Kaynak: QuranEnc.com · Sürüm V1.0.0"
satırı gösteriliyor (`js/ayah-panel.js`, `tafsirContentHTML`); aynı satır arama
sonuçlarında "Tefsir (Sa'dî)" bölümünün başında da var (`js/arama.js`). Satırın
kalıbı İngilizce meal satırıyla aynı (çeviri adı QuranEnc'te yayımlandığı gibi ·
kaynak · sürüm; `js/meal.js`, `ENGLISH_CREDIT`; QuranEnc'in 2026-12-14 tarihli
yanıtı, `VERI_KAYNAKLARI.md` bölüm 3); üç farkı var: ad Arapça (QuranEnc bu
çeviriyi öyle adlandırıyor; satırda `<bdi lang="ar">` içinde duruyor, ekran
okuyucu Arapça okusun diye), yayıncı adı yok (QuranEnc bu çeviri için bir
yayıncı ya da çevirmen adı vermiyor) ve Türkçe arayüzde etiketler ("Kaynak", "Sürüm") Türkçe.
Etiketler `t()` ile yazılıyor (`tafsir.credit.source`, `tafsir.credit.version`):
İngilizce arayüzde (`?lang=en`) QuranEnc'in sayfalarındaki gibi "Source" ve
"Version" olur. İngilizce arayüzde tefsir metni de `lang="tr"` taşıyan bir
`<div>` içinde durur (ekran okuyucu Türkçe sesle okusun; `tafsirTextHTML`); atıf
onun dışında kalır. Verideki `lang` işaretleri metnin hepsini kapsamıyor: bir
girdide (26:123, 26:123-140 ayetleri) Arapça bloktan sonraki Türkçe satırların
bir kısmı işaretsiz; sarmalayıcı bunları da kapsıyor.
Satırı ve kaynağın kredi bilgisini (ad, adın dili, kaynak, adres, sürüm) tek
yerden, `js/tafsir.js`'teki kaynak tanımından (`credit`, `tafsirCreditHTML`)
alıyor; yeni bir tefsir kaynağı eklenirse atfı da oraya yazılır
(`test/tafsir_atif_test.mjs`, atfı olmayan kaynakta başarısız olur). Atıf
yalnızca tefsir metni varken görünüyor ("bulunamadı" ve "yakında eklenecek"
ekranlarında yok), metinle birlikte DOM'a yazılıyor ve panel kapanınca
metinle birlikte kaldırılıyor. Metne dokunmuyor: veri ve metin aynı kalıyor,
atıf ayrı bir kardeş öğe. Gösterilen sürüm ("V1.0.0"), QuranEnc'in çeviri
sayfasında bu çeviri için yazan sürümdür; elimizdeki kopyanın tam olarak o
sürüm olduğu doğrulanmadı (`VERI_KAYNAKLARI.md`, bölüm 5). Atıf, ayet panelinin
canlı bölgesinde (`aria-live="polite"`) metinle birlikte yazıldığı için ekran
okuyucu duyurusuna karışıyor; gerçek bir ekran okuyucuyla nasıl okunduğu
denenmedi.

## Konu Fihristi

Ayet detay panelinin en üstünde (bkz. yukarısı), ayetin ait olduğu
konular -- varsa -- küçük etiketler halinde listeleniyor (`js/ayah-panel.js`,
`ayahTopicsRowHTML`); birine dokunmak bir modal açıyor
(`openTopicsModal`) -- konunun Arapça adı, Ontoloji/Tematik/Genel
rozetleri, açıklaması, Ana Konu(ları), İlişkili Konular ve Alt Konular
çipleri, en altta da o konuya bağlı ayetlerin tamamı (kendi Arapça metni
+ meali + "Mushaf'ta Ayete Git" butonuyla). Bir çipe (ya da açıklama
metni içindeki bir iç bağlantıya) dokunmak modalı AYNI modal içinde
başka bir konuya götürüyor -- Sure Bilgisi'nin
`#surah-info-body`/`#surah-info-detail`'i gibi iki FARKLI türde kardeş
paneli yok, çünkü her adım hep AYNI türde bir hedefe (bir konunun
ayrıntısı) gidiyor. Bunun yerine `state.topicsModal.stack` bir
`topic_id` yığını tutuyor: her tıklama bir id daha PUSH ediyor, geri
butonu POP ediyor, `renderTopicsModalView` de her seferinde yığının
tepesindeki konuyu baştan basıyor -- kaç adım gidilirse gidilsin geri her
zaman tam bir adım geri götürüyor.
Ayet listesi meal dosyası hazırsa hemen, değilse dosya gelince basılır (bkz. "Meal verisi", "Konu penceresi ve yükleme").

İçerik arayüz diline göre iki dosyadan birinden geliyor: Türkçede
`data/topics-tr.json`, İngilizcede `data/topics-en.json`. İkisi de QUL'un
(qul.tarteel.ai/resources/ayah-topics) 2512 konuluk, ayet ayet
eşleştirilmiş "Topics and Concepts" exportundan: Türkçe dosya, exportun
İslami terimlere uygun (terim sıklığı Saadi tefsiriyle karşılaştırılarak)
Türkçe çevirisi, bu projede hazırlandı; İngilizce dosya (`topics-en.json`)
exportun KENDİ İngilizce metni, çevrilmedi ve düzeltilmedi (tek değişiklik:
68 adın içindeki satır sonu ve sekme kalıntıları ile iki adın sonundaki
boşluk, her boşluk dizisi tek boşluğa çevrildi; üretici
`tools/build_topics_en.py`, bkz. "Veriyi güncellemek"). Ayet-konu eşlemesinin
kendisi ve her sayısal/ilişkisel alan (`parent_id`, `thematic_parent_id`,
`ontology_parent_id`, `related_topics`, `thematic`, `ontology`) iki dosyada da
QUL'un kendi exportundan değiştirilmeden geldi, yalnızca görünen metin
(`name`, `arabic_name`, `description`) farklı; bu yüzden iki dosyada kimlikler,
sıra, ana/ilişkili konular, bayraklar ve ayetler birebir aynı
(`test/topics_en_test.mjs` bunu kayıt kayıt sınar). Kelime meali/meal gibi,
ayet paneli ilk açıldığında arayüz dilinin dosyası bir kez çekilip
önbelleğe alınıyor (~950KB Türkçe, ~966KB İngilizce; `js/topics.js`,
`loadTopicsData`, `js/lang-data.js`'in `createLangData` yükleyicisi: bkz.
"Arayüz dili"). Konu dizini (`getTopicsIndex`) her dil için ayrı kurulur.
Rozet adları ("Ontoloji" / "Tematik" / "Genel", İngilizcede "Ontology" /
"Thematic" / "General") ve pencerenin başlıkları `t()` ile yazılır; rozetin
CSS sınıfı dilden bağımsız anahtardan gelir (`topicCategoryKeys`:
`topic-badge--ontology` vb.), yani dil değişince stil değişmez.

Her konu üç ayrı ana-konu alanı birden taşıyabiliyor
(`parent_id`/`thematic_parent_id`/`ontology_parent_id` -- 16 kayıtta
`thematic_parent_id` VE `ontology_parent_id` birlikte dolu, 10 kayıtta
`parent_id` bunlardan biriyle birlikte dolu), o yüzden modal ikisinden
birini seçmek yerine dolu olanların HEPSİNİ "Ana Konu" olarak gösteriyor.
"Alt Konular" (QUL'un kendi arayüzündeki "Child Topics") kaynak veride
ayrı bir alan değil -- diğer kayıtların KENDİ ana-konu alanlarının
tersinden çıkarılıyor (`js/topics.js`, `buildTopicsIndex`'in
`childrenOf` indeksi). "İlişkili Konular" (`related_topics`) ayrı ve
nadir (2512 konudan yalnızca 17'sinde dolu); açıklama metni içine gömülü
`<topic data-id="X">...</topic>` iç bağlantıları (461 adet) da aynı
gezinmeden geçiyor -- ayrı bir tıklama yolu değil,
`setupTopicsModal`'daki tek bir genel `[data-id]` yakalayıcısı üçünü de
(Ana Konu/İlişkili Konu/Alt Konu çipleri VE açıklama içi bağlantılar)
kapsıyor. Açıklama içi bağlantılar klavyeyle de açılıyor: çizim anında
`role="link" tabindex="0"` alıyorlar (`js/topics.js`, `markTopicLinks`) ve
Enter tıklamaya çevriliyor; her gezinme adımından sonra odak modalın
kapsayıcısına alınıyor (bkz. "Erişilebilirlik", "Konu açıklamalarındaki
bağlantılar").

Aynı ayete aynı isimde birden fazla konu bağlı olabiliyor -- QUL'un
taksonomisinde, mesela "Abdest" hem Genel hem Tematik ayrı birer kayıt,
ikisi de 5:6'ya bağlı (Türkçe dosyada 182 konu başka bir konuyla aynı adı
taşıyor; etiketli 5804 ayetin 1470'inde, yaklaşık dörtte birinde
görülüyor); ayet panelindeki etiket satırı bunları isme göre
tekilleştirip en düşük `topic_id`'yi gösteriyor -- kaybolan diğer kayıt
yine de kendi ana/ilişkili/alt konu bağlantılarından bir tık ötede.
İngilizce dosyada aynı iki kayıt farklı adlarla geliyor (5:6'da "Ablution"
ve "ablution (wuḍû')"): yalnız 3 ad paylaşılıyor ("Joseph", "punishment
for", "righteous will be rewarded") ve tekilleştirme 5 ayeti etkiliyor,
yani İngilizce panelde aynı ayetin etiket satırı 1470 ayette Türkçeden
daha uzun (en çok 49 etiket, Türkçede 45); Türkçe yerleşim değişmedi.

Ayetlerin Arapça metni `data/mushaf.json`'un kendi (zaten düz Unicode --
glif/şekillendirme katmanı DEĞİL, bkz. `js/wordmeal.js`'in header notu)
kelime metninden, sayfa-bağımsız bir okumayla kuruluyor (`js/ayah-panel.js`,
`ayahArabicText`) -- ayetin KENDİ sayfasını `ayahBounds` ile bulup oradan
okuyor, `ayahRawWords`'ün aksine yalnızca o anda açık sayfaya bağlı değil
(zaten `state.mushaf` başlangıçta bütünüyle yükleniyor, bkz. yukarısı);
uygulamanın başka hiçbir yerinde ayet metni düz HTML olarak değil, mushaf
sayfasının kendi SVG glifleri olarak çiziliyor.

`test/topics_test.mjs`, `js/topics.js`'in ayrıştırma/indeksleme
fonksiyonlarını gerçek `data/topics-tr.json`'a karşı doğruluyor: her
`parent_id`/`thematic_parent_id`/`ontology_parent_id`/`related_topics`
referansı ve açıklama içindeki her `<topic data-id>` gerçek bir
`topic_id`'ye çözülüyor, hiçbir kayıt kendi ana konusu değil, her
`ayahs` girdisi geçerli bir sure:ayet çifti -- artı ayet panelindeki
isme-göre-tekilleştirme mantığının (`ayahTopicsRowHTML`) aynalanmış bir
kopyası, tüm etiketli ayetlere karşı doğrulanıyor. Aynı dosya
`markTopicLinks`'i de sınıyor (verideki her `<topic>` etiketinin iki bilinen
biçimden biri olması dahil); klavye davranışı `test/topic_links_test.mjs`'te.
İngilizce dosyanın ve dile göre yüklemenin sınanması `test/topics_en_test.mjs`'te
(bkz. "Testler ve CI"); Türkçe dosyanın taraması yukarıdaki gibi `topics_test.mjs`'te
kalıyor.

(Eski not, hâlâ açık: kuranmeali.com'dan izin gelirse, onların -- Süleyman
Ateş Meali tabanlı -- fihristini QUL'unkine ek/ayrı bir seçenek olarak
değerlendirmek; şimdilik tek kaynak QUL olduğu için `js/topics.js`
tefsir/Sure Bilgisi'ndeki gibi bir `sources` sözlüğü değil, doğrudan
dile göre iki dosyaya (`data/topics-tr.json`, `data/topics-en.json`) bakıyor.)

## Arama

Alt çubuktaki **Arama** düğmesi bir bottom-sheet açar (bütün modaller gibi
`.modal-sheet`, yalnızca daha uzun; ekran klavyesi açılınca sheet klavyenin
üstüne oturur -- `visualViewport`, bkz. `syncViewport`). Kutu boşken **ilk
ekran**: son aramalar (`localStorage`, `quran-reader-arama-recent-v1`, en
fazla 10, yalnız bir sonuca tıklanınca ya da Enter'a basılınca yazılır) +
popüler konu çipleri + ipucu. Yazdıkça (120 ms debounce) sonuçlar bölümlere
ayrılır:

- **Git** -- sorgu bir hedefe dönüşüyorsa: `2:255`, `2/255`, `2 255`,
  `Bakara 255`, `bakara suresi 255. ayet`, `yasin suresi`, `36. sure`,
  `cüz 30`, `sayfa 50`; yalnız `12` hem 12. sure hem 12. sayfa olarak
  sunulur. Ayet numarası surenin ayet sayısını aşarsa ("2:300") sureye
  gidilir ve "Bakara suresi 286 ayettir" denir. **Enter** ilk hedefe gider.
- **Sureler** -- Türkçe / İngilizce transliterasyon / Arapça ad
  eşleşmesi ("ihlas", "Ihlas", "İhlâs", "imran", "al baqarah" hepsi bulunur).
- **Konular** -- Konu Fihristi'nde konu **adına** (ya da Arapça adına)
  göre; açıklama metni aranmaz (gürültü). Aynı ad birden çok kayda aitse
  en çok ayeti olan kayıt gösterilir (ayet panelindeki etiketler en küçük
  id'yi seçiyor; aramada kullanıcı en kapsamlı kaydı bekler: "Tevbe" 5
  değil 74 ayet). Satıra tıklayınca konu modalı açılır.
- **Ayetler** -- meal (Elmalılı) içinde tam metin (arayüz İngilizceyken de Türkçe meal aranır, bkz. "Meal verisi"). Tüm terimler (VE);
  hiçbir ayette hepsi yoksa en az birini içerenler ve bir not gösterilir.
  Eşleşen kısım `<mark>` ile vurgulanır, uzun metin eşleşme çevresinden
  kırpılır.
- **Kelime meali** -- kelime kartlarında (`data/word-meal.json`; arayüz dili İngilizceyse `data/word-meal-en.json`, dizin ilk aramadaki dille kurulur) eşleşen
  Arapça kelime + vurgulu karşılığı (ayet panelindeki `.wbw-*` kartlarıyla
  aynı görünüm). Terimlerin **tamamı tek bir kelime karşılığında**
  geçmeli ("sabır namaz" burada sonuç vermez -- o Ayetler'in işi); tam
  kelime karşılıklar önce gelir.
- **Arapça metin** -- sorguda Arap harfi varsa (ör. `الله`, harekesiz de
  yazılsa) ayetin Arapça metninde; bu durumda Türkçe kaynaklar (meal,
  kelime meali, tefsir) hiç aranmaz/yüklenmez. Sonuç satırı sağdan sola
  (RTL) ve Arapça fontla gösterilir.
- **Tefsir (Sa'dî)** -- Sa'dî tefsirinin düz metninde (HTML etiketleri
  temizlenmiş) tam metin arama. Kaynak ~8 MB olduğu için varsayılan
  **kapalı**: sonuçların altında "Sa'dî tefsirinde de ara (≈8 MB
  indirilir)" düğmesi çıkar; tıklanınca indirilip (parça parça, arayüz
  donmadan) dizinlenir ve o oturumda açık kalır -- yeniden aramak için
  düğmeye tekrar basmak gerekmez. Yalnız Latin (Türkçe) terimlerle
  aranır; yüklenemezse hata notu + düğme yeniden görünür, ama bir
  sonraki farklı aramada SESSİZCE yeniden denenmez (yalnızca düğmeye
  tekrar basılınca).

Her bölüm önce kısa bir **önizleme** gösterir (Sureler 3, Konular 3,
Ayetler 5, Kelime meali 3 satır); "Tümünü gör (N)" bölümü yerinde açar
(25'er satır, "Daha fazla göster", "Daralt"). Yalnız tek bölüm varsa
doğrudan açık gelir. Konular sırada Ayetler'den önce: satır sayısı az
ve isabet oranı yüksek ("Sabır" araması için en iyi sonuç 87 ayetlik
"Sabır" konusudur); Ayetler'in uzun listesi altta kalmasın.

Veri yükleme: meal ve konular modal açılırken arka planda yüklenir (ilk
yazışta bekletmesin, konu çipleri de buna bağlı); kelime meali (1,6 MB)
**yalnızca ilk metin aramasında** yüklenir; Arapça metin dizini ağ
kullanmaz (mushaf.json zaten bellekte) ve yalnızca ilk Arapça sorguda
kurulur; tefsir (~8 MB) **yalnızca kullanıcı düğmeye basınca**. Hiçbiri
"2:255" gibi hedef sorgularında indirilmez. Konular/Kelime meali ikincil
kaynak: yüklenemezse o bölüm sessizce atlanır ve modal yeniden açılana
kadar tekrar denenmez (çevrimdışıyken her tuşta boşuna istek atılmasın);
meal (birincil) ve tefsir (kullanıcı istedi) yüklenemezse hata notu
gösterilir -- meal sonraki yazışta otomatik yeniden denenir, tefsir
yalnızca düğmeye tekrar basılınca (sessiz otomatik yeniden deneme yok).
Meal ya da tefsir yüklenemezse ekran okuyucunun durum satırı da aynı notu
söyler (meal önce), ardından varsa bulunanları. O kaynak yüklenirken ya da
yüklenemeyince, başka sonuç olmasa da ne ekran ne durum satırı "sonuç
bulunamadı" der: not ekranda kalır. Tefsir hatasının notu, geç gelen başka
bir kaynak ekranı tazelese de sorgu değişene kadar durur.
Bir kaynak geç yüklenince ekran, kullanıcının açtığı bölümler kapanmadan
tazelenir. **Popüler konu çipleri** adı tam eşleşen konuyu doğrudan açar
(konu verisi yüklenemezse aynı kelimeyi arama olarak çalıştırır).

Kod iki katman: `js/search.js` **saf mantık** (DOM/fetch yok --
normalleştirme, sorgu ayrıştırma, sure eşleştirme, dizinler [meal/kelime
meali/Arapça metin/tefsir], vurgu, son aramalar), `js/arama.js` **arayüz**
(DOM + olaylar; uygulama durumuna (`state`/`els`) bağımlı değil, gezinme/modal fonksiyonları ve
veri yükleyiciler `setupArama`'ya parametre olarak geliyor).

**Dil.** Modülün yazdığı metinler dil tablosunda (`search.*`), sure adları `surahName` ile arayüz dilinde
(`nameOf`), sure satırlarındaki ayet sayısı `common.versecount`. `search.js` dil bilmez: surenin ayet sayısını aşan
istekte hedefe yalnız `outOfRange: true` koyar, "… suresi … ayettir" uyarısını `arama.js` yazar. İngilizcede 1 için
tekil yazıldığından sonuç ve ayet sayıları iki anahtarlıdır (`countText`, `versesText`; Türkçede iki satır aynı).
Aranan meal ve tefsir arayüz dili ne olursa olsun Türkçe olduğundan, başka bir arayüz dilinde onların metnini
gösteren elemanlar `lang="tr"` alır (`searchedTextLang`; WCAG 3.1.2) ve İngilizce bölüm adları bunu söyler ("Verses
(Turkish)", "Tafsir al-Sa'di (Turkish)"). Türkçe arayüzde metinler ve işaretleme eskisiyle aynıdır.

Normalleştirme (`fold`): Latin'de küçük harf, ı/İ/I hepsi `i`, ç ğ ö ş ü
ve şapkalı â î û düz harfe iner, kesme işaretleri atılır; Arapça'da harekeler,
tatvil, hançer elif ve Kur'an'a özgü işaretler atılır, elif çeşitleri `ا`,
`ى/ئ` `ي`, `ؤ` `و`, `ة` `ه` olur; Arap-Hint/Fars rakamları ASCII'ye iner.
Sorgu da dizindeki metin de aynı fonksiyondan geçtiği için "sukur",
"şükür", "ŞÜKÜR" aynı sonucu verir.

Türkçe ekleşmede kök değişir ("sabır" → "sabrı", "kalp" → "kalbi"); düz
alt-dize araması bunu kaçırırdı ("sabır" 23 ayet, kök varyantlarıyla 90).
`termVariants` iki güvenli kural uygular: (1) sert ünsüz yumuşaması
(kalp→kalb, kitap→kitab, azap→azab; fiil çekimi -dık/-tik hariç), (2) ünlü
düşmesi -- **kelime listesiyle**, genel bir desenle değil (genel desen
ölçüldüğünde ölüm→"olm" = "olmak"ın 449 ayeti gibi 3-4 kat gürültü
çıkardı). Ek biçimler yalnızca bir kelimenin **başında** aranır. Tek başına
bağlaç/edatlar ("ve", "ile", "bir"...) çok terimli sorguda arama koşulu
sayılmaz ("sabır ve namaz" mealdeki "sabırla, namazla"yı da bulur).

Testler (`test/search_test.mjs` -- Node, bağımlılıksız; `test/arama_ui_test.mjs`
-- jsdom, gerçek `index.html` + gerçek veri dosyalarıyla; uygulama modüllerinin kablolamasını
kaynak metin üzerinden de denetler):

```bash
cd test && npm ci
node search_test.mjs && node arama_ui_test.mjs
```

Bütün testler tek komutla: `npm test` (bkz. "Testler ve CI").

## Sesli okuma (Oynat)

Alt çubuktaki **Oynat** düğmesi, seçili ayetten (seçili ayet yoksa sayfanın
ilk ayetinden) başlayıp Kur'an'ın sonuna kadar kesintisiz okuyor; çalan kelime
sayfada vurgulanıyor ve sayfa, okuma ilerledikçe kendiliğinden çevriliyor.
Çalarken düğme **Duraklat** oluyor; durdurunca seçili ayet çalınan ayette
kaldığından tekrar basınca oradan devam ediliyor (düğmenin erişilebilir adı
için bkz. "Erişilebilirlik"). Okuma 114:6'da bitiyor, başa sarmıyor.

- **Ses.** Ayet sesleri uzaktan geliyor:
  `https://audio-cdn.tarteel.ai/quran/<okuyucu>/SSSAAA.mp3` (sure ve ayet
  üçer haneli). QUL'un exportunda 6236 ayetin hepsi tam bu kalıpta olduğundan
  adres ayet başına saklanmıyor, `js/playback.js` `recitationAudioUrl`'de yeniden
  kuruluyor (`tools/build_recitation.py`, kalıba uymayan tek kayıtta bile
  üretimi durduruyor). Okuyucular `RECITERS`'te: **Husarî (Mücevved)** ve
  **Abdülbâsıt Abdüssamed (Mücevved)**. Ana Oynat düğmesi her zaman Husarî'yi
  çalıyor; ikincisi yalnızca Ezber > Dinle'de seçilebiliyor. Çalınan sesler
  servis worker'ın ses önbelleğine giriyor (bkz. "PWA ve çevrimdışı
  önbellekleme").
- **Kelime vurgusu.** `data/recitation-husary-mujawwad.json` ve
  `data/recitation-abdulsamad-mujawwad.json`, her ayet için `[ayette kelime
  sırası, başlangıç ms, bitiş ms]` üçlülerini taşıyor (QUL'un "Recitations and
  segments" exportundan `tools/build_recitation.py` ile üretildi; ilk
  kullanımda tembel yükleniyor, o sırada düğme "Yükleniyor…" diyor). Çalan
  sesin `currentTime`'ı her animasyon karesinde (`syncHighlightLoop`) bu
  aralıklarla eşleştirilip (`wordIdAtTime`) o kelimenin glyph'lerinin arkasına
  vurgu çiziliyor (`updateWordHighlight`). Eşleştirme sıraya değil ZAMANA
  bakıyor: bazı ayetlerde okuyucu bir kelimeyi ya da öbeği tekrarladığı için
  aynı sıra numarası iki kez geçiyor. Birkaç ayette okunan bölüt sayısı
  mushaftaki kelime sayısından bir fazla; karşılığı olmayan o son bölüt,
  yanlış kelimeyi vurgulamasın diye sessizce yok sayılıyor.
- **İstiâze ve besmele.** Fâtiha'nın 1. ayetinden önce eûzü klibi
  (`audio/euzuhusari.mp3`, `audio/euzuabdulsamad.mp3` -- depoda duran iki küçük
  dosya; servis worker kurulumda önceden indirdiği için çevrimdışı da çalıyor),
  Tevbe dışındaki her surenin 1. ayetinden önce de besmele çalıyor; besmele ayrı
  bir klip değil, okuyucunun kendi 1:1 kaydı (`introAudioFor`; ayet sesleri gibi
  uzaktan geliyor ve dinlendikçe önbelleğe giriyor). Bunlar sayfadaki metne ait
  olmadığından o sırada hiçbir kelime vurgulanmıyor.
- **Tek ses motoru.** Oynat, Ezber > Dinle ve Oku/Yaz'ın "ayet tamamlanınca
  oku" adımı aynı `<audio>` öğesini paylaşıyor; biri başlayınca diğeri
  duruyor. `state.playback.requestId` bir "bu oturum hâlâ geçerli mi"
  bekçisi: durdurma ya da yeniden başlatma, uçuştaki eski bir devamın (sayfa
  yüklemesi, ses başlatma) yeni oturuma karışmasını engelliyor.
  `test/recitation_playback_test.mjs` sıradaki ayet mantığını
  (`nextAyahRef`), kelime zamanlamasını ve ses adresi kurmayı doğruluyor.

## Ezber (Dinle / Oku / Yaz)

Alt çubuktaki **Ezber** düğmesi üç sekmeli bir modal açıyor. Üçünde de bir
**sure** (ayrı bir alt panelden seçiliyor; seçince aralık o surenin tamamına
ayarlanıyor) ve bir **başlangıç / bitiş ayeti** isteniyor. Modal son
kullanılan ayarlarla açılıyor (hiç kullanılmadıysa seçili ayetle: o ayetin
suresi, başlangıç = bitiş = o ayet); aralık geçersizse (başlangıç > bitiş ya
da surenin ayet sayısını aşıyor) Türkçe bir uyarı gösterilip başlanmıyor. Her
sekmenin son ayarları (aralık, tekrar sayıları, okuyucu) tarayıcıda
hatırlanıyor (`localStorage`, `quran-reader-ezber-v1`; özel pencerede ya da
depolama kapalıyken sessizce atlanıyor).

- **Dinle** -- birikimli tekrar. Kârî (Husarî / Abdülbâsıt Abdüssamed; sure
  gibi ayrı bir alt panelden seçiliyor), **Ayet Tekrar Sayısı** (her ayet
  kaç kez okunsun) ve **Aynısını Tekrar Sayısı** (tüm aralık kaç kez baştan
  alınsın) seçiliyor; ikisi de 1-99. Sıra:
  eûzü, besmele, 1. ayet (tekrar sayısı kadar), sonra aralığın başından o
  ayete kadar her ayet bir kez ("tekrar zinciri"), sonra 2. ayet (tekrar
  sayısı kadar) ve yine başından 2. ayete kadar zincir... -- yani zincir her
  ayette uzuyor. Aralık bitince "Aynısını Tekrar" sayısı kadar baştan
  alınıyor, sonra duruyor. Besmele, Fâtiha ve Tevbe'nin 1. ayetinden başlayan
  aralıklar dışında her turun ve her zincirin başında çalıyor
  (`ezberBasmalaNeeded`). Aşama makinesi `startEzberPlayback` /
  `ezberAdvance`'te (`euzu → besmele → ayah × tekrar → review-besmele →
  review-ayah ...`); kelime vurgusu, sayfa takibi ve ses önbelleği normal
  Oynat'la aynı. Çalarken Oynat düğmesi "Duraklat" oluyor ve etiketinde
  "صدق الله العظيم" yazıyor; ikinci basış durduruyor.
- **Oku** -- sırayla kelime açma. Sıradaki ayet ve aralıkta henüz sırası
  gelmemiş ayetler (sayfada görünenler) kâğıt renginde yuvarlatılmış
  kapaklarla gizleniyor; tamamlananlar açık kalıyor. Sıradaki ayetin üzerine
  dokununca sıradaki KELİME açılıyor ve Türkçe karşılığı (kelime meali
  verisinden) ~1,5 sn bir baloncukta gösteriliyor. Klavye ve ekran okuyucu
  için aynı işi alt çubuktaki **Sıradaki kelimeyi aç** düğmesi yapıyor
  (`#ezber-reveal`; Oku başlayınca odak ona geliyor, Enter/Boşluk bir kelime
  açıyor; açılan kelime, ayetin bitişi ve oturum sonu duyuruluyor; fareyle
  kullananlara görünmüyor, bkz. "Erişilebilirlik"). Ayetin son kelimesi
  açılınca ayet bir kez (Husarî, vurgusuz) okunuyor ve sıradaki ayete
  geçiliyor (ses yüklenemezse -- çevrimdışı -- hemen); son ayetten sonra
  oturum kendiliğinden bitiyor. Başka ayetlere ya da boşluğa dokunmak yok
  sayılıyor.
- **Yaz** -- sırayla harf yazma. Aynı gizleme, ama birim kelime değil harf
  (bir temel harf ve ona bağlı işaretler, `splitIntoUnits`) ve girdi ekrandaki
  Arapça sanal klavyeden (Arapça klavye düzeni açıksa gerçek klavyeden de,
  bkz. "Erişilebilirlik"): basılan tuş sıradaki harfle eşleşirse o harf
  açılıyor, eşleşmezse ekranda HİÇBİR şey olmuyor (görsel hata ya da ceza yok;
  ekran okuyucuya "Bu harf değil" deniyor). Eşleştirme kulakla ayırt edilmeyen
  yazım farklarını aynı sayıyor: tüm elif biçimleri (`أ إ آ ٱ`) `ا`, `ة` `ه`,
  `ؤ` `و`, `ئ ى` `ي` (`ezberBaseChar`). 💡 tuşu, sıradaki kelimenin Türkçe
  anlamını klavyenin üstünde gösterip gizliyor (ekran okuyucuya da
  duyuruluyor). Ayet tamamlanınca Oku'daki gibi okunup sıradakine geçiliyor.
  Klavye, alt çubuğun GERÇEK (ölçülen) yüksekliğinin hemen üstünde duruyor ve
  sayfanın altında o kadar boşluk ayırıyor (`--yaz-keyboard-space`); böylece
  son satırlar klavyenin altında kalmıyor.

Oku ve Yaz oturumları sürerken Ezber düğmesi **Bitir**'e dönüşüyor (basınca
kapaklar kalkıyor, klavye ve baloncuk kayboluyor, ses duruyor) ve ayet gezgini
gizleniyor -- orada ayete dokunmak kelime açmak demek, panel açmak değil (bkz.
"Erişilebilirlik"). Oturumun başı, her ayetin kelime (Oku) ya da harf (Yaz)
sayısı, Oku'da açılan her kelime, Yaz'da her harfin sonucu ve oturumun sonu
ekran okuyucuya duyuruluyor (`#nav-announcer`); "Sıradaki kelimeyi aç" düğmesi
yalnızca Oku sürerken var, Yaz'da odak ekran klavyesinin ilk tuşuna geliyor.
Yaz'ın harf birimleri sayfa çizilirken (`js/render.js`) hesaplanıyor ve her
biri satırda ölçülmüş bir x aralığına bağlı;
`test/full_corpus_test.mjs`, Kur'an'ın 325.585 harf biriminin hepsini metinden
hesaplanan sayıyla karşılaştırıyor (bilinen tek istisna: sayfa 451, kelime
61960).

## Erişilebilirlik

> **Not (modül bölünmesi).** Bu bölümdeki geçmiş kayıtlar (`Düzeltme (...)` başlıkları, yeni test ve mutasyon sayıları) `js/app.js`
> tek dosyayken yazıldı; oradaki `js/app.js`, bölünmeden önceki tek dosyadır. Bir işlevin şimdiki yeri için "Modül haritası"na bakın.

**Sayfa/sure/ayet geçişi anonsu.** `#nav-announcer` (`body`'nin doğrudan
altında, `role="status"` + `aria-live="polite"` + `aria-atomic="true"`,
`.sr-only` ile görsel olarak gizli ama erişilebilirlik ağacında) tüm
gezinmenin tek hunisi olan `showPage`'in sonunda `announceNavigation()`
ile güncelleniyor -- `goToPage`/`goToSurah`/`goToAyah`/`goToJuz`/`goToHizb`/
`goToRub`/`goToManzil`/sayfa okları, hepsi `showPage`'e çıktığı için tek
bir yerden kapsanıyor. Anons metni: `"Sayfa N, <Sure Adı> Suresi, M. ayet"`.
Önce bölge boşaltılıp **50ms gecikmeyle** asıl metin yazılıyor (`els.navAnnouncer.textContent = ""` sonra `setTimeout`) -- art arda aynı hedefe
gidilirse (metin öncekiyle birebir aynı kalsa bile) yine gerçek bir DOM
değişikliği garanti edilmiş oluyor, çünkü değişmeyen bir `aria-live`
içeriğini bazı ekran okuyucular sessizce yok sayıyor.

Aynı bölge **ayet panelinin açılışını ve kapanışını** da duyuruyor
(`"<Sure> <ayet> detayı açıldı"` / `"Ayet detayı kapatıldı"`). Aynı ~50 ms
penceresinde gelen anonslar (bir ayete dokununca hem sayfa/ayet hem panel
anonsu) **tek metinde birleşiyor** -- yoksa ikincisi birincinin yerine
yazılır ve biri hiç duyulmazdı; aynı anahtarla gelen yeni anons bekleyenin
yerine geçiyor (tuşa basılı tutarak sayfa çevirirken yalnızca sonuncusu
söylenir). Mantık `js/announce.js`'te `<announce>` işaretleri arasında;
`test/erisilebilirlik_test.mjs` o bloğu çıkarıp Node'da çalıştırıyor.

**`#page-container` canlı bölge DEĞİL.** Eskiden `aria-live="polite"`
taşıyordu; ama sayfa her değiştiğinde yeniden kurulan SVG'nin görünmez
metin katmanı (sayfa başına ~1200 karakter Arapça) "eklenen içerik"
sayılıp baştan sona okutuluyor, 37 karakterlik gerçek anons onun yanında
kayboluyordu; ayet paneli açılıp kapanırken de sayfa metni (üst + alt
dilim) yeniden okunuyordu. Başsız bir Chromium'da DOM düzeyinde ölçüldü:
sayfa çevirmede canlı bölgelere eklenen metin 1192 → 37 karakter, paneli
kapatmada 1155 → 21. Panelin **kendi** dinamik içeriği -- kelime meali/meal
ilk kez yüklenince gövdenin yeniden yazılması, tefsir sekmesine basınca
içeriğin gelmesi (sekme düğmesinin kendi durumunu `aria-expanded` söylüyor,
metnin geldiğini canlı bölge duyuruyor) -- için canlı bölge artık
yalnızca `.word-meal-body` üzerinde.

**Görünmez metin katmanı.** `js/render.js`'teki `addTextSelectionLayer`,
her mushaf satırının gerçek/seçilebilir Unicode metnini bir
`<foreignObject><div class="text-layer-line" dir="rtl">` ile (görünür
glif'leri çizen SVG `<path>`'lerin üstüne, `color: transparent` ile --
`display:none`/`visibility:hidden` DEĞİL) yerleştiriyor; PDF.js'in metin
katmanı tekniğinin aynısı. Ayet satırlarında metin kelime kelime: her
kelime bir `<span class="text-layer-word" data-word-id="N">` (N, mushaf
verisindeki kelime kimliği; ayet sonu işareti ayrı bir kelime), kelimeler
arası boşluk soldaki kelimenin span'ının sonunda; besmele satırı düz metin.
Ezber'in kapak altı metni ağaçtan çıkarması buna dayanıyor (aşağıda). Gerçek
(önbellekteki) SVG'de `render.js` hiçbir yerde `aria-hidden` uygulamıyor, üst
SVG'de de `role="img"` yok (olsaydı içindeki gerçek metni tek bir resim gibi
"yutabilirdi"). Yapısal olarak doğru. İki istisna var, ikisi de uygulama kodundan (`ayah-panel.js`, `ezber-study.js`):
ayet panelinin açıkken kurduğu ikinci kopya (sonraki paragraf) ve Ezber
oturumunda kapakların altında kalan kelimeler (Ezber bölümlerinin sonundaki
"Ezber sırasında kapakların altındaki metin" paragrafı).

**Ayet paneli açıkken sayfa metni erişilebilirlik ağacında bir kez.** Panel
sayfayı görsel olarak ikiye böldüğü için (bkz. "Ayet detay paneli") DOM'da
iki SVG var: üst dilimde gerçek, önbellekteki sayfa; alt dilimde onun klonu.
Kesim yalnızca görsel (`overflow:hidden`), iki SVG de görünmez metin
katmanının TÜM satırlarını taşıyor; yani panel açıkken ekran okuyucu sayfayı
okuyor, paneli okuyor, sonra sayfayı baştan bir kez daha okuyordu. Başsız
Chromium'da (CDP `Accessibility.getFullAXTree`; ağaçtaki görünür her düğüm
DOM'daki yerine göre üst/alt dilim/panel diye sınıflandı) yamadan ÖNCE
ölçüldü: panel kapalıyken 1. sayfada 7 Arapça satır (309 karakter) görünür,
panel açılınca üst dilimde 7 + alt kopyada 7; Bakara 3. sayfada 15 + 15 (1233
+ 1233 karakter). Alt dilim artık `aria-hidden="true"`; gerçek üst dilim,
panel ve panel kapanınca geri kurulan tek SVG ağaçta kalıyor. Alt kopya her
açılışta baştan kurulduğundan işaret kapanışta kendiliğinden gidiyor, gerçek
SVG'ye hiç dokunulmuyor. `inert` bilerek kullanılmadı: fare/dokunma
tıklamasını da keserdi, oysa alt dilimdeki ayete dokunmak ve sure başlığına
basmak çalışmaya devam etmeli; kopyada odaklanabilir öğe de yok, yani klavye
yolu etkilenmiyor. Yamadan SONRA aynı ölçüm: panel açıkken görünür Arapça
satır 7 + 7 -> 7 (430 ve 1200 px, 1. sayfa) ve 15 + 15 -> 15 (430 px, 3.
sayfa); ağaçtaki görünür düğüm sayısı 238 -> 204, 240 -> 206 ve 343 -> 275;
panel kapalıyken (açılıştan önce ve kapandıktan sonra) ağaç yamasızla birebir
aynı (143, 146 ve 191 düğüm). Panel açıkken alt dilimdeki bir ayete fareyle
tıklamak yamasızla aynı ayeti seçiyor (1. sayfada 7. ayet, 3. sayfada 16.
ayet). Görünüm değişmedi: fareyle ulaşılan 4 durumun (kapalı sayfa, panel
açık, panel kapalı, Sure Bilgisi) 1., 2. ve 3. sayfada, 430 ve 1200 px'te
ekran görüntüleri yamasız sürümle piksel piksel aynı (24 çiftte 0 piksel
fark); ayet gezgini yamasının Chromium akışları (Tab durakları, Enter/Space
ile panel ve Sure Bilgisi, odak yönetimi, Ezber) yamalı ağaçta aynen geçti.
`test/erisilebilirlik_test.mjs`e 29 kontrol eklendi (gerçek
`openWordMealStructure`/`mountClosedPage` kaynaktan çıkarılıp gerçek
`index.html` ve gerçek metin katmanıyla jsdom'da çalışıyor): alt kopya
`aria-hidden` ve ağaçta kalan satırlar yalnızca üst dilimin, panel ve gerçek
SVG'ye dokunulmamış, kapanışta ve ikinci açılışta hiçbir işaret kalmıyor,
`inert`/`pointer-events` yok, kopya sadık (içindeki metin seçilebilir),
kopyada odaklanabilir öğe yok. Her parça tek tek bozularak (16 mutasyon:
geri alma, yanlış dilim, panel, `#page-container`, `inert`, `"false"`, gerçek
SVG, yalnızca ilk açılış, kopyadan satır silme, sızan odaklanabilir öğe,
kapanışta artık, klon farkı, `pointer-events`) testlerin kırıldığı
doğrulandı. Ödünleşme: okuma sırası "sayfa metni, sonra panel" oldu (görsel sıra
"kesimin üstü, panel, kesimin altı"); dokunarak keşfeden bir ekran okuyucu
kullanıcısı panelin altındaki satırların üstünde parmağını gezdirince artık
bir şey duymaz (aynı satırlar üst kopyada sırayla okunur, alttaki ayetlere de
ayet gezgininden gidilir) -- bu beklenti, gerçek cihazda sınanmadı.

**Arapça metin parçalarının dili (`lang="ar"`).** Belge dili `tr`
(`<html lang="tr">`); ekran okuyucunun/TTS'in sesi `lang`e göre seçildiği
için işaretsiz Arapça metin Türkçe sesle okunmaya çalışılır (WCAG 3.1.2,
Dil Parçaları). Şunlar `lang="ar"` taşıyor: metin katmanı satırları
(`render.js`), üst çubuktaki Arapça sure adı, Oynat düğmesinin etiketi, 29
Arapça klavye tuşu (💡 İpucu tuşu hariç: aria-label'ı Türkçe), sure/cüz/
hizb/rub/menzil/arama listelerindeki ve sure bilgisi/konu modallarındaki
Arapça adlar, ayet metinleri, kelime kartları ve konu açıklamalarındaki
satır içi Arapça parçalar (bunlar veriden `<span class="ar">` olarak
geldiği için çizim anında `markArabicSpans` ekliyor, veri dosyası
değişmedi). Oynat düğmesinin etiketi hem Arapça ibare hem Türkçe durum
metni ("Yükleniyor…") taşıdığından metin ve dil tek yerden, birlikte
yazılıyor (`setPlayLabel`). `test/erisilebilirlik_test.mjs`, işaretlenecek
yerleri elle yazılmış bir listeden değil CSS'ten türetiyor: `--font-arabic`
kullanan her sınıfın taşındığı her etiket `lang="ar"` içermiyorsa test
kırılıyor; yani ileride eklenecek yeni bir Arapça öğe de yakalanır. Başsız
Chromium'da 14 arayüz durumunun (açılış, sure/cüz modalları, sure bilgisi,
ayet paneli, konu modalı, arama, ezber) her birinde DOM'da 610-791 Arapça
metin düğümü vardı ve durumlar boyunca taranan toplam 9.567 kaydın 9.554'ü
dilsizdi (yalnızca arama modalındaki 13'ü işaretliydi); şimdi hepsi
tarayıcının kendi `:lang(ar)` eşleşmesinde Arapça. Ekran
görüntüleri ve metin katmanı satırlarının ölçüleri değişmedi. Sa'dî tefsiri
metinlerindeki Arapça alıntılar bu yamada kapsam dışıydı; sonradan ele alındı,
bkz. aşağıdaki "Sa'dî tefsirinin dil işaretleri".

**Oynat düğmesinin erişilebilir adı.** Düğmenin adı yalnızca ekrandaki Arapça
ibareydi ("بسم الله الرحمن الرحيم"; çalarken "صدق الله العظيم", veri
yüklenirken "Yükleniyor…") ve ayrıca `aria-pressed` taşıyordu. Başsız
Chromium'un erişilebilirlik ağacında (CDP `Accessibility.getPartialAXTree`;
boşta, veri yüklenirken, çalarken, Enter / Space / fareyle durdurunca ve
Ezber > Dinle çalarken/durunca: 10 durum, 430 ve 1200 px) yamadan ÖNCE
ölçülen ad hep o ibareydi, durum "pressed=false/true"; düğmenin ne yaptığını
söyleyen tek bir Türkçe sözcük yoktu. Şimdi ad
`aria-labelledby="play-btn-action play-btn-label"` ile iki parçadan kuruluyor:
görünmez (`.sr-only`) Türkçe eylem (`#play-btn-action`: boştayken "Oynat",
çalarken "Duraklat") ve ekranda görünen etiket (`#play-btn-label`,
`lang="ar"`). Ölçülen adlar: boşta "Oynat بسم الله الرحمن الرحيم", yüklenirken
"Duraklat Yükleniyor…", çalarken "Duraklat صدق الله العظيم", durdurunca yine
"Oynat بسم…"; Enter, Space, fare ve Ezber > Dinle yollarında aynı, `pressed`
özelliği yok, odak düğmede kalıyor, sayfa hatası 0. Kararlar:

- **`aria-label="Oynat"` değil, `aria-labelledby`.** `aria-label` ekrandaki
  Arapça ibareyi addan çıkarırdı; WCAG 2.5.3 (Adda Etiket / Label in Name)
  ise sesle kumanda eden kullanıcının ekranda gördüğü metni söyleyerek
  düğmeye basabilmesini ister. Ad görünen metni içeriyor. Eylem başta: Türkçe
  ekran okuyucu kullanıcısı önce ne yapacağını duyar; 2.5.3 yalnızca "içersin"
  der, etiketin başta olması ise en iyi uygulamadır -- burada bilinçli bir
  ödünleşme.
- **`aria-pressed` kaldırıldı.** Adı durumla birlikte değişen bir düğmede
  ikisi birden "Duraklat, geçiş düğmesi, basılı" gibi çelişkili okunur (ARIA
  APG Button deseni: etiketi değişen düğmede `aria-pressed` kullanılmaz).
  Durum artık adın kendisinde.
- **Yüklenirken de "Duraklat".** O sırada ikinci dokunuş oturumu durduruyor
  (tıklama işleyicisi `state.playback.active`'e bakıyor), ad bunu söylemeli;
  bu yüzden `setPlayActive(true)` ilk `await`'ten önce çağrılıyor.
- **"Duraklat" gerçek bir duraklatma değil.** Durdurunca ses sıfırlanıyor;
  seçili ayet çalınan ayette kaldığından tekrar basınca o ayetin başından
  başlıyor (ayetin ortasından değil). Davranış değişmedi, yalnızca ad ona
  uyuyor; ayet ortasından devam istenirse ayrı bir iş.
- **Tek yazım yeri.** `.playing` sınıfı ile eylem sözcüğü yalnızca
  `setPlayActive`'ten, üç çağrı noktasından (`startPlayback`, `stopPlayback`,
  `startEzberPlayback`) yazılıyor; görünüm ile ad ayrışamaz.

`test/erisilebilirlik_test.mjs`'e 46 kontrol eklendi (99 → 145): statik
işaretleme; gerçek `setPlayLabel`/`setPlayActive` (`playback.js`'ten kaynak olarak
çıkarılıp) gerçek `index.html`'e uygulanıyor ve ad, elle yazılmış bir
hesapla değil, axe-core'un accname uygulamasıyla hesaplanıyor (5 durum:
yükleniyor, çalıyor, durdu, Ezber çalıyor, Ezber durdu); kaynak kontrolleri
(tek yazım yeri, üç çağrı noktası, ilk `await`'ten önce, tıklama işleyicisi,
`els.playBtnAction`). Her parça tek tek bozularak (28 mutasyon:
`aria-pressed`'in geri gelmesi, `aria-labelledby`'nin eylemi düşürmesi /
sırasının ters olması / `aria-label`'e dönmesi, `.sr-only` / `aria-hidden` /
`hidden` / yanlış `id` / düğme dışına taşıma, eylem öğesine `lang="ar"`,
Oynat/Duraklat yer değiştirmesi, yazım hatası, İngilizce sözcük, üç çağrı
noktasının her birinin eksilmesi, yükleme sonrasına kayma, `.playing`'in iki
yerden yazılması, tıklama işleyicisinin hep başlatması, etiket/dil ayrışması)
testin kırıldığı doğrulandı; değişikliksiz hâl diğer beş test dosyasıyla
birlikte geçiyor. Alt çubuğun ekran
görüntüleri (6 durum + boştaki tam sayfa, 430 ve 1200 px, sayfa 1 ve 3: 28
çift) yamasız ağaçla piksel piksel aynı (0 farklı piksel); durumların
birbirinden binlerce piksel farklı olduğu ayrıca doğrulandı, yani
karşılaştırma boş değil. **Sınır:** gerçek bir ekran
okuyucuyla denenmedi: odaktaki düğmenin adı değişince ("Oynat" → "Duraklat")
ekran okuyucunun yeni adı duyurup duyurmadığı ve adın Arapça kısmının Arapça
sesle okunup okunmadığı bilinmiyor (aşağıda 13. madde).

**Modal odak yönetimi.** Yedi modalın (sure, cüz, sayfa, ezber, sure bilgisi,
konu, arama) hepsi `role="dialog"` + `aria-modal="true"` +
`aria-labelledby` taşıyordu, ama odağa hiç dokunulmuyordu. Başsız
Chromium'da (430 ve 1200 px görünüm; fare + klavye; 7 modalın her biri
için aynı senaryo) yamadan ÖNCE ölçülen durum: modal açılınca odak modalın
içine girmiyor, arkadaki düğmede ya da `<body>`'de kalıyordu (yalnızca
arama modalı giriş alanına odaklanıyor: 1/7) -- ekran okuyucu "Sure Seç,
iletişim kutusu" demiyor, Tab de modalın ALTINDAKİ sayfada dolaşıyordu
(Tab durağı sayıları: sure 229, konu 189, cüz 35, ezber 12, arama 8, sayfa
6, sure bilgisi 4); modalın son durağında Tab odağı dışarı taşıyordu
(içeride kalan: 0/7); Esc, Kapat, perdeye tıklama ya da bir öğe seçme ile
kapanınca odak modalı açan düğmeye değil `<body>`'ye düşüyordu (açana dönen:
0/6, öğe seçmede 0/3) -- Tab sayfanın başından başlıyor, ekran okuyucu
kullanıcısı nerede olduğunu kaybediyordu. `js/modal-odak.js` bunu üç şeyle
çözüyor (WAI-ARIA APG "Dialog (Modal)" deseni) ve `openModal`/`closeModal`'a
tek yerden bağlı:

- **Açılışta odak modalın kendisine** alınıyor (`tabindex="-1"`: programatik
  odak alır, Tab sırasına girmez). Ekran okuyucu başlığı ve rolü okur;
  229 duraklı bir listede ilk öğeye ya da Kapat düğmesine atlamaktan daha
  iyi. Arama modalı kendi giriş alanına odaklanmaya devam ediyor (`onOpen`,
  `enter()`'den SONRA çalışıyor). `.modal-sheet:focus { outline: none }`:
  kapsayıcı etkileşimli bir öğe değil, klavyeyle açınca bütün sheet'in
  çevresine halka çizilmesin; düğme/giriş öğelerinin `:focus-visible`
  halkası olduğu gibi duruyor.
- **Tab/Shift+Tab modalın içinde dönüyor** (son durakta Tab -> ilk; ilk
  durakta ya da kapsayıcıdayken Shift+Tab -> son). Odak başka bir yolla
  dışarı düşerse (yardımcı teknoloji, gizlenen bir öğeden `<body>`'ye düşen
  odak) `focusin` güvenlik ağı onu son Tab yönüne göre içeri çekiyor. Durak
  listesinde `[hidden]`/`[inert]` atası olanlar, `display:none` /
  `visibility:hidden` olanlar (`checkVisibility()`), devre dışı ve
  `tabindex="-1"` öğeler yok.
- **Kapanışta odak açana dönüyor.** Arama -> konu gibi modaldan modala
  geçişlerde en baştaki açan korunuyor (zincirin sonunda odak yine baştaki
  düğmeye döner); ara modalın kapanışı odağı geri vermiyor. Safari/iOS
  tıklanan düğmeye odak vermediği için (`document.activeElement` `<body>`
  kalıyor) yakalama aşamasında son tıklanan etkileşimli öğe de tutuluyor
  ve yalnızca taze ise (1 sn) kullanılıyor. Sure başlığına SVG üzerinden
  fareyle/dokunarak açılan Sure Bilgisi'nin odaklanabilir bir açanı yok;
  orada kapanışta odağa dokunulmuyor. Klavye/ekran okuyucuyla açılınca
  açan, gezgindeki sure başlığı düğmesi ve kapanışta odak ona dönüyor (bkz.
  aşağıdaki "Ayete ve sure başlığına klavye / ekran okuyucu erişimi").

Aynı senaryo yamalı sürümde: açılışta odak modalda 7/7, açılışta Shift+Tab
içeride 7/7, son durakta Tab içeride 7/7, kapanışta odak açana dönüyor
(Esc, Kapat ve perde için ayrı ayrı 6/6; Sure Bilgisi'nin açanı yok), öğe
seçerek kapanışta 3/3; klavyeyle açılan kapsayıcıda halka yok (0/4), ama
arama girişi 2 px halkasını koruyor.
Görünüm değişmedi: fareyle açılmış 7 modalın ekran görüntüleri 430 ve
1200 px'te yamasız sürümle piksel piksel aynı (14 görüntüde 0 piksel
fark). Klavyeyle (Enter) açılışta tek fark üst çubukta: yamasızda odak
açan düğmede kaldığı için o düğmenin altın odak halkası perdenin ardında
görünür, yamalıda odak modalın içinde olduğundan görünmez; sheet'in
çevresinde yeni bir halka çıkmıyor.

**Aynı yamada kapatılan gizli bir hata: kapat-hemen-yeniden-aç.**
`closeModal`'ın kapanış bitişi (`transitionend` + 320 ms yedek
zamanlayıcı) modalı `hidden` yapıyor; kapanış animasyonu bitmeden modal
YENİDEN açılırsa eski zamanlayıcı yeni açılışı gizliyordu -- modal görünmez
ama "açık" kalıyor, perde ekranda takılıyor, Esc bile çalışmıyordu
(`closeModal` zaten gizli modalı atlıyor). Eski kodda buna pratikte
ulaşılamıyordu (Esc odağı `<body>`'ye düşürüyordu; perde -- `position:
fixed; inset: 0`, `pointer-events` kapatılmıyor -- kapanış sürerken de
fare tıklamasını karşılıyor), ama odak açan düğmeye dönünce
klavyeyle ("Esc, hemen ardından Enter") ulaşılabilir hâle gelecekti; o
yüzden aynı yamada kapatıldı: `finish` artık modal o arada yeniden
açıldıysa dokunmuyor. Yamasız sürümde aynı durum (odak elle açana alınarak
taklit edildi) sabit açanı olan 5 modalın 5'inde arayüzü kilitledi, yamalıda
0/5.

`test/modal_odak_test.mjs` (jsdom, 108 kontrol): 7 modalın işaretlemesi ve
`closeAllModals` listesiyle bire bir örtüşmesi, `tabbablesIn`/`isRendered`,
`createModalFocus`'un GERÇEK `index.html` üzerinde davranışı (döngü,
kaçan odağın geri çekilmesi, Chromium ve Safari/iOS açan yakalama yolları,
tıklama kaydının açanın kendi `click` işleyicisinden ÖNCE yapılması,
zincirleme açılış, yok olmuş/gizli/devre dışı açanda sessiz vazgeçme) ve
`modals.js`'in `openModal`/`closeModal`/`closeAllModals` bloğunun kaynaktan
çıkarılıp gerçek modal işaretlemesiyle çalıştırılması (sıralama, kapat-aç
yarışı, `restoreFocus:false`). Her parça tek tek bozularak (modülde 20,
`app.js`'te 12, HTML/CSS'te 4, `sw.js`'te 2 -- toplam 38 mutasyon)
testlerin gerçekten kırıldığı doğrulandı. Sınır: jsdom'da düzen ve gerçek
Tab gezintisi yok; yukarıdaki Chromium ölçümü bu açığı kapatıyor, ama gerçek
ekran okuyucu testinin yerini tutmuyor.

**Sure Bilgisi'nde bağlantı -> ayrıntı -> Geri: odak.** Sure Bilgisi
metnindeki bir bağlantıya (ör. "Bakara", "1-32") Enter basınca içerik modalın
içinde bir alt görünüme (`#surah-info-detail`) geçiyor, Geri ana içeriğe
dönüyor. İki geçişte de odaktaki öğe az önce gizlenen panelin içinde
kalıyordu. Gerçek Chromium'da (430 px; yalnızca Tab ve Enter; 50. sayfada
gezginin "Âl-i İmrân Suresi hakkında bilgi" düğmesi -> Enter -> metindeki
"Bakara" bağlantısı) yamadan ÖNCE ölçülen durum: bağlantıya Enter ->
`document.activeElement` `<body>`, erişilebilirlik ağacında "yok sayıldı"
(ekran okuyucu yeni görünümü duymuyor); sonraki Tab görünümün ortasından
sürüyor ("Geri dön"e gidiyor, Kapat'a değil); Geri'ye Enter -> yine `<body>`
(okuyucu, 18 bağlantılı bir metinde kaldığı yeri kaybediyor). Konu
Fihristi'nin çip/bağlantı/Geri geçişleri bunu daha önce aynı yöntemle
çözmüştü (`pushTopicsModalTopic`); Sure Bilgisi'nde yoktu. Şimdi (`js/surahinfo-modal.js`,
`<surah-info-detail>` bloğu):

- **Ayrıntıya girerken odak modalın kapsayıcısına** alınıyor (modal
  açılırkenki gibi). Ölçüldü (430 ve 1200 px'te aynı): odak `dialog`, ad
  "3. Âl-i İmrân"; sonraki Tab "Kapat". Görünüm zaten açıkken içerik yenilenirse ("Yükleniyor…" ->
  ayetlerin meali) odağa dokunulmuyor: kullanıcı o arada Geri'ye ya da bir
  düğmeye gelmiş olabilir.
- **Geri'de odak ayrıntıyı açan bağlantıya** dönüyor (ölçüldü: `link`, ad
  "Bakara"; `:focus-visible` eşleşiyor, halka Tab'la gelindiğindekiyle aynı
  `outline: auto`, kaydırma konumu yerinde). Ana içerik yeniden kurulmadığı
  için bağlantı yerinde; kapsayıcıya dönmek, çok bağlantılı bir metinde
  Tab'la en baştan başlamak demek olurdu. Bağlantı yoksa ya da odak
  alamıyorsa kapsayıcıya.
- Genel sıfırlama (`closeSurahInfoDetail`; modal kapanırken de çağrılıyor)
  odağa dokunmuyor, yalnızca açan kaydını temizliyor.

"Mushaf'a Sureye Git" / "Mushaf'ta Ayete Git" bu yamada DEĞİŞTİRİLMEDİ, ama
aynı sahnede ölçüldü, çünkü eski sınır ("açan düğme yeniden kurulur, odak
`<body>`'ye düşebilir") gezgin yolunda yanlış çıktı: gezgin düğmesiyle
açılınca sayfa değişirse odak gidilen ayetin gezgin düğmesine iniyor
("Bakara Suresi, 1. ayet", sayfa 2; 3:130 için "Âl-i İmrân Suresi, 130.
ayet", sayfa 66); aynı sayfada kalınırsa açan sure başlığı düğmesine
dönüyor (seçili ayet, ayet listesinin tek Tab durağı); Esc ile kapatınca da
açan düğmeye. Sayfa yeniden kurulana kadar (bu ölçümlerde yaklaşık 40-60
ms) odak kısa süre eski açan düğmede duruyor, sonra gidilen ayete geçiyor;
ekran okuyucunun ikisini art arda okuyup okumadığı bilinmiyor. Odak yalnızca
başlığa fareyle/dokunarak açılmış Sure Bilgisi'nde `<body>`'de kalıyor:
orada odaklanabilir bir açan yok (bkz. "Kapanışta odak açana dönüyor") ve
bilerek öyle bırakıldı -- fare kullanıcısına görünmeyen bir gezgin düğmesine
odak vermek, sonraki Space/ok tuşlarının anlamını (kaydırma yerine paneli
aç / ayeti seç) sessizce değiştirirdi.

Aynı ölçümde çıkan bir bulgu (kapalı akordeon bölümlerinin içeriği Tab
sırasında duruyor) bu yamada DEĞİŞTİRİLMEDİ; ayrı bir commit olarak
düzeltildi, bkz. aşağıdaki "Sure Bilgisi'nde kapalı akordeon bölümleri".

`test/sure_bilgisi_odak_test.mjs` (yeni, jsdom, 46 kontrol): modals.js ve surahinfo-modal.js'ten GERÇEK
`openModal` bloğu ile GERÇEK `<surah-info-detail>` bloğu çıkarılıp gerçek
`index.html`, `modal-odak.js` ve `surahinfo.js`'in `parseInfoLink`'iyle
çalıştırılıyor: bağlantı -> ayrıntı (odak kapsayıcıda; Tab sırası Kapat ->
Geri -> git düğmesi), içerik yenilenirken odağın çalınmaması, Geri'de odak
bağlantıda (ikinci bağlantı dahil), açan kopmuşsa/odak alamıyorsa/hiç
yoksa kapsayıcıda, çözümlenemeyen bağlantının açan sayılmaması, modal
kapanışında açanın temizlenmesi ve açana dönüş, "Mushaf'a/Ayete Git"in
eskisi gibi çalışması. Yamasız koda karşı (yalnızca bloğun işaretleri
eklenmiş) 15 kontrol kırılıyor; 22 mutasyon (odak çağrılarının silinmesi ya da
ters çevrilmesi, Geri'nin eski bağlantıya geri alınması, açanın
kaydedilmemesi/erken kaydedilmesi/temizlenmemesi, gövdenin gizlenmemesi,
HTML'deki Geri düğmesinin ve `hidden`'ın bozulması...) hepsi yakalandı.
Sınır: jsdom'da odaktaki öğe gizlenince odak `<body>`'ye düşmüyor
(Chromium'da düşüyor), yani düzeltilmemiş kod burada "odak beklenen yerde
değil" diye yakalanıyor; gerçek ekran okuyucu (NVDA/JAWS/VoiceOver/TalkBack)
çalıştırılmadı.

**Sure Bilgisi'nde kapalı akordeon bölümleri.** Akordeonun kapalı bir bölümü
yalnızca küçülüyordu (`grid-template-rows: 0fr` + `overflow: hidden`) ve
saydamlaşıyordu (`opacity: 0`): düğme `aria-expanded="false"` diyor, içerik
hâlâ oradaydı. Gerçek Chromium'da (430 px; 50. sayfada gezginin "Âl-i İmrân
Suresi hakkında bilgi" düğmesi -> Enter; 5 bölümün 4'ü kapalı) düzeltmeden
ÖNCE ölçülen durum:

- tam bir Tab turu 25 durak, 17'si kapalı bölümlerdeki bağlantılar ("1-32",
  "33-63", ...; her biri 17 px yüksekliğinde ama 0 yüksek bir kutunun
  içinde): odak ekranda görünmeyen bir öğeye gidiyor;
- `modal-odak.js`'in `tabbablesIn`'i 24 öğe sayıyor, 17'si kapalı bölümlerde
  ve SON öğe kapalı bölümdeki "190 - 200" bağlantısı: modal açılışında
  Shift+Tab (APG sarması: ilk durakta Shift+Tab -> son durak) odağı bu
  görünmez bağlantıya atıyor;
- erişilebilirlik ağacında kapalı bölümdeki bağlantı `link`, "yok
  sayılmadı" (ekran okuyucu görünmeyen metni okur);
  `checkVisibility({ visibilityProperty: true })` true.

Düzeltme (`css/style.css`, `.info-section-panel-inner`): kapalıyken
`visibility: hidden`, açıkken `visible`. Geçişler: kapanırken `visibility 0s
linear 0.3s` (küçülme bitince; `grid-template-rows` geçişiyle aynı süre),
açılırken `visibility 0s` (hemen: içerik animasyonun ilk karesinden itibaren
görünür). Aynı sahnede düzeltmeden SONRA ölçülen (430 px; 1200 px'te de aynı
sayılar): Tab turu 8 durak, hiçbiri kapalı bölümde; `tabbablesIn` 7 öğe,
sonuncusu "Konu: Hidayet" düğmesi ve açılışta Shift+Tab ona gidiyor; kapalı
bölümdeki bağlantı ağaçta yok sayılıyor (`ignored`), açık bölümdekiler `link`.
Animasyon: açarken `visibility` sınıfın eklendiği karede `visible` (5
denemede hiç `hidden` kare yok), kapanırken yükseklik 0'a indiği karede ya da
hemen sonrasında `hidden` (küçülürken "yükseklik > 0 ama hidden" kare yok); 80
rastgele hızlı aç/kapa serisinden sonra her bölümde sınıf, `aria-expanded`,
`visibility` ve `checkVisibility` tutarlı. Sınıf değişiminden itibaren
yükseklik ve opacity eğrisi (3 açma + 3 kapama, 10 zaman kayması) yamasız ve
yamalı ağaçta ölçüldü: ikisi arasındaki en büyük fark (yükseklikte 23-29 px,
opacity'de 0,14) aynı ağacın iki çalıştırması arasındaki farktan (39 px, 0,10)
küçük, yani ölçüm gürültüsü içinde. Yerleşik durumların ekran görüntüleri (10
durum: ilk bölüm açık, 2. açık, 2. ve 5. açık, hepsi kapalı, tefsir
açık/kapalı...; 430 ve 1200 px; her ağaçta ikişer tur): 430 px'te iki turda da
yamasız ve yamalı ağaç bayt bayt aynı; 1200 px'te en çok 1-2 pikselde 1
düzeylik fark (yamasız ağacın iki turu arasında da aynı türden fark var). 430
px'te turlar arasında başlık metninin olduğu 28x16 px'lik bir bölgede her iki
ağaçta da görülen bir oynama var; yamayla ilgisiz.

**Bilerek dokunulmadı: aynı 0fr/1fr kalıbını kullanan iki panel daha.**

- *Tefsir* (`.wm-tafsir-panel`): CSS'e (`visibility`) dokunulmadı. Panel,
  `.word-meal-body`'nin `aria-live="polite"` bölgesinin içinde ve
  `showTafsirContent` içeriği panel kapalıyken yazıp bir kare sonra açıyor
  (bkz. "`#page-container` canlı bölge DEĞİL"); `visibility: hidden`, gizli
  bir alt ağaca yazılan metnin duyurulup duyurulmayacağını değiştirebilir ve
  bu gerçek ekran okuyucu olmadan doğrulanamaz (CSS'te nedeni yazılı). Kapalı
  metnin ağaçta durması başka yoldan çözüldü: kapanış bitince metin DOM'dan
  kaldırılıyor, açılış yolu aynı kalıyor (aşağıda, "Tefsir sekme düğmesi:
  açık/kapalı durumu ve kapalıyken metin"). İçinde odaklanabilir öğe yok,
  yani Tab zaten etkilenmiyordu.
- *Ayet paneli* (`.word-meal-panel`): kapalı hâli kalıcı değil (açılırken bir
  kare, kapanırken animasyon boyunca; sonra panel DOM'dan kalkıyor) ve odak
  yönetimiyle iç içe (kapanırken odak panelin içindeyse önce gezgin düğmesine
  alınıyor).

`test/kapali_panel_test.mjs` (yeni, jsdom, 28 kontrol): (1) `css/style.css`
jsdom CSSOM'uyla ayrıştırılıyor: kapalı/açık `visibility` değerleri
(`!important` yok), kapanış gecikmesi grid süresine EŞİT, açılışınki yok,
opacity geçişi iki durumda aynı, 0fr/1fr kalıbını kullanan panel kümesi
bilinen üçü (yenisi eklenirse test kırılıp bu karara dönüp bakmayı istiyor);
(2) surahinfo-modal.js'ten GERÇEK `surahInfoBodyHTML` x 114 surenin gerçek verisi (396
bölüm; kapalı 282 bölümde 365 bağlantı) x gerçek `style.css` (jsdom'a
enjekte): her kapalı bölümde panel içi, içerik ve her bağlantı `visibility:
hidden`, her açık bölümde `visible`, başlık düğmeleri hep `visible`, bölümü
açıp kapatınca durum izliyor, `aria-expanded` ile `.open` tutarlı; (3) GERÇEK
`createModalFocus`/`tabbablesIn`: hiçbir durak kapalı bölümde değil, son durak
son bölümün başlık düğmesi, açılışta Shift+Tab ona gidiyor, ondan Tab ilk
durağa sarıyor. 21 mutasyon (`visibility` satırlarının silinmesi, gecikmenin
silinmesi ya da yanlış olması, açık kuralın geçişinin silinmesi, `!important`,
opacity değişikliği, seçici yazım hatası, yeni 0fr paneli, bölümlerin hepsinin
açık ya da kapalı üretilmesi, `aria-expanded`'in bozulması, `modal-odak.js`'te
görünürlüğe bakılmaması...) ve yamasız CSS hepsi yakalandı (yamasız CSS'e
karşı 10 kontrol kırılıyor). Sınır: jsdom'da düzen, geçiş ve
`checkVisibility()` yok (geçişler yalnızca CSS metninden doğrulanıyor; Tab
tuzağındaki `checkVisibility` Chromium'un ilgili kısmını taklit eden küçük bir
yedek); gerçek ekran okuyucu (NVDA/JAWS/VoiceOver/TalkBack) çalıştırılmadı;
gecikmeli `visibility` geçişi yalnızca Chromium'da ölçüldü (Firefox/Safari'de
denenmedi).

**Tefsir sekme düğmesi: açık/kapalı durumu ve kapalıyken metin.** Ayet
panelinin Tefsir bölümündeki düğme ("Tefsîr-i Sa'dî") açık mı kapalı mı
olduğunu yalnızca görsel olarak (`.active` sınıfı) taşıyordu. Gerçek
Chromium'da (430 px; 50. sayfada gezginden Enter ile açılan panel; sekmeye
klavyeyle Enter ve Boşluk; CDP `Accessibility.getFullAXTree`) düzeltmeden ÖNCE
ölçülen durum:

- düğme ağaçta yalnızca `button`, ad "Tefsîr-i Sa'dî"; `expanded` özelliği
  açıkken de kapalıyken de yok, DOM'da hiçbir `aria-*` yok: durumu düğmeden
  öğrenmenin yolu yoktu (kapatınca canlı bölgeye eklenen metin de 0 karakter;
  DOM düzeyinde ölçüldü, gerçek ekran okuyucuyla değil);
- kapatınca (panel yüksekliği 0) 3238 karakterlik metin DOM'da, 3049
  karakteri ağaçta görünür (`ignored` false) kalıyor: düğme "kapalı" derken
  metin okunabiliyor;
- tefsir dosyasının yanıtı yapay olarak 2,5 sn geciktirilip sekmeyi açıp
  kapatınca kapalı panelde "Yükleniyor…" (11 karakter) DOM'da ve ağaçta
  kalıyor, veri gelince de yerine bir şey yazılmıyor;
- aynı karede iki tıklama (senkron `click(); click();`): sekme "etkin değil"
  olurken panel AÇIK (64 px) ve içeriği "Yükleniyor…" olarak KALICI; panelin
  açılması bir kare sonra (`requestAnimationFrame`), sekmenin hâlâ etkin olup
  olmadığına bakılmadan yapılıyordu.

Düzeltme (`js/app.js`; `css/style.css`'te yalnızca yorum):

- Düğmeler baştan `aria-expanded="false"`; `updateTafsirTabsUI`, `.active` ile
  `aria-expanded`'ı AYNI değerden (`wm.tafsirActive`) yazıyor, yani ikisi
  ayrışamaz. `role="tab"` kullanılmadı (sekme listesinde hep biri seçili
  olur, burada hepsi kapanabiliyor), `aria-pressed` de değil (adı değişmeyen
  bir göster/gizle düğmesi; Sure Bilgisi akordeonu da yalnızca
  `aria-expanded` taşıyor), `aria-controls` da yok.
- Düz kapanış BİTİNCE (animasyon sürerken değil: `transitionend` ya da 400 ms
  yedek zamanlayıcı) metin DOM'dan kaldırılıyor (`clearTafsirContent`); arada
  yeni bir tıklama olduysa (`requestId` değiştiyse) kaldırılmıyor, böylece
  kapanırken yeniden açılan ya da kapat-aç-kapat'ta eski kapanışın bitişi
  yeni animasyonu bozmuyor. `aria-expanded="false"` iken ağaçta okunacak
  tefsir metni de kalmıyor. Açılış yolu DEĞİŞMEDİ: metin yine kapalı panele
  yazılıp bir kare sonra açılıyor, yani canlı bölgeye eklenen metin aynı
  (açılışta 3249 karakter, kapatınca 0; önce de aynıydı) ve panele
  `visibility: hidden` verilmedi.
- `showTafsirContent` paneli bir kare sonra YALNIZCA sekme hâlâ etkinse
  açıyor.

Düzeltmeden SONRA aynı sahne: düğme ağaçta `expanded` false / true / false /
true (ilk durum, aç, kapat, yeniden aç; DOM'da `aria-expanded` ve `.active`
birlikte); kapatınca metin DOM'da ve ağaçta 0 karakter (önce 3238 / 3049),
yeniden açınca 3238 / 3049 (önceki gibi); veri gelirken kapatılan panel kapalı
ve boş (11 -> 0 karakter) ve veri gelince de öyle kalıyor; aynı karede çift
tıklamada panel kapalı, boş, düğme `expanded` false (önce panel 64 px açık);
kapanırken yeniden açınca son durum açık ve metin dolu (öncekiyle aynı).
Animasyon eğrisi (veri önbellekteyken 3 açma + 3 kapama; sınıf değişiminden
itibaren 12 zaman kaymasında panel yüksekliği ve iç öğenin opacity'si)
yamasız ve yamalı ağaçta ölçüldü: medyanlar arasındaki en büyük fark
yükseklikte 21 px (açılış) ve 12 px (kapanış), opacity'de 0,04; aynı ağacın üç
koşusu arasındaki en büyük aralık ise 45-57 px ve 0,05, yani fark ölçüm
gürültüsü içinde. Kareler arası en büyük yükseklik sıçraması iki ağaçta da
376-379 px (kapanışın sonunda ek bir sıçrama yok) ve panel görünürken içeriği
boş olan kare hiç yok. Yerleşik durumların ekran görüntüleri (tefsir kapalı,
açık, tekrar kapalı, tekrar açık + Sure Bilgisi'nin 6 durumu): 430 px'te 10/10
bayt bayt aynı; 1200 px'te tefsirin 4'ü bayt bayt aynı, dokunulmayan Sure
Bilgisi'nin birinde 2 pikselde 1 düzeylik oynama var (yukarıdaki kapalı
akordeon paragrafındakiyle aynı türden).

`test/tefsir_sekme_aria_test.mjs` (yeni; jsdom, 88 kontrol, ≈ 6-10 sn):
`ayah-panel.js`'ten kaynaktan çıkarılan GERÇEK `ayahPanelBodyHTML`,
`updateTafsirTabsUI`, `animateTafsirClosed`, `clearTafsirContent`,
`showTafsirContent` ve `onTafsirTabClick` x gerçek `js/tafsir.js` x gerçek
`data/tafsir-saadi.json` (2:255) x elle ilerletilen zamanlayıcı (`setTimeout`
ve `requestAnimationFrame` bir kuyrukta; deterministik): ilk durum, açma,
kapama (animasyon sürerken metin duruyor; `transitionend` ya da yedek
zamanlayıcıyla bitince kalkıyor; yanlış özelliğin ya da yanlış hedefin geçişi
kapanışı bitirmiyor), yeniden açma, ilk açılışta veri bekleme, veri gelirken
kapatma (ve yeniden açma), aynı karede çift ve üç tıklama, kapanırken yeniden
açma, kapat-aç-kapat, iki kaynak arasında geçiş (ikincisi verisi olmayan
"yakında eklenecek" kaynağı; aynı anda en çok bir düğme `expanded`) ve geçiş
sırasında geri dönme; birkaç senaryo gerçek zamanlayıcıyla da. Ayrıca 50
tohumlu rastgele tıklama / zaman / veri dizisi (tek ve iki kaynak, her biri
120 adım): her adımda `aria-expanded` == `.active` == `wm.tafsirActive ===
id`, en çok bir düğme `expanded`, açık panel hiç boş değil; sonunda kapalıysa
panel kapalı ve metin yok, açıksa panel açık ve metin dolu. Son olarak
axe-core yapısal taraması (kapalı ve açık). Düzeltmesiz koda karşı (testin
işlev bulma denetimi geçsin diye kullanılmayan boş bir `clearTafsirContent`
eklenerek) 66 kontrol kırılıyor; kodun her parçası tek tek
bozularak 30 mutasyon denendi (`aria-expanded`'ın işaretlemede eksik ya da
ters olması, güncellemede yazılmaması / ters / yanlış koşul, fazladan
`aria-pressed` ya da `role="tab"`, kapanış temizliğinin olmaması / korumasız /
yanlış korumalı / animasyonu beklemeden / içerik öğesini ya da yanlış öğeyi
silen / panel yokken patlayan, `requestId`'nin artırılmaması, açılış karesi
korumasının olmaması / ters / yetersiz, üç çağrı yerinden birinin silinmesi,
var olan korumaların (veri gelince kapalı panele yazmama, `transitionend`
hedefi ve özelliği, yedek zamanlayıcı, gövde yokken, ayet paneli kapalıyken)
bozulması, CSS'te `visibility`, yanlış alan adı), hepsi yakalandı; biri
(`aria-expanded`'ı `.active`'ten ayrı hesaplamak) davranışsal olarak eşdeğer,
onu yalnızca kaynak denetimi yakalıyor. Mutasyonsuz hâl 22 test dosyasının
hepsiyle geçiyor.

Sınır: jsdom'da düzen, geçiş ve erişilebilirlik ağacı yok; testler
`aria-expanded` işaretini ve metnin DOM'da olup olmadığını denetliyor,
ağaçtaki durum yukarıdaki gerçek Chromium ölçümünde görüldü. Gerçek ekran
okuyucu (NVDA/JAWS/VoiceOver/TalkBack) çalıştırılmadı: durum duyurusunun
("genişletildi") canlı bölgenin metin duyurusuyla nasıl birleştiği ya da ayrı
okunduğu, ve açılışta binlerce karakterlik bir metnin canlı bölgeden
okunmasının uygun olup olmadığı bilinmiyor (kontrol listesi, madde 4); Firefox
ve Safari'de denenmedi. Kapanınca metin DOM'dan kalktığı için kapalı bölümde
okunacak tefsir kalmıyor; her açılışta metin yeniden kuruluyor
(`resolveTafsirText` zaten her açılışta çalışıyordu), bir ekran okuyucunun
okuma konumunun buna nasıl tepki verdiği de denenmedi.

**Ayete ve sure başlığına klavye / ekran okuyucu erişimi (ayet gezgini).**
Sayfa tek bir `<svg>` (harfler `<path>`, üstünde görünmez bir metin katmanı)
olduğu için **ayet detay paneli** (kelime meali, meal, tefsir, konular) ile
**Sure Bilgisi** yalnızca bu SVG'ye gelen fare/dokunma `click`'iyle açılıyordu:
odaklanabilir bir öğe ve Enter/Space işleyicisi yoktu. Başsız Chromium'da
(1. sayfa) yamadan ÖNCE ölçülen durum: 430 px'te 6, 1200 px'te 9 Tab durağı
var ve hiçbiri sayfanın içeriğine (ayetlere, sure başlığına) gitmiyor
(1200 px'teki `.reader-scroll`, kaydırma kapsayıcısının kendisi); her
durağa Enter ve Space ile toplam 28 deneme yapıldı (430 px'te 12, 1200 px'te
16; kaydırma kapsayıcısı atlandı) ve ayet paneli de Sure Bilgisi de 0 kez
açıldı. Yani uygulamanın ana özelliğine klavyeyle ya da ekran okuyucuyla
ulaşılamıyordu.

`js/ayet-gezgini.js`, sayfayı yeniden çizmeden SVG'nin yanına kendi
erişilebilirlik ağacını ekliyor: `index.html`'deki `#ayah-nav`, görsel olarak
gizli (`.sr-only`), `aria-label="Sayfa gezgini"` taşıyan bir `<nav>`; içinde
o sayfadaki **her sure başlığı ve her ayet gerçek bir `<button>`** ("Sure
başlıkları" ve "Sayfadaki ayetler" listeleri; boş liste gizli, ekran okuyucu
"liste, 0 öğe" demesin). `showPage` bunları sayfa çizilince o sayfanın
verisinden kuruyor -- `state.currentPageSegments` ve SVG'deki
`.surah-header-hit` grupları, yani fareyle tıklanabilenlerle birebir aynı
küme --; liste değişmediyse yeniden kurmuyor (odak ve ekran okuyucu konumu
korunsun). `#ayah-nav`, `.reader-scroll`'dan ÖNCE geliyor: CSS'teki kardeş
seçicisi (`~`) buna dayanıyor.

- **Sure başlığı düğmeleri** ("Fâtiha Suresi hakkında bilgi") normal Tab
  durakları; Enter/Space -> Sure Bilgisi (`openSurahInfo`, fareyle aynı yol).
- **Ayet düğmeleri** ("Fâtiha Suresi, 3. ayet": sayfa geçişi anonsuyla aynı
  kalıp) **tek Tab durağı** (roving tabindex: seçili ayet `tabindex="0"`,
  ötekiler `-1`); yani sayfada 7 ya da 40 ayet olması Tab'ı uzatmıyor.
  Yukarı/Aşağı/Home/End ayetler arasında gezinir ve gezdiği ayeti **seçer**
  (sayfadaki vurgu taşınır; fareyle o ayete dokunmakla aynı `showPage` yolu,
  URL'ye yazmadan); uçlarda dönülmez, sayfa değişmez. `aria-current="true"`
  seçili ayeti, `aria-expanded` paneli açık ayeti işaretliyor. Enter/Space
  paneli açar/kapatır (`onAyahTextClick`, fareyle aynı yol).
- **Sol/Sağ ok sayfa çevirmeye devam ediyor** (belge düzeyindeki işleyici,
  `onPageTurnKeydown`; gezgin bu tuşlara dokunmuyor; o işleyicinin hangi
  durumlarda vazgeçtiği için bkz. "Sayfa çevirme okları: yalnızca düz
  Sol/Sağ"). Gezgin de Shift/Ctrl/Alt/Meta ile birlikte basılan tuşlara ve
  başka bir işleyicinin zaten `preventDefault` ettiği olaylara dokunmuyor
  (tarayıcı/ekran okuyucu kısayolları bozulmasın). Enter basılı tutulunca
  panelin saniyede onlarca kez açılıp kapanması engelleniyor.
- **Panel açılınca odak panele geçiyor** (`tabindex="-1"`; ekran okuyucu
  "Fâtiha 2 detayı, bölge" der). Tab panelin içindeki düğmelere gider;
  Escape ya da Kapat ile kapanınca odak o ayet düğmesine döner (eskiden
  `<body>`'ye düşerdi). Panel, açılış animasyonu bitince (`transitionend`;
  gelmezse 400 ms yedek) görünür alana kaydırılıyor. Panel fareyle
  açılırsa odağa dokunulmuyor.
- **Odak `<body>`'ye düşmüyor:** gezginde ya da panelde iken sayfa çevrilir
  veya panel kalkarsa odak aynı sure başlığına, yoksa yeni sayfanın seçili
  ayet düğmesine veriliyor. Gezgin Ezber çalışırken gizli (orada ayete
  dokunmak panel değil kelime açmak demek) ve "Bitir"den sonra geri geliyor;
  Oku'da kelime açmanın klavye yolu ayrı bir düğme (bkz. "Ezber > Oku'da
  klavye ve ekran okuyucu yolu").
- **Odak halkası gizli düğmenin değil, sayfadaki asıl yerin üstüne
  çiziliyor:** ayet düğmesindeyken seçili ayetin vurgusuna, sure başlığı
  düğmesindeyken başlığa 3 px zümrüt çerçeve (`vector-effect:
  non-scaling-stroke`: sayfa ölçeğinden bağımsız). Yalnızca `:focus-visible`
  iken (`#ayah-nav[data-kbd="ayah"|"surah"]`): fareyle "Kapat"a basınca odak
  programatik olarak ayet düğmesine geçse bile fare kullanıcısı halka
  görmez, sayfası da kaymaz. Odak gezgindeyken altta "↑ ↓ ayet seç · Enter
  ayrıntı · Esc kapat" ipucu çıkıyor (`aria-hidden`; ekran okuyucuya aynı
  bilgi `aria-describedby` ile okutuluyor). Odaklanan ayet/başlık görünür
  alanın dışındaysa `.reader-scroll` en az kaydırmayla ve 16 px boşlukla
  kaydırılıyor (`revealDelta`); pencereden uzun bir ayette ÜST kenar
  hizalanıyor.
- **Yeni canlı bölge eklenmedi:** seçim değişince anons yine
  `#nav-announcer`'dan geliyor (`showPage` -> `announceNavigation`); gezgin
  kendi içinde canlı bölge taşımıyor.

Aynı ölçüm yamalı sürümde (başsız Chromium, 1. sayfa, aynı sonda): Tab
durakları 430 px'te 6 -> 8, 1200 px'te 9 -> 11 (artı iki durak: sure başlığı
ve seçili ayet; Tab ile gezgine 430 px'te 4, 1200 px'te 5 basışta
varılıyor). Enter ve Space denemelerinde sure başlığı düğmesi Sure
Bilgisi'ni 2/2, seçili ayet düğmesi ayet panelini 2/2 açıyor (her iki
genişlikte; yamasızda 28 denemede 0). Uçtan uca akış üç görünümde
(430x900 1. sayfa, 430x520 2. sayfa, 1200x900 1. sayfa) çalıştırıldı ve
şunları doğruladı: Tab ile giriş (ilk durak sure başlığı, ikincisi seçili
ayet); ok tuşlarıyla seçim (her adımda tek `aria-current` ve tek Tab durağı,
adres çubuğu değişmiyor, anons "Sayfa 1, Fâtiha Suresi, 2. ayet"), uçlarda
dönmeme; Enter ile panel açılıyor, odak panelde, panelin başı görünür
alanda, Tab panelin içinde kalıyor, Escape ile kapanınca odak ayet
düğmesinde ve `aria-expanded` temizleniyor; Shift+Tab ile ayete dönüş;
başlıkta Enter -> Sure Bilgisi (odak modalın içinde), Escape ile odak başlık
düğmesine dönüyor, başlıktayken YALNIZCA başlıkta çerçeve var (ayet
vurgusunda yok: iki halka birden çıkmıyor); Sol/Sağ okla sayfa çevirirken (panel
açıkken de) odak gezginde kalıyor; fareyle akış eskisi gibi (panel açılıp
kapanıyor, odak `<body>`'de, `data-kbd` yok: halka ve ipucu çıkmıyor); 12 ok
basışında vurgunun ilk satırı hep görünür alanda, `.reader` ve belge
kaymıyor; Ezber çalışırken gezgin gizli, Tab içine girmiyor, "Bitir"den
sonra geri geliyor. Sayfa hatası: 0. Görünüm değişmedi: fareyle ulaşılan 9 durumun
(kapalı sayfa, panel açık, panel kapalı, Sure Bilgisi; 1., 2. ve 3. sayfa)
ekran görüntüleri 430 ve 1200 px'te yamasız sürümle piksel piksel aynı (18
görüntü çiftinde 0 piksel fark). Klavye halkası, ipucu ve panel odak
halkasının görünümü ayrıca ekran görüntüleriyle gözle incelendi.

`test/ayet_gezgini_test.mjs` (jsdom, 177 kontrol): `#ayah-nav` işaretlemesi
(nav + etiketler + gizli listeler + ipucu, `.reader-scroll`'dan önce gelmesi,
canlı bölge İÇERMEMESİ), CSS halka/ipucu kuralları, `sw.js` ön yüklemesi,
saf yardımcılar (`ayahsOnPage`, `surahsOfSvg`, `revealDelta`),
`createAyahNav`'ın GERÇEK `index.html` üzerinde davranışı (roving tabindex,
`aria-current`/`aria-expanded`, tuşlar ve dokunulmayan tuşlar, tıklama, sayfa
değişince odağın korunması, `restoreFocus`, `:focus-visible` işareti,
`onFocusTarget`; aynı numaralı iki ayetin (112:3 ve 113:3) karışmaması),
`ayah-nav.js`'in `<ayah-nav>` bloğunun kaynaktan çıkarılıp gerçek denetleyiciyle
çalıştırılması (seçim -> `showPage`, başlık -> Sure Bilgisi, panel açılınca
odak + kaydırma, yalnızca klavye odağında halka/kaydırma, Ezber'de gizleme),
`showPage`/`openWordMeal`/`closeWordMeal`/`startEzberStudy`/`endEzberStudy`
içindeki çağrıların varlığı VE sırası (odağın DOM'dan kalkmadan ÖNCE
ölçülmesi gibi) ve axe-core yapısal taraması. Her parça tek tek bozularak
(modülde 59, `app.js`'te 40, `index.html`'de 11, CSS'te 10, `sw.js`'te 1 --
toplam 121 mutasyon) testlerin gerçekten kırıldığı doğrulandı.

Sınırlar ve kapsam dışı kalanlar: jsdom'da düzen, gerçek Tab gezintisi ve
`:focus-visible` sezgisi yok; yukarıdaki Chromium ölçümü bu açığı kapatıyor,
ama **gerçek bir ekran okuyucu (NVDA/JAWS/VoiceOver/TalkBack) çalıştırılmadı.**
Ok tuşlarıyla ayet değiştirirken ekran okuyucu hem odaklanan düğmenin adını
hem `#nav-announcer` anonsunu okuyabilir (çift okuma); şimdilik güvenli taraf
olarak ikisi de duruyor, gerçek cihazda duyup birini kaldırmak gerekebilir.
NVDA/JAWS "tarama modu"nda ok tuşlarını ekran okuyucu kendisi kullanır, yani
orada Yukarı/Aşağı ile seçim çalışmaz; sanal imleçle ayet düğmesine gelip
Enter'a basmanın paneli açması beklenir ama sınanmadı. Sayfa kenarında dönme
ya da sayfa geçişi yok (son ayette Aşağı hiçbir şey yapmaz; sayfa çevirme
Sol/Sağ okla). Ezber > Oku'da kelime açmanın, Ezber > Yaz'da harf yazmanın
klavye yolu artık var (bkz. "Ezber > Oku'da klavye ve ekran okuyucu yolu" ve
"Ezber > Yaz'da klavye ve ekran okuyucu yolu"). Sure Bilgisi'nden "Mushaf'a
Git" ile sayfa değişince odağın nereye indiği ölçüldü (bkz. "Sure Bilgisi'nde
bağlantı -> ayrıntı -> Geri" paragrafı): gezgin düğmesiyle açılmışsa gidilen
ayetin gezgin düğmesine iniyor; yalnızca SVG'deki başlığa fareyle/dokunarak
açılmışsa odak `<body>`'de kalıyor.

**Sayfa çevirme okları: yalnızca düz Sol/Sağ.** `setupNav`'ın `document`'teki
`keydown` dinleyicisi (Sol ok sonraki, Sağ ok önceki sayfa; ekrandaki ok
düğmeleriyle aynı yön) açık modal dışında her Sol/Sağ basışında sayfa
çeviriyordu. Gerçek Chromium'da (430 px, sayfa 50, odak gövdede; Playwright
klavyesi gerçek tuş olayları üretiyor) düzeltmeden ÖNCE ölçülen durum:

- Alt, Ctrl, Shift, Meta ve Ctrl+Shift, Ctrl+Alt (AltGr benzeri)
  birleşimlerinin 10/10'unda sayfa döndü (50 -> 51 / 49) ve `localStorage`'daki
  son konum (`mushaf:lastPosition`) da ilerledi. Alt+Sol/Sağ tarayıcının
  geri/ileri'si (macOS'ta Cmd+Sol/Sağ): tarayıcı geri giderken uygulama
  sayfayı da çeviriyor, dönüşte kullanıcının bıraktığı değil kısayolun
  istemeden çevirdiği sayfa hatırlanıyordu (başsız Chromium tarayıcının kendi
  geri/ileri'sini işlemiyor: ölçülen yalnızca sayfaya ulaşan olay);
- başka bir işleyicinin `preventDefault` ettiği Sol ok ve `isComposing: true`
  (sentetik) olayda sayfa döndü;
- odak oklarla kendi işini gören bir öğedeyken (gövdeye eklenen sahte
  öğelerle: metin kutusu, sayı kutusu, kaydırıcı, açılır liste, çok satırlı
  alan, `contenteditable`, `role="slider"`, sekme listesindeki sekme, listbox
  seçeneği, radyo düğmesi) 10/10'unda sayfa döndü (kaydırıcıda değer de
  değişti: 5 -> 4). Gerçek uygulamada bu öğeler yalnızca modalların içinde
  (envanter: 14 öğe, modal dışında 0) ve açık modalda dinleyici zaten
  vazgeçiyor (arama modalında Sol ok imleci oynatıyor, sayfa dönmüyor); yani
  bu yalnızca ileride modal dışına konacak bir alan için risk;
- Ezber > Yaz oturumu sürerken ekran tuşunda Shift+Sol, ekran tuşunda
  Alt+Sağ ve gövdedeyken Ctrl+Sol oturumu BİTİRDİ (kapaklar 27 -> 0, ekran
  klavyesi gizlendi): Yaz klavyesinin ok işleyicisi değiştiricili okları
  bilerek tüketmiyor (Alt+Sol tarayıcının geri'si), `document`'teki dinleyici
  de onları sayfa çevirme sayıyordu;
- tuşu basılı tutmak (5 tekrar) 5 sayfa çevirdi.

Düzeltme (`js/app.js`): satır içi dinleyici `onPageTurnKeydown` adlı işleve
çıkarıldı (`setupNav` onu `document`'in `keydown`'ına bağlıyor) ve şu sırayla
vazgeçiyor: açık modal; Sol/Sağ dışındaki tuş; Alt/Ctrl/Meta/Shift;
`defaultPrevented` ya da `isComposing`; hedef `ARROW_KEY_OWNER_SELECTOR`'a
uyuyorsa. Bu seçici oklarla kendi işini gören öğeleri sayıyor: yazı alanları
(`input` -- düğme, gönder, sıfırla, görsel, onay kutusu, dosya, renk ve gizli
türleri hariç --, `textarea`, `select`, `contenteditable`), ARIA'daki
karşılıkları (`textbox`, `searchbox`, `combobox`, `slider`, `spinbutton`,
`scrollbar`) ve ok tuşuyla kendi içinde gezilen bileşik bileşenler
(`tablist`, `radiogroup`, `toolbar`, `menu`, `menubar`, `listbox`, `tree`,
`treegrid`, `grid`). Düz düğme, onay kutusu, bağlantı ve ayet gezgini / ayet
paneli / Yaz ekran klavyesi düğmeleri listede DEĞİL: orada düz ok eskisi gibi
sayfa çevirir. Tuşun basılı tutulması (`e.repeat`) bilerek engellenmedi; her
tekrar sayfa çevirmeye devam ediyor (önce de öyleydi; sayfa geçişi anonsu tuş
basılı tutulurken yalnızca sonuncusunu söylüyor, bkz. canlı bölge paragrafı).

Düzeltmeden SONRA aynı sahneler: düz Sol/Sağ eskisi gibi çeviriyor (gövdede
50 -> 51 / 49; odak gezgindeki ayet düğmesindeyken ve açık ayet panelinin
Tefsir düğmesindeyken de, gezgin odakta kalıyor); 10/10 değiştiricili
birleşimde, tüketilmiş olayda, bileşimde ve 10/10 ok kullanan öğede sayfa
dönmüyor ve son konum yerinde kalıyor; düğme, onay kutusu ve bağlantıda düz
ok yine çeviriyor; gezgin odaktayken Shift+Sol ve panel odaktayken Alt+Sol
dönmüyor; arama modalı açıkken Sol ok eskisi gibi yalnızca imleci oynatıyor;
Yaz oturumu Shift/Alt/Ctrl+ok'tan etkilenmiyor (kapaklar 27, ekran klavyesi
görünür) ve gövdedeyken DÜZ Sol ok Yaz oturumunu eskisi gibi bitiriyor
(bilinçli sayfa çevirme); 5 tekrar hâlâ 5 sayfa. Sayfada hata yok. Görünüm
değişmedi (yalnızca klavye işleyicisi), bu yüzden ekran görüntüsü
karşılaştırması yapılmadı.

`test/sayfa_ok_tuslari_test.mjs` (yeni; jsdom, 130 kontrol, ≈ 3-5 sn):
`page-nav.js`'ten kaynaktan çıkarılan GERÇEK `onPageTurnKeydown` ve
`ARROW_KEY_OWNER_SELECTOR` x GERÇEK `index.html` DOM'u x gerçek
`KeyboardEvent`'ler: düz tuşlar ve yönler, Sol/Sağ dışındaki 15 tuş, 15
değiştirici birleşimi x 2 yön, açık modal, tüketilmiş olay, bileşim, tuş
tekrarı, 54 hedef türü tek tek (ok kullanan 34 çevirmiyor, kullanmayan 20
çeviriyor), sahte olay nesneleri; `index.html`'deki HER öğe için (elle
yazılmış, bağımsız bir sınıflandırıcıya karşı) düz Sol ve Shift+Sol, ve ok
kullanan öğelerin hepsinin bir modalın içinde olması; GERÇEK Yaz ekran
klavyesi işleyicisiyle birlikte (düz ok klavyede tüketiliyor, Shift / Alt /
Ctrl / Meta+ok klavyeden geçip `document`'te sayfa çevirmiyor); 20 tohumlu
rastgele dizi (3000 olay: tuş x değiştirici x hedef x tüketilmiş x bileşim x
modal, bağımsız bir kurala karşı). Düzeltmesiz davranışta (eski gövde, testin
işlev bulma denetimi geçsin diye yalnızca adlandırılmış işleve alınarak) 62
kontrol kırılıyor; kodun her parçası tek tek bozularak 51 mutasyon denendi
(bağlamanın olmaması / yanlış olay / satır içi dinleyicinin geri gelmesi,
modal, tuş süzgeci, 4 değiştiricinin her biri, `defaultPrevented`,
`isComposing`, hedef koruması ve `closest` yerine `matches` ya da varlık
denetimsiz kullanımı, yön değişimi, tuş tekrarının engellenmesi, seçicinin
her parçasının eksik olması -- `textarea`, `select`, `contenteditable`,
`input`'un her hariç tutma koşulu, 6 ARIA rolü ve 9 bileşik bileşen rolü -- ve
fazla geniş olması: `button`, `region`, `nav`, `group`, parçaların yanlış
birleşmesi), hepsi yakalandı. `test/ayet_gezgini_test.mjs`'teki tek kaynak
denetimi (eski satır içi dinleyicinin biçimini arıyordu) yeni işleve
uyarlandı. Mutasyonsuz hâl 23 test dosyasının hepsiyle geçiyor.

Sınır: jsdom'da tarayıcının kendi kısayolları (Alt+Sol = geri) ve gerçek IME
yok; olaylar elle üretiliyor ve `isComposing` sentetik. Gerçek Chromium
ölçümü başsızdı: tarayıcının geri/ileri'sini işlemiyor, yalnızca sayfaya
ulaşan olayları sınıyor; Firefox ve Safari'de denenmedi. Gerçek ekran okuyucu
(NVDA/JAWS/VoiceOver/TalkBack) çalıştırılmadı: ekran okuyucunun kendi ok
kısayollarının (ör. VoiceOver'da Ctrl+Option+Sol/Sağ) sayfaya ulaşıp
ulaşmadığı bilinmiyor; ulaşırsa artık sayfa çevrilmez (kontrol listesi, madde
21). `role="tablist"` ilan eden Cüz ve Ezber sekmelerinin ok tuşu gezintisi
bu yamada yoktu, sonraki paragrafta eklendi ("Sekme listeleri: oklarla
gezinti"); seçici `tablist`'i baştan ok kullanan saydığı için o sekmelere
eklenen oklar sayfa çevirmeyle çakışmıyor.

**Sekme listeleri: oklarla gezinti.** Cüz (Cüz/Hizb/Rub/Menzil) ve Ezber
(Dinle/Oku/Yaz) pencerelerinin sekme çubukları `role="tablist"`, `tab`,
`tabpanel`, `aria-selected` ve `aria-controls` ilan ediyordu ama klavyede düz
düğme dizisiydi (ARIA "Tabs" kalıbı: sekme listesi tek Tab durağıdır, sekmeler
arasında Sol/Sağ ile geçilir). Gerçek Chromium'da (430 px, sayfa 50,
Playwright klavyesi gerçek tuş olayları üretiyor) yamadan ÖNCE ölçülen durum:

- Tab sırası, Cüz modalında: Kapat, Cüz, Hizb, Rub, Menzil, ilk liste öğesi
  (sekmeler 4 AYRI durak); Ezber modalında: Kapat, Dinle, Oku, Yaz, ses
  okuyucu seçimi (3 ayrı durak). Panele geçmek için hepsini aşmak, dönmek
  için aynısını Shift+Tab ile yapmak gerekiyordu; fareyle Rub seçilince Tab
  panele değil sıradaki sekmeye (Menzil) gidiyordu;
- odak seçili sekmedeyken 18 tuş (Sağ x5, Sol x2, End, Home, Aşağı, Yukarı,
  Shift/Ctrl/Alt/Meta+Sağ, Shift+End, Enter, Boşluk), iki pencerede de:
  odak, seçim ve panel 18'inde de yerinde kaldı; Sağ ok basılı tutulunca (6
  tekrar) da hiçbir şey olmadı. Sayfa da dönmedi (modal açıkken sayfa
  çevirme zaten kapalı).

Düzeltme: `js/sekme-gezintisi.js` (yeni) iki şey yapıyor. `targetTabIndex`
(saf işlev: tuş + sıra + sayı -> hedef sıra; ilgisiz tuş ve geçersiz girdi
-1) ve `setupTablist(tablist, onSelect)`: `keydown` dinleyerek Sağ/Sol ile
komşu sekmeye (uçlarda sararak), Home/End ile ilk/son sekmeye geçirir; hedef
sekme henüz seçili değilse `onSelect(sekme)` çağrılır, sonra sekme
odaklanır. Alt/Ctrl/Meta/Shift ile birlikte basılan tuşlar ve başka bir
işleyicinin tükettiği olaylar yok sayılır; yalnızca işlenen tuşun varsayılanı
engellenir (Home/End modalı kaydırmasın), Yukarı/Aşağı/Tab/Enter/Boşluk'a
dokunulmaz. `js/modal-lists.js`'teki `switchJuzTab` ve `js/ezber-modal.js`'teki `switchEzberTab`,
`aria-selected`'ı yazdıkları döngüde `tabindex`'i de yazıyor (seçili `0`,
ötekiler `-1`; roving tabindex), `setupModals` ve `setupEzberModal` iki
sekme listesini `setupTablist`'e bağlıyor; `index.html`'deki başlangıç
değerleri aynı kurala uyuyor; `sw.js` yeni dosyayı önbelleğe alıyor.

Şimdi (yamadan önce -> sonra, aynı sahneler):

- Tab sırası Cüz'de Kapat, Cüz, ilk liste öğesi (sekme durağı 4 -> 1); Ezber'de
  Kapat, Dinle, ses okuyucu seçimi (3 -> 1). Fareyle Rub seçilince Tab
  panelin ilk liste öğesine gidiyor (önce Menzil sekmesine), Shift+Tab Rub'a
  dönüyor;
- 18 tuştan 9'u işleniyor: Cüz'de Sağ x5
  (Hizb, Rub, Menzil, Cüz, Hizb: son sekmeden başa sarıyor), Sol x2 (Cüz,
  Menzil: baştan sona sarıyor), End (Menzil), Home (Cüz); Ezber'de Sağ x5
  (Oku, Yaz, Dinle, Oku, Yaz), Sol x2 (Oku, Dinle), End (Yaz), Home (Dinle).
  Her adımda odak, `aria-selected="true"`, tek `tabindex="0"` ve görünen panel
  aynı sekmede. Kalan 9 tuş (Aşağı, Yukarı, 4 değiştiricili Sağ, Shift+End,
  Enter, Boşluk) eskisi gibi hiçbir şey yapmıyor;
- Sağ ok basılı tutulunca (6 tekrar) 6 adım ilerliyor ve sarıyor (Hizb, Rub,
  Menzil, Cüz, Hizb, Rub);
- Esc ile kapatıp yeniden açınca Cüz/Dinle seçili ve tek durak; Ezber'de Sure
  seçici açılıp kapanınca sekmelerin durumu (seçili, tabindex) değişmiyor;
- odak halkası hem Tab'la hem oklarla gelinen sekmede çiziliyor (hesaplanan
  `outline`: `solid 2px rgb(169, 129, 46)`, `:focus-visible` eşleşiyor);
- sayfa hiçbir senaryoda dönmüyor (50 -> 50), sayfada hata yok.

Karar ve ödünleşmeler:

- **Otomatik etkinleştirme** (odak bir sekmeye gelince o sekme de seçilir;
  Enter gerekmez). Paneller sayfa açılışında DOM'a konuyor (hizb/rub/menzil
  listeleri açılışta dolduruluyor), seçim gecikmesiz; ARIA'nın önerdiği
  durum bu. Bedeli: ok tuşunu basılı tutmak sekmeleri art arda seçiyor (Cüz'de
  her seçim, görünen listenin aktif satırını ortalıyor); 6 tekrarda sorun
  görülmedi. Her adımda seçimin ekran okuyucuda nasıl duyulduğu sınanmadı.
- **Yön.** Sol önceki, Sağ sonraki sekme (sekme çubuğu soldan sağa). Mushaftaki
  sayfa çevirme düzeni (Sol ok = sonraki sayfa) buraya taşınmadı; modal açıkken
  sayfa çevirme zaten kapalı, iki düzen karışmıyor.
- **Yukarı/Aşağı bağlanmadı** (liste yatay; bu tuşlar modalın kaydırmasına
  kalıyor). Home/End bağlandı (Mac'te Fn+Sol/Sağ).
- **`onSelect` yalnızca hedef zaten seçili değilse çağrılıyor.** Seçili sekmeye
  Home/End ile "gitmek" Cüz listesini yeniden ortalamıyor (ortalama
  `switchJuzTab`'ın içinde). Testte sayaçla ölçülüyor: ilk sekmede Home
  sonrası 0 kaydırma, Sağ sonrası yalnızca yeni listenin aktif satırı için 1.
- **`tabindex` ve `aria-selected` aynı yerde yazılıyor** (iki switch işlevinin
  döngüsü): ikisinin ayrışması mümkün değil. `closeModal`'ın sıfırlaması
  (`switchJuzTab("juz")`, `switchEzberTab("dinle")`) roving durumunu da
  sıfırlıyor.
- `ARROW_KEY_OWNER_SELECTOR` `role="tablist"`'i zaten ok kullanan sayıyordu;
  değişmedi (sayfa çevirme dinleyicisi sekmelerden gelen oklarda hâlâ
  vazgeçiyor).
- Safari düğmeye tıklayınca odak vermiyor; o durumda ok tuşu odaktaki
  sekmeden başlar, seçili sekmeden değil (denenmedi).

Görünüm değişmedi: Cüz modalı (açılış + fareyle 4 sekme) ve Ezber modalı
(açılış + fareyle 3 sekme), 430 ve 1200 px, hareket azaltma açık, 18 görüntü
yamasız ağaçla piksel piksel aynı (yamasız ağacın iki ayrı koşusu da
birbiriyle aynı çıktı).

`test/sekme_gezintisi_test.mjs` (yeni; jsdom, 186 kontrol, ≈ 3-6 sn):
`targetTabIndex` için 1-9 sekme x her sıra (taşan, negatif dahil) x 4 gezinti
tuşu + 24 ilgisiz tuş, bağımsız bir kurala karşı, 4000 rastgele çağrı ve
sarma özellikleri; `index.html`'in başlangıç durumu (tek `tabindex="0"` =
`aria-selected="true"`, `aria-controls` <-> `aria-labelledby`); modal-lists.js ve ezber-modal.js'ten
kaynaktan çıkarılan GERÇEK `switchJuzTab`/`switchEzberTab`, GERÇEK bağlama
satırları ve tıklama dinleyicileri x GERÇEK `index.html` DOM'u x gerçek
`KeyboardEvent`'ler, iki sekme listesi için: 4 işlenen tuş x her sekme,
işlenmeyen 14 tuş, 15 değiştirici birleşimi x 4 tuş x her sekme, tüketilmiş
olay, sekme olmayan hedefler (listenin kendisi, Kapat düğmesi), fare
tıklaması ve ardından ok, kapanış sıfırlaması, `tabbablesIn`'le Tab durağı
sayısı (tek ve seçili sekme; Kapat'tan hemen sonra), yeniden kaydırma sayısı,
GERÇEK `onPageTurnKeydown` ile birlikte sayfanın dönmemesi (modal açıkken ve
kapalıymış gibi; donanımın çalıştığını gösteren olumlu denetimle); sentetik
işaretlemede `setupTablist` (işaretlemesiz, tek sekme, iç öğeden gelen olay,
dış atanın `role="tab"`ı, iki bağımsız liste, kaldırma, DOM sırası, seçim ->
odak sırası); 20 tohumlu rastgele dizi (iki liste, 6000 işlem: tuş,
işlenmeyen tuş, değiştiricili tuş, switch çağrısı, tıklama, odak) x bağımsız
bir model. Özellik yokken (dinleyici bağlanmayan, `tabindex` yazılmayan,
`index.html`'de `tabindex` olmayan kopya) 186 kontrolün 146'sı kırılıyor; kodun
her parçası tek tek bozularak 66 mutasyon denendi (Sağ/Sol'un sarmaması, iki
adım atması, yer değiştirmesi; Home/End'in eksik ya da yanlış olması; koruma
koşullarının her biri; 4 değiştiricinin her biri ve `defaultPrevented`;
`preventDefault`'un yokluğu ya da işlenmeyen tuşlarda da çağrılması;
`onSelect`'in hep, hiç ya da ters çağrılması; odağın taşınmaması ya da sıranın
ters olması; yanlış olay; kaldırma işlevi; olay hedefi yerine
`document.activeElement` kullanımı; sekme listesinin süzülmesi; app.js'te
import, bağlama, çapraz bağlama, yanlış liste ve sabit sekme; iki switch
işlevinde `tabindex`'in yokluğu, tersi, hepsinin `0` ya da pozitif olması,
yalnızca seçiliye yazılması; `index.html`'de 10 `tabindex`/ARIA bozulması;
`sw.js`'te modülün eksik olması), hepsi yakalandı. Mutasyonsuz hâl 24 test
dosyasının hepsiyle geçiyor.

Sınır: jsdom'da gerçek odak halkası, `:focus-visible` ve ekran okuyucu yok;
gerçek Chromium ölçümü başsızdı. Gerçek ekran okuyucu (NVDA/JAWS/VoiceOver/
TalkBack) çalıştırılmadı: "sekme, 2/4" anonsu, seçimin her ok adımında
duyulması ve Tab'ın panele geçişi cihazda sınanmadı (kontrol listesi, madde
22); Firefox ve Safari'de denenmedi. Ayrıca ölçüm sırasında bu yamanın konusu
olmayan bir sorun görüldü, bu yamada dokunulmadı: Ezber'de bir sekmedeki Sure
düğmesine (sure adını gösteren düğme) basınca ve seçiciden Geri'ye dönünce
odak `<body>`'ye düşüyordu (düğmenin ve Geri'nin içinde bulunduğu bölüm
`hidden` oluyor); aynı Chromium davranışı Konu modalının Geri düğmesinde daha
önce düzeltilmişti ("`hidden` özniteliği ve konu modalının Geri düğmesi"
paragrafı), Ezber'in sure seçicisi sonraki "Ezber seçicileri" paragrafında
düzeltildi.

**Ezber seçicileri: Kârî de Sure gibi seçiliyor.** Ezber'in Kârî alanı yerel
bir `<select>`ti, Sure alanı ise düğme + alt panel listesiydi (uygulamanın
öteki seçicileriyle aynı kalıp). İstek: Kârî de Sure'nin aynısı olsun. İki alan
artık aynı işaretlemeden ve aynı koddan geçiyor; bu sırada Sure seçicisinde
ölçülen kusurlar da giderildi. Gerçek Chromium'da (430x900, sayfa 50,
Playwright klavyesi gerçek tuş olayları üretiyor) yamadan ÖNCE ölçülen durum:

- Sure düğmesine Enter: odak `<body>`'ye düşüyor (düğmenin ve Geri'nin içinde
  bulunduğu bölüm `hidden` oluyor; ekran okuyucuya seçicinin açıldığını
  duyuracak bir odak olayı yok). Geri'ye Enter ya da bir sure seçmek de odağı
  `<body>`'ye düşürüyor ve sonraki Tab formun başına değil sayfanın altındaki
  "Kaynak Kod" bağlantısına gidiyor. Fareyle de aynı;
- Oku ya da Yaz sekmesinde Sure seçici AÇIKKEN Esc'e basıp Ezber'i yeniden
  açınca iki form birden görünüyor (Dinle + Oku, Dinle + Yaz): `closeModal`
  önce Dinle sekmesine dönüyor, sonra seçiciyi kapatırken seçicinin açıldığı
  sekmenin formunu da geri getiriyordu;
- kayıtlı sure 60 iken seçici listenin başından açılıyor, etkin satır 3605 px
  aşağıda kalıyor (Oku'da kayıtlı sure 100: 6045 px): ortalama çağrısı
  (`scrollIntoView`) seçici hâlâ `hidden` iken yapılıyordu, düzeni olmayan
  öğede ise hiçbir şey yapmıyor;
- erişilebilirlik ağacı: Sure düğmesinin adı yalnızca "3. Âl-i İmrân" (alanın
  adı yok); Kârî `combobox` "Kârî", `hasPopup: menu`. `<select>`te Aşağı ok
  değeri sessizce değiştiriyordu (Husarî -> Abdülbâsıt). Kayıtlı kârî değeri
  `toString`, `__proto__` ya da `constructor` iken (bozuk depolama) eski
  doğrulama (`RECITERS[d.reciter]`) bunu geçerli sayıyor, `<select>`te hiçbir
  seçenek seçili kalmıyordu (`selectedIndex` -1, değer boş).

Değişiklik. `index.html`'de `<select id="ezber-reciter">` gitti; yerine Sure
alanının aynısı geldi: etiket (`#ezber-dinle-reciter-label`), düğme
(`#ezber-dinle-reciter-btn`, adı etiket + gösterilen değer: "Kârî Husarî
(Mücevved)"; o sırada `aria-haspopup="listbox"` da vardı, sonradan kaldırıldı)
ve gizli giriş `#ezber-dinle-reciter` (değeri
`RECITERS` anahtarı, `husary`). Sure düğmeleri de aynı biçimde adlandırıldı
("Sure 3. Âl-i İmrân"). İki seçici (`#ezber-surah-picker`,
`#ezber-reciter-picker`) birebir aynı yapıda: `role="group"`, adı başlığa bağlı,
`tabindex="-1"`, Geri, başlık, `.modal-list`. `css/style.css`'te
`.ezber-surah-btn*` ve `.ezber-surah-picker*` genel adlara
(`.ezber-picker-btn*`, `.ezber-picker*`) taşındı, `.ezber-field select` kuralı
gitti, Kârî satırı için `.modal-item-title` (15 px) eklendi. `js/ezber-modal.js`'te
(`// <ezber-picker>` bloğu) tek bir `ezberPicker = { kind, target, opener }`
kaydı ve iki işlev var, `openEzberPicker(kind, target)` ve
`closeEzberPicker({ restoreFocus })`: Sure ve Kârî aynı koddan geçiyor (kopya
yok), Kârî listesi `RECITERS`'tan kuruluyor. Ölçülen kusurların düzeltmeleri:

- seçiciye girerken odak seçicinin kapsayıcısına alınıyor (ekran okuyucu "Sure
  Seç" ya da "Kârî Seç" başlığını okur, Tab Geri'den sürer; Konu modalı ve Sure
  Bilgisi ayrıntısıyla aynı kalıp). Geri'de ve satır seçiminde odak seçiciyi
  açan düğmeye dönüyor; düğme odak alamazsa modalın kapsayıcısına gidiyor
  (`<body>`'ye düşmüyor). `.ezber-picker:focus { outline: none }`: kapsayıcı
  etkileşimli değil, odak halkası içindeki düğmelerde
  (`.modal-sheet:focus` ile aynı gerekçe);
- `closeModal` önce seçiciyi, sonra Dinle sekmesini sıfırlıyor (sıra değişti);
- etkin satırın ortalanması seçici görünür olduktan SONRA yapılıyor;
- kayıtlı kârî `Object.hasOwn(RECITERS, ...)` ile doğrulanıyor, geçersizse
  `husary`;
- seçici açıkken sheet hep en yüksek boyda
  (`.modal-sheet:has(> .ezber-picker:not([hidden])) { height: min(78vh, 640px) }`):
  114 satırlık Sure listesi sheet'i zaten dolduruyordu, iki satırlık Kârî
  listesinde sheet çökerdi (430x900'de Dinle 607 px, kuralsız Kârî seçici
  255 px, kuralla 640 px).

Şimdi (aynı sahneler, yamadan önce -> sonra):

- Sure düğmesine Enter: odak `<body>` -> seçicinin kapsayıcısı
  (`#ezber-surah-picker`); Tab -> Geri; Enter (Geri) -> Sure düğmesi; sonraki
  Tab Başlangıç ayetine ("Kaynak Kod" bağlantısı yerine), Shift+Tab Sure
  düğmesine. Bir sure seçmek (5. Mâide): odak `<body>` -> Sure düğmesi, aralık
  1-120. Yaz'da fareyle aynı (aç, Geri, aç, 2. sure: odak hep Yaz'ın Sure
  düğmesinde);
- Kârî düğmesine Tab, Enter -> odak `#ezber-reciter-picker`, Tab -> Geri,
  Enter -> Kârî düğmesi; yeniden aç, ikinci satır (Abdülbâsıt Abdüssamed), Enter
  -> Kârî düğmesi ("Abdülbâsıt Abdüssamed (Mücevved)"), sonraki Tab Sure
  düğmesi. Uygula'dan sonra depolamada `reciter: "abdulsamad"`, yeniden
  açılışta o;
- Dinle'de Tab durakları: Kapat, Dinle, Kârî, Sure, Başlangıç ayeti (üçüncü
  durak eskiden `<select>`ti). Aşağı ok artık Kârî'yi değiştirmiyor;
- seçici açıkken Esc: odak Ezber düğmesinde; Oku ya da Yaz'da seçici açıkken
  Esc'ten sonra yeniden açılışta yalnızca Dinle paneli ("dinle,oku" ve
  "dinle,yaz" -> "dinle");
- kayıtlı sure 60: etkin satır görünür (liste kaydırması 0 -> 3391, satır
  489 px'lik listenin ortasında); Oku'da kayıtlı 100 (6045 px aşağıda) da
  görünür;
- erişilebilirlik ağacı: Kârî `button` "Kârî Husarî (Mücevved)", Sure `button`
  "Sure 3. Âl-i İmrân", ikisinde `hasPopup: listbox`;
- kayıtlı kârî `toString`, `__proto__`, `constructor`, `nope`: dördünde de
  Husarî;
- Dinle formu 2 px kısaldı (609 -> 607 px; Kârî alanı 65 -> 63 px: düğme
  `<select>`ten biraz alçak). Seçici açıkken sheet 640 px (78vh'den küçük
  ekranlarda 78vh, ikisinde de aynı; 390x600'de 468 px);
- sayfada hata yok.

Görünüm: Oku, Yaz ve Sure seçici, 430 ve 1200 px, hareket azaltma açık, sheet'in
ekran görüntüsü yamasız ağaçla piksel piksel aynı. Dinle'de Sure alanı ve
altı (alt kenara hizalı) 430 px'te aynı; üst bölgede 8 piksel (yuvarlak üst
köşeler) ve 1200 px'te 93 piksel (yuvarlak köşeler; en büyük kanal farkı
40/255) fark var. Değişen tek yer Kârî alanı: `<select>` yerine Sure'nin aynısı
(beyaz kart + ok).

Karar ve ödünleşmeler:

- **`aria-haspopup="listbox"` bu yamada korundu** (Sure düğmesinde zaten
  vardı, Kârî aynısı olsun diye ona da verildi), ama satırlar `role="option"`
  değil düz düğme ve seçici bir `listbox` kalıbı değil (oklar, tek Tab durağı,
  `aria-selected` yok): ekran okuyucu "liste kutusu" ipucu verip düğmelerden
  oluşan bir grup açıyor. Doğru kalıp iki seçici için birlikte, ayrı bir iş:
  sonradan "Modal listelerinin ekran okuyucu anlamı" paragrafında ipucu dört
  düğmeden de kaldırıldı (`listbox`a çevrilmedi). Oklar ve tek Tab durağı da
  sonradan geldi ("Modal listelerinde ok tuşu gezintisi ve tek Tab durağı"
  paragrafı); roller aynı kaldı.
- Etkin satır bu yamada yalnızca renkle işaretliydi (`.active`; `aria-current`
  yok): iki listede de ve uygulamanın öteki modal listelerinde aynı,
  dokunulmadı. Sonradan hepsine `aria-current="true"` eklendi (aynı paragraf).
- **Yerel `<select>`in kolaylıkları gitti:** yazarak arama ve Aşağı/Yukarı ile
  değer değiştirme, işletim sisteminin kendi seçim penceresi. Kârî'de yalnızca
  iki seçenek var; tutarlılık için bilinçli ödünleşme (istek buydu).
- **Sheet yüksekliği `:has()` ile sabitleniyor** (Chrome 105+, Safari 15.4+,
  Firefox 121+). Desteklemeyen tarayıcıda kural yok sayılır: Sure seçicisi
  eskisi gibi dolu kalır, Kârî seçicisi kısalır (kullanılabilir, daha
  küçük). `:has()` yokluğu sınanmadı.
- **`closeEzberPicker` odağı yalnızca istenince taşıyor** (`restoreFocus`
  varsayılanı kapalı): `closeModal`'ın sıfırlaması da buradan geçiyor ve
  kapanan modalda odağa dokunulmuyor, odağı `modal-odak.js` modalı açan
  düğmeye veriyor. Geri ve satır seçimi `() => closeEzberPicker({ restoreFocus:
  true })` olarak bağlı; `closeEzberPicker`'ı doğrudan dinleyici yapmak odağı
  geri vermezdi (olay nesnesi seçenek yerine geçer), testte denetleniyor.

`test/ezber_secici_test.mjs` (yeni; jsdom + kaynak denetimi, 187 kontrol,
≈ 11-15 sn): `index.html`'de Kârî alanı Sure alanıyla (kimlik/sekme/metin
normalize edilince) ve iki seçici birbiriyle birebir aynı yapıda, `<select>`
yok, kimlikler tekil, `aria-labelledby` başvuruları var olan kimliklere
çıkıyor, varsayılan değerler `RECITERS`'la tutarlı, eski sınıf adları HTML ve
CSS'te yok, CSS kuralları (`outline`, `:has` yüksekliği, `[hidden]`,
`.modal-item-title`); `ezber-modal.js`'ten işaretler arasından çıkarılan GERÇEK
`openEzberPicker`/`closeEzberPicker`/`setEzberReciter`/liste kurucuları, GERÇEK
`closeModal` ve `setupEzberModal` x GERÇEK `index.html` x GERÇEK
`createModalFocus` ve `setupTablist`, Chromium'un "odak düzeltmesi"ni (gizlenen
bölümdeki odak `<body>`'ye düşer; jsdom yapmıyor, ölçüme dayalı bir yardımcıyla
taklit ediliyor): listelerin kurulumu (114 + 2 satır), kayıtlı kârî geri
yüklemesi (geçerli, eksik, bozuk, `toString`/`__proto__`/`constructor`), Tab
durakları, üç sekmede Sure + Dinle'de Kârî seçicisinin açılışı (odak, gizlenen
bölümler, etkin satır, ortalamanın seçici görünürken çağrılması), Geri ve satır
seçimi (değer, etiket, aralık, odak, başka sekmelere dokunulmaması), Uygula'dan
sonra depolama ve oturum, seçici açıkken kapatma (üç sekme + Kârî: tek form,
odak modalı açan düğmede, yeniden açılış), `closeEzberPicker()`'ın seçenek
verilmeden odağı taşımaması, açan düğme odak alamazken yedek, yanlış/boş
tıklamalar, art arda açma/kapama; 24 tohumlu rastgele dizi (açma, sekme, iki
seçici, Geri, satır seçimi, Uygula, kapatma; tohum başına 140 işlem) x bağımsız
bir model; jsdom'da olay dinleyicilerinde yakalanmamış hata yok. Dört
düzeltmesiz taban (Kârî seçici var; girişte odak seçiciye alınmıyor, Geri ve
satır seçiminde geri verilmiyor, `closeModal` ve ortalama sırası eski) 187
kontrolün 33'ünü kırıyor; kodun her parçası tek tek bozularak 91 mutasyon
denendi, hepsi yakalandı: `setEzberReciter`'in değeri ya da etiketi
yazmaması/yanlış yazması; liste satırlarının sayısı, anahtarı, sınıfı, metni
ve hedef listesi; `openEzberPicker`'ın her adımı (iki gizleme, gösterme,
ortalamanın sırası ve hedefi, odak, `preventScroll`, açan düğme kaydı);
`closeEzberPicker`'ın her adımı (iki seçici, sekme çubuğu, form, kayıt yoksa
dönüş, `restoreFocus` koruması ve varsayılanı, açana odak, yedek); Geri ve satır
bağlamaları (olay nesnesi, iki koruma, yanlış tür/sekme/öznitelik,
`autofillRange`, bağlanmamış düğme, doldurulmayan liste); açılışta kârî geri
yükleme (varsayılan, `hasOwn`, yok sayma); `els.ezberReciter`; `closeModal`'daki
iki çağrının sırası ve yokluğu; `index.html`'de 21 ve CSS'te 9 bozulma.
Yalnızca `preventScroll`'un yokluğu kaynak denetimiyle yakalanıyor (kaydırma
jsdom'da gözlenemiyor). Mutasyonsuz hâl 25 test dosyasının hepsiyle geçiyor.

Sınır: jsdom'da gerçek odak halkası, odak düzeltmesi, düzen ve ekran okuyucu
yok; Chromium ölçümü başsızdı (kaydırma, yükseklik, odak, piksel karşılaştırması
orada yapıldı). Gerçek ekran okuyucu (NVDA/JAWS/VoiceOver/TalkBack)
çalıştırılmadı: "Sure Seç, grup" / "Kârî Seç, grup" anonsu, düğmenin alan adı ve
değeriyle okunması, `aria-haspopup="listbox"` ipucunun düz düğmelerden oluşan
bir gruba uyması (ipucu sonradan kaldırıldı) ve Geri'den sonra düğmenin yeni
değeriyle okunması cihazda sınanmadı (kontrol listesi, madde 23); Firefox ve
Safari'de denenmedi. Ayrıca
ölçüm sırasında bu yamanın konusu olmayan ve işlevi bozan bir sorun görüldü,
bu yamada dokunulmadı: Ezber'de (üç sekmede de) geçersiz bir aralık
gönderilince (ör. başlangıç 5, bitiş 2) `Bitiş` alanına `setCustomValidity` ile
yazılan uyarı yalnızca `readEzberRange`'de ve sure yeniden seçilince
temizleniyor; aralık düzeltilince tarayıcının kendi doğrulaması bu bayat
uyarıyla göndermeyi engelliyor ve işleyici hiç çalışmıyor. Gerçek Chromium'da:
5-2 gönder, 1-3'e düzelt, yeniden gönder: modal açık kalıyor, `Bitiş` hâlâ
geçersiz, mesaj hâlâ "Bitiş ayeti, başlangıç ayetinden küçük olamaz."
(yamasız ve yamalı ağaçta aynı). Sonraki "Ezber aralık uyarısı" paragrafında
düzeltildi.

**Ezber aralık uyarısı: bir yanlış girişten sonra form kilitlenmiyor.** Ezber'de
(Dinle, Oku, Yaz; üçünde de aynı kod) başlangıç ayeti bitişten büyük ya da
bitiş sure uzunluğundan fazla girilip Uygula'ya basılınca `readEzberRange`
uyarıyı `Bitiş` alanına `setCustomValidity` ile yazıyor. Uyarıyı silen tek
yerler `readEzberRange`'in kendisi ve Sure'yi yeniden seçmekti. Tarayıcının
kendi doğrulaması ise gönderme olayından ÖNCE çalışıyor: bayat uyarı duruyorsa
alan geçersiz sayılıyor ve uyarıyı yeniden hesaplayan tek yer olan gönderme
işleyicisi hiç çalışmıyor. Bu hata önceki paragrafın "Sınır" notunda, Kârî
seçici ölçülürken görülmüş, o yamanın konusu olmadığı için bırakılmıştı.

Başsız Chromium'da (430x900, sayfa 50, gerçek tuş olayları, her senaryo taze
sayfada, üç sekmede de) yamadan ÖNCE ölçülen: sekme başına 8 senaryodan 7'si
kilitli kalıyordu (24 senaryonun 21'i):

- 5-2 gönder, `Bitiş`'i 7 yap (yazarak), Uygula: modal açık, `Bitiş` geçersiz,
  uyarı hâlâ "Bitiş ayeti, başlangıç ayetinden küçük olamaz.", ayar
  kaydedilmiyor, oturum başlamıyor. Aynısı Enter ile göndermekte, `Bitiş`'te
  Yukarı okla (2 -> 3) ve hatanın `Bitiş`'te, düzeltmenin `Başlangıç`'ta
  olduğu durumda (5-2 -> 1-2) da;
- Esc ile kapatıp yeniden açmak da kurtarmıyordu: yeniden açılışta
  varsayılan GEÇERLİ aralık (1-1) bile Uygula'da gönderilmiyordu;
- uyarı yanlış da çıkıyordu: 5-999 (3. sure, 200 ayet) için "Bu sure 200
  ayetten oluşuyor." yerine eski "başlangıç ayetinden küçük" uyarısı;
- kurtaran tek yol Sure'yi yeniden seçmekti (aralığı 1-N'ye sıfırlıyor);
  sayfayı yenilemek de kurtarıyordu.

Şimdi (aynı 24 senaryo): 24'ü de düzeliyor. Her birinde yeniden gönderince
oturum başlıyor, modal kapanıyor, ayar kaydediliyor; Esc'ten sonra yeniden
açılışta Uygula çalışıyor; 5-999 için doğru uyarı ("Bu sure 200 ayetten
oluşuyor.") çıkıyor; sayfada hata yok.

Düzeltme (`js/app.js`; yorumlarla 28 satır eklendi, 2 satır çıktı):
`clearEzberRangeError(target)` bir sekmenin Başlangıç ve Bitiş alanlarındaki
özel uyarıyı siliyor. `setEzberSurah`'ta zaten böyle iki satır vardı; ortak
yardımcıya taşındı ve üç yerden çağrılıyor:

- Başlangıç ve Bitiş alanlarının `input` olayında (3 sekme x 2 alan): yazma,
  sayı oklarıyla artırma/azaltma, yapıştırma ve silme hepsi bu olayı üretiyor.
  `change` seçilmedi: alandan çıkılana kadar tetiklenmiyor, Enter'la
  göndermeden önce uyarı silinmemiş olabilir;
- modal açılırken üç sekme için: değerler koddan yazılıyor ve `input` olayı
  üretmiyor, yeniden açılışta bayat uyarı kalmasın;
- Sure seçilip aralık sıfırlanırken (`setEzberSurah`, `autofillRange`).

`readEzberRange` değişmedi: uyarıyı her çağrıda baştan hesaplıyor, yalnızca
yazıyor (yeni yorumda belirtildi).

`test/ezber_aralik_test.mjs` (yeni; jsdom + kaynak denetimi, 156 kontrol,
≈ 15-19 sn): `ezber-modal.js` ve `modals.js`'ten işaretler arasından çıkarılan GERÇEK `<ezber-picker>`
bloğu, `readEzberRange`, `setupEzberModal`, `openModal`/`closeModal` (GERÇEK
`createModalFocus` ve `setupTablist` ile) x GERÇEK `index.html` x GERÇEK
`surahs.json`. jsdom da tarayıcı doğrulamasını gönderme olayından önce
çalıştırıyor (Uygula'ya tıklamak, geçersizse olayı hiç üretmiyor): hata orada
da yeniden üretiliyor. Kontroller: kaynak (yardımcı iki alanı siliyor, üç çağrı
yeri, `setCustomValidity` yalnızca beş yerde, yani yeni bir yazıcı eklenirse
test uyarıyor); `index.html` (altı alan `type=number min=1 required`, formlar
`novalidate` değil: hatanın önkoşulu); her sekmede temel gönderim, yazarak ve
Başlangıç'ı değiştirerek düzeltme, uyarının güncel kalması (5-999, sonra 5-1),
kapatıp yeniden açma (varsayılan, kayıtlı ayarlar, seçili ayet), Sure'yi
yeniden seçme, kapsam (bir sekmenin alanlarını düzenlemek ötekinin uyarısını
silmiyor; Dinle'nin tekrar sayıları da silmiyor), tarayıcının kendi
doğrulaması (boş alan, 0) yerinde, art arda 6 geçersiz-düzelt-yeniden aç turu,
iki alanın uyarısının birlikte silinmesi (uyarılar elle enjekte ediliyor),
`readEzberRange`'in her çağrıda baştan hesaplaması; 24 tohumlu rastgele dizi
(yazma, gönderme, sure seçme, sekme, kapatma, yeniden açma; tohum başına 140
işlem) x bağımsız bir model; jsdom'da olay dinleyicilerinde yakalanmamış hata
yok. Düzeltmesiz tabanda 51 kontrol kırılıyor; kodun her parçası tek tek
bozularak 40 mutasyon denendi, hepsi yakalandı: yardımcının her satırı ve
hedef sekmesi (silmeme, yanlış sekme, boş gövde, boşluk yazma, başka işlev),
Sure seçimindeki çağrı, `readEzberRange`'in baştan hesaplaması ve uyarının
yazıldığı alan, modal açılışındaki döngü (hiç, yalnızca Dinle, her sekme
için tek tek atlama), `input` dinleyicisi (yok, `change`, yalnızca bir alan,
yalnızca bir sekme, her sekme için tek tek atlama, hep Dinle'yi temizleme,
üç sekmeyi birden temizleme, tek seferlik, `var` kapanış hatası, yanlış
bağımsız değişken, alan yerine forma bağlama, boş işlev), `index.html`'de
altı bozulma (üç `novalidate`, `min`, `required`, `type`). Mutasyonsuz hâl 26
test dosyasının hepsiyle geçiyor.

Sınır: jsdom'da doğrulama balonu yok (uyarı yalnızca `validationMessage` ve
`validity` olarak sınanıyor), gerçek tuş ve odak yok; Chromium ölçümü başsızdı
ve Firefox ile Safari'de denenmedi. Gerçek ekran okuyucuyla (NVDA, JAWS,
VoiceOver, TalkBack) denenmedi: balondaki uyarının okunması ve düzeltince
Uygula'nın oturumu başlatması cihazda sınanmadı (kontrol listesi, madde 24).
Uyarı hâlâ yalnızca Uygula'ya basılınca çıkıyor; alan düzenlenirken anlık
denetim yok (öyle de değildi).

**Modal listelerinin ekran okuyucu anlamı.** Sure, Cüz (Cüz/Hizb/Rub/Menzil) ve
Ezber'in Sure/Kârî seçicilerinin satırlarında, Sure modalındaki ayet
düğmelerinde ve Ezber'in dört seçici düğmesinde ekran okuyucuya eksik ya da
yanlış bilgi gidiyordu. Başsız Chromium'da (430x900, sayfa 50: Sure 3 etkin;
erişilebilirlik ağacı CDP ile okundu) yamadan ÖNCE ölçülen:

- etkin satır yalnızca renkle ayrılıyordu (`.active`: %12 zümrüt zemin ve kalın
  zümrüt rakam; WCAG 1.4.1). Erişilebilirlik ağacında etkin ve etkin olmayan
  satır aynıydı (rol düğme, ad "3 آل عمران Âl-i İmrân · 200 ayet", hiçbir
  durum yok): Cüz 3, Hizb 5, Rub 20, Menzil 1, Ezber'in Sure ve Kârî
  seçicilerinin etkin satırı ve etkin ayet düğmesi için de aynı;
- ayet düğmelerinin adı yalnızca görünen sayıydı ("3", "1"): 286 düğmelik Bakara
  ızgarasında hangi surenin ayeti olduğu okunmuyordu (ızgara rolsüz bir `<div>`,
  adı da yok; ızgaranın adı sonradan yapıldı: "Ayet düğmeleri ızgarası: adlı
  grup" paragrafı);
- Ezber'in dört seçici düğmesi (Dinle > Kârî, Dinle/Oku/Yaz > Sure)
  `aria-haspopup="listbox"` taşıyordu (Chromium `hasPopup="listbox"`): ekran
  okuyucu "liste kutusu" der ve ok tuşuyla gezinti bekletir; oysa açılan şey
  `role="group"` içinde düz düğmeler (ne `listbox` ne `option`, ok tuşu
  gezintisi yok). İpucu Sure düğmesinde zaten vardı, Kârî'ye aynısı olsun diye
  verilmişti ("Ezber seçicileri" paragrafında "doğru kalıp ayrı bir iş" diye
  not edildi).

Şimdi (aynı ölçüm): etkin satırda DOM'da `aria-current="true"` var (Sure 3,
Cüz 3, Hizb 5, Rub 20, Menzil 1, Ezber'in Sure ve Kârî seçicileri, ayet
gezgininden seçilen 3:3 için etkin ayet düğmesi), etkin olmayanlarda yok; ayet
düğmeleri "Âl-i İmrân Suresi, 3. ayet" ve "Âl-i İmrân Suresi, 1. ayet"; dört
düğmede `hasPopup` ve `aria-haspopup` yok. Tab sayıları DEĞİŞMEDİ (Sure
modalında Yâsîn'e 72, son sureye 228, modalda 229 Tab durağı; Rub'da son satıra
240; Ezber Sure seçicisinde son sureye 115): ok tuşuyla liste gezintisi ayrı
bir işti, sonradan yapıldı ("Modal listelerinde ok tuşu gezintisi ve tek Tab
durağı" paragrafı). Sayfada hata yok.

Düzeltme (`js/app.js`: yorumlarla 23 satır eklendi, 5 satır çıktı;
`index.html`: 4 satır değişti):

- `setActiveModalItem` (Sure, Cüz/Hizb/Rub/Menzil ve iki Ezber seçicisinin tek
  yazıcısı), `setActiveAyahChip` ve `syncAyahGridHighlight` etkin öğede
  `.active` ile birlikte `aria-current="true"` yazıp siliyor: ikisi hep tek
  `on` değerinden değişiyor, ayrışamazlar. Öznitelik `setAttribute` /
  `removeAttribute` ile yazılıyor, `toggleAttribute` ile değil: boş değerli
  öznitelik (`""`) "false" sayılır ve etkin öğe bildirilmezdi. Değer `true`
  ("kümedeki geçerli öğe"; ayet gezgininin düğmeleriyle aynı bildirim, `page`
  ya da `location` bu listelere uymuyor). Görünüm aynı: `.active` kuralları
  duruyor, renk artık tek başına bilgi taşımıyor;
- ayet düğmeleri `aria-label="<Sure> Suresi, <N>. ayet"` alıyor (ayet gezgininin
  düğmeleriyle birebir aynı biçim: iki ayet düğmesi ailesi aynı okunuyor). Ad
  görünen sayıyı içeriyor (WCAG 2.5.3 Label in Name);
- dört Ezber düğmesinden `aria-haspopup="listbox"` kaldırıldı. Seçici
  `listbox`a ÇEVRİLMEDİ: o kalıp `role="option"`, `aria-selected`, ok tuşu
  gezintisi ve tek Tab durağı ister; uygulamanın öteki seçicileri (Sure, Cüz)
  düz düğme ve Kârî seçicisinin onlarla aynı olması istenmişti. Düz düğme +
  `aria-current` her listede aynı ve doğru bir söz veriyor. Dört modal açıcı
  (`Cüz`, `Sayfa`, `Sure`, `Arama`) `aria-haspopup="dialog"` taşımaya devam
  ediyor: doğru (modal diyalog açıyorlar).

`test/modal_liste_aria_test.mjs` (yeni; jsdom + kaynak denetimi + axe-core,
73 kontrol, ≈ 8-12 sn; ızgara grubuyla 86): uygulama modüllerinden çıkarılan GERÇEK
`populateSurahList`, `populateUnitList`, `toggleAyahGrid`, `setActiveAyahChip`,
`syncAyahGridHighlight`, `setActiveModalItem` ve `<ezber-picker>` bloğu x GERÇEK
`index.html` x GERÇEK `data/*.json`. Kontroller: kaynak (`.active` ve
`aria-current` tek `on` değerinden; `aria-current` yazan 2, silen 3 yer, hep
`"true"`; `toggleAttribute` yok; `.active` yazan 4 yer, yani yeni bir yazıcı
eklenirse test uyarıyor; ayet düğmesi adının biçimi ve ayet gezgininin biçimiyle
aynılığı); `index.html` ve CSS (dört Ezber düğmesinde `aria-haspopup` yok ve
adları duruyor, kalan `aria-haspopup` yalnızca dört modal açıcıda ve hep
`dialog`, `listbox`/`option` rolü yok, iki seçici grubu duruyor, `.active`
kuralları duruyor); her listede (Sure 114, Cüz 30, Hizb 60, Rub 240, Menzil 7)
her değer için TEK `.active` satır = TEK `aria-current="true"` satırı, aynı
satır; eşleşmeyen değerler (0, N+1, -1, 1.5, "x", "", `undefined`, `null`)
ikisini de siliyor; satırlar düz düğme kaldı (`role`, `aria-selected`,
`aria-pressed` yok) ve etkin satır görünür alana getirilmeye devam ediyor; Ezber
Sure seçicisinde 3 sekme x 114 sure, Kârî seçicisinde 2 kârî ve iki listenin
birbirinden bağımsızlığı; 6236 ayet düğmesinin hepsi "<Sure> Suresi, <N>. ayet"
adında, görünen sayıyı içeriyor ve adlar eşsiz (axe-core'un ad hesaplamasıyla da
doğrulanıyor: elle yazılmış bir ad değil); ayet seçimi değişince vurgunun (sınıf
ve öznitelik birlikte) aynı surede, başka surede ve gizli ızgarada taşınması; 6
tohum x 45 işlemlik rastgele dizi (satır seçimi, Sure modalı açılışı, iki
seçici, ızgara açma/kapama, ayet seçimi) x bağımsız model, her adımda bütün
listeler ve kurulmuş ızgaralar modelle birebir; axe-core (Sure, Cüz ve Ezber
modalları doldurulmuşken `aria-allowed-attr`, `aria-valid-attr`,
`aria-valid-attr-value`, `aria-roles`, `button-name` ihlali yok); jsdom'da olay
dinleyicilerinde yakalanmamış hata yok. `test/ezber_secici_test.mjs`'te tek
kontrol uyarlandı (Kârî düğmesi artık `aria-haspopup` taşımıyor, Sure düğmesiyle
aynı). Düzeltmesiz tabanda 36 kontrol kırılıyor; kodun her parçası tek tek
bozularak 55 mutasyon denendi, hepsi yakalandı: üç yazıcının her biri için
(yazmama, silmeme, yanlış değer `page`/`""`/`false`, `toggleAttribute`, ters
koşul, yanlış öğe, belirli bir listeyi atlama, `.active`'i yazmama), değerin
dizgeye çevrilmemesi, etkin satırın görünür alana getirilmemesi, silmenin
yalnızca ilk satırla sınırlanması, `sync`'in başka sure dalı, ızgara açılırken
vurgu, açma düğmesine başıboş yazıcı, Ezber seçicisinin açılışı, ayet adının her
bozulması (yok, "Suresi" yok, ters sıra, Arapça ad, sure numarası, bir fazla
ayet, sayısız, ayet sayısı, ilk düğmede, `title`, ızgaraya yazma),
`index.html`'de 14 bozulma (dört düğmede `listbox`, `menu`, `true`; dört açıcıda
`dialog` yok ya da `listbox`; `role="listbox"`; seçici grubu; düğme adı), CSS'te
2 ve ayet gezgininin adında 1. Mutasyonsuz hâl 27 test dosyasının hepsiyle
geçiyor.

Sınır: Chromium'un CDP erişilebilirlik ağacı `aria-current`'ı hiç listelemiyor
(etkin satırda yalnızca rol, ad ve `focusable` var), yani gerçek Chromium
ölçümü DOM özniteliğini ve hesaplanan adı gösteriyor; özniteliğin ekran
okuyucuda "geçerli" diye okunması gerçek NVDA, JAWS, VoiceOver ya da TalkBack
ile DENENMEDİ (kontrol listesi, madde 25). jsdom'da düzen yok. Firefox ve
Safari'de denenmedi. Ok tuşuyla gezinti bu yamada yok: Sure listesinde son
sureye 228 Tab, Rub listesinde 240 (ok tuşu ve tek Tab durağı ayrı bir işti,
sonradan yapıldı: bir sonraki paragraf). Seçiciler ileride `listbox`a çevrilirse
`aria-haspopup="listbox"` ancak o zaman geri verilmeli.

**Modal listelerinde ok tuşu gezintisi ve tek Tab durağı.** Sure, Cüz
(Cüz/Hizb/Rub/Menzil) ve Ezber'in Sure/Kârî seçicilerinin her satırı ayrı bir
Tab durağıydı ve ok tuşları hiçbir listede bir şey yapmıyordu. Başsız
Chromium'da (430x900, sayfa 50: Sure 3 etkin; her senaryo taze sayfa, yalnızca
klavye) yamadan ÖNCE ölçülen:

- Sure modalında 229 Tab durağı (Kapat, 114 sure düğmesi, 114 "ayetlerini
  listele" düğmesi). Kapat'tan sonraki ilk Tab, Sure 3 etkin olsa da ilk satıra
  gidiyor; Yâsîn'e (36) 72, son sureye (114) 228 Tab. Cüz modalı (Cüz sekmesi)
  32 durak; sekme çubuğundan son satıra Cüz'de 30, Hizb'de 60, Rub'da 240,
  Menzil'de 7 Tab. Ezber Sure seçicisinde 117 durak, Geri'den sonra 36. sureye
  37, 114. sureye 115 Tab; Kârî seçicisinde 5 durak;
- Yukarı, Aşağı, Home, End, PageUp, PageDown, Sol ve Sağ hiçbir listede odağı
  oynatmıyordu: tuşlar listeyi kaydırıyor, odaklı satır görünür alandan
  çıkıyordu (Sure modalında iki Aşağı'dan sonra odaklı 1. satır ekranda yok).
  End'den sonra Enter, 114. sureyi değil 1. sureyi seçiyordu (`#page=1`). Yani
  listenin sonundaki bir sureye klavyeyle varmak yüzlerce Tab demekti.

Şimdi (aynı sahneler):

- Sure modalında 2 Tab durağı (229 -> 2: Kapat ve şu anki sure). Kapat'tan
  sonraki Tab Sure 3'ün satırına geliyor (odak halkası `solid 2px`, satır
  görünür alanda);
- Sure 3'ten tuş dizisi, her adımda odak beklenen hücrede ve görünür alanda:
  Aşağı 4, Aşağı 5, Yukarı 4, PageDown 14, PageUp 4, End 114, Home 1, Sağ 1.
  surenin "ayetlerini listele" düğmesi, Aşağı 2'ninki, Sol 2. sure düğmesi,
  PageDown 12, End 114;
- End'den sonra Enter 114. sureyi seçiyor (`#page=604`), modal kapanıyor ve odak
  açan düğmeye (`#surah-btn`) dönüyor; modal yeniden açılınca durak şu anki sure
  (114);
- ayet düğmeleri bu gezintiye girmedi ve o sırada hâlâ tek tek Tab durağıydı:
  "ayetlerini listele"ye Enter ızgarayı açıyor, Tab 3:1'e, bir daha 3:2'ye
  geçiyor, iki Shift+Tab açma düğmesine dönüyordu; ızgara açıkken açma
  düğmesinden Aşağı bir sonraki satırın açma düğmesine (4) gidiyor. Izgaranın
  kendi gezintisi sonradan yapıldı ("Ayet düğmeleri ızgarasında ok tuşu
  gezintisi ve tek Tab durağı" paragrafı);
- Cüz modalında 3 durak (32 -> 3: Kapat, Cüz sekmesi ve şu anki satır: Cüz 3,
  Hizb 5, Rub 20, Menzil'de 1). End son satıra (30, 60, 240, 7), Home ilk
  satıra, PageDown 11. satıra (Menzil'de yalnızca 7 satır var: 7), Sol hiçbir
  şey yapmıyor;
- Ezber Sure seçicisinde 4 durak (117 -> 4: Geri, şu anki sure, alt bağlantı,
  Kapat), Kârî seçicisinde 4 (5 -> 4: Geri, şu anki kârî, alt bağlantı, Kapat).
  Sure seçicide Geri'den sonraki Tab Sure 3'e geliyor; Aşağı 4, PageDown 14, End
  114, Home 1, Sağ yerinde duruyor; End + Enter 114. sureyi seçiyor (Sure alanı
  `114`), seçici kapanıyor ve odak Sure düğmesine dönüyor. Kârî'de End + Enter
  son kârîyi (`abdulsamad`) seçiyor ve odak Kârî düğmesine dönüyor;
- sayfada hata yok. Sonuçlar 430, 320 ve 1200 px genişlikte aynı.

Düzeltme (`js/liste-gezintisi.js` yeni, 138 satır; `js/app.js`: yorumlarla 13
satır eklendi, 1 satır çıktı; `sw.js`: 1 satır eklendi):

- **Tek Tab durağı (roving tabindex).** Bir listenin tek durağı var
  (`tabindex="0"`), öteki hücreler `-1`. Durak, şu anki öğe
  (`aria-current="true"`; Sure 3 açıkken 3. sure), yoksa ilk hücre; sonra
  odaklanan hücre (`focusin`: Tab, ok, fare, programatik). `setActiveModalItem`
  (listelerin tek yazıcısı) `.active` ve `aria-current`'ı yazdıktan sonra
  `syncListStop` çağırıyor: durak etkin satırla aynı yerde ve aynı anda
  yazılıyor, ayrışamazlar; modal yeniden açılınca durak ok tuşlarıyla gezilen
  son satırda değil şu anki satırda. `modal-odak.js`'in `tabbablesIn`'i
  `tabindex < 0` olanları zaten saymıyor: modalın ilk ve son durağı hesabı doğru
  kalıyor;
- **Tuşlar.** Yukarı/Aşağı bir satır, Home/End ilk/son satır, PageUp/PageDown 10
  satır (`PAGE_STEP`; Sure modalı 430x900'de ve 1200x800'de ≈ 9,4, 320x640'ta ≈
  7,1 satır gösteriyor, yani yaklaşık bir ekran; 430x900'de 583 px yüksek liste
  / 62 px satır adımı). Uçlarda dönülmüyor (ayet gezgininde de böyle; 114
  satırlık listede sondan başa sıçramak şaşırtıcı). Sure listesinde bir satır
  iki hücre (sure düğmesi ve "ayetlerini listele" düğmesi): Sağ/Sol aralarında
  geçiyor, Yukarı/Aşağı sütunu koruyor. Tek hücreli listelerde (Cüz, Hizb, Rub,
  Menzil, Ezber seçicileri) Sol/Sağ işlenmiyor. Tuş basılı tutulunca
  (`e.repeat`) gezinti sürüyor;
- **Dokunulmayanlar.** Değiştiricili tuşlar (Alt+Sol tarayıcıda geri, Ctrl+Home,
  Shift+ok) ve başka bir işleyicinin tükettiği olaylar yok sayılıyor; yalnızca
  gerçekten işlenen tuşun varsayılanı engelleniyor (liste ok tuşlarıyla
  kaymasın; uçta da). Tab, Enter, Boşluk, Escape ve öteki tuşlara dokunulmuyor;
- **Roller aynı.** Satırlar düz düğme (`listbox`/`option` yok), etkin satır
  `aria-current` ile bildiriliyor; ekran okuyucu kullanıcısı sanal imleçle
  `tabindex="-1"` satırlara yine gidebilir (`-1` erişilebilirlik ağacından
  çıkarmıyor). Ayet düğmeleri (açılan ızgara) bu gezintiye girmiyor: ızgara
  sarmalanan bir düğme akışı, ona uygun iki boyutlu gezinti ayrı bir işti ve
  sonradan yapıldı (bir sonraki paragraf);
- `sw.js` yeni modülü önbelleğe alıyor (uygulama kabuğunun import ağacındaki her
  modül `PRECACHE_URLS`'te olmalı; `sw_test` zorunlu kılıyor).

`test/liste_gezintisi_test.mjs` (yeni; jsdom + kaynak denetimi, 91 kontrol, ≈ 7
sn): (1) kaynak: dışa aktarılanlar, `PAGE_STEP`, uygulama modüllerinin import'u,
`setActiveModalItem`'deki `syncListStop`, yedi listenin kaydı, `tabindex` yazan
yerler, `sw.js` önbelleği; (2) saf `targetCell`: 25 satırlık tablo, 114 satırda
PageUp/PageDown, geçersiz girdiler (null), donmuş girdi, 4 satıra kadar bütün
küçük matrisler x 9 tuş ve 600 rastgele matris x bağımsız model; (3) GERÇEK
`setupModals`, `setupEzberModal`, `modal-odak.js`, `index.html` ve `data/*.json`
ile jsdom'da: Sure modalı (durak sayısı, Tab turu, 26 adımlık tuş tablosu,
işlenmeyen tuşlar, 32 değiştiricili tuş, önceden tüketilmiş olay, basılı tutma,
satıra tıklayınca sure seçimi, modal yeniden açılınca durak, ayet düğmelerinin
davranışı), Cüz'ün dört sekmesi, Ezber seçicileri,
`syncListStop`/`listRows`/dispose uç durumları (`aria-current="false"`, boş
liste, modalsız Tab/Enter/Boşluk/Escape); (4) 8 tohum x 70 işlemlik rastgele
dizi (tuş, odaklama, etkin satır değişimi, ızgara açma/kapama, ayet düğmesinde
tuş) x bağımsız model: yedi listede de `tabindex`, odak, `aria-current` ve tuşun
engellenmesi modelle birebir; jsdom'da yakalanmamış hata yok.
`test/ezber_secici_test.mjs`'te üç beklenti uyarlandı (seçici duraklar artık 4:
Kapat, Geri, şu anki satır, alt bağlantı; Kârî'de eskiden 5; rastgele dizideki
Tab denetimi de); `test/ezber_aralik_test.mjs` ve
`test/modal_liste_aria_test.mjs`'te yalnızca işlev kaynağına enjekte edilen
yardımcılar eklendi (gerçek `setupListNav`, `syncListStop`, `listRows`).
Kablolanmamış tabanda (yeni modül ve test eklenmiş, `app.js` eski) yeni testte
91 kontrolün 55'i, `ezber_secici` testinde 5 kontrol kırılıyor; kodun her
parçası tek tek bozularak 125 mutasyon denendi: 122'si yakalandı (hepsini yeni
testin kendisi), 3'ü denk (davranışı değiştirmiyor: `rowLengths.length === 0`
denetimi, çünkü sonraki aralık denetimi boş diziyi zaten reddediyor;
`syncListStop`'taki boş liste erken dönüşü; zaten odaklı hücreye ikinci
`focus()`). Mutasyonlar: `PAGE_STEP` değerleri; `targetCell`'in girdi
korumaları, kırpması, her tuşun dalı (yanlış yön ya da adım, yerinde kalma,
işlenmeme), Sol/Sağ (tek hücreli satırda işlenme, iki hücreli satırda işlenmeme,
ters yön, kırpma yok, dönüş, hep ilk/son sütun) ve sütun korunumu; `listRows`,
`locate`, `setStop` ve `syncListStop`'un her dalı; `setupListNav`'ın kaydı,
başlangıç durağı, iki dinleyicisi, her değiştirici ve `defaultPrevented`
denetimi, `preventDefault`, odak taşıma, `focusin`, tuş tekrarı ve dinleyicileri
kaldıran işlev; `app.js`'te import, `setActiveModalItem`'deki çağrı (yok, yanlış
liste, işaretlemeden önce), yedi listenin kaydı tek tek ve seçicileri (Sure'de
satır/hücre seçicisi, açma düğmeleri, ayet düğmeleri), Ezber seçicilerinin
kaydı; `sw.js` önbellek satırı. Mutasyon denemesinde iki gerçek açık bulundu ve
kapatıldı (`listRows`'un seçicileri, `aria-current="false"`'un etkin sayılması).
Mutasyonsuz hâl 28 test dosyasının hepsiyle geçiyor.

Sınır: jsdom'da düzen ve gerçek Tab yok: Tab, gerçek `modal-odak.js` sarması ve
DOM sırasındaki sonraki durakla benzetiliyor; kaydırma, görünürlük ve odak
halkası yalnızca başsız Chromium'da ölçüldü. Gerçek ekran okuyucuyla (NVDA,
JAWS, VoiceOver, TalkBack) DENENMEDİ: satırların okunması, sanal imlecin
`tabindex="-1"` satırlara gitmesi ve okuyucunun ok tuşlarını tüketip tüketmediği
cihazda sınanmadı (kontrol listesi, madde 26). Firefox ve Safari'de denenmedi.
Ayet düğmeleri (açılan ızgara) bu yamada gezintiye dahil değildi: iki boyutlu
gezintileri sonradan yapıldı (bir sonraki paragraf).

**Ayet düğmeleri ızgarasında ok tuşu gezintisi ve tek Tab durağı.** Sure
modalında "ayetlerini listele" ile açılan ayet düğmeleri ızgarasında
(`.ayah-chip`) her düğme ayrı bir Tab durağıydı ve ok tuşları bir şey
yapmıyordu; bir önceki paragraf listeleri kapsıyordu, sarmalanan bir düğme akışı
olan ızgara bilerek dışarıda kalmıştı. Başsız Chromium'da (430x900, sayfa 50:
Sure 3 etkin; her senaryo taze sayfa, yalnızca klavye; Bakara ızgarası, 286
düğme) yamadan ÖNCE ölçülen:

- ızgara 430 px görünümde 400 px genişliğinde ve 35 görsel satır: ilk 11 satırda
  9, sonraki 23 satırda 8, son satırda 3 düğme (düğme 1-99. ayette 34 px, üç
  haneli numaralarda 38 px: 100. ayetten sonra satıra 9 yerine 8 düğme sığıyor,
  yani sütunlar satırdan satıra aynı değil; 320 px'te 48 satır, 1200 px'te 31
  satır). Satır adımı 36 px, liste 583 px yüksek: bir ekranda ızgaranın yaklaşık
  16 satırı görünüyor;
- açma düğmesinden Tab'la ızgarayı geçmek 286 Tab (ızgaradan sonraki durak
  Kapat; 320 ve 1200 px'te de 286). İlk Tab, 2:255 seçili olsa da 1. ayet
  düğmesine (2:1) gidiyor, seçili ayete 254 Tab daha;
- Sağ, Sol, Yukarı, Aşağı, PageUp, PageDown, Home ve End odağı 2:1'den
  oynatmıyordu (Fâtiha'nın 7 düğmesinde de): tuşlar listeyi kaydırıyor, End ve
  Home'dan sonra odaklı düğme görünür alandan çıkıyor. End'den sonra Enter, 286.
  ayeti değil 1. ayeti seçiyordu (`#page=2`). Yani ızgaranın sonundaki bir ayete
  klavyeyle varmak yüzlerce Tab demekti.

Şimdi (aynı sahneler):

- Bakara ızgarasında 1 Tab durağı (286 -> 1): açma düğmesinden Tab ızgaranın tek
  durağına (2:1) geliyor (odak halkası `solid 2px`, düğme görünür alanda), bir
  Tab daha ızgaradan çıkarıp Kapat'a (modalın başına) gidiyor; 320 ve 1200 px'te
  de aynı. Izgara düzeni değişmedi (35 satır, 9x11, 8x23, 3x1); değişen yalnızca
  `tabindex` (`0`: 1 düğme, `-1`: 285);
- 2:1'den tuş dizisi, her adımda odak beklenen düğmede ve görünür alanda: Sağ
  2:2, Sağ 2:3, Aşağı 2:12, Aşağı 2:21, Sol 2:20, Yukarı 2:11, PageDown 2:101,
  PageUp 2:11, End 2:286, Home 2:1; ızgaranın başında Yukarı ve Sol yerinde
  kalıyor. Aynı dizide Aşağı, Aşağı, Sol, Yukarı, PageDown, PageUp için 320
  px'te 2:9, 2:15, 2:14, 2:8, 2:68, 2:8; 1200 px'te 2:13, 2:23, 2:22, 2:12,
  2:111, 2:12 (satırlar 6 ve 10 düğmelik, numaralar buna göre değişiyor);
- End'den sonra Enter 286. ayeti seçiyor (`#page=49`), modal kapanıyor ve odak
  açan düğmeye (`#surah-btn`) dönüyor;
- 2:255 seçiliyken (fareyle seçildi, modal yeniden açıldı): açma düğmesinden Tab
  doğrudan 2:255'e geliyor (önce 2:1'e), düğme görünür alanda; bir Tab daha
  Kapat'a, Shift+Tab 2:255'e, bir Shift+Tab daha açma düğmesine gidiyor;
- Fâtiha (7 düğme, 430 px'te tek satır): Aşağı, Yukarı ve PageDown yerinde; End
  1:7, Home 1:1, ikisi de görünür alanda (eskiden görünür alandan çıkıyordu).
  320 px'te iki satır (6 + 1): Aşağı 1:1'den alt satırdaki tek düğmeye (1:7),
  Yukarı 1:1'e dönüyor;
- Bakara'nın kısa son satırı (3 düğme: 284-286): End 2:286, Aşağı yerinde,
  Yukarı 2:278, bir Yukarı daha 2:270, Aşağı 2:278, Sağ 2:279 (320 px'te 2:280,
  2:274, 2:280, 2:281; 1200 px'te 2:277, 2:268, 2:277, 2:278);
- sayfada hata yok. Davranış 430, 320 ve 1200 px genişlikte aynı.

Düzeltme (`js/izgara-gezintisi.js` yeni, 164 satır; `js/app.js`: yorumlarla 9
satır eklendi, 1 satır çıktı; `sw.js`: 1 satır eklendi):

- **Tek Tab durağı (roving tabindex).** Bir ızgaranın tek durağı var
  (`tabindex="0"`), öteki düğmeler `-1`. Durak, odak ızgaradaysa odaktaki düğme,
  değilse seçili ayet (`aria-current="true"`), o da yoksa ilk düğme; sonra
  odaklanan düğme (`focusin`: Tab, ok, fare, programatik). `tabindex`,
  `.active`/`aria-current`'la AYNI yerlerde yazılıyor (`syncGridStop`: ızgaranın
  her açılışında, `setActiveAyahChip`'te işaretlemeden hemen sonra ve
  `syncAyahGridHighlight`'ın başka-sure dalında): iki bilgi ayrışamıyor,
  ızgaraya Tab'la girerken ok tuşlarıyla gezilen son düğme değil seçili ayet
  karşılıyor. Odaktaki düğme durak kalıyor: ses oynarken sayfa ve seçili ayet
  ilerler (`showPage` ızgaraları eşler), ızgarada gezen kullanıcının düğmesinin
  `tabindex`'i -1'e düşmemeli. Sure modalı her kapanışta ızgaraları kapatıyor
  (`closeAllAyahGrids`): ızgara hep yeniden açılışla başlıyor, modalın
  açılışında ayrı bir eşleme gerekmiyor. `modal-odak.js`'in `tabbablesIn`'i
  `tabindex < 0` olanları zaten saymıyor: modalın ilk ve son durağı hesabı doğru
  kalıyor;
- **Tuşlar, ızgaranın görsel düzenine göre.** Sağ/Sol bir sonraki/önceki ayet
  (satır sonunda yandaki satıra geçer, okur gibi); Yukarı/Aşağı bir üst/alt
  görsel satırda yatay merkezi en yakın düğme (eşitlikte soldaki; sütun
  numarasına ya da sol kenara göre değil, çünkü sütunlar satırdan satıra aynı
  değil); Home/End ızgaranın ilk/son ayeti; PageUp/PageDown 10 görsel satır
  (`PAGE_ROWS`: 360 px; liste 430x900'de 583, 1200x800'de 582, 320x640'ta 442 px
  yüksek, yani en çok ekranın %81'i: hiçbir ekranda bir ekrandan fazla
  atlamıyor). Uçlarda dönülmüyor (ayet gezgininde ve listelerde de böyle) ve
  odak yerinde kalıyor. Tuş basılı tutulunca (`e.repeat`) gezinti sürüyor;
- **Ölçüm.** Görsel satırlar ve yatay merkezler (`offsetLeft + offsetWidth / 2`)
  her tuşta düğmelerin `offsetTop`/`offsetLeft`/`offsetWidth` değerlerinden
  okunuyor: tam sayı, modalın açılış animasyonunun dönüşümlerinden etkilenmiyor,
  pencere genişliği ya da yazı boyutu değişince de güncel;
- **Dokunulmayanlar.** Değiştiricili tuşlar (Alt+Sol tarayıcıda geri, Ctrl+Home,
  Shift+ok) ve başka bir işleyicinin tükettiği olaylar yok sayılıyor; yalnızca
  gerçekten işlenen tuşun varsayılanı engelleniyor (liste ok tuşlarıyla
  kaymasın; uçta da). Tab, Enter, Boşluk, Escape ve öteki tuşlara dokunulmuyor:
  Enter/Boşluk ayeti seçiyor (tarayıcının tıklaması), modal kapanıyor ve odak
  açan düğmeye dönüyor;
- **Roller aynı.** Düğmeler düz düğme (`grid`/`gridcell` yok), adları
  (`aria-label="<Sure> Suresi, <N>. ayet"`), seçili ayet `aria-current` ile
  bildiriliyor; ekran okuyucu kullanıcısı sanal imleçle `tabindex="-1"`
  düğmelere yine gidebilir. Sure listesinin satırları arasındaki gezinti
  (`js/liste-gezintisi.js`) ayrı: ızgara düğmelerinden gelen tuşları o
  işlemiyor, ızgara düğmeleri de satırlar arasında gezmiyor (açma düğmesinden
  Aşağı, açık ızgarayı atlayıp sonraki sureye gidiyor; ızgaraya Tab'la girilir);
- `sw.js` yeni modülü önbelleğe alıyor (uygulama kabuğunun import ağacındaki her
  modül `PRECACHE_URLS`'te olmalı; `sw_test` zorunlu kılıyor).

`test/izgara_gezintisi_test.mjs` (yeni; jsdom + kaynak denetimi, 104 kontrol, ≈
16-18 sn): (1) kaynak: dışa aktarılanlar, `PAGE_ROWS`, uygulama modüllerinin import'u ve
üç `syncGridStop` çağrı yerinin her biri, `setupGridNav`'ın Sure listesine
kaydı, yerleşimin yalnızca tam sayı `offset*` değerlerinden okunması, `sw.js`
önbelleği; (2) düzen modeli: jsdom'da yerleşim yok (`offset*` hep 0), bu yüzden
`offsetTop`/`offsetLeft`/`offsetWidth` `css/style.css`'ten türetilen bir akış
modeliyle taklit ediliyor (boşluk, dolgu, en küçük düğme genişliği CSS
dosyasından okunuyor) ve model Chromium'da ölçülen satır uzunluklarıyla
(430/320/1200 px: Bakara `9x11,8x23,3x1` / `6x47,4x1` / `10x10,9x20,6x1`;
Fâtiha) karşılaştırılıyor: model bozulursa ya da CSS değişirse kırılıyor; (3)
saf `targetChip`: Bakara 400 px için elle hesaplanmış geçişler, PageUp/PageDown,
geçersiz girdiler (null), donmuş girdi, merkezlerin eşit olduğu yerleşimsiz
ortamda (jsdom'da offset'ler hep 0) uçtaki satırda yerinde kalma, 4 satıra kadar
(satırda 1-3 düğme) bütün yerleşimler x satır başına iki kaydırma x bütün
konumlar x 9 tuş ve 1000 rastgele gerçekçi yerleşim x bağımsız model (merkez
farkına göre sıralayıp ilkini alan); (4) yalıtılmış sentetik DOM'da
`setupGridNav`/`syncGridStop`: hangi olaylar işleniyor ya da yok sayılıyor (32
değiştiricili tuş, tüketilmiş olay, ızgara içindeki düğme olmayan öğe, ızgarasız
`.ayah-chip`, kayıtsız liste), `focusin`, dispose, pencere genişliği değişince
her tuşta yeniden ölçüm, düğme genişlikleri çok farklıyken merkez (sağ ya da sol
kenar değil); (5) GERÇEK `setupModals`, `openModal`/`closeModal`,
`populateSurahList`, `toggleAyahGrid`, `setActiveAyahChip`,
`syncAyahGridHighlight`, `modal-odak.js`, `liste-gezintisi.js`, `index.html` ve
`data/*.json` ile jsdom'da: tek Tab durağı ve Tab turu, Bakara'da 27 adımlık
elle hesaplanmış tuş dizisi (34 px'ten 38 px'e geçen satırlar, eşit uzaklık,
merkez/sol kenar ayrımı dahil), liste gezintisiyle çakışmama, pencere genişliği
değişimi, Enter/tıklama, değiştiricili ve işlenmeyen tuşlar, seçili ayet (ses
oynarken dahil), modalı kapatıp açma, Fâtiha tek satır ve 6 + 1; (6) 8 tohum x
70 işlemlik rastgele dizi (tuş, odaklama, genişlik, seçili ayet, ızgara
açma/kapama, modalı kapatıp açma) x bağımsız model; jsdom'da yakalanmamış hata
yok. `test/liste_gezintisi_test.mjs`'te (91 kontrol, sayı değişmedi) ayet
düğmesi beklentileri uyarlandı: ayet düğmeleri artık tek durak ve kendi
gezintileri var, bu test yalnızca iki gezintinin birbirine karışmadığını
denetliyor (Tab sırası Kapat, liste durağı, ızgara durağı; ızgara tuşları liste
durağını taşımıyor; rastgele dizinin modeli);
`test/modal_liste_aria_test.mjs`'te yalnızca işlev kaynağına enjekte edilen
yardımcı eklendi (gerçek `syncGridStop`). Kablolanmamış tabanda (yeni modül ve
testler eklenmiş, `app.js` ve `sw.js` eski) yeni testte 104 kontrolün 39'u,
liste gezinti testinde 91'in 3'ü kırılıyor; kodun her parçası tek tek bozularak
156 mutasyon denendi: 149'i yakalandı (hepsini yeni testin kendisi), 7'i denk
(davranışı değiştirmiyor: `targetChip`'teki `centers.length === 0` denetimi,
çünkü sonraki konum denetimi boş diziyi zaten reddediyor; `vertical` döngüsünün
0'dan başlaması, çünkü aday kendisiyle karşılaşıyor ve `<` katı; aday için
işaretli fark (mutlak değer yok), çünkü merkezler soldan sağa kesin arttığı
sürece seçim aynı kalıyor (6 düğmeye kadar satırlarda kapsamlı tarama: fark 0);
`measureGrid`'deki `top === null` denetimi, çünkü ilk düğmenin `offsetTop`'u
null olmuyor; `syncGridStop`'taki boş ızgara erken dönüşü; `onKeydown`'daki
`locate` sonrası null denetimi, çünkü düğme her zaman satırlarda; zaten odaktaki
düğmeye ikinci `focus()`). Mutasyonlar: `PAGE_ROWS` değerleri; `targetChip`'in
girdi korumaları, kırpması, dikey seçimin her parçası (başlangıç adayı, mutlak
değer, `<`/`<=`, x kaynağı, sütun korunumu), her tuşun dalı (yanlış yön ya da
adım, yerinde kalma, işlenmeme), Sağ/Sol'un satır sonu geçişleri (sınır, dönüş,
ters sütun, taşma); `measureGrid`'in satır koşulu, satır üstü ve merkez hesabı
(sol/sağ kenar, yalnızca genişlik/2, ters işaret); `locate` ve `setStop`'un her
dalı; `syncGridStop`'un öncelik sırası (odak, `aria-current`, ilk düğme,
`.active`); `chipOf`'un sınıf ve ızgara denetimleri; `setupGridNav`'ın her
değiştirici ve `defaultPrevented` denetimi, `preventDefault`, odak taşıma,
önbellekli ölçüm, `focusin`, iki dinleyicisi ve dinleyicileri kaldıran işlev;
`app.js`'te import, üç `syncGridStop` çağrısı (yok, yanlış yerde, koşullu),
`setupGridNav` kaydı (yok, yanlış liste); `sw.js` önbellek satırı. Mutasyon
denemesinde üç gerçek açık bulundu ve kapatıldı: ölçümün yatay merkez yerine sağ
kenarı kullanması (gerçek ızgarada yalnızca 34 ve 38 px'lik düğmeler var ve
orada ikisi hiçbir düzende farklı düğme seçmiyor: Bakara ve ayet sayısı 111-206
arası altı başka sure büyüklüğü için 200-700 px arası her ızgara genişliğinde
fark 0; elle kurulmuş, düğme genişlikleri çok farklı bir yerleşim eklendi);
ızgara içindeki ayet düğmesi olmayan bir öğeye odaklanınca `focusin`'in
ızgaranın durağını silmesi (test `tabindex`'i odaklamadan SONRA ölçüyordu);
`vertical`'deki "hedef satır aynıysa erken dönüş"ün kaldırılması (gerçek
düzenlerde merkezler kesin arttığı için fark etmiyor; merkezlerin eşit olduğu
yerleşimsiz ortamda ise uçtaki satırda odak ilk düğmeye kayıyordu ve bu mutantı
yalnızca liste gezinti testi yakalıyordu: izgara testine eşit merkezli bir saf
`targetChip` kontrolü eklendi). Mutasyonsuz hâl 29 test dosyasının hepsiyle
geçiyor.

Sınır: jsdom'da düzen ve gerçek Tab yok: `offsetTop`/`offsetLeft`/`offsetWidth`
`css/style.css`'ten türetilen bir akış modeliyle taklit ediliyor (model
Chromium'da ölçülen satır uzunluklarıyla doğrulanıyor, ama başka bir tarayıcının
ya da yazı tipinin yerleşimini göstermez); Tab, gerçek `modal-odak.js` sarması
ve DOM sırasındaki sonraki durakla benzetiliyor; kaydırma, görünürlük ve odak
halkası yalnızca başsız Chromium'da ölçüldü. Gerçek ekran okuyucuyla (NVDA,
JAWS, VoiceOver, TalkBack) DENENMEDİ: düğmelerin okunması, sanal imlecin
`tabindex="-1"` düğmelere gitmesi ve okuyucunun ok tuşlarını tüketip tüketmediği
cihazda sınanmadı (kontrol listesi, madde 27). Firefox ve Safari'de denenmedi.
Yukarı/Aşağı'da yatay konum belleği yok: her adımda en yakın merkez seçiliyor,
bu yüzden Aşağı'dan sonra Yukarı her zaman başlanan düğmeye dönmüyor (Bakara 400
px modelinde 283 düğmenin 6'sında: 2:96 Aşağı 2:104, Yukarı 2:95; kısa son
satırda 2:279-283'ün hepsi Aşağı 2:286, Yukarı 2:278). Izgara o sırada hâlâ
rolsüz ve adsız bir `<div>` idi, açılan grubun adı ekran okuyucuda duyulmuyordu:
sonradan yapıldı (bir sonraki paragraf).

**Ayet düğmeleri ızgarası: adlı grup.** Sure modalında "ayetlerini listele" ile
açılan ayet düğmeleri ızgarasının (`.ayah-grid`, 114 tane) kendisi rolsüz ve
adsız bir `<div>` idi: odak ızgaraya girince ekran okuyucu yalnızca düğmeyi
okuyor, düğmelerin bir grup oluşturduğunu ve hangi surenin ayetleri olduğunu
söylemiyordu. Başsız Chromium'da (430x900, sayfa 50: Sure 3 etkin; Bakara
ızgarası, 286 düğme; yalnız klavye; erişilebilirlik ağacı CDP ile okundu)
yamadan ÖNCE ölçülen:

- açık ızgara erişilebilirlik ağacında rol `none` ve yok sayılıyor (`ignored`):
  ağaçta ızgara diye bir düğüm yok. 114 ızgaranın 114'ünde `role` ve
  `aria-label` yok (`id` de yok);
- Tab'la gelinen düğmenin (2:1) ata zinciri: `button "Bakara Suresi, 1. ayet"`,
  yok sayılan iki öğe (ızgara ve sarmalayıcısı), bir `generic`, `dialog "Sure
  Seç"`, belge: düğmeyle diyalog arasında ekran okuyucunun duyurabileceği hiçbir
  grup yok;
- axe-core (gerçek Chromium, Sure modalı, Bakara ızgarası açık) 0 ihlal, 21
  geçen kural, tamamlanamayan yok: otomatik denetim bu eksiği yakalamıyor, ağaç
  ölçülmek zorunda.

Şimdi (aynı ölçüm; 320x640 ve 1200x800'de de aynı):

- açık ızgara `group "Bakara Suresi ayetleri"` (yok sayılmıyor) ve odaktaki
  düğmenin atası: `button "Bakara Suresi, 1. ayet"`, `group "Bakara Suresi
  ayetleri"`, yok sayılan sarmalayıcı, `generic`, `dialog "Sure Seç"`; kapalı
  ızgaralar (Fâtiha) ağaçta yok (`ignored`);
- 114 ızgaranın 114'ü `role="group"` ve 114 farklı `aria-label` taşıyor (`Fâtiha
  Suresi ayetleri`, `Bakara Suresi ayetleri`, `Âl-i İmrân Suresi ayetleri`,
  ...); açma düğmesinin adı (`Bakara ayetlerini listele`) ve `aria-expanded`
  değeri aynı;
- axe-core aynı (0 ihlal, 21 geçen kural, tamamlanamayan yok). Önceki yamanın
  klavye ölçümü (Tab durakları, tuş dizileri, odak, görünürlük; 430x900) bu
  ağaçta yeniden koşuldu ve çıktısı bayt bayt aynı: grup ağaca bir düğüm ekledi,
  davranışa dokunmadı. Sayfada hata yok.

Düzeltme (`js/app.js`: yorumlarla 5 satır eklendi, 0 satır çıktı):

- **Adlı grup.** `populateSurahList` her `.ayah-grid`'e `role="group"` ve
  `aria-label="<Sure> Suresi ayetleri"` yazıyor (ör. "Bakara Suresi ayetleri").
  Öznitelikler 114 ızgaranın hepsine baştan yazılıyor, kapalı ve henüz
  kurulmamış olanlara da: açma, kapama ve kurma yolunda ayrıca iş yok. Kapalı
  ızgara `hidden` (CSS: `.ayah-grid[hidden] { display: none; }`) olduğu için
  ağaçta yok: ad yalnızca açık ızgarada duyulur. Sure adı, düğme adlarının
  (`<Sure> Suresi, <N>. ayet`) kullandığı alandan (`nameTurkish`) geliyor:
  grubun ve içindeki düğmelerin söylediği sure aynı;
- **Neden `group`.** Rolsüz `<div>` `generic`tir ve ARIA 1.2'de `generic`e
  `aria-label` verilemez; `group` ad alabilir ve klavye ya da yapı sözü vermez.
  `toolbar` ve `grid` ok tuşu gezintisi ve hücre yapısı vaat ederdi (ızgara
  gerçekte görsel olarak satıra sarılmış düz düğmeler); `region` ve `navigation`
  yer işareti (landmark) olur, 114 tanesi yer işareti listesini doldururdu;
  `list` her düğmeyi `listitem` yapmayı isterdi. `group` ok tuşu sahibi de
  sayılmıyor (`ARROW_KEY_OWNER_SELECTOR`'da yok): sayfa çevirme davranışı
  değişmedi (modal açıkken zaten çevrilmiyor);
- **Düğme adları değişmedi.** Düğmeler hâlâ `<Sure> Suresi, <N>. ayet`: ekran
  okuyucu grubu okumadığı yerlerde (düğme listesi, sanal imleçle düğmeden
  düğmeye, sesle denetim) ya da grup bağlamı kaçırıldığında düğme tek başına
  anlaşılır kalıyor. Bedeli: ızgaraya girerken sure adı iki kez duyulabilir
  ("Bakara Suresi ayetleri, grup, Bakara Suresi, 1. ayet, düğme"); ızgara içinde
  ok tuşuyla gezerken grubun yeniden okunmaması beklenir (ekran okuyucuların
  çoğu grubu yalnızca girişte okur; cihazda denenmedi);
- **Bilerek yapılmayanlar.** `aria-controls` (açma düğmesi -> ızgara) yok: ekran
  okuyucu desteği zayıf ve okuyucuya göre değişiyor, 114 `id` ve bağlantı yüzeyi
  ekler; açma düğmesinin `aria-expanded`'ı durumu zaten bildiriyor.
  `aria-labelledby` yok: Sure satırının adı sayıyı, Arapça adı ve ayet sayısını
  da taşır, grup adı için gürültü olurdu. Izgara kendisi odaklanamıyor
  (`tabindex` yok): tek Tab durağı hâlâ düğme.

`test/modal_liste_aria_test.mjs`'e 13 kontrol eklendi (73 -> 86, ≈ 11 sn; yeni
dosya yok: dosya zaten GERÇEK `populateSurahList` ve `toggleAyahGrid` x GERÇEK
`index.html` x GERÇEK `data/*.json`'u jsdom'da koşturuyor). Kaynak (2):
`populateSurahList` her ızgaraya `role="group"` ve `${info.nameTurkish} Suresi
ayetleri` adını yazıyor (iki ifade bağımsız, sıra önemsiz); ızgara tek yerde
oluşturuluyor ve `role="group"` uygulamada tek yerde yazılıyor. CSS (1):
`.ayah-grid[hidden] { display: none; }` duruyor (kural bozulursa 114 boş adlı
grup duyulurdu). Davranış (9): 114 ızgaranın hepsi kapalı ve kurulmamışken
`role="group"` ve ad taşıyor; Sure listesinde `role` taşıyan öğe tam 114 ve
hepsi ızgara, "... Suresi ayetleri" adı taşıyan öğe tam 114 ve hepsi ızgara
(sarmalayıcı, satır ve düğmeler ayrıca grup olmuyor: iç içe ya da çift duyuru
yok); 114 ad eşsiz; örnekler (Fâtiha, Bakara, Âl-i İmrân); ızgara yapısı eskisi
gibi (gerçek `<div>`, başlangıçta gizli ve boş; öznitelikleri tam olarak
`class`, `data-surah`, `hidden`, `role`, `aria-label`: `tabindex`,
`aria-hidden`, `aria-labelledby`, `aria-live`, `id` yok); açma, kapama, akordeon
ve yeniden açma sonrası (1, 2, 3, 36, 114) grup yerinde; 114 ızgara kurulup
gezildikten sonra da yerinde ve adı içindeki 6236 düğmeyle aynı sureyi söylüyor;
kurulup açıldıktan sonra da yalnızca beklenen öznitelikler; axe-core'un
hesapladığı rol `group` ve ad `aria-label` (kurulu ve kurulmamış ızgarada).
Rastgele dizide (6 tohum x 45 işlem) her adımda 114 ızgaranın grup rolü ve adı
sınanıyor; axe-core taraması (Sure, Cüz, Ezber modalları) 114 grubun hepsini
kapsıyor ve `aria-roles`, `aria-allowed-attr`, `aria-valid-attr-value`
kurallarından geçiriyor (1). Düzeltmesiz tabanda (yeni test, `app.js` eski) 86
kontrolün 14'i kırılıyor. Kodun her parçası tek tek bozularak 90 mutasyon
denendi: 87'i yakalandı (hepsini bu test dosyası), 3'ü denk (davranışı
değiştirmiyor: rol ve adın `appendChild`'dan sonra yazılması, iki özniteliğin
sırasının ters olması, `hidden`'ın grup özniteliklerinden önce yazılması: nihai
DOM aynı). Mutasyonlar: rol (yok, 15 yanlış değer: `region`, `list`, `toolbar`,
`grid`, `listbox`, `presentation`, `none`, `navigation`, `radiogroup`,
`tablist`, `menu`, `application`, büyük harfli `Group`, boş, sonunda boşluklu);
ad (yok, 18 bozuk biçim: "Suresi" yok, "ayetleri" yok, sonda nokta, virgül,
küçük harf, çift ve baş boşluk, Arapça ad, sure numarası, açma düğmesinin adı,
ayet sayısı eklenmiş, sabit ad, "ayet düğmeleri", modal başlığı, olmayan alan,
yanlış/sonraki/ters sırada sure adı; ad olarak yazılan altı yanlış öznitelik:
`aria-labelledby`, `aria-description`, `title`, `aria-roledescription`, `label`,
`data-label`); yanlış öğe (sarmalayıcı, satır, açma düğmesi, karışık); ızgara
kendi grubunu korurken başka öğeye de grup ya da ad yazılması (sarmalayıcı,
satır, Sure düğmesi); koşullu yazma (ilk sure hariç, son sure hariç, yalnız çift
numaralılar, uzun sureler hariç); yalnızca kurulurken ya da açılırken yazma;
`toggleAyahGrid`'in kapatma, kurma ve açma yollarında, `closeAllAyahGrids`'te,
`setActiveAyahChip`'te ve `syncAyahGridHighlight`'ta silme ya da ezme; ızgaraya
eklenen zararlı öznitelikler (`tabindex` iki biçimde, `aria-hidden`,
`aria-labelledby`, `aria-live`, `id`, `aria-describedby`,
`aria-roledescription`); öğe türü (`section`, `ul`, `fieldset`, `nav`, `span`);
ikinci rol yazıcısı ve ikinci ızgara oluşturma yolu; düğme adının bozulması;
CSS'te gizli kuralının silinmesi ve bozulması. İlk turda (83 mutant) 81'i
yakalandı; sırası ters mutant kaynak denetiminin satır sırasına duyarlı olması
yüzünden yakalanıyordu: denetim iki bağımsız ifadeye bölündü (zararsız bir satır
taşıma testi kırmamalı). Sonuçları incelerken iki eksik daha görüldü ve
kapatıldı: ızgara kendi grubunu korurken sarmalayıcıya ya da satıra ayrıca grup
yazılmasını hiçbir kontrol görmüyordu (Sure listesindeki rol ve grup adı sayımı
eklendi) ve `.ayah-grid[hidden]` kuralını hiçbir test korumuyordu (CSS kontrolü
eklendi). Yedi mutant daha eklendi (dört ekstra grup, üç CSS) ve 90 mutantın
hepsi nihai testle baştan koşuldu. Mutasyonsuz hâl 29 test dosyasının hepsiyle
geçiyor.

Sınır: gerçek ekran okuyucuyla (NVDA, JAWS, VoiceOver, TalkBack) DENENMEDİ:
grubun nasıl söylendiği ("grup", "gruplama", "bölge"), ızgaraya girerken duyulup
duyulmadığı ve sure adının iki kez duyulmasının rahatsız edip etmediği cihazda
sınanmadı (kontrol listesi, madde 27). Chromium'un erişilebilirlik ağacı
yalnızca ölçüldü, testin parçası değil: jsdom'da erişilebilirlik ağacı yok,
testte öznitelikler ve axe-core'un rol ve ad hesabı sınanıyor. Firefox ve
Safari'de denenmedi. Düğme adı grup bağlamında gereğinden uzun olabilir; ama
düğme listesi gibi bağlamsız kullanımda düğmeyi ayırt edilemez kılacağı için
kısaltılmadı.

**Ezber > Oku'da klavye ve ekran okuyucu yolu.** Oku'da bir kelimeyi açmanın
tek yolu sayfadaki ayete dokunmaktı; sayfa tek bir `<svg>` olduğundan
klavyeyle ya da ekran okuyucuyla ulaşılabilecek hiçbir şey yoktu (WCAG 2.1.1)
ve açılan kelime hiçbir yerde duyurulmuyordu (4.1.3 bakımından da eksik).
Başsız Chromium'da (430 px, Fâtiha 1:1-2, oturum yalnızca klavyeyle
başlatıldı: Ezber, Enter, Oku sekmesi, aralık, Enter) yamadan ÖNCE ölçülen:

- oturum başlayınca odak açan düğmeye ("Bitir") dönüyordu; tam bir Tab turu
  yalnızca Cüz, Sayfa, Sure, Bitir, Oynat, Arama'ydı: sayfada hiçbir durak
  yoktu;
- gövdede Enter, Boşluk, Aşağı, Yukarı, PageDown ve End'e basınca açılan
  kelime sayısı 0 kalıyordu;
- fareyle bir kelime açınca `#nav-announcer` değişmiyor ve Türkçe karşılık
  baloncuğu hiç çıkmıyordu: Oku başlarken kelime meali verisi
  (`data/word-meal.json`) yalnızca Yaz için yükleniyordu; o sayfa oturumunda
  ayet paneli ya da arama açılmamışsa Oku'da bu dosya için ağ isteği sayısı
  0'dı;
- ses yüklenemeyince (çevrimdışı; ses isteği düşürülerek ölçüldü) bir ayet
  bitince oturum İKİ ayet ilerliyordu (1. ayet -> doğrudan 3. ayet): başarısız
  klip için hem `error` olayı hem `play()`'in reddi `onSettled`'ı çağırıyor,
  ikisi de korumadan geçiyordu. Bu hata klavye yolundan bağımsız (fareyle de,
  yamasız ağaçta da aynı) ama klavye yolu denenirken ortaya çıktı; aynı yamada
  düzeltildi.

Düzeltme (`index.html`, `css/style.css`, `js/app.js`):

- **`#ezber-reveal` "Sıradaki kelimeyi aç".** Alt çubukta Ezber/Bitir'den
  hemen sonra duran gerçek bir `<button>`; yalnızca Oku sürerken var, aksi
  hâlde `hidden` (oturum yokken ve Yaz'da Tab sırasında ve erişilebilirlik
  ağacında yok). Görsel olarak gizli (`.sr-only`); fareyle ve dokunmayla
  kullananlar için ekran değişmiyor. Klavyeyle odaklanınca (`:focus-visible`)
  alt çubuğun üstüne tam genişlikte, zümrüt zeminli beyaz yazılı (>= 4,5:1)
  bir çubuk olarak biniyor; odak halkası kapatılmıyor. `display` hiç verilmedi
  ki `hidden` ezilmesin (bkz. `.info-detail-back[hidden]` dersi). Görünen
  metin erişilebilir adla aynı (`aria-label` yok; WCAG 2.5.3).
- **Tek uygulama.** `ezberRevealNextWord()` kelime açmanın tek yeri: sayfadaki
  ayete dokunma (`onEzberStudyTap`) ve düğme aynı işlevi çağırıyor, ayrı ayrı
  sapamazlar. Oku değilse ya da ayet zaten tamamen açıksa (ayet okunuyor,
  sıradaki ayet yükleniyor) hiçbir şey yapmıyor.
- **Odak.** Oku başlayınca odak düğmeye geçiyor (modal kapanırken odak
  Ezber/Bitir'e eşzamanlı geri veriliyor; düğme bundan SONRA odaklanıyor),
  böylece Enter hemen ilk kelimeyi açıyor. Oturum bitince (son kelime, Bitir
  ya da ok tuşuyla sayfa çevirme) düğme gizleneceği için odak ondaysa Ezber
  düğmesine veriliyor; yoksa Chromium odağı `<body>`'ye düşürürdü. Odak başka
  yerdeyse (Oynat, Arama) dokunulmuyor.
- **Duyurular, hepsi `#nav-announcer` üstünden** (yeni canlı bölge yok; statik
  kabukta hâlâ tam 2 tane): oturum başında "Oku çalışması başladı" / "Yaz
  çalışması başladı"; Oku'da her ayette "Bu ayette N kelime var"; her açılışta
  "N. kelime: <Türkçe karşılık>" (ayetin son kelimesinde ". Ayet tamamlandı"
  ekleniyor); bitişte "Ezber çalışması bitti". Karşılık verisi henüz
  yüklenmediyse satır yalnızca "N. kelime". Duyurular bilerek yalnızca Türkçe
  (canlı bölge tek dilli): açılan Arapça kelimenin kendisi duyuruda yok,
  sayfanın metin katmanında (`lang="ar"`).
- **Veri ve ses.** Türkçe karşılık verisi artık Oku başlarken de yükleniyor
  (1,67 MB, gzip'le ≈ 0,5 MB; aynı dosya ayet panelinde ve aramada da
  kullanılıyor, servis worker ilk kullanımda önbelleğe alıyor); fareyle
  kullananlar da baloncuğu görüyor. Ses başarısızken ilerleme tek seferlik
  (`settled` bayrağı).

Aynı sahne yamadan SONRA (başsız Chromium; 430 px, ayrıca 1200 px):

- oturum başlarken odak `#ezber-reveal`'da ve `:focus-visible` eşleşiyor;
  düğme 430 px'te 406x31, 1200 px'te 1176x31, 52 px'lik alt çubuğun içinde;
  erişilebilirlik ağacında "Sıradaki kelimeyi aç" (button); Tab sırası Bitir
  -> düğme -> Oynat -> Arama (Shift+Tab tersi);
- Enter, Boşluk, Enter, Boşluk: dört kelime sırayla açılıyor, baloncuklar
  "adıyla", "Allah'ın", "Rahman", "Rahim"; her basışta odak düğmede; son
  kelimeden sonra ayet okunup 2. ayete geçiliyor ve odak yine düğmede; 2.
  ayetin sonunda oturum bitiyor, düğme gizleniyor, odak Ezber düğmesine
  dönüyor;
- duyuru zaman çizelgesi (ses isteği düşürülen koşu: ilerleme hemen oluyor, o
  yüzden aynı ~50 ms penceresindekiler tek metinde birleşiyor): "Oku çalışması
  başladı. Sayfa 1, Fâtiha Suresi, 1. ayet. Bu ayette 4 kelime var" -> "1.
  kelime: adıyla" -> "2. kelime: Allah'ın" -> "3. kelime: Rahman" -> "4.
  kelime: Rahim. Ayet tamamlandı. Sayfa 1, Fâtiha Suresi, 2. ayet. Bu ayette 4
  kelime var" -> ... -> "4. kelime: Alemlerin. Ayet tamamlandı. Ezber
  çalışması bitti";
- gerçek (sessiz, 1,5 sn'lik) bir klip servis edilince: klip çalarken düğmeye
  basmak etkisiz ve sessiz (0 yeni duyuru, kapak sayısı aynı); klip bitince 2.
  ayet açılıyor ve duyurular ayrı ayrı geliyor ("4. kelime: Rahim. Ayet
  tamamlandı", sonra "Sayfa 1, Fâtiha Suresi, 2. ayet. Bu ayette 4 kelime
  var");
- ok tuşuyla sayfa çevirince (mevcut davranış: oturum bitiyor) düğme
  gizleniyor, odak Ezber düğmesine gidiyor;
- fareyle başlatılan oturumda odak yine düğmeye geçiyor ama `:focus-visible`
  eşleşmiyor ve düğme 1x1 px: ekranda hiçbir şey çıkmıyor; fareyle kelime açma
  eskisi gibi çalışıyor (artık baloncuk ve duyuruyla);
- Yaz'da düğme gizli ve Tab sırasında yok; duyuru "Yaz çalışması başladı.
  Sayfa 1, Fâtiha Suresi, 1. ayet". Sayfa hatası: 0.

Görünüm: fareyle ulaşılan 7 durumun ekran görüntüleri 430 ve 1200 px'te (14
görüntü) yamasız sürümle piksel piksel aynı; karşılaştırma, kelime meali
verisinin yüklenme durumu eşitlenerek yapıldı (yamalı ağaçta veri isteği
düşürülerek, yamasızda önceden yüklenerek) -- tek bilinçli fark Oku'da artık
Türkçe karşılık baloncuğunun çıkması. Klavyeyle görünen çubuk ve odak halkası
ayrıca ekran görüntüsüyle gözle incelendi.

`test/ezber_klavye_test.mjs`'in Oku kısmı (jsdom, 78 kontrol): (1) `#ezber-reveal`
işaretlemesi, alt çubuktaki sırası ve Tab durakları; (2) CSS: `.sr-only`'nin
kırptığı HER özelliğin odak kuralında geri alındığı (liste `.sr-only`'den
türetiliyor: ileride yeni bir kırpma özelliği eklenirse test kırılır),
`display` olmadığı, halkanın kapatılmadığı, `.bottombar`'ın `position:
relative` olduğu, yazı/zemin kontrastı; (3) `ezber-study.js` ve `announce.js`'ten kaynaktan çıkarılan
GERÇEK işlevler (`ezberRevealNextWord`, `onEzberStudyTap`,
`ezberStudyGoToAyah`, `ezberStudyPlayAyahThenAdvance`, `startEzberStudy`,
`endEzberStudy`, `<announce>` bloğu) x gerçek `index.html`: dokunma ve
düğmenin aynı sonucu vermesi, duyuru metinleri ve birleşmeleri, ayet/oturum
bitince odak (Chromium'un gizlenen öğeden odağı düşürmesi taklit ediliyor),
ses başarısızken tek ilerleme, veri yükleme, tıklamaların HATA fırlatmaması;
(4) kaynak: tek uygulama, `main()`'den çağrı ve 70.539 Türkçe karşılığın
hiçbirinde Arapça harf olmadığı (duyuru tek dilli). Her parça tek tek
bozularak 45 mutasyonun hepsinin yakalandığı doğrulandı.

Sınırlar: jsdom'da düzen, odak halkası ve `:focus-visible` yok (yukarıdaki
ölçümler gerçek Chromium'da); **gerçek bir ekran okuyucu
(NVDA/JAWS/VoiceOver/TalkBack), Firefox ve Safari denenmedi.** Açılan Arapça
kelimenin kendisi duyuruda yok. Kapakların altındaki ayet metni, Oku'nun
klavye yolu eklendiğinde erişilebilirlik ağacında duruyordu (1. sayfada ağaçtaki
306 Arapça karakterin 280'i sayfa metni, 26'sı üst çubuktaki sure adı ve Oynat
düğmesinin etiketi; oturumdan önce de sırasında da aynı): kapaklar yalnızca
GÖRSEL bir örtüydü, ekran okuyucu kullanıcısı gizli kelimeleri sayfa
metninden duyabiliyordu. Bu, aşağıdaki "Ezber sırasında kapakların altındaki
metin erişilebilirlik ağacında değil" paragrafında giderildi; açılan Arapça
kelime de artık kapağı kalkınca sayfa metninde ağaca giriyor. Ayet okunmaya
başlayınca ekran okuyucu konuşması klibin üstüne binebilir. Klip çalarken
düğmeye basmak sessizce etkisiz. Yaz'ın klavye yolu bir sonraki paragrafta.

**Ezber > Yaz'da klavye ve ekran okuyucu yolu.** Yaz'ın girişi ekrandaki
Arapça klavye (`#yaz-keyboard`: 29 harf tuşu ve 💡, her biri ayrı Tab durağı).
Klavyeyle ulaşılabiliyordu ama kullanılamıyordu: geri bildirim yoktu, tuşların
adı ve grubu yoktu, ok tuşları oturumu bitiriyordu. Başsız Chromium'da (430
px, Fâtiha 1:1-2, oturum yalnızca klavyeyle başlatıldı) yamadan ÖNCE ölçülen:

- oturum başlayınca odak açan düğmeye ("Bitir") dönüyordu; Bitir'den ilk tuşa
  (ا) 3 Tab (Oynat, Arama, ا), "ب"ye 4, 💡'ye 32 Tab gerekiyordu;
- doğru harfe basınca harf açılıyordu ama HİÇBİR şey duyurulmuyordu; yanlış
  harfe basınca da hiçbir şey olmuyordu (ne görsel ne duyuru): ekran okuyucu
  kullanıcısı "tuş çalışmadı mı, yanlış harf miydi?" ayırt edemiyordu. 💡 ipucu
  metni canlı bölge olmayan bir `<p>`'de görünüyor ama duyulmuyordu. İki
  ayetin tamamı için (36 harf; her harfi bulmak için tuş taramasında toplam
  544 yanlış basış) oturum boyunca yalnızca iki duyuru vardı: "Sayfa 1, Fâtiha
  Suresi, 2. ayet" ve "Ezber çalışması bitti";
- `#yaz-keyboard` erişilebilirlik ağacında adsız bir "generic" öğeydi;
  tuşların adı yalnızca Arapça harfti ("ب"): Arapça sesi olmayan bir ekran
  okuyucu bunları söyleyemez;
- gerçek Arapça düzenli klavyede bir harfe basmak (`keydown`, `key` "ب",
  `code` KeyF, hedef `<body>`) hiçbir şey yapmıyordu: her harf için o tuşa Tab
  ile gitmek gerekiyordu;
- odak bir tuştayken Sağ ok sayfayı çevirip oturumu BİTİRİYORDU (1 -> 604),
  Sol ok da (1 -> 2): `setupNav`'ın `document`'teki sayfa çevirme dinleyicisi
  ok tuşlarına ayrıca tepki veriyor. Yukarı/Aşağı hiçbir şey yapmıyordu. Ekran
  klavyesinde ok tuşuna basan oturumunu kaybediyordu;
- oturum odak bir tuştayken biterse (son harf) klavye gizleniyor ve odak
  `<body>`'ye düşüyordu.

Düzeltme (`index.html`, `js/app.js`; CSS'e dokunulmadı):

- **Duyurular**, hepsi `#nav-announcer` üstünden (yeni canlı bölge yok; statik
  kabukta hâlâ tam 2 tane): her ayette "Bu ayette N harf var" (Oku'daki "N
  kelime var"ın karşılığı; oturum başında ve her sonraki ayette, konum
  duyurusuyla aynı pencerede tek metin); doğru harfte "Doğru", kelimenin son
  harfinde "Doğru. Kelime tamamlandı", ayetin son harfinde "Doğru. Ayet
  tamamlandı"; yanlış harfte "Bu harf değil"; 💡'de "İpucu: <karşılık>"
  (karşılık yoksa "İpucu: anlam bulunamadı"), kapatınca "İpucu kapatıldı".
  Açılan harfin kendisi söylenmiyor (kullanıcı az önce tuşun adını duydu;
  canlı bölge tek dilli). Hızlı art arda basışlarda yalnızca SON geri bildirim
  söyleniyor (aynı anahtar, ~50 ms birleştirme; Oku'daki gibi).
- **Adlar.** Klavye `role="group"` + `aria-label="Arapça harf klavyesi"`; her
  harf tuşunun adı görünen Arapça harf + Türkçe okunuşu, ör. "ب be" (düğmede
  `lang="ar"`, okunuş `.sr-only` + `lang="tr"` bir `<span>`): görünen harf ada
  dahil (WCAG 2.5.3) ve Arapça sesi olmayan okuyucu da tuşu söyleyebiliyor. 29
  ad: elif, be, te, se, cim, ha, hı, dal, zel, ra, ze, sin, şın, sad, dad, tı,
  zı, ayn, gayn, fe, kaf, kef, lam, mim, nun, he, vav, ye, hemze. 💡'nin adı
  değişmedi.
- **Gerçek klavyeyle yazma** (`onEzberYazPhysicalKey`). Arapça klavye düzeni
  açıkken basılan Arapça harf, ekran tuşuna basmakla AYNI işi yapıyor
  (`handleEzberYazKeyPress`, eşleştirmenin tek yeri): her harf için Tab yerine
  tek basış. Tek tuşta iki harf veren "لا" sırayla işleniyor; tatweel ve
  harekeler harf değil. Yalnızca Yaz sürerken, modal kapalıyken ve giriş
  alanında (input, textarea, select, contenteditable) değilken;
  Ctrl/Alt/Meta'lı basışlar, tuş tekrarı ve IME bileşimi yok sayılıyor.
  İşlenen tuşun varsayılan eylemi iptal ediliyor.
- **Oklar** (`onEzberYazKeyboardKeydown`). Sol/Sağ DOM sırasındaki
  önceki/sonraki tuş (satır sonundan sonraki satıra geçiyor), Yukarı/Aşağı
  alt/üst satırda aynı sütun; uçlarda duruyor (dönmüyor). Olay burada
  tüketiliyor (`preventDefault` + `stopPropagation`): sayfa çevirme
  dinleyicisi hiç görmüyor. Tab davranışı değişmedi: 30 tuşun hepsi hâlâ ayrı
  Tab durağı, oklar ek bir kısayol. Değiştiricili oklar (Shift/Ctrl/Alt/Meta;
  Alt+Sol tarayıcının Geri'si) burada tüketilmiyor; sayfa çevirme dinleyicisi
  de artık onları yok sayıyor (eskiden sayfayı çevirip oturumu bitiriyordu,
  bkz. "Sayfa çevirme okları: yalnızca düz Sol/Sağ").
- **Odak.** Yaz başlayınca odak ilk tuşa (ا: alfabe sırasının ilki, cevabı ele
  vermiyor) geçiyor (modal kapanırken odak Ezber/Bitir'e eşzamanlı geri
  veriliyor; tuş bundan SONRA odaklanıyor). Oturum bitince (son harf) odak
  klavyedeyse (bir tuş ya da 💡) Ezber düğmesine veriliyor; yoksa klavye
  gizlenince Chromium odağı `<body>`'ye düşürürdü. Odak, Oku'nun düğmesi ve
  Yaz klavyesi için gizlemeden ÖNCE tek bir ölçümle (`focusInSession`)
  belirleniyor; odak başka yerdeyse (Oynat, Arama) dokunulmuyor.

Aynı sahne yamadan SONRA (başsız Chromium; 430 px):

- oturum başlarken odak ilk tuşta (ا) ve `:focus-visible` eşleşiyor (altın 2
  px halka; 430 ve 1200 px'te ekran görüntüsüyle gözle incelendi,
  kırpılmıyor). Erişilebilirlik ağacında klavye "Arapça harf klavyesi"
  (group), tuşlar "ا elif", "ب be", "ش şın", "ء hemze" (button), 💡 "İpucu:
  kelimenin Türkçe anlamı". Duyuru: "Yaz çalışması başladı. Sayfa 1, Fâtiha
  Suresi, 1. ayet. Bu ayette 19 harf var". İlk tuştan 💡'ye 29 Tab (30 tuşun
  hepsi hâlâ ayrı durak); ilk tuşta Shift+Tab "Arama"ya gidiyor;
- fareyle başlatılan oturumda odak yine ilk tuşa geçiyor ama `:focus-visible`
  eşleşmiyor (ekranda halka yok); fareyle bir tuşa tıklayınca da eşleşmiyor;
- oklar: ا'dan Sağ, Sağ, Aşağı, Aşağı, Aşağı, Yukarı, Sol, Sol, Sol, Yukarı,
  Yukarı, Sol -> odak sırayla ب, ت, ش, ل, ل (son satırda duruyor), ش, س, ز, ر
  (önceki satırın sonu), ر, ر (ilk satırda duruyor), ذ; her adımda sayfa 1'de
  kalıyor, düğme "Bitir" olarak duruyor, kaydırma 0, duyuru 0. 10. Sağ basış
  ilk satırdan ikinci satırın ilk tuşuna (ز) geçiriyor. Klavyenin DIŞINDA
  (odak gövdede) Sağ ok eskisi gibi sayfayı çevirip oturumu bitiriyor (1 ->
  604; bu yamada dokunulmadı);
- gerçek (CDP) Arapça düzenli tuş olayları: ب -> "Doğru", ت (yanlış) -> "Bu
  harf değil", س -> "Doğru", م -> "Doğru. Kelime tamamlandı"; doğru harflerde
  bir kapak kalkıyor, yanlışta hiçbiri; dört Arapça harfin hepsinde
  `defaultPrevented` true; Latin "b", "1" ve Ctrl+ا yok sayılıyor (duyuru yok,
  varsayılan eylem iptal edilmiyor). 💡'ye Enter: "İpucu: Allah'ın" (ilk kelime
  bitmişti, ikinci kelimenin karşılığı), yine Enter: "İpucu kapatıldı";
- iki ayetin tamamı fiziksel tuşlarla (36 harf; ses isteği düşürüldü): 36
  duyuru, "Doğru" 28, "Doğru. Kelime tamamlandı" 6; ayet sonları "Doğru. Ayet
  tamamlandı. Sayfa 1, Fâtiha Suresi, 2. ayet. Bu ayette 17 harf var" (ses
  hemen hata verdiği için aynı ~50 ms penceresinde tek metin) ve "Doğru. Ayet
  tamamlandı. Ezber çalışması bitti"; 1. ayetten sonra odak ilk tuşta kalıyor;
  oturum bitince klavye gizleniyor ve odak Ezber düğmesinde (`:focus-visible`
  eşleşiyor). Sayfa hatası: 0;
- Yaz sürerken Arama modalına Arapça yazmak: "بسم" giriş alanına gidiyor,
  kapak açılmıyor, Yaz duyurusu yok, tuşların varsayılan eylemi iptal
  edilmiyor; Esc ile kapanınca odak Arama düğmesine dönüyor ve fiziksel yazma
  yeniden çalışıyor ("Doğru").

Görünüm: fareyle ulaşılan 10 durumun (Yaz: açılış, Ezber penceresi, başladı,
üç harf açık, ipucu, yanlış tuş, bitti; Oku: başladı, iki kelime açık, bitti)
ekran görüntüleri 430 ve 1200 px'te (20 görüntü) yamasız sürümle bayt bayt
aynı; yani her tuşa eklenen `.sr-only` okunuş düzeni kaydırmıyor ve fareyle
başlatmada ilk tuşa verilen odak halka çizmiyor. İpucu metninin kararlı olması
için kelime meali verisi iki ağaçta da önceden yüklendi.

`test/ezber_klavye_test.mjs`'in Yaz kısmı (aynı dosya; 83 yeni kontrol, toplam
161, ≈ 8 sn): (1) klavye işaretlemesi: grup adı, 3 satır x 10 tuş, 29 harf
tuşunun her birinde harf + Türkçe okunuş (okunuşlar testte ayrı bir tabloda:
işaretlemedeki bir yazım hatası testi kırar), 💡'nin adı, 30 Tab durağı,
klavyenin alt çubuktan SONRA gelmesi; (3) `ezber-study.js` ve `announce.js`'ten çıkarılan GERÇEK
işlevler x gerçek `index.html`: her sonucun tam duyuru metni (7 harflik bir
ayetin her harfi ayrı ayrı), hızlı art arda basışların birleşmesi, 8 yazım
varyantı, 💡 (açma/kapama/karşılık yok/hedef yok/Oku/oturum yok), fiziksel tuş
(29 harfin hepsi ve varyantlar kabul; 20 tür tuş yok sayılıyor: Latin harf,
rakam, Enter, Tab, ok, tatweel, harake, Ctrl/Alt/Meta'lı, tekrar, IME; 8
bağlamda yok sayılıyor: Oku, oturum yok, modal açık, önceden iptal edilmiş
olay, input/textarea/select/contenteditable), oklar (4 yön, uçlar, satır
geçişi, kısa satırda sütun kıskacı, 16 değiştiricili ok ve 10 ok olmayan tuş
tüketilmiyor, ok olayı `document`'e ULAŞMIYOR), odak (başlangıç, bitiş, Yaz
<-> Oku geçişleri, uçtan uca son harf); (4) kaynak: odağın gizlemeden önce
ölçülmesi, ilk tuşa odağın klavye görünür olduktan sonra verilmesi,
dinleyicilerin bağlanması, eşleştirmenin tek yeri. Her parça tek tek bozularak
141 mutasyonun (47'si Oku ve ortak kod, 94'ü Yaz) hepsinin yakalandığı
doğrulandı; ilk koşuda tek zayıf nokta çıktı (oturum yokken
`handleEzberYazKeyPress` fırlatırsa test yalnızca çöküyordu, açık bir FAIL
yazmıyordu) ve `try/catch` ile bir kontrole bağlandı.

Sınırlar: jsdom'da düzen, odak halkası ve `:focus-visible` yok (yukarıdaki
ölçümler gerçek Chromium'da); **gerçek bir ekran okuyucu
(NVDA/JAWS/VoiceOver/TalkBack), Firefox ve Safari denenmedi.** Duyuru
metinleri ve 29 Türkçe harf okunuşu bir cihazda dinlenmedi; yazımlar ("şın",
"hı", "tı", "zı"...) ve "Doğru" / "Bu harf değil" ifadesi gözden geçirilmeli.
Gerçek klavyeyle yazma yalnızca Arapça klavye düzeniyle çalışıyor (`e.key`
harfin kendisi olunca); Latin harften Arapça'ya sesli bir eşleme (b -> ب gibi)
yok: birçok harf için belirsiz, ayrı bir tasarım kararı. NVDA/JAWS'ın göz atma
kipinde harf ve ok tuşlarını okuyucunun kendisinin tüketmesi beklenir (bilinen
davranış, burada denenmedi); orada Tab + Enter yolu geçerli olmalı. Açılan
harfin kendisi duyurulmuyor; kapakların altındaki metin, Yaz'ın klavye yolu
eklendiğinde erişilebilirlik ağacında duruyordu (Oku'daki gibi); bu, sonraki
paragrafta giderildi. Ayet okunurken (son harften sonraki klip) tuşlar sessiz ve
etkisiz. 💡 ipucu açıkken kelime ya da ayet değişirse metin eski kelimenin
karşılığında kalıyor (yamadan önce de böyleydi, değiştirilmedi); kelime meali
verisi henüz yüklenmediyse 💡 "anlam bulunamadı" diyor.

**Ezber sırasında kapakların altındaki metin erişilebilirlik ağacında
değil.** Oku ve Yaz'ın kapakları yalnızca GÖRSEL bir örtüydü: kelimeyi örten
dikdörtgen, görünmez metin katmanının (yukarıdaki paragraf) ÜSTÜNE SVG'de
çiziliyor, katmanın kendisi ise erişilebilirlik ağacında tam metin olarak
duruyordu. Ekran okuyucu kullanıcısı açılmamış kelimeleri sayfa metninden
okuyabiliyordu; yani Oku'da "bir kelime aç" ile Yaz'da "Doğru" / "Bu harf
değil" geri bildiriminin (yukarıdaki iki bölüm) anlamı kalmıyordu: ezberlenmek
istenen metin zaten ağaçtaydı. Başsız Chromium'da (CDP
`Accessibility.getFullAXTree`; ağaçtaki görünür her Arapça metin düğümü
DOM'daki satırına ve kelimesine bağlandı; 1. sayfa, 430 ve 1200 px) yamadan
ÖNCE ölçülen: Oku 1:1-3 ve Yaz 1:1-2 oturumlarının 11 durumunun (oturum yok,
başladı, kelime/harf açılırken, ayet geçişi, Bitir) HEPSİNDE sayfanın 280
Arapça karakterinin (boşluksuz) 280'i ağaçtaydı; kapak sayısı Oku'da 12'ye,
Yaz'da 36'ya çıkarken bile.

Düzeltme (`js/render.js`, `js/app.js`; CSS ve `index.html`'e dokunulmadı):

- **Kelime kelime metin katmanı** (`addTextSelectionLayer`). Ayet satırı artık
  tek bir metin düğümü değil, kelime başına bir
  `<span class="text-layer-word" data-word-id="N">` (N, mushaf verisindeki
  kelime kimliği; ayet sonu işareti ayrı bir kelime). Kelimeler arası boşluk
  soldaki kelimenin span'ının sonunda: gizlenen kelime boşluğunu da götürüyor,
  ağaçta boşluktan ibaret düğüm kalmıyor (ilk denemede, boşluk ayrı bir
  düğümken, 1. sayfada 29 tane vardı). Besmele satırı ve kelime listesi satır
  metniyle uyuşmayan satırlar eskisi gibi düz metin. `render.js` hiçbir şeyi
  gizlemiyor; span'lar `class` ve `data-word-id` dışında bir şey (stil,
  `lang`, rol) taşımıyor.
- **Gizleme, kapakla aynı işlevde ve aynı veriden** (`drawEzberCovers` ->
  `syncEzberTextLayer`). Kapakları çizen işlev, kapağı olan her kelimenin
  span'ına `aria-hidden="true"` koyuyor, kapağı kalkanınkini kaldırıyor; ikisi
  aynı `coverDefs` listesinden türediği için birbirinden ayrışamaz. Oku'da
  gizli olanlar: geçerli ayetin henüz açılmamış kelimeleri ve sırası
  gelmemiş ayetlerin tüm kelimeleri (ayet sonu işaretleri dahil); geçerli
  ayetin işareti ve aralık dışındaki ayetler açık. Yaz'da bir kelime son harfi
  açılana kadar gizli (yarım bir kelime ağaçta anlamsız olurdu); ayet sonu
  işaretlerinin Yaz'da kapağı yok, ağaçta kalıyorlar. Oturum bitince
  (`endEzberStudy` -> `drawEzberCovers(svg, [])`) kapaklarla birlikte tüm
  işaretler kalkıyor. `display`, `visibility`, `inert` ya da `pointer-events`
  kullanılmadı: görünüm, fare, seçim ve kopyalama aynı kalmalıydı.
- **Duyuru metinleri değişmedi.** Açılan Arapça kelimenin kendisi
  `#nav-announcer`'da yine yok (canlı bölge tek dilli); ama kapağı kalkınca
  sayfa metninde (`lang="ar"`) ağaca giriyor, ekran okuyucu kullanıcısı onu
  sayfadan okuyabiliyor.

Aynı ölçüm yamadan SONRA (1. sayfanın 280 karakterinden ağaçtakiler; 430 ve
1200 px'te aynı):

- Oku 1:1-3: başlarken 185 (12 kelime gizli: 95 karakter ağaçtan çıktı; 1.
  ayetin işareti ağaçta), 1 kelime açılınca 191, 2 kelime açılınca 198, 1.
  ayet bitip 2. ayete geçilince 222, Bitir'den sonra 280;
- Yaz 1:1-2: başlarken 211 (8 kelime gizli), 1. kelimenin 3 harfinden 2'si
  yazılınca hâlâ 211, kelime tamamlanınca 217, sonraki kelimenin 1. harfi
  yazılınca 217, Bitir'den sonra 280 (oturum yokken de 280);
- hiçbir durumda boşluktan ibaret erişilebilirlik düğümü yok; sayfa hatası 0.

Görünüm ve davranış (aynı protokoller yamasız ve yamalı ağaçta, gerçek
Chromium):

- fareyle ulaşılan 10 durumun (Yaz: açılış, Ezber penceresi, başladı, üç harf
  açık, ipucu, yanlış tuş, bitti; Oku: başladı, iki kelime açık, bitti) ekran
  görüntüleri 430 ve 1200 px'te (20 görüntü) bayt bayt aynı; Oku ve Yaz'ın
  önceki yamalarda belgelenen klavye / duyuru ölçüm akışlarının (Tab, Enter,
  Boşluk, oklar, Arapça düzenli tuş olayları, duyuru zaman çizelgesi, odak)
  çıktıları da bayt bayt aynı;
- seçim ve kopyalama (1. ve 3. sayfa, 430 ve 1200 px): tüm metin seçilince
  seçilen metin birebir aynı (315 ve 1247 karakter) ve seçimin birleşik
  sınırı aynı; ilk üç satırın her kelimesine çift tıklama (1. sayfada 17, 3.
  sayfada 27 kelime), üç tıklamayla satır seçimi, `selection.modify` ile kelime
  kelime genişletme ve Ctrl+C'nin panoya yazdığı metin yamasız sürümle aynı. İki
  ölçülebilir fark var: `Range.getClientRects()` artık daha çok dikdörtgen
  döndürüyor (1. sayfada 30 -> 52, 3. sayfada 64 -> 176) ve tüm metin
  seçiliyken seçim vurgusunda kelime sınırlarında 1 piksel genişliğinde,
  kanal başına en fazla 6/255'lik çok silik dikişler çıkıyor (dört ekran
  görüntüsünde 662 - 3743 piksel, %0,13 - %0,94). Tam sayfa görüntüde (430
  px, 3. sayfa) gözle seçilemiyor; 5 kat büyütülmüş bir kırpmada çok silik
  dikey çizgiler olarak görünüyor. Yine de "değişmedi" demiyorum;
- tam tarama (604 sayfa): 8.932 metin katmanı satırının hepsi gerçek metni
  taşıyor, 83.668 kelime span'ı (77.432 kelime + 6.236 ayet sonu işareti)
  beklenen kimlik ve metinle doğrulandı, sorun 0. Testin raporladığı render
  süresi 65,6 -> 71,1 sn, testin duvar saati 66,3 -> 71,9 sn (≈ %8: kelime
  başına bir DOM düğümü daha);
- sayfa kurma süresi (gerçek Chromium, 430 px). Metin katmanı kurulumu tek
  başına, gerçek `render.js` / CSS / `mushaf.json` satırlarıyla, düz metin ve
  kelime kelime yolları dönüşümlü bloklarla ölçüldü (4 sayfa, 13-15 ayet
  satırı, 138-167 kelime; 3 koşu): sayfa başına kurulum 0,10-0,16 -> 0,30-0,40
  ms, yerleşim dahil 2,4-3,4 -> 3,3-4,8 ms (fark +0,5 ile +1,7 ms; sayfada
  112-167 ek DOM düğümü, ≈ %10). Uçtan uca (24 uzak sayfaya atlayınca sayfanın
  DOM'a girme süresi; yamasız ve yamalı ağaç dönüşümlü, 4'er koşu): medyan 59,3
  -> 62,1 ms, ortalama 63,3 -> 64,9 ms; koşular arası dalgalanma (koşu medyanı
  56-69 ms) bu farktan büyük, yani fark ölçülebilir ama küçük (≈ %2-5, sayfa
  başına ≈ 3 ms) ve algılanır bir yavaşlama değil.

`test/ezber_metin_katmani_test.mjs` (yeni; jsdom, 37 kontrol, ≈ 5 sn):
`ezber-study.js`'ten kaynaktan çıkarılan GERÇEK `drawEzberCovers`,
`syncEzberTextLayer`, `ezberRenderCoverState` ve `ezberWordIsUpcoming` x
gerçek `render.js` ile gerçek `data/mushaf.json` sayfalarından çizilen
SVG'ler (1. sayfa Fâtiha; Bakara'nın 3. ve 4. sayfası: satırlar ayet
sınırlarını aşıyor). Oku ve Yaz oturumlarının HER adımında üç şey birbirinden
bağımsız hesaplanıp karşılaştırılıyor: `aria-hidden` taşıyan kelimeler,
"neyin kapalı olması gerekir" kestirimi ve çizilen kapak dikdörtgenlerinin
(merkezlerinin) üstünde durduğu kelimeler; ağaçta kalan satır metni yalnızca
kapaksız kelimeler; SVG'de başka hiçbir değişiklik yok. Ayrıca: Yaz'da her
kelime TAM son harf birimi açıldığı adımda geri geliyor (ondan önce değil,
sonra değil); oturum bitince ya da yarıda bırakılınca SVG oturumdan önceki
hâliyle BAYT BAYT aynı; oturum iki sayfaya yayılınca (Oku ve Yaz, 3. -> 4.
sayfa, 15-17. ayetler) sayfadan çıkarken eski sayfada kapak da işaret de
kalmıyor; kapak katmanı olmayan SVG'de ve kimliksiz span'larda işlev
çökmüyor; kaynak korumaları (`render.js` `aria-hidden` yazmıyor, `ezber-study.js`
yalnızca `.text-layer-word`'e yazıyor ve gizlemeyi `inert` / `display` ile
yapmıyor, ayet satırı kelimelerle, besmele kelimesiz çağrılıyor).
`test/erisilebilirlik_test.mjs`'e 18 kontrol eklendi (194 -> 212: gerçek
`addTextSelectionLayer(..., words)`: span sayısı ve sırası, kimlikler, boşluk
kuralı, `lang` / `dir` / stil / rol yok, uyuşmayan kelime listesinde düz
metne düşüş, `render.js`'in hiçbir şeyi gizlememesi),
`test/full_corpus_test.mjs`'e 2 kontrol (15 -> 17: yukarıdaki tarama) ve
`test/ezber_klavye_test.mjs`'e 1 kontrol (161 -> 162: oturum bitince
`drawEzberCovers(geçerli sayfanın SVG'si, [])` tam bir kez). Her parça tek
tek bozularak 30 mutasyonun (14'ü `render.js`, 16'sı `app.js`: kimlik
verilmemesi, boşluğun düşmesi ya da span dışına çıkması, işaretin ters ya da
yanlış kelimeye verilmesi, işaretlerin hiç kaldırılmaması,
`aria-hidden="false"`, `inert`, Yaz'da yarım kelimenin gizlenmemesi, sırası
gelmemiş ayetlerin açık kalması, aralık sonunun aşılması, oturum sonunda
temizlik yapılmaması...) hepsinin yakalandığı doğrulandı; `render.js`
mutasyonlarından tam taramayla da denenen 8'inde tam tarama testi de,
bağımsız olarak, kırıldı. İlk koşuda tek zayıf nokta çıktı (oturum sonundaki
temizliği silen mutasyon hiçbir testi kırmıyordu) ve `ezber_klavye_test`'e bir
kontrol eklendi.

Sınırlar: jsdom'da erişilebilirlik ağacı yok; testler `aria-hidden`
İŞARETİNİ sınıyor, ağaçtan çıkıp çıkmadığı yalnızca yukarıdaki Chromium
ölçümünde görüldü. **Gerçek bir ekran okuyucu (NVDA/JAWS/VoiceOver/TalkBack),
Firefox ve Safari denenmedi**; NVDA/JAWS'ın göz atma kipi arabelleğinin bir
oturum sırasında `aria-hidden` değişimlerini nasıl yansıttığı (arabellek
yenileniyor mu, imleç kayıyor mu) bilinmiyor. Yaz'da bir kelime son harfi
açılana kadar sayfa metninde yok; Oku'da sırası gelmemiş ayetlerin işaretleri
de gizli, geçerli ayetin işareti ve Yaz'daki tüm işaretler okunabilir.
Oturum sürerken ekran okuyucu kullanıcısı kapalı kelimeleri sayfadan tekrar
okuyamaz (Bitir'den sonra okuyabilir). Kapakların altındaki metin görenler
için hâlâ seçilip kopyalanabiliyor (eskiden de öyleydi, değiştirilmedi).
Yukarıdaki silik seçim dikişleri sürüyor. Sayfa kurma süresi bir telefonda
ölçülmedi (yukarıdaki ölçümler 2 çekirdekli bir sandbox'ta başsız
Chromium'da). Ölçüm sırasında, bu değişiklikle ilgisiz bir tasarım özelliği
görüldü (Oku'nun klavye yolundan beri böyle): Oku'da `#ezber-reveal`
klavyeyle odaktayken alt çubuğun TAMAMINI örtüyor, o durumda fareyle
"Bitir"e tıklamak o düğmeye düşüyor.

**Renk kontrastı ve odak göstergesi.** Başsız Chromium'da (430 ve 1200 px)
axe-core'un `color-contrast` kuralı ve arka planı katman katman birleştiren
(yarı saydam dolguları üst üste bindiren) elle bir denetim 17 durumda
çalıştırıldı: açılış, yedi modalın hepsi (sure, cüz, sayfa, Ezber, arama, konu,
Sure Bilgisi -- sonuncusu Fâtiha ve Bakara için), ayet paneli (kelime meali,
tefsir; tefsirin renkli parçaları için ayrıca sentetik bir blok), ayet
gezgininin klavye ipucu, çalarken, 2. ve 3. sayfa.
Yamadan ÖNCE axe 430 px'te 5, 1200 px'te 10 ihlal buldu; elle denetim 1.844 /
1.830 metin öğesinin 23 / 22'sini WCAG 1.4.3'ün 4,5:1 eşiğinin altında buldu;
alt rüku rakamları (SVG yolları: ne axe ne elle denetim bunları görür, dolgu
rengi ayrıca ölçüldü) `--paper` üzerinde 2,95:1'di. Şimdi iki genişlikte de üç
denetimde 0 ihlal (axe'in "belirsiz" bıraktıkları -- çoğu görünmez metin
katmanı satırları, yani şeffaf yazı, kontrast uygulanmaz -- elle denetimle
ayrıca ölçüldü). Düzeltmeler (WCAG göreli parlaklığıyla; önce -> sonra):

- **Altın bağlantı metni** (Sure Bilgisi'nde `.info-section-content a` ve
  `.info-intro a`; konu açıklamalarındaki `<topic>` bağlantıları): `--gold`
  #a9812e, `--shell-bg` üzerinde 3,26:1 -> yeni `--gold-deep` #816223: 5,16:1.
- **"Ontoloji" rozeti:** beyaz yazı / `--gold` dolgu 3,58:1 -> `--gold-deep`
  dolgu 5,67:1.
- **Çalarken Oynat düğmesi** (`.playing`; etiket rengi `--shell-bg`): `--gold`
  dolgu 3,26:1 -> `--gold-deep` 5,16:1.
- **Alt rüku rakamları** (`.ayah-num-alt`): `--gold` / `--paper` 2,95:1 ->
  `--gold-deep` 4,67:1.
- **Tefsirin satır içi renkleri** (`tafsir-saadi.json`'da yaklaşık 7 bin yeşil,
  18,8 bin kahve, 6,5 bin mavi parça; 1.738 `.translation` bloğunun
  1.292'sinde renkli parça var): yazı iki zeminde okunuyor, panel gövdesi ve
  üstündeki `.translation` bloğu; ikisinde de ölçüldü (panel / blok): yeşil
  #3f7a52 4,29 / 3,90:1 -> #386d49 5,12 / 4,65:1; kahve #8a5a2f 4,93 / 4,48:1
  -> #86582e 5,12 / 4,66:1; mavi #2f5f8a zaten yeterli (5,65 / 5,14:1),
  değişmedi.
- **Ezber alanlarının odağı:** aşağıda.

Kararlar:

- **`--gold-deep` yeni bir token; `--gold`'un yerine geçmiyor.** Aynı tonun
  koyusu (ton farkı <= 6°, testte denetleniyor). `--gold` ve `--gold-soft`
  kenarlık, odak halkası, ayet vurgusu gibi metin olmayan yerlerde kalıyor;
  test onların bir metin rengi ya da yazı taşıyan dolgu olmasını yasaklıyor,
  yani yarın eklenecek bir "altın yazı" kendiliğinden yakalanır.
- **Bu yama GÖRÜNÜR bir değişiklik.** Bağlantılar, rozet, çalan düğme ve alt
  rüku rakamları eskisinden koyu bir bronz altın; tefsirde yeşil ve kahve
  hafifçe koyulaştı (en çok 13/255 kanal farkı). Tek commit; beğenilmezse
  `git revert` yeter.
- **Ödünleşme: alt rüku rakamı.** Rakam artık okunuyor ama sayfanın
  mürekkebinden ayrışması azaldı: `--ink`'e karşı oran 4,50:1 -> 2,84:1,
  parlaklık oranı yaklaşık 16 kat -> 9 kat. "Bronz" ile "siyaha yakın" ayrımı
  hâlâ var (ekran görüntüsünde gözle incelendi) ama eskisi kadar keskin değil;
  yalnızca `.ayah-num-alt` satırı `--gold`'a döndürülürse okunabilirlik
  2,95:1'e geri düşer.

**Ezber alanlarında odak halkası.** `.ezber-field select:focus` ve
`input[type="number"]:focus` kuralları `outline: none` taşıyordu; odağı
yalnızca kenarlık rengi gösteriyordu (`--gold-soft`, beyaz alanda 2,40:1).
Başsız Chromium'da gerçek Tab tuşuyla, 9 alanın her biri için (Dinle 5, Oku 2,
Yaz 2; 430 ve 1200 px) ölçüldü: önce hesaplanan `outline` yok; odaklı kenarlık
odaksıza göre 1,89:1, modal zeminine göre 2,18:1 (WCAG 1.4.11: en az 3:1). Şimdi
`outline: none` kalktı, genel `select/input:focus-visible` kuralı (2px düz
`--gold`, 2px aralıklı) geçerli: halka / modal zemini 3,26:1; `:focus-visible`
9/9 alanda eşleşiyor, sayfa hatası 0. Odaksız alanların görünümü 18 görüntü
çiftinde piksel piksel aynı; yalnızca odaklı hâl değişti.

`test/erisilebilirlik_test.mjs`'e 42 kontrol eklendi (145 -> 187). Oranlar elle
yazılmış sayılarla değil CSS'in kendisinden hesaplanıyor (token'lar,
`color-mix`, aynı seçicide son bildirimin kazanması): `--gold-deep`'in
zeminlerde ve dolgularda >= 4,5:1 olması ve `--gold` ile aynı tonda kalması;
altı kullanım yerinin (üç bağlantı, rozet, çalan düğme, alt rüku rakamı)
`--gold-deep`'e bağlı olması; tefsir yeşil/kahve/mavisinin panel ve
`.translation` zeminlerinde >= 4,5:1 olması; `--gold` / `--gold-soft` / düz
hex'in hiçbir `color:` değerinde ve izin listesi dışında hiçbir `background`'da
kullanılmaması; `outline: none`'ın yalnızca yerine başka gösterge konmuş üç
yerde (`.modal-sheet:focus`, `.word-meal-panel:focus`, `.arama-input`)
bulunması; Ezber kuralının outline'ı kapatmaması; genel halkanın 2px `--gold`
olması ve modal zemininde >= 3:1. Her parça tek tek bozularak (23 mutasyon:
`--gold-deep`'in silinmesi / `--gold`'a eşitlenmesi / açılması / başka tona
kayması, altı kullanım yerinin her birinin eski altına dönmesi, tefsir yeşil,
kahve ve mavisinin eski ya da açık değere dönmesi, `.translation` zemininin
koyulaşması, yeni bir kuralda `--gold-soft` / düz hex / altın dolgu, Ezber'de
`outline: none`'ın geri gelmesi, başka bir yerde yeni `outline: none`,
izin listesindeki bir yerin `outline: none`'ı kaybetmesi, genel halkanın
incelmesi / kalkması, çalan etiketin koyu altına dönmesi) testin kırıldığı
doğrulandı; değişikliksiz hâl diğer beş test dosyasıyla birlikte geçiyor.
Görünüm: 17 durumun ekran görüntüleri (430 ve 1200 px; ses sessiz WAV,
animasyonlar kapalı) yamasız ağaçla piksel piksel karşılaştırıldı: her
genişlikte 12 durum birebir aynı, 5'inde fark var (konu modalı, çalan düğme,
Sure Bilgisi, tefsir, alt rüku rakamları) ve fark piksellerinin tamamı rengi
değişen öğelerin kutularının (±3 px) içinde. Tek istisna 1200 px'te konu
modalının arkasındaki tefsir renkleri: perdenin bulanıklığı (`backdrop-filter:
blur`) 4 pikseli kutunun hemen dışına yaydı (kanal farkı 1/255).

**Sınırlar:** gerçek bir ekran okuyucu ya da gerçek cihaz çalıştırılmadı;
kontrast ekran okuyucuyu ilgilendirmez ama güneş altında telefon ekranı,
Windows Yüksek Karşıtlık (zorlanmış renkler) ve iOS "Kontrastı Artır" gibi
sistem modlarındaki görünüm sınanmadı (aşağıda 14. madde). Tarama 17 durumla
sınırlı: renkler CSS kuralı başına tanımlı olduğundan her sure aynı sonucu
vermeli, ama 114 Sure Bilgisi metni ve tefsirin tamamı ayrı ayrı taranmadı.
Genel odak halkasının rengi `--gold`: modal zemininde 3,26:1 (ölçüldü), `--paper`
zeminine düşen bir halka için 2,95:1 olurdu; bu yama genel halkayı
değiştirmedi. Konu açıklamalarındaki `<topic>` bağlantıları (az önce
koyulaşanlar) bu yamada klavyeyle odaklanamıyordu; ayrı bir iş olarak bir
sonraki paragrafta ele alındı.

**Konu açıklamalarındaki bağlantılar (klavye).** Konu modalının açıklama
metninde `<topic data-id="N">…</topic>` biçiminde iç bağlantılar var (271
konuda 461 adet; tıklanınca o konuya gidiyor). Tarayıcı `<topic>`'i
tanımıyor: bu öğeler odaklanamıyor ve erişilebilirlik ağacında rolsüz. Başsız
Chromium'da gerçek Tab/Enter/Space ile ve CDP erişilebilirlik ağacıyla (430 ve
1200 px; "Allah" konusu, açıklamasında "Kur'an" ve "İslam") yamadan ÖNCE
ölçüldü: `tabIndex` -1, ağaçta rol "none" (ad yok), Tab durağı 0 -- klavye ve
ekran okuyucu kullanıcısı için düz metin; bağlantı yalnızca fareyle ya da
dokunmayla çalışıyordu. İkinci bulgu çiplerde (gerçek `<button>`): "Gayb (54)"
çipine Enter basınca başlık değişiyor ama gövde baştan basıldığı için basılan
çip DOM'dan kalkıyor ve odak `<body>`'ye düşüyordu; yeni konunun adını
duyuracak bir odak değişimi yoktu, sonraki Tab görünümün ortasındaki bir çipe
("Gayb (Görünmeyen Âlem)"), Shift+Tab Kapat'a gidiyordu.

Şimdi (aynı sahne, aynı ölçüm, 430 ve 1200 px'te aynı sonuç): iki bağlantı
`tabIndex` 0, ağaçta rol "link", ad "Kur'an" ve "İslam"; Tab sırası Geri,
Kapat, Kur'an, İslam, çipler (2 yeni durak, DOM sırasıyla). Odaklıyken halka
düz 2px `rgb(169, 129, 46)` (`--gold`), 2px aralıklı, `:focus-visible`
eşleşiyor; ekran görüntüsünden örneklenen halka pikseli (232 piksel, tam
`#A9812E`) ile zemin (`rgb(247, 244, 236)`) arasındaki oran 3,26:1 (WCAG
1.4.11: en az 3:1). Bağlantıda Enter: "Allah" -> "Kur'an", Geri görünür, odak
modal kapsayıcısında (başlığın okunması beklenen davranış; gerçek ekran
okuyucuyla sınanmadı). Space: hiçbir şey olmuyor, odak bağlantıda kalıyor. Çipe Enter: başlık "Gayb", odak kapsayıcıda
(artık `<body>` değil), sonraki Tab Geri düğmesine gidiyor. Fareyle tıklama
eskisi gibi.

Tarama (gerçek Chromium, 430 px, yalnızca Tab ve Enter): açıklamasında en az
bir `data-id`'li bağlantı olan 271 konunun her birinde DOM'daki bağlantılar
veriyle (id, sıra, metin) aynı, Tab durakları veri sırasındaki bağlantılar ve
461 bağlantının her birine Tab'la gelip Enter'a basınca başlık hedef konunun
adı, Geri görünür, odak kapsayıcıda; Geri aynı konuya döndürüyor (2.635 Tab
basışı, sayfa hatası 0). Görünüm: odaksız açıklama kırpması ve tüm modalin
ekran görüntüsü 430 ve 1200 px'te yamasız ağaçla piksel piksel aynı (4 çift, 0
farklı piksel); yalnızca odaklı hâl ve davranış yeni.

Kararlar:

- **`role="link"` + `tabindex="0"`, çizim anında eklenir** (`js/topics.js`,
  `markTopicLinks`; `markArabicSpans` ile aynı yöntem, veri dosyasına
  dokunulmuyor). `<a href>` değil: gezinmenin URL'si yok, iç bir yığın
  (`state.topicsModal.stack`) var; uydurma bir `href` olmayan bir adres vaat
  ederdi.
- **Yalnızca Enter açar** (ARIA APG "Link" deseni; yerel `<a>` da böyle):
  Space etkinleştirmez. Shift/Ctrl/Alt/Meta+Enter yakalanmıyor (tarayıcı ve
  ekran okuyucu kısayollarına dokunulmaz). İşleyici `topic[data-id]` ile
  sınırlı: düğmelerde (çip, "Mushaf'ta Ayete Git") Enter'ı yutmuyor, yoksa
  yerel Enter->click ile çift tetiklenirdi; `data-id`'siz `<topic>`'e de
  dokunmuyor. İşleyici tıklamayı yeniden kullanıyor: fare, dokunma ve klavye
  aynı tek yoldan (yığına ekle + odağı al) geçiyor.
- **Her gezinme adımından sonra odak modalın kapsayıcısına alınır**
  (`pushTopicsModalTopic`; modal açılırken yapılanın aynısı). Bu çipleri de
  kapsıyor, yani yama onların davranışını da değiştiriyor (eskiden `<body>`).
- **Halka genel halkayla aynı** (2px `--gold`, yalnızca `:focus-visible`;
  fareyle tıklamada halka çıkmıyor).
- **Görünür bir değişiklik değil** (odaksız hâl piksel piksel aynı). Tek
  commit; beğenilmezse `git revert` yeter.

`test/topic_links_test.mjs` (yeni, jsdom + axe-core, 53 kontrol): modals.js ve topics-modal.js'ten
GERÇEK `openModal` bloğu ile GERÇEK `<topics-modal>` bloğu çıkarılıp gerçek
`index.html`, `topics.js`, `modal-odak.js` ve `data/topics-tr.json` ile
çalıştırılıyor. "Allah" konusunda rol/`tabindex`, Tab sırası, odaklanabilirlik,
Enter ile gezinme, Geri; Enter'ın YAPMAMASI gerekenler (Space, Tab, ok tuşu,
Shift/Ctrl/Alt/Meta+Enter, basılı tutulan Enter, çip ve "Mushaf'ta Ayete Git"
düğmesi, `data-id`'siz `<topic>`); çip ve fareyle gezinmede odağın
kapsayıcıya alınması; 271 konunun 461 bağlantısının TAMAMI için tarama; axe-core
ARIA/`aria-command-name` kuralları (bu öğelere gerçekten uygulandığı da
denetleniyor, boş geçmiyor). `test/topics_test.mjs`'e 13 kontrol eklendi
(33 -> 46): `markTopicLinks` birim testleri (boş, tek, çoklu, çıplak `<topic>`,
iki kez uygulama, `markArabicSpans` ile sıra bağımsızlığı) ve veri taraması
(her `<topic>` etiketi iki bilinen biçimden biri: 461 `data-id`'li + 48 çıplak;
işaretlenen sayı 461; çıplaklara ve metnin geri kalanına dokunulmuyor).
`test/erisilebilirlik_test.mjs`'e 2 kontrol (187 -> 189): odak halkası kuralı
genel halkayla aynı ve `.modal-sheet` zemini `--shell-bg` (yani yukarıdaki
3,26:1 hesabı bu zemin için geçerli). Her parça tek tek bozularak 26 mutasyon
denendi, hepsi en az bir testi kırıyor: `markTopicLinks`'in hiçbir şey
yapmaması / `role`'ü ya da `tabindex`'i düşürmesi / yanlış rol / `-1` /
çıplak `<topic>`'i de işaretlemesi / yalnızca ilkini işaretlemesi; render
yolunda çağrılmaması, `import`'un ya da `<topics-modal>` işaretinin
kalkması; işleyicinin `keyup`'a bağlanması, Space'in ya da dört değiştirici
tuştan her birinin etkinleştirmesi (4 ayrı mutasyon), `preventDefault`'un
düşmesi, seçicinin `[data-id]` ya da `topic`'e genişlemesi; odağın
alınmaması ya da gövdeye alınması; halka kuralının silinmesi / `--gold-soft` /
`outline: none` / 1px; modal zemininin değişmesi. İşlevsel olarak aynı olan
mutasyonlar (odağın render'dan önce/sonra alınması, işleyicinin gövde yerine
kapsayıcıya bağlanması) denenmedi. Mutasyonsuz hâl (yamanın kendisi) 12 test
dosyasının hepsiyle geçiyor (11 mevcut + yeni `topic_links_test`).

**Sınırlar:** gerçek bir ekran okuyucu çalıştırılmadı (aşağıda 15. madde).
Chromium'un erişilebilirlik ağacı "link" rolünü ve adı doğruladı, ama ekran
okuyucunun bunu "bağlantı" diye okuması ve `role="link"` taşıyan özel bir
öğeye Enter/çift dokunuşu iletmesi (özellikle iOS VoiceOver, Android
TalkBack) gerçek cihazla doğrulanmalı; jsdom'da düzen, gerçek Tab ve yerel
Enter->click yok (testlerin başlığında yazıyor). Veride 48 `<topic>` etiketi
`data-id` taşımıyor (hedefsiz): tıklanınca hiçbir şey olmuyor, bu yüzden
odaklanabilir yapılmadı; ama CSS onları bu yamada hâlâ bağlantı gibi
gösteriyordu (altı çizili altın) -- görünüm ve davranış uyuşmuyordu; ayrı bir
yama olarak aşağıda ele alındı ("Hedefsiz `<topic>` etiketleri"). Ölçüm
sırasında yamayla ilgisiz
bir bulgu daha çıktı ve bu yamada DEĞİŞTİRİLMEDİ: konu modalının Geri düğmesi
kökte de görünüyor (`hidden` özniteliği `.info-detail-back { display: flex }`
ile ezilmiş; hesaplanan `display: flex`, 32x32, ilk Tab durağı) ve bir adım geri
alıp köke dönünce odak `<body>`'ye düşüyor (yamasız ve yamalı ağaçta aynı).
Ayrı bir yama olarak sonraki paragrafta ele alındı.

**`hidden` özniteliği ve konu modalının Geri düğmesi.** Yukarıdaki bulgunun
kaynağı tek bir hata sınıfı çıktı: tarayıcının kendi `[hidden] { display: none }`
kuralı özgüllük olarak en zayıfı; bir sınıf kuralı `display: flex` verince
`hidden` sessizce eziliyor, öğe ekranda, Tab sırasında ve erişilebilirlik
ağacında kalıyor. Başsız Chromium'da (430 ve 1200 px; 26 arayüz durumu: açılış,
ayet paneli, 7 modal ve alt sekmeleri/görünümleri, Sure Bilgisi ayrıntısı,
Ezber Yaz klavyesi; her durumda `hidden` özniteliği taşıyıp hesaplanan
`display`'i `none` olan olmayan öğeler tarandı) yamadan ÖNCE iki yerde böyleydi:

- **Konu modalının Geri düğmesi.** Kökte (konuya ayet panelinden girilmiş, hiç
  adım atılmamış) `hidden` var ama hesaplanan `display: flex`, 32x32 görünür;
  erişilebilirlik ağacında "Geri dön, düğme"; ilk Tab durağı; basınca hiçbir şey
  olmuyor (kökte geri alınacak adım yok). Kod yorumu "yalnızca birden fazla adım
  gidilmişse görünür" diyordu, davranış tersiydi.
- **Ezber modalı, sure seçici açıkken.** Dinle/Oku/Yaz sekme çubuğu (`#ezber-tabs`,
  `.tab-bar { display: flex }`) `hidden` olduğu halde 41 px görünüyor, ağaçta
  "tablist", 3 fazladan Tab durağı; bir sekmeye dokununca seçicinin üstüne
  sıkışmış bir sekme paneli biniyordu (Oku paneli 51 px, seçici 450 px'e küçülüyor).

Odak tarafı: Geri'ye basınca (fare ya da Tab+Enter) köke dönüldüğünde odak
`<body>`'ye düşüyordu (Chromium, odaktaki öğenin `hidden` özniteliği kurulunca
odağı bırakıyor); ara adıma dönüşte (3. -> 2. görünüm) odak Geri'de kalıyor ama
başlık sessizce değişiyordu.

Şimdi (yamadan önce -> sonra, 430 px; 1200 px'te davranış aynı, yalnızca mutlak
konum ve yükseklikler farklı: başlık yine 28 px sola kayıyor, sekme çubuğu yine
41 px, seçici 516 -> 557 px):

- Konu modalı kök: Geri `display` flex -> none, 32x32 -> 0x0; ağaçta "Geri dön,
  düğme" -> yok sayılıyor; ilk üç Tab durağı Geri, Kapat, bağlantı -> Kapat,
  bağlantı, bağlantı; başlığın sol kenarı 47 -> 19 px.
- Geri'den sonra odak: köke dönüş (fare) `<body>` -> diyalog; köke dönüş
  (Tab+Enter) `<body>` -> diyalog; ara adım Geri -> diyalog (sonraki Tab Geri'ye).
- Ezber sure seçici açıkken: sekme çubuğu `display` flex, 41 px -> none, 0 px;
  ağaçta tablist -> yok sayılıyor; Tab durakları 3 azalıyor; seçici 501 -> 542 px.
- Tarama: 26 durum x 2 genişlik, "hidden ama görünür" öğe 2 -> 0.

Karar ve ödünleşmeler:

- **Genel kural: `[hidden] { display: none !important; }`** (`css/style.css`'in
  başında). Her sınıf için ayrı `[hidden]` kuralı yazmak (mevcut desen:
  `.modal-sheet[hidden]`, `.arama-clear[hidden]`, ...) yeni bir sınıf eklenince
  aynı hatayı tekrar doğuruyor; bu ikisi tam böyle çıktı. Bedeli: `hidden`
  taşıyan bir öğe artık bir sınıf kuralıyla gösterilemez (gösterilecekse `hidden`
  kalkar). `js/` altında satır içi `style.display` kullanan kod yok (arandı), yani
  `!important` onu ezmiyor. `hidden` SINIFI (yükleme perdesi) ayrı bir şey,
  dokunulmadı; sınıfa özel mevcut `[hidden]` kuralları da duruyor (zararsız,
  silmek gürültü olurdu).
- **Başlık satırına `min-height: 32px`** (`.topics-modal-header-start`). Geri
  (32 px) kökte gerçekten gizlenince satır 48 -> 40 px'e kısalıp içeriği 8 px
  yukarı kaydırıyordu (ölçüldü); satır yüksekliği sabit tutuluyor.
- **Geri'den sonra odak modalın kapsayıcısına** (`popTopicsModalTopic`;
  `pushTopicsModalTopic`'in aynısı). Kökte Geri gizleneceği için odak kaybolmasın,
  ara adımda da yeni başlık okunsun diye. Ödünleşme: ara adımda art arda Geri'ye
  basmak klavyede her seferinde Tab + Enter gerektiriyor (eskiden odak Geri'de
  kalıyor, tek tuş yetiyordu). Başlık değişiminin duyulması bu maliyete değer
  görüldü; gerçek ekran okuyucuyla sınanmadı.

Görünür değişiklik yalnızca iki yerde. 26 durumun ekran görüntüleri (430 ve
1200 px) yamasız ağaçla karşılaştırıldı: Konu modalı kökte yalnızca 66x12 px'lik
başlık köşesi değişiyor (Geri oku gidiyor, başlık sola kayıyor; içerik yerinde) ve
Ezber sure seçicide sekme çubuğu gidiyor, liste 41 px yukarı çıkıyor. Diğer 24
durum piksel piksel aynı (430 px'te yalnızca arama modalının boş durumunda 43
piksellik, en çok 8/255'lik bir gölge farkı çıktı; yamasız ağacın iki ayrı
koşusunda da çıktığı için yamayla ilgisiz).

Testler: `test/topic_links_test.mjs` 53 -> 68 kontrol (Geri bölümü: kök, ara adım,
odak başka yerdeyken, kökte `popTopicsModalTopic`'in odağı çalmaması;
`popTopicsModalTopic`'in kaynakta sırası; Geri düğmesinin başlangıçta `hidden`
olması); `test/erisilebilirlik_test.mjs` 189 -> 192 (genel `[hidden]` kuralı tam
olarak `display: none !important`; başka hiçbir kural `display: ... !important`
vermiyor, izinli yalnızca `.hidden` sınıfı; başlık satırının `min-height`'ı Geri
düğmesinin yüksekliğine eşit). jsdom CSS kaskadını hesaplamıyor: kural kaynak
metninden sınanıyor, gerçek kaskad ölçümü yukarıdaki Chromium taraması. 11
mutasyon denendi (genel kuralın silinmesi / `!important`siz yazılması /
`.info-detail-back` ya da `.tab-bar`'ın `!important` alması; `min-height`'ın
kalkması ya da 40 px olması; Geri'de odağın alınmaması / kökte de alınması /
gövdeye alınması / Geri'de bırakılması; Geri düğmesinin başlangıçta `hidden`
olmaması): hepsi yakalandı (11/11), her biri en az bir testi kırıyor. Mutasyonsuz hâl 12 test
dosyasının hepsiyle geçiyor. **Sınırlar:** gerçek ekran okuyucu çalıştırılmadı
(aşağıda 15. ve 16. madde); `hidden` taraması 26 durumla sınırlı (genel kural
dışarıda kalan bir ezilmeyi de kapatır, ama onlar ölçülmedi).

**Hedefsiz `<topic>` etiketleri (düz metin).** Verideki 48 `<topic>` etiketi
(47 konuda; 45'i aynı açıklamada gerçek bağlantılarla birlikte, 2 konuda
("Ramazan", "Cûdi Dağı") yalnız onlar) `data-id` taşımıyor: bir konu adı ya da
çekimli hâli ("vücut azaları", "İsrailoğulları", "Hicrî takvimde", "Kadir
gecesinin"), hedefleri yok. CSS ise `.topic-description topic` ile hepsine
bağlantı stili veriyordu. Başsız Chromium'da (430 ve 1200 px; "Kalp", "Altın
Buzağı", "Ramazan", "Cûdi Dağı" ve açılıştaki "Allah" konuları: 6 gerçek
bağlantı, 5 hedefsiz etiket) yamadan ÖNCE ölçüldü: hedefsiz etiket gerçek
bağlantıyla birebir aynı hesaplanan stildeydi (`rgb(129, 98, 35)` altın, altı
çizili, `cursor: pointer`, üstüne gelince alt çizgi parlıyor) ama `tabIndex`
-1, ağaçta rolsüz ve tıklayınca hiçbir şey olmuyor: fareyle gezene "tıklanır"
vaadi veren, tıklanınca sessiz kalan bir görünüm.

Şimdi: bağlantı stili yalnızca `topic[data-id]`'ye veriliyor (`css/style.css`:
ana kural, `:hover` ve `:focus-visible`); hedefsizler çevresindeki metnin
stilini alıyor (`rgb(38, 32, 25)`, altı çizgisiz, `cursor: auto`, üstüne gelince
değişiklik yok). 6 gerçek bağlantının hesaplanan stili önce/sonra birebir aynı;
5 hedefsiz etiketin her biri değişti; 430 ve 1200 px'te aynı sonuç. Ekran
görüntüsü karşılaştırması (5 görünüm x 2 genişlik): yalnızca gerçek bağlantı
içeren "Allah" açıklaması piksel piksel aynı (0 piksel); diğer dördünde farklı
piksellerin sınır kutusu hedefsiz etiketin kendisi kadar (430 px: "vücut
azaları" 88x14 px, "İsrailoğulları" 84x18 px); gerçek bağlantılar aynı kalıyor.

Karar: **düz metin**, adına göre bir konuya çözmek değil. 48 etiketin 19'u
normalleştirilmiş adıyla (Türkçe küçük harf, boşluk sadeleştirme) tam olarak bir
konu adına denk geliyor, 7'si birden çok konuya ("hava olayları" -> 284 ve 1216,
"Mescid-i Haram" -> 52 ve 1723), 22'si hiçbirine ("Kıyamet gününe", "Hicrî
takvimin": çekimli hâller; "gök cisimleri"); yani çözme yarım kalırdı ve çoklu
eşleşmede keyfi bir seçim gerektirirdi. Veri dosyasına dokunulmuyor.

`test/erisilebilirlik_test.mjs`'e 2 kontrol eklendi (192 -> 194):
`.topic-description topic` ile başlayan her seçici `[data-id]` kapsamlı;
bağlantı stili (`topic[data-id]`'de altı çizili, `cursor: pointer`, `:hover`)
yerinde. Aynı dosyadaki renk kontrastı döngüsünün seçicisi `topic[data-id]`'ye
taşındı. Her parça tek tek bozularak 6 mutasyon denendi (ana kural ve hover
kuralı kapsamsız, alt çizgi, imleç, renk, ayrı bir `topic:not([data-id])`
kuralı), hepsi yakalandı; mutasyonsuz hâl 12 test dosyasının hepsiyle geçiyor.
Görünür değişiklik yalnızca hedefsiz etiketlerde; tek commit, beğenilmezse
`git revert` yeter. Gerçek ekran okuyucu çalıştırılmadı: bu etiketler zaten
odaklanamıyordu ve ağaçta rolsüzdü, değişen yalnızca görünüm.

**Sa'dî tefsirinin dil işaretleri.** `data/tafsir-saadi.json` (QUL exportu)
her parçaya otomatik dil tespiti uygulanmış geliyor ve belge dili `tr`
olduğundan iki yönde yanlış (WCAG 3.1.2). (1) Metin içi Arapça alıntılar
("إياك : Sana", ayet metinleri) çoğunlukla işaretsiz: 99 girdide 157 metin
düğümü; gerçek Chromium'da tarayıcının kendi `:lang(ar)` eşleşmesiyle yalnızca
27'si Arapça, 130'u değil (127'si `tr`, 3'ü `da`/`eu`/`fa`), yani Türkçe sesle
okunmaya çalışılır. (2) Kısa Türkçe parçalar yanlışlıkla başka dilde etiketli:
59.121 Latin harfli düğümün 652'si `tr` değil ("(takva sahiplerine)"
`hi-Latn`, "(evlerinden)" `de`, "(peygamber)" `sn`; 454 girdide 653 etiketli
öğe, 59 farklı değer, en sık `az` 151 ve `ku` 131). Bunların hepsi Türkçe:
tefsirin çevirisi Türkçe, yani `tr` ve `ar` dışındaki her etiket bir tespit
hatası. Sesi `lang`e göre seçen ve otomatik dil değiştirme açık olan bir ekran
okuyucu bu parçaları başka bir dilin sesiyle okuyabilir (cihazda denenmedi).
Arama sonuçlarındaki tefsir özeti düz metinden kurulduğu için (etiketler
atılınca `lang` de gidiyor) denenen 3 sorguda (Mâide 5:3, Nisâ 4:82, Zuhruf
43:57) Arapça parçayı `:lang(ar)` olmadan gösteriyordu.

Düzeltme çizim anında, veri dosyası değişmeden: `js/tafsir.js`'te
`markTafsirLanguages(html)`; `resolveTafsirText` (ayet panelinin tefsir
bölümü) ve arama özeti (`js/arama.js`, `tafsirRowHTML`) bunun içinden geçiyor.
`tr`/`ar` dışındaki her `lang` değeri `tr` oluyor; `lang="ar"` altında
olmayan her Arapça yazı bloğu (aralarında yalnızca boşluk olan Arapça
sözcükler, ayet ayraçları ﴾ ﴿ dahil; 136 blok) kendi `<span lang="ar">`'ı
içine alınıyor -- sınıfsız ve `dir`siz, yani çift yönlü sıralama ve stil
olduğu gibi kalıyor; zaten `lang="ar"` olan öğenin içi yeniden sarılmıyor,
dolayısıyla iki kez uygulamak sonucu değiştirmiyor. İşlev tam bir HTML
ayrıştırıcı değil: etiketleri ve metni ayırıp açık etiketlerin dilini bir
yığında izliyor; bu yüzden test, verinin yalnızca `p`/`div`/`span`, yalnızca
`class`/`lang`, çift tırnaklı ve dengeli olduğunu da doğruluyor (ileride başka
bir biçim gelirse sessizce yanlış çalışmasın).

Ölçüm (gerçek Chromium; 1.739 girdinin tamamı gerçek `resolveTafsirText`
yoluyla ve tarayıcının kendi `:lang()` eşleşmesiyle; yamadan önce -> sonra):
Arapça yazılı düğümlerden `:lang(ar)` olan 27/157 -> 163/163 (karma düğümler
bölündüğü için 163); Türkçe düğümlerden `:lang(tr)` olan 58.469/59.121 ->
59.127/59.127; `tr`/`ar` dışı `lang`li öğe 653 -> 0; tüm girdileri işlemek
125 ve 364 ms (iki ölçüm; girdi başına 0,07-0,21 ms), çıktı 7.852.830 ->
7.855.826 bayt. Gerçek ayet
paneli yolunda 7 örnek girdi (Fâtiha, Bakara 1/14/29, Âl-i İmrân 196, Enfâl 1,
Şuarâ 123; 430 ve 1200 px; verinin ilgili girdisi sayfa 1'deki "1:1" yerine
konarak): yeni işaretlenen girdilerde Arapça düğümler 0/2, 0/4, 0/9, 1/2 ->
hepsi Arapça; panel genişliği/yüksekliği ve metin uzunluğu birebir aynı. Ekran
görüntüleri: 14'ün 12'si piksel piksel aynı; yalnızca Bakara 29'da (yeni
işaretlenen, harekeli Arapça blokların bulunduğu tek örnek) kenar yumuşatma
farkı var -- 430 px'te tek satırda 208 piksel, 1200 px'te üç satırda 785
piksel, en büyük kanal farkı 51-53/255 -- ama Arapça blokların genişlikleri
(94,469 / 130,469 / 125,953 px ...) ve yükseklikleri önce/sonra birebir aynı,
yani düzen değişmiyor; farkın kaynağı ayrıca doğrulanmadı (muhtemelen
`lang="ar"` ile harf-işaret konumlandırmasının Arapça dil sistemiyle
yapılması). Arama özetinde 3 sorgunun üçünde Arapça parça 0/1 -> 1/1
`:lang(ar)`.

Testler: yeni `test/tafsir_dil_test.mjs` (52 kontrol): birim kontrolleri (iç
içe etiketler, void/dengesiz etiket, öznitelik değerine dokunmama, tekrar
uygulama), veri varsayımları, 1.739 girdilik tam tarama (gerçek jsdom
ayrıştırıcısıyla her metin düğümünün etkin dili: Arapça yazılı -> `ar`, Latin
yazılı -> `tr`; metin birebir aynı; eklenen sarmalayıcılar geri alınınca özgün
veri geri geliyor), `resolveTafsirText` (çapa / yönlendirmeli / yok), arama
özetlerinin 8.022 gerçek penceresinde tarama ve ayah-panel.js/arama.js kablolaması;
`test/arama_ui_test.mjs`'e 9 kontrol (140 -> 149; 3 gerçek sorgu). Kodun her
parçası tek tek bozularak 14 mutasyon denendi (yanlış etiketin düzeltilmemesi
ya da `ar`'a çevrilmesi, bağlam atlamasının ve kapanıştaki dil geri
yüklemesinin kalkması, sözcükler arası boşluk köprüsü, ayet ayracı aralığı,
etiket içine bakma, void etiket, yığının hiç tutulmaması, `dir="rtl"`, iki
kablolama, iki veri varsayımı), hepsi yakalandı; mutasyonsuz hâl 13 test
dosyasının hepsiyle geçiyor (önceki 12 + yeni `tafsir_dil_test`). Tek commit,
beğenilmezse `git revert` yeter. Gerçek ekran okuyucu çalıştırılmadı: ölçülen,
tarayıcının `lang` eşleşmesi ve DOM; hangi sesin seçileceği cihaza ve ekran
okuyucunun ayarına bağlı (aşağıdaki kontrol listesi, madde 2).

**Otomatik doğrulama, gerçek cihaz testinin YERİNE DEĞİL.**
`test/erisilebilirlik_test.mjs`, yukarıdaki ikisini + genel ARIA
etiketlerini hem kaynak metin üzerinden hem [axe-core](https://github.com/dequelabs/axe-core)
ile jsdom'a monte edilmiş DOM üzerinde tarıyor (yalnızca yapısal/ARIA
kuralları -- renk kontrastı gibi gerçek düzen/görünürlük gerektiren
kurallar jsdom'da güvenilir olmadığından axe ile çalıştırılmıyor; kontrast
CSS'ten hesaplanan oranlarla denetleniyor, gerçek Chromium'daki axe taraması
yukarıdaki "Renk kontrastı" paragrafında). Bu ortamda
gerçek bir ekran okuyucu (NVDA/JAWS/VoiceOver/TalkBack) ÇALIŞTIRILAMADI --
bir GUI tarayıcı bile kurulamadı (Ubuntu 24.04'te chromium yalnızca snap
paketi olarak dağıtılıyor ve bu sandbox'ta snapd çalışmıyor; Puppeteer'ın
kendi indirdiği Chromium da ağ izin listesi dışındaki bir CDN'den
geliyor). Yani buradaki testler yapısal bir ön-kontrol; gerçek bir cihazda
doğrulama hâlâ gerekiyor (bkz. Yapılacaklar). (Sonradan başka bir ortamda
başsız Chromium ile DOM/erişilebilirlik-ağacı düzeyinde canlı bölge ölçümü
yapıldı -- yukarıdaki `#page-container` paragrafı --, ama gerçek ekran
okuyucu yine yok.)

## PWA ve çevrimdışı önbellekleme

`sw.js` kayıt olduktan sonra üç ayrı önbellek/stratejiyle çalışıyor (bkz.
dosyanın kendi başlık yorumu):

- **Ses** (`dijital-mushaf-audio-v1`) -- her ayet sesi isteğini
  (`audio-cdn.tarteel.ai`, bkz. `js/playback.js`'teki
  `recitationAudioUrl`/`RECITERS`) **önbellek-önce** sunuyor: önbellekte varsa
  ağa hiç gidilmeden oradan, yoksa ağdan çekilip bir kopyası -- yanıt tarayıcıya
  beklemeden verilirken, arka planda -- önbelleğe eklenerek. Bu yoldan yalnızca
  TÜM dosyayı isteyen istekler geçiyor (`Range` yok ya da `bytes=0-`); dosyanın
  bir yerini isteyen `Range` istekleri (`bytes=N-`) servis worker'a hiç
  uğramadan ağa gidiyor (bkz. aşağıda "Ses önbelleği ve `Range`"). **Sabit bir
  boyut sınırı YOK, ama tarayıcı kotası dolarken (ya da dolmak üzereyken) EN
  ESKİ kayıtlar silinir** -- ilk giren ilk çıkar, LRU değil; kullanıcının kararı
  (bkz. aşağıda "Ses önbelleği kotası"). Kota tahliyesi kabuğa ve veriye
  dokunmaz.
- **Uygulama kabuğu** (`dijital-mushaf-shell-v1`: `index.html`, `css/`,
  `js/*.js`, `vendor/*`, `fonts/DigitalKhattV2.woff2`, `audio/euzu*.mp3`)
  -- **ağ-önce**:
  çevrimiçiyken her istek en güncel sürümü ağdan çeker (ve önbelleği
  günceller), yalnızca ağ başarısız olursa (gerçekten çevrimdışı)
  önbellekten döner. Bu, güncellemelerin kullanıcı hiçbir şey yapmadan
  (yenile/banner falan olmadan) bir sonraki ziyarette otomatik
  uygulanmasını sağlıyor -- `skipWaiting()`+`clients.claim()` ile
  birlikte. Scope kökü (`"./"`, yani manifest `start_url`'ü) de
  `install`'da önceden indirilir: dizin URL'si `index.html`den FARKLI bir
  önbellek anahtarı olduğundan, bunsuz "ana ekrandan ilk açılış"
  çevrimdışıyken başarısız olurdu. Ayrıca çevrimdışıyken bir sayfa
  gezintisi için tam eşleşme yoksa (ör. URL'de sorgu dizesi) `index.html`
  kabuğu dönülür.
- **Statik veri** (`dijital-mushaf-data-v1`: `data/*.json`) --
  **önbellek-önce**, hiç tahliye edilmeyen (veri yayımlandıktan sonra
  değişmiyor). "Çekirdek okuma" verisi (mushaf, meal, sure/ayet/cüz vb.
  gezinme tabloları -- tam liste `sw.js`'teki `PRECACHE_URLS`) **ilk
  ziyarette önceden** indirilir (`install` bunları doğrudan
  `DATA_CACHE`'e yazar -- `/data/` istekleri yalnızca orada aranır) ki
  uygulama baştan itibaren çevrimdışı açılıp Arapça metni + Türkçe
  meali göstersin; kelime meali (Türkçe ve İngilizce dosya), Konu
  Fihristi, sure bilgisi, Sa'dî tefsiri, ses-vurgu zamanlaması ve sure
  başlığı SVG'leri gibi daha büyük/ikincil veriler **ilk kullanıldıklarında**
  kendiliğinden önbelleğe giriyor (önceden indirilmiyor) -- **tek istisna
  sure başlıkları**: aşağıya bkz.

**Sure başlıkları ayrıca ısıtılıyor.** `data/surah-headers/1..114.json`
(toplam 9+ MB) kasıtlı olarak `PRECACHE_URLS`'te değil -- ilk kurulumu
ağırlaştırmasın diye. Ama bunun ilk hâli bir eksiklik yaratıyordu:
çevrimiçiyken hiç GÖRÜLMEYEN bir surenin başlığı (o sureye gidilip
`fetchHeaderGlyph` çalışmadan) hiç önbellekte olmuyor, çevrimdışı o
sayfanın başlığı eksik görünüyordu (sayfanın geri kalanı yine render
oluyordu -- `buildPage`'teki `try/catch` zaten tek bir başlık hatasını
yutup diğer surelerle devam ediyor). Çözüm: `activate`'te, `clients.claim()`u
GECİKTİRMEYEN AYRI bir arka plan görevi (`warmUpSurahHeaders`) 114
başlığın hepsini küçük bir eşzamanlılık sınırıyla (4 istek birden) tek
tek ısıtıyor; zaten önbellekte olanlar atlanıyor, biri başarısız olursa
diğerleri durmuyor (sayfa o sureye gerçekten gidildiğinde normal fetch
handler zaten yeniden dener). Sonuç: ilk ziyareti hafif tutmaya devam
ederken, kurulumdan birkaç dakika içinde TÜM sure başlıkları da
çevrimdışı kullanılabilir hâle geliyor.

**Ses önbelleği ve `Range`.** Chromium'da bir `<audio src>` yüklemesinin ilk
isteği `Range` başlıklıdır: `bytes=0-` (dosyanın başından sonuna); Range
destekleyen bir sunucu buna 206 (kısmi içerik) döner. `Cache.put` 206 yanıtı
reddeder (Chromium: "Partial response (status code 206) is unsupported"); ama
`no-cors` çapraz-köken bir istekte (CDN sesi) dönen yanıt opaktır ve durumu
okunamadığından aynı 206 opak hâliyle sorunsuz yazılır. Eski `sw.js` bunların
hiçbirini hesaba katmıyordu; üç sorun, `audio-cdn.tarteel.ai` adına
yönlendirilmiş yerel bir sahte CDN'e karşı başsız Chromium 153'te ölçüldü (neden
sahte: aşağıda "Bilinen sınırlar"):

- **Eûzü klipleri (yerel, `audio/euzu*.mp3`) çevrimdışı çalmıyordu.** Çalarken
  ağ-önce yol sunucunun 206'sını `cache.put`'a veriyordu, reddediliyordu ve her
  çalmada konsola "kabuk güncellenemedi" uyarısı düşüyordu (Partial response
  (status code 206) is unsupported); kurulumda da önceden indirilmedikleri için
  kabuk önbelleğine hiç girmiyorlardı: çevrimdışı eûzü `Format error` ile
  yüklenemiyordu.
- **İlk çalma, indirme süresi kadar gecikiyordu.** `cacheFirstForever` yanıtı
  `await cache.put(...)` bitene, yani gövde TAMAMEN inene kadar sayfaya
  vermiyordu. ≈ 980 KB'lık (61 sn) klip, 400 KB/sn sahte ağ: `loadedmetadata`
  2467 ms, `playing` 2472 ms (gecikme ≈ klip boyu / ağ hızı).
- **Parça parça yanıt veren bir CDN klibi bozuyordu.** Sunucu açık uçlu
  `bytes=0-`'a dosyanın TAMAMINI değil bir parçasını (206, kısa `Content-Range`)
  dönerse tarayıcı kalanı `bytes=40000-` gibi yeni isteklerle ister. Önbellek
  anahtarı yalnızca URL olduğundan eski kod bu isteklere de önbellekteki ilk
  parçayı veriyordu (uyuşmayan `Content-Range`) ve Chromium çalmayı
  `PIPELINE_ERROR_READ: FFmpegDemuxer: data source error` ile bırakıyordu: 40000
  baytlık parçalarla 6,11 sn'lik klip 1,27. saniyede kesildi; aynı klip tekrar
  çalınınca da, çevrimdışı da kesildi.

Düzeltme (`sw.js`):

- Eûzü klipleri `PRECACHE_URLS`'te (iki dosya ≈ 196 KB): kurulumda Range'siz,
  tam (200) indirilip kabuk önbelleğine giriyor. Çevrimdışıyken `<audio>`'nun
  `Range` isteğine önbellekteki tam kopyadan 206 dilimi dönüyor
  (`respondToRange`: `bytes=a-b`, `a-`, `-n`; bitiş dosya sonuna kırpılıyor,
  aralık dosyanın dışındaysa 416 `bytes */<boyut>`, çoklu ya da tanınmayan
  aralık yok sayılıp tam 200 dönüyor -- sunucunun `Range`'i yok sayması geçerli
  bir cevaptır). Tam bir 200 Chromium'da Range'li isteğe de çalıyor (ölçüldü);
  dilimleme, Safari/WebKit'in 206 + `Content-Range` beklediği bilgisine
  dayanıyor (denenmedi). Çevrimiçiyken yol değişmedi (ağ-önce); sunucunun 206'sı
  artık kabuk önbelleğine yazılmaya çalışılmıyor (konsol uyarısı kalktı).
- CDN sesi yalnızca TÜM dosyayı isteyen isteklerde (`Range` yok ya da tam
  `bytes=0-`: `isWholeFileRequest`) önbelleğe giriyor ve oradan dönüyor. Başka
  her `Range` isteği (`bytes=N-`) servis worker'a hiç uğramadan ağa gidiyor:
  önbellekteki kayıt opak, yani dilimlenemez; başka bir aralığa doğru cevap
  değil.
- Yanıt, önbelleğe yazma BİTMEDEN tarayıcıya veriliyor; yazma
  `event.waitUntil`'de arka planda sürüyor (worker erken kapanmasın diye), kopya
  gövde okunmaya başlamadan alınıyor. `Cache.put`'un reddedeceği (opak olmayan)
  206 yanıtlar hiç yazılmaya çalışılmıyor.

Ölçüm (aynı sahte CDN, önce -> sonra): ilk çalma `playing` 2472 ms -> 60 ms
(aynı klip, aynı ağ); yerel eûzü: her çalmada konsol uyarısı -> sıfır servis
worker iletisi, çevrimdışı eûzü `Format error` -> baştan sona (6,11/6,11 sn);
parçalı CDN: ilk çalma 1,27. saniyede kopuyordu -> baştan sona çalıyor, ikinci
çalma da (takip istekleri `bytes=40000-` ve `bytes=80000-` ağa gidiyor).
Çevrimdışı dilimleme (gerçek Chromium, `fetch` ile, 98314 baytlık klip; eski
kodda önbellekte kayıt olmadığından hepsi `Failed to fetch`): `bytes=0-` -> 206
`bytes 0-98313/98314`; `10-19` -> 206, 10 bayt; `-5` -> son 5 bayt; `98313-` ->
1 bayt; `98300-99999` -> 206, sona kırpılmış (14 bayt); `98314-`, `5-2`, `-0` ->
416 `bytes */98314`; `0-1,5-6`, `abc` ve Range'siz -> tam 200. Çalma 700. ms'de
bırakılsa bile kayıt eksiksiz yazılıyor (kopya iptalden bağımsız ilerliyor):
aynı klip sonra CDN'e hiç istek atmadan baştan sona çalıyor (61,13 sn). Range'i
yok sayıp hep 200 dönen bir sunucuda da (hem CDN hem yerel) aynı sonuç alındı:
ses ikinci çalmada ağa gitmiyor, çevrimdışı eûzü çalıyor.

**Bilinen sınırlar** (bu yamada ÇÖZÜLMEDİ):

- **Opak hata yanıtı kalıcı.** CDN geçici bir hata (ör. 503) döner ve yanıt opak
  gelirse, durumu okunamadığı için başarılı sayılıp önbelleğe giriyor; o klip,
  CDN düzeldikten sonra da ağa hiç gidilmeden hata veriyor (ölçüldü: aynı klip
  503'ten sonra çalmıyor, başka klipler sorunsuz; yama öncesinde de böyleydi).
  Olası çözüm: sayfa `<audio>`'nun `error`'unda servis worker'a ileti gönderip o
  kaydı sildirir; bu, `sw_test`'in `cache.delete(` korumasını (şimdilik yalnızca
  kota tahliyesi işlevlerinde izin veriyor, aşağıda "Ses önbelleği kotası")
  genişletmeyi gerektirdiğinden ayrı bir yamaya kaldı.
- **Parçalı CDN, çevrimdışı.** Yalnızca ilk parça önbelleğe girdiğinden o klip
  çevrimdışı 1,27. saniyede takılıyor (`stalled` 3,6 sn'de, `error` ≈ 31 sn'de);
  çevrimiçi çalma sorunsuz.
- **`<audio>`'ya `crossOrigin` verilmemeli** (uygulama vermiyor). CDN CORS
  başlığı göndermezse çalma tümüyle bozuluyor; gönderirse yanıt opak olmuyor,
  206 olduğu için önbelleğe yazılamıyor ve çevrimdışı çalmıyor (ikisi de
  ölçüldü).
- **Gerçek CDN ve yayın adresi sınanamadı.** `audio-cdn.tarteel.ai` ve
  `mustafakilic13.github.io` bu ortamdan erişilemiyor (proxy 403 veriyor); bu
  yüzden gerçek CDN'in `Range`/206/CORS davranışı ve GitHub Pages'in `bytes=0-`
  aralığına 206 döndüğü varsayımı doğrulanmadı (200 dönerse kabuk önbelleği tam
  yanıtı zaten yazıyor; zarar yok). Firefox ve Safari'de denenmedi. Ölçüm
  betikleri depoda değil (tek seferlik). Gerçek tarayıcıda doğrulanacaklar için
  bkz. "PWA: gerçek tarayıcıda ses önbelleği testi".

**Ses önbelleği kotası.** Kullanıcının kararı: kota dolunca (ya da seçilecek bir
sınıra gelince) EN ESKİ kayıt silinsin; önceki "sınırsız, tahliye yok" tercihi
bu yamayla değişti. Gerek gerçekti: Chromium opak yanıtlara gerçek boylarından
çok kota sayıyor (98 KB'lık klip başına ortalama ≈ 6,8 MB; 24 ölçüm, 0,8-14,6
MB) ve eski `sw.js`, kota dolunca önbelleği donduruyordu. Aynı koşulda
karşılaştırma (başsız Chromium 153.0.8010.12, yerel sahte CDN; kota CDP ile
başlangıç kullanımı + 120 MB'a indirildi; 70 farklı klip, istemciden
`fetch(no-cors)` ile art arda, klip başına bir kayıt. CDP kotayı
`estimate().quota`'ya yansıtmadığından bu karşılaştırma yalnızca aşağıdaki
"sonradan" yolunu sınar):

- Eski kod: önbellek bellek-içi (gizli pencere benzeri) profilde 18, kalıcı
  (diskte, gerçek Chrome gibi) profilde 13 kayıtta donup kaldı; kalan 52 / 57
  klibin yazımı `QuotaExceededError` ile reddedildi, en eski kayıtlar hiç
  silinmedi, yeni ayetler hiç girmedi.
- Yeni kod, aynı koşulda: 19 / 19 yazım reddedildi, ama her reddedilişten sonra
  en eski kayıtlar silindi ve önbellek akmayı sürdürdü (sonunda 13 / 13 kayıt;
  en eski kalan klip 50 / 51 numaralı, en yenisi 69 / 70: baştakiler gitti). Ret
  sayısı yüksek, çünkü kotayı yapay olarak ≈ 13-19 klibe indirdik; gerçek kotada
  çok daha seyrek (aşağıda).

**Davranış** (`sw.js`'te "SES ÖNBELLEĞİ KOTASI" bloğu). Tahliye YALNIZCA ses
önbelleğine uygulanır; kabuk ve veri önbellekleri küçük ve sabit olduğundan kota
tahliyesi onlara hiç dokunmaz:

- **Önceden** (`trimAudioCache`): her başarılı ses yazımından sonra
  `navigator.storage.estimate()` okunur; kullanım kotanın %80'ini aşmışsa en
  eskiden başlayarak %70'in altına inene kadar silinir (her silmeden sonra
  tahmin yeniden okunur). Bir tur kayıtların en çok %20'sini (en az 1) siler;
  kullanım silmeye rağmen düşmüyorsa ya da tahmin okunamıyorsa tur durur.
  Eşikler kotanın ORANI: klip başına kota payı rastgele olduğundan klip sayısı
  kestirilemez.
- **Sonradan** (`relieveAudioCache`): yazım yine de `QuotaExceededError` (ya da
  `code` 22) ile reddedilirse -- tahmin yoksa ya da yanlışsa -- kayıtların %10'u
  (yukarı yuvarlanır, en az 1) en eskiden başlayarak silinir. Reddedilen klip o
  seferlik önbelleğe girmez ve yeniden indirilmez; bir sonraki çalışında girer.
  Kabuk ya da veri yazımının kota hatası bunu TETİKLEMEZ: kalıcı bir hatada her
  sayfa açılışında ses önbelleği boşuna erirdi.
- **En eski** = `Cache.keys()` sırasının başı. Ölçüm (Chromium): sıra EKLEME
  sırası; önbellek isabeti sırayı değiştirmiyor, aynı anahtarı yeniden `put`
  etmek kaydı sona taşıyor. Yani ilk giren ilk çıkar (LRU DEĞİL): en son
  dinlenmiş olsa bile en önce yazılan klip ilk gider.
- Temizlikler tek sırada çalışıyor (iki tur aynı anda silmiyor ya da tahmini
  okumuyor) ve `event.waitUntil` bitene kadar sürüyor; bir temizlik başarısız
  olursa yalnızca konsola `[sw] ses önbelleği temizlenemedi` uyarısı düşüyor,
  yanıtlar ve önbelleğe yazma etkilenmiyor.

**Ölçümler** (aynı kurulum: başsız Chromium 153.0.8010.12, yerel sahte CDN,
istemciden `fetch(no-cors)`):

- Gerçek kota, bellek-içi profil, 420 klip art arda: bildirilen kota ≈ 2,16 GB,
  ama ilk `QuotaExceededError` 70 numaralı klipte, kullanım bildirilen kotanın ≈
  %19-21'indeyken geldi (en yüksek gözlenen %20,75). Yani bu profilde gerçek
  sınır `estimate().quota`'dan çok daha aşağıda: %80 eşiğine hiç gelinmiyor,
  koruyan "sonradan" yolu. 43 ret oldu, her tur 8 kayıt (%10) sildi; gözlenen
  kayıt sayısı 57-71, tur sonrası kullanım %17,9-%19,5; sonunda en eski kalan
  klip 349 numaralı (ilk giren ilk çıkar); kabuk ve veri önbellekleri 26 / 125
  kayıtla aynı kaldı, temizlik uyarısı yok.
- Kalıcı profil, bildirilen kota ≈ 10,75 GB: 6000 klibe kadar 25'li eşzamanlı
  yazımla doldurmada kullanım %80'e gelince "önceden" yolu tetiklendi (ilk tur
  5676 numaralı klipte, %80,0) ve kullanım %79,7-%80,3 bandında kaldı: 8 tur,
  hiç kota hatası ya da uyarı yok, kabuk ve veri önbellekleri 26 / 125 sağlam,
  `Cache.keys()` sırası ekleme sırasıyla tutarlı, "yeni silinmiş, eski duruyor"
  ihlali yok.
- Aynı profilde sessiz ortamda tek "önceden" turu (yazım durduruldu): kullanım
  %80,02 -> %76,07 ve orada kaldı (10 sn izlendi); 5778 kayıttan 4621'i kaldı.
  Tur, %20 sınırında durdu ve alt eşiğe (%70) inmedi (aşağıda "Tur sınırı").
- Silme, kaydın yediği kotayı birebir geri veriyor: aynı klibi eklerken kullanım
  ne kadar arttıysa silerken o kadar azaldı (10'ar klip, boş önbellekte ve 3010
  kayıtlık büyük önbellekte; klip başına 0,27-13,9 MB, 0,01 MB hassasiyetle her
  çiftte aynı); `estimate().usage` silmeden hemen sonra (0 ms) düşüyor (en eski
  4 klip: 47,3 MB). Klip başına pay ise rastgele ve büyük önbellekte küçülüyor:
  art arda yazımda ilk 200 klipte ≈ 6,8 MB, 2000. ile 2400. klipler arasında ≈
  1,2 MB (nedeni bilinmiyor). Bu yüzden eşikler klip sayısına değil kota oranına
  bağlı.
- Çalan klibin kaydı silinirse (en eski kayıt tam o sırada çalan klipse): 61
  sn'lik (≈ 980 KB) klip çalarken kaydı 0,4. ve 3. saniyede silindi (CDN açıkken
  ve kapalıyken, bellek-içi ve kalıcı profilde): hepsinde klip sonuna kadar
  çaldı (61,13/61,13 sn, hata yok, silmeden sonra ağa istek yok). Daha büyük
  dosyalar denenmedi.

**Bilinen sınırlar** (kota tahliyesi):

- **"Önceden" yol gerçek yazım hızında sınanmadı.** Gerçek Chromium'da yalnızca
  hızlı, eşzamanlı doldurmayla tetiklendi; gerçek kullanıma benzer art arda
  yazımla %80'e ulaşmak saatler sürüyor (2500 klip art arda: en yüksek kullanım
  %63,5, tahliye turu 0) ve denenmedi. Bu yol sahte tahminli birim testlerinde
  ve yukarıdaki hızlı doldurmada sınandı.
- **Tur sınırı.** Bir tur kayıtların en çok %20'sini siler; %80'in üstünden
  %70'in altına inmek daha fazlasını gerektirirse (ölçümde %80,02 -> %76,07)
  kalan iş sonraki yazımların turlarına kalır; kota o arada dolarsa "sonradan"
  yolu devreye girer.
- **İlk giren ilk çıkar.** "En eski", en az dinlenen değil en önce önbelleğe
  giren demek. Örnek: her surenin başında çalan besmele klibi (okuyucunun 1:1
  kaydı), Fâtiha'dan başlayan biri için ilk girenlerdendir; kota dolunca ilk
  silinenlerden olur ve bir sonraki çalışında (çevrimiçiyse) yeniden indirilir,
  çevrimdışıysa o sırada çalmaz. LRU (isabette kaydı sona taşıyarak) ayrı bir
  yama olur; ölçüm: yeniden `put` kaydı sona taşıyor.
- **Sınanmayanlar.** Firefox ve Safari: `QuotaExceededError` adı / `code` 22,
  `estimate()` ve `Cache.keys()` sırası Chromium dışında denenmedi (iki hata adı
  da kabul ediliyor; `estimate` yoksa yalnızca "sonradan" yolu kalır). Gerçek
  CDN ve yayın adresi de denenemedi (bkz. "Ses önbelleği ve `Range`" sınırları).
  Çalan klibin silinmesi yalnızca ≈ 980 KB'lık klipte, tek Chromium sürümünde
  denendi.

`activate` olayında yalnızca BU UYGULAMAYA ait **eski sürüm** kabuk/veri
önbellekleri siliniyor (`caches.keys()` + ad ön eki eşleşmesi) -- güncel
sürümler, AUDIO_CACHE dahil, hiç dokunulmuyor; ses önbelleğinin sürüm adı hiç
değişmediği sürece bu temizlik ona asla erişmiyor, yani dinlenmiş sesler servis
worker güncellemelerinde silinmiyor (kota tahliyesi ayrı bir kuraldır: bkz.
yukarıda "Ses önbelleği kotası"). `js/app.js`'in sonunda
`registerServiceWorker()` ile (ana yükleme akışını bloklamayan, "fire and
forget") kaydediliyor; desteklenmeyen bir tarayıcıda ya da kayıt başarısız
olursa uygulama olağan (çevrimiçi, önbelleksiz) şekilde çalışmaya devam ediyor.

**`manifest.json`** ("Ana ekrana ekle" / yüklenebilirlik için): isim,
`start_url`/`scope: "."` (GH Pages'in hangi alt yolunda yayımlanırsa
yayımlansın taşınabilir olsun diye göreli), `display: "standalone"`,
uygulamanın kendi paleti (`theme_color`/`background_color`), ve
`icons/` altında basit, soyut bir "açık sayfa" simgesi (192/512/maskable
-- geçici bir simge; gerçek bir logo olursa `icons/*.png`'yi değiştirmek
yeterli). `index.html`'e `<link rel="manifest">` + `<meta name="theme-color">`
+ `apple-touch-icon` olarak bağlandı.

`test/sw_test.mjs`, bir servis worker gerçek bir tarayıcı dışında
çalışmadığından, `sw.js`'in kaynağını sahte `self`/`caches` ile bir
`Function` içinde çalıştırıp `install`/`activate`/`fetch` olaylarını elle
tetikliyor (Node'un yerleşik `fetch`/`Request`/`Response`'u kullanılıyor);
`PRECACHE_URLS`'i de doğrudan `sw.js`'ten çıkarıp hem kritik dosyaların
listede olduğunu hem ikincil/büyük verilerin OLMADIĞINI doğruluyor. Sahte
`caches`, gerçek Cache API gibi göreli URL'leri `sw.js`'in adresine göre
mutlak URL'ye çözüyor; böylece "kurulumdan hemen sonra, hiç çevrimiçi
açılış olmadan çevrimdışı" senaryosu (`PRECACHE_URLS`'in her biri + dizin
URL'si + gezinti fallback'i) da sınanıyor. Ayrıca bir koruma, `index.html`'in
`<script src>`/stylesheet bağlantılarını ve `js/app.js`'ten statik `import`
ile erişilen modül ağacını çıkarıp bunların HER BİRİNİN `PRECACHE_URLS`'te
olduğunu (yeni bir modül listeye eklenmezse "ilk ziyaretten sonra çevrimdışı"
yine kırılırdı) ve listedeki her dosyanın diskte bulunduğunu (biri 404
verirse `cache.addAll` tümüyle reddedilir, `install` başarısız olur)
doğruluyor.

Ses `Range` yamasıyla `sw_test` 69'dan 134 kontrole çıktı. Sahte `caches`
gerçeğe yaklaştırıldı: `match` her çağrıda YENİ bir `Response` döndürüyor, `put`
206'yı gerçek Cache API gibi `TypeError` ile reddediyor (aksi hâlde "206'yı
yazmaya çalışıyor" hatası testte görünmezdi), sahte olayda `waitUntil` var. Yeni
kontroller: ses önbelleğine yalnızca `Range`'siz ya da tam `bytes=0-`
isteklerinin girdiği ve oradan döndüğü, başka her `Range`'in (`bytes=1-`, `0-1`,
`0-99`, `-128`, çoklu aralık, `bytes=00-`, `items=0-`, `xbytes=0-`) ağa aynen
gittiği (`respondWith` çağrılmıyor, önbelleğe yazılmıyor); yanıtın, `put` bir
kapıyla tutulurken de dönüp yazmanın `waitUntil`'e verildiği, yazma hatasının
(kota) yanıtı etkilemediği; 206'nın (kabuk ve CDN, opak olmayan) yazılmaya
çalışılmadığı ve uyarı düşürmediği, 200'ün yazılmaya devam ettiği; çevrimdışı
eûzü dilimleme tablosu (yukarıdaki ölçümle aynı satırlar), 200 olmayan (203) ve
`Content-Type`'sız kayıtlar; `js/playback.js`'teki her `RECITERS.*.introLocal`
dosyasının `PRECACHE_URLS`'te olduğu ve kurulumdan sonra çevrimdışı `Range` ile
206 döndüğü. Yeni kontrollerin 35'i eski `sw.js`'te kırılıyor (yani boş
geçmiyorlar). `sw.js`'e uygulanan 54 tek noktalı bozulmanın (mutant) 50'i
yakalandı (2'si testi çökerterek: `event`'in `cacheFirstForever`'a verilmemesi),
4'ü davranışı değiştirmeyen denk mutant (`trim()` çağrılarının kalkması,
`cached.clone()` yerine `cached`, 416 koşulunda `>=` yerine `>`), kaçan yok.
Sınır: sahte `caches` Chromium'un 206/opak davranışını taklit edemez; o
davranışlar yukarıda anlatılan ölçümlerle, gerçek Chromium'da ayrıca sınandı.

Kota tahliyesi yamasıyla `sw_test` 134'ten 195 kontrole çıktı. Eski "tahliye
yok" korumaları değişti: `cache.delete(` artık yalnızca `trimAudioCache` ve
`relieveAudioCache`'te bulunabilir (başka hiçbir yerde), kota sabitleri (0,8 /
0,7 / 0,1 / 0,2) sabitlendi, `max_items`/`max_age`/LRU gibi ikinci bir sınır
mekanizması yok. Sahte `caches` bir kota modeli (kullanım toplamı, kota üstünde
`QuotaExceededError`) ve `keys()`/`delete(istek)` kazandı; sahte
`self.navigator.storage.estimate()` istenen değeri döndürüyor. Yeni kontroller:
tam %80'de tahliye yok, üstünde en eskiden başlayıp %70'e iniyor (histerezis:
aradaki yazımlar tahliye tetiklemiyor, tahmin yalnızca ses YAZIMINDAN sonra
okunuyor); FIFO (isabet sırayı değiştirmiyor); 300 klip art arda: kota hiç
dolmuyor, kalanlar en yeniler, kabuk/veri sağlam; kota hatası:
`QuotaExceededError` adı ve `code` 22, %10 (en az 1) en eskiden, klip bu sefer
girmiyor sonraki çalışta giriyor, tahmin yokken ya da hep düşük bildirirken de;
kabuk/veri kota hatası tahliye tetiklemiyor ve ses önbelleğine dokunmuyor;
geçersiz tahmin (kota 0, kullanım tanımsız) yok sayılıyor; tur sınırı (%20, en
az 1), kullanım düşmezse ya da tahmin silme sırasında okunamazsa tur duruyor;
temizlikler üst üste binmiyor, bir hatadan sonra zincir sürüyor, yavaş silmede
bile `waitUntil` temizlik bitene kadar sürüyor. Yeni ve değişen kontrollerin
31'i yamasız `sw.js`'le koşulunca kırılıyor. `sw.js`'e uygulanan 53 tek noktalı
bozulmanın (mutant) 52'i yakalandı (hepsi davranış testiyle: yalnızca sabit
denetimine takılan yok), 1'i davranışı değiştirmeyen denk mutant (`usage >= 0`
yerine `usage > 0`: kullanım 0 iken zaten tahliye yok), kaçan yok. Sınır: sahte
kota ve tahmin Chromium'un opak yanıt muhasebesini taklit etmez; o, yukarıdaki
gerçek Chromium ölçümleriyle ayrıca sınandı.

## Proje yapısı

```
index.html            Uygulama kabuğu
sw.js                   Servis worker -- ses/kabuk/veri önbellekleme; ses önbelleğinde kota tahliyesi (bkz. "PWA ve çevrimdışı önbellekleme")
manifest.json            PWA manifesti ("Ana ekrana ekle") + icons/ (192/512/maskable, geçici simge)
LICENSE                 Proje lisansı (GPL-3.0-or-later); yalnızca bu projede yazılan kodu, testleri ve belgeleri kapsar (bkz. README.tr.md, "Lisans ve telif")
THIRD_PARTY_NOTICES.md  Üçüncü taraf kod ve yazı tipleri: atıf ve lisans metinleri (DigitalKhatt, harfbuzzjs, HarfBuzz, wawoff2, Brotli)
VERI_KAYNAKLARI.md      Veri, ses ve yazı tipi dosyalarının kaynakları ve lisans durumu (doğrulandı / doğrulanamadı), atıf yükümlülükleri, açık işler
README.md               Kullanıcı belgesi, İngilizce (GitHub'da ilk görünen): ne olduğu, nasıl kullanıldığı, klavye ve ekran okuyucu, çevrimdışı, gizlilik, bilinen sınırlar, lisans ve telif (geliştirici ayrıntısı GELISTIRICI.md'de; arayüz ve içerik şimdilik Türkçe)
README.tr.md            Kullanıcı belgesinin Türkçesi: README.md ile aynı bölümler, aynı sayılar ve adresler (tutarlılığı test/readme_en_test.mjs sınar)
CONTRIBUTING.md         Katkı rehberi, İngilizce (GitHub'ın yeni sorun ve çekme isteği ekranlarında bağlanır): ne tür yardım istendiği, yerelde çalıştırma ve testler, değişiklik gönderme, veri / lisans / gizlilik / erişilebilirlik kuralları, katkıların lisansı (bkz. "Testler ve CI")
ARCHITECTURE.md        Kodun kısa haritası, İngilizce: tarayıcıda ne çalışıyor (statik JSON, HarfBuzz ile çizim), modül grupları ve bağımlılık kuralları, veri tablosu, çevrimdışı katman, erişilebilirlik, testler (bkz. "Modül haritası"; `test/mimari_rehber_test.mjs` gerçek koda karşı sınar)
TEST_FOYU.md            Elle test föyü: gerçek cihaz, ekran okuyucu (NVDA, JAWS, VoiceOver, TalkBack), Firefox/Safari ve gerçek ses sunucusu için adım adım kartlar + boş sonuç tablosu (bkz. "Testler ve CI")
GELISTIRICI.md          Geliştirici belgesi (bu dosya): mimari, özelliklerin ayrıntısı, erişilebilirlik ölçümleri, PWA, proje yapısı, testler ve CI, veri üretimi, açık işler
.nojekyll                 Boş dosya: GitHub Pages'in Jekyll işlemesini kapatır
css/style.css          Görünüm (kağıt/zümrüt paleti, bkz. aşağı)
js/justify.js          Kaşide/gerdirme algoritması (DigitalKhatt'tan uyarlandı)
js/render.js            HarfBuzz şekillendirme + SVG glyph çizimi + ayet vurgusu
js/wordmeal.js          Kelime meali: veri yükleme + kelime/çeviri gruplama mantığı
js/meal.js               Meal: dile göre veri yükleme + render (Türkçe: Elmalılı M. Hamdi Yazır; İngilizce: Saheeh International, QuranEnc; dipnot ve atıf)
js/tafsir.js              Tefsir: kaynak kaydı + veri yükleme + ayet-grubu çözümleme
js/surahinfo.js           Sure Bilgisi: dile göre veri yükleme (createLangData) + <h2> sınırlarından akordeon bölümleri
js/topics.js              Konu Fihristi: veri yükleme + ayrıştırma/indeksleme (ayet, ana/alt/ilişkili konu)
js/search.js               Arama: saf mantık (normalleştirme, sorgu ayrıştırma, dizin, vurgu, son aramalar)
js/arama.js                 Arama modalı: arayüz + olaylar (bkz. "Arama")
js/modal-odak.js             Modal odak yönetimi: açılışta odağı modala al, Tab'i içeride döndür, kapanışta açana geri ver (bkz. "Erişilebilirlik")
js/sekme-gezintisi.js          Sekme listeleri (Cüz, Ezber): Sol/Sağ/Home/End ile gezinti + roving tabindex, ARIA "Tabs" kalıbı (bkz. "Erişilebilirlik")
js/liste-gezintisi.js          Modal listeleri (Sure, Cüz/Hizb/Rub/Menzil, Ezber seçicileri): ok tuşu gezintisi + tek Tab durağı (roving tabindex), düz düğmeler (bkz. "Erişilebilirlik")
js/izgara-gezintisi.js         Sure modalındaki ayet düğmeleri ızgarası: görsel düzene göre iki boyutlu ok tuşu gezintisi + tek Tab durağı (roving tabindex), düz düğmeler (bkz. "Erişilebilirlik")
js/ayet-gezgini.js              Ayet gezgini: sayfadaki ayet/sure başlığı için görünmez <nav> -- klavye ve ekran okuyucu erişimi (bkz. "Erişilebilirlik")
js/i18n.js                      Arayüz dili (Türkçe / İngilizce): seçim (initLanguage), t(), Türkçe ayrılma eki (withAblative), index.html'deki data-i18n işaretlerinin uygulanması, dil düğmesi bağlantısı (bkz. "Arayüz dili")
js/strings-tr.js                Türkçe metin tablosu (STRINGS_TR): anahtar -> metin; index.html'deki Türkçe metinle aynı olmak zorunda
js/strings-en.js                İngilizce metin tablosu (STRINGS_EN): Türkçe tabloyla aynı anahtarlar, aynı sırada
js/lang-data.js                 Dile göre ayrı JSON dosyası olan içeriğin yükleyicisi: createLangData({ tr, en }) -> load / get / isReady / fileFor; dosya başına önbellek, Türkçe yedek, başarısız indirme önbelleğe girmez (bkz. "Arayüz dili")
js/surah-names.js               Sure adı erişimcisi: surahName(kayıt, dil) -> arayüz dilinde sure adı (İngilizce nameSimple "Al-Fatihah", Türkçe nameTurkish "Fâtiha"; bkz. "Arayüz dili")
js/app.js               Giriş noktası: main() verileri yükler, her modülün setup* işlevini çağırır, ilk sayfayı gösterir; registerServiceWorker() (bkz. "Modül haritası")
js/state.js               Paylaşılan durum (state) ve DOM öğe tablosu (els); yaprak modül
js/html.js                 escapeHtml (tek kopya); yaprak modül
js/data-load.js            Veri ve yazı tipi yükleme (data/*.json, HarfBuzz) + sayfa -> sure/cüz/hizb/rub/menzil tabloları
js/lookup.js                Salt okunur sorgular: ayet/kelime/sayfa için cüz, hizb, rub, menzil, sure, sayfa
js/page-layout.js            Sayfa kabının boyutlandırılması ve kapalı sayfanın kurulması
js/page.js                    Sayfa gösterimi ve gezinme: üst çubuk, buildPage, vurgular, showPage, goTo*, adres çubuğu, son konum
js/page-nav.js                setupNav: ok düğmeleri, sayfaya dokunma/ok tuşları/kaydırma, pointToAyah
js/announce.js                 Ekran okuyucu anonsları (#nav-announcer)
js/ayah-nav.js                  Ayet gezgini bağlantısı (js/ayet-gezgini.js)
js/ayah-panel.js                 Ayet detay paneli: kelime meali, meal, tefsir, konu etiketleri
js/modals.js                      Modal açma/kapama (odak yönetimi dahil), etkin satır, tüm modalların kablolaması
js/modal-lists.js                  Sure ve Cüz/Hizb/Rub/Menzil listeleri, ayet düğmeleri ızgarası, Cüz sekmeleri
js/surahinfo-modal.js               Sure Bilgisi modalı
js/topics-modal.js                   Konu Fihristi modalı
js/playback.js                        Sesli okuma: okuyucular, ayet/besmele/istiâze klipleri, kelime vurgusu, Oynat
js/ezber-modal.js                      Ezber modalı: sekmeler, ayarlar, Sure/Kârî seçicileri, aralık doğrulama
js/ezber-play.js                        Ezber > Dinle: birikimli tekrarlı çalma
js/ezber-study.js                        Ezber > Oku/Yaz: kapaklar, kelime/harf birimleri, ekran ve fiziksel klavye
js/wake-lock.js                           Ekranın kararmasını önleyen Screen Wake Lock
data/mushaf.json         604 sayfa × satır × kelime (QUL'dan üretildi, ~3MB)
data/surahs.json          Sure adları/metadata (Türkçe isim dahil) + başlık glyph'i
data/surah-pages.json     Sure → başlangıç sayfası
data/juz.json              Cüz → ilk ayet + başlangıç sayfası ({ "n": { firstVerseKey, page } })
data/hizb.json, rub.json, manzil.json   Hizb (60) / rub' (240) / menzil (7), juz.json ile aynı şekil (bkz. "Gezinme")
data/ruku.json              Her sure için rükû başlangıçları (558 rükû): ayet numarası rengi dönüşümlü (bkz. "Nasıl çalışır")
data/ayahs.json             Her ayet → [sayfa, ilkKelimeId, sonKelimeId]
data/page-first-ayah.json    Sayfa → o sayfadaki ilk ayet [sure, ayet]
data/recitation-husary-mujawwad.json, recitation-abdulsamad-mujawwad.json   Sesli okuma kelime zamanlamaları, 6236 ayet × [kelime sırası, başlangıç ms, bitiş ms] (~1.2MB'er, bkz. "Sesli okuma")
data/word-meal.json          Kelime meali (Türkçe, QUL word-by-word export, ~1.6MB)
data/word-meal-en.json       Kelime meali (İngilizce, QUL translation 92'den tools/build_word_meal_en.py ile temizlendi, ~1.8MB)
data/meal.json                Meal (Türkçe, Elmalılı M. Hamdi Yazır sadeleştirilmiş, ~1MB)
data/meal-en.json             Meal (İngilizce, QuranEnc english_saheeh sürüm 1.1.2, dipnotlu; tools/build_meal_en.py ile üretildi, ~1,1MB)
data/tafsir-saadi.json         Tefsîr-i Sa'dî (QUL export, ayet-grubu yönlendirmeli, ~8.7MB)
data/surah-info-tr.json        Sure Bilgisi (Türkçe, QUL surah-info exportundan çevrildi, 114 sure, ~950KB)
data/surah-info-en.json        Sure Bilgisi (İngilizce, QUL surah-info exportunun kendi metni; Türkçe dosyayla aynı yapı, 114 sure, ~950KB)
data/topics-tr.json            Konu Fihristi (Türkçe, QUL ayah-topics exportundan çevrildi, 2512 konu, ~950KB)
data/topics-en.json            Konu Fihristi (İngilizce, QUL ayah-topics exportunun kendi İngilizce metni, tools/build_topics_en.py ile üretildi, aynı 2512 konu, ~966KB)
data/surah-headers/         Her sure için hazır SVG path verisi (114 dosya)
fonts/                    DigitalKhattV2.woff2 (tarayıcıda gerçekten yüklenen tek font)
audio/                    euzuhusari.mp3, euzuabdulsamad.mp3: Fâtiha'dan önce çalınan eûzü klipleri (ayet sesleri uzaktan geliyor, bkz. "Sesli okuma"); servis worker kurulumda önceden indirir, çevrimdışı da çalar (bkz. "PWA ve çevrimdışı önbellekleme")
icons/                    PWA simgeleri (192, 512, maskable; geçici)
vendor/                   hb.wasm, hb.js, hbjs.js (resmi harfbuzzjs, MIT) +
                          woff2-decompress/ (wawoff2, MIT) + LICENSE (harfbuzzjs) ve
                          LICENSE-Apache-2.0 (Apache-2.0 tam metni) -- bkz. THIRD_PARTY_NOTICES.md
tools/build_data.py       Ham QUL exportlarından data/*.json üreten script
tools/build_hizb_rub_manzil.py   data/hizb.json, rub.json, manzil.json'u QUL'un quran-metadata-*.json exportlarından üretir
tools/build_recitation.py        data/recitation-*.json'u QUL'un ayah-recitation-*.json exportlarından üretir
tools/patch_word_meal.py      word-meal.json'daki bilinen QUL hatalarını düzeltir
tools/build_word_meal_en.py    QUL'un İngilizce kelime meali exportundan (translation 92) data/word-meal-en.json'u üretir; mushaf.json'a karşı doğrular, kayma taraması yapar
tools/build_meal_en.py         QuranEnc'in english_saheeh CSV'sinden data/meal-en.json'u üretir; metne dokunmaz; dipnot-işaret bütünlüğünü, kayıpsız bölmeyi ve ayet sırasını denetler; isteğe bağlı SQLite karşılaştırması
tools/build_topics_en.py       QUL'un ayah-topics exportundan (topics.db) data/topics-en.json'u üretir; yalnız ad boşluklarını düzeltir; ana/ilişkili konu, ayet ve açıklama etiketi bütünlüğünü denetler
tools/build_surah_info_en.py   QUL'un surah-info exportundan data/surah-info-en.json'u üretir; yalnız iki başlık hatasını düzeltir; yapıyı, izinli etiketleri, öznitelikleri ve bağlantı biçimlerini denetler
tools/raw-data/           Ham build girdileri (bkz. Veriyi güncellemek): quran-metadata-{hizb,rub,manzil}.json,
                          ayah-recitation-*.json (iki okuyucu) + QCF_SurahHeader_COLOR-Regular.woff2
                          (sadece build_data.py'nin sure başlığı SVG'lerini üretmek için okuduğu
                          kaynak; tarayıcı hiç yüklemiyor, bkz. madde 5 yukarıda)
.github/workflows/test.yml   CI: push (main), çekme isteği ve elle: `npm ci && npm test` (bkz. "Testler ve CI")
.github/ISSUE_TEMPLATE/config.yml        Yeni sorun ekranının ayarı: boş sorun açmaya izin var, CONTRIBUTING.md bağlantısı
.github/ISSUE_TEMPLATE/bug_report.yml     "Bug report" sorun formu (hata bildirimi): ne oldu, adımlar, tarayıcı, cihaz, ekran okuyucu
.github/ISSUE_TEMPLATE/test_report.yml    "Device or browser test report" sorun formu: TEST_FOYU.md koşusunun sonuçları (cihaz, tarayıcı, ekran okuyucu, Arapça ses, ağ, sürüm, G/K/Y/? sonuçları)
.github/ISSUE_TEMPLATE/translation.yml    "Translation or language contribution" sorun formu: çeviri / okuma önerisi, çeviri kaynağı ve lisansı
.github/PULL_REQUEST_TEMPLATE.md          Çekme isteği şablonu: ne ve neden, nasıl denendi, onay listesi
test/package.json            Test bağımlılıkları (jsdom, axe-core, wawoff2, yaml) ve betikler (`npm test`, `test:fast`, `test:corpus`)
test/package-lock.json        Kilit dosyası (depoda; `npm ci` bunu kurar)
test/run_all.mjs             Tüm *_test.mjs dosyalarını sırayla çalıştıran koşucu (`npm test`)
test/run_all_test.mjs         Koşucunun testi: sahte test dizinleriyle çıkış kodları, zaman aşımı, Ctrl+C, Actions çıktısı (Node)
test/ci_test.mjs               CI yapısı: kilit dosyası/package.json uyumu, iş akışı, testlerin bağımlılıkları (Node)
test/readme_test.mjs            Bu ağacın (bu belgenin "Proje yapısı" bölümü) depoyla uyumu: listelenen her yol var, her dosya listeli (README.md, README.tr.md ve GELISTIRICI.md dahil); belgelerdeki komut örnekleri var olan betikleri çağırıyor (Node)
test/belge_baglantilari_test.mjs  Belgelerin bağlantıları ve ayrımı: göreli bağlantılar ve #bağlantılar çözülüyor, İçindekiler başlıklarla aynı, iki kullanıcı belgesi (README.md, README.tr.md; geliştirici ayrıntısı yok) ve lisans bölümleri orada, koddaki dış adresler gizlilik cümleleriyle uyumlu (Node)
test/readme_en_test.mjs          İngilizce README (README.md) ile Türkçesinin (README.tr.md) tutarlılığı: dil anahtarı, aynı bölümler / madde sayıları / sayılar / adresler, arayüz etiketleri koda karşı, arama örnekleri gerçek ayrıştırıcıyla, İngilizce metinde Türkçe sızıntısı yok (Node)
test/katki_belgeleri_test.mjs   Katkı belgelerinin tutarlılığı: sorun formları GitHub'ın form şemasına uyuyor (yaml paketiyle, YAML 1.1), adresler, föyle tutarlılık, CONTRIBUTING.md komutları ve bölümleri, PR şablonu, "yalnızca Türkçe" ve föyün "Durum" paragrafıyla dürüstlük denetimleri, İngilizce metinde Türkçe sızıntısı yok (Node)
test/mimari_rehber_test.mjs     Mimari rehberinin (ARCHITECTURE.md) koddan kopmaması: modül grupları js/ ile, bağımlılık kuralları ve tek döngü gerçek içe aktarma grafiğiyle, veri tablosu data/ ve app.js ile, önbellek adları ve stratejiler sw.js ile, anılan yollar ve adlar var, bağlantılar, İngilizce metinde Türkçe sızıntısı yok (Node)
test/lisans_test.mjs            Lisans/telif belgelerinin depoyla uyumu: LICENSE, README.tr.md ve README.md lisans bölümleri, THIRD_PARTY_NOTICES.md (vendor/ bildirimleri), VERI_KAYNAKLARI.md (her veri/ses/yazı tipi dosyası kayıtlı; sayılar ve ID3 alıntıları tutuyor), belgelerde e-posta yok (Node)
test/full_corpus_test.mjs  604 sayfayı Node'da render edip DOĞRULAYAN test: hizalama, xScale, kashida, başlık yüksekliği, Ezber->Yaz birimleri, metin katmanı kelime span'ları (jsdom)
test/search_test.mjs        Arama saf mantığı (Node)
test/arama_ui_test.mjs       Arama modalı arayüzü (jsdom)
test/erisilebilirlik_test.mjs  Anons bölgesi, panel açıkken tek sayfa metni (alt kopya aria-hidden), kelime kelime metin katmanı + axe-core yapısal tarama (jsdom)
test/modal_odak_test.mjs        Modal odak yönetimi: işaretleme, Tab döngüsü, açan öğeye dönüş, modals.js bağlantısı (jsdom)
test/topic_links_test.mjs       Konu açıklamalarındaki <topic> bağlantıları: role/tabindex, Enter, odak, Geri düğmesi/odak, 461 bağlantının taraması, axe-core (jsdom)
test/tafsir_dil_test.mjs        Sa'dî tefsiri dil işaretleri: birim, veri varsayımları, 1739 girdilik tam tarama, panel ve arama özeti yolu (jsdom)
test/tafsir_atif_test.mjs       Sa'dî tefsirinin QuranEnc.com atfı: kredi verisi ve satır, panelde verideki 6236 ayetin hepsi, arama sonuçlarında tek atıf, CSS (jsdom)
test/ayet_gezgini_test.mjs         Ayet gezgini: işaretleme, CSS, saf yardımcılar, denetleyici, uygulama modüllerinin bağlantısı ve sırası, axe-core (jsdom)
test/sw_test.mjs              Servis worker: sahte self/caches ile (Node); ses Range kuralı, yazmayı beklemeden yanıt, 206 yazılmaması, çevrimdışı eûzü dilimleme, kota tahliyesi
test/topics_test.mjs            Konu Fihristi: ayrıştırma yardımcıları + tüm verinin referans bütünlüğü taraması (Node)
test/juz_subdivisions_test.mjs    Cüz/hizb/rub/manzil veri tutarlılığı ve gezinme mantığı (Node)
test/recitation_playback_test.mjs  Sesli okuma motoru: sıradaki ayet, kelime zamanı, ses adresi (Node)
test/surah_header_cut_test.mjs      Kelime meali panelinin sayfa kesimi sure başlığının içine düşmüyor (Node)
test/surah_info_links_test.mjs       Sure Bilgisi bağlantıları: parseInfoLink + 114 surenin taraması (Node)
test/sure_bilgisi_odak_test.mjs      Sure Bilgisi bağlantı -> ayrıntı -> Geri odağı: giriş/çıkış, Geri'de açan bağlantıya dönüş, modal kapanışı (jsdom)
test/kapali_panel_test.mjs           Sure Bilgisi'nde kapalı akordeon bölümleri: CSS yapısı, 114 sure x gerçek CSS (visibility), Tab tuzağı (jsdom)
test/ezber_klavye_test.mjs           Ezber > Oku ve Yaz klavye / ekran okuyucu yolu: #ezber-reveal, Yaz klavyesi (adlar, oklar, fiziksel tuş), duyurular, odak, ses başarısızken tek ilerleme, CSS (jsdom)
test/ezber_metin_katmani_test.mjs    Ezber oturumunda kapak altı metin erişilebilirlik ağacından çıkıyor mu: kapakla aynı kelimeler aria-hidden, Yaz'da kelime son harfte geri geliyor, oturum sonunda ve çok sayfalı oturumda temiz (jsdom)
test/tefsir_sekme_aria_test.mjs     Tefsir sekme düğmesi: aria-expanded .active ile tutarlı, kapanış bitince metin DOM'dan kalkıyor, aynı karede çift tıklama, veri gelirken kapatma, iki kaynak arasında geçiş, rastgele diziler (jsdom)
test/ayet_paneli_indirme_test.mjs  Ayet paneli: indirilemeyen meal, tefsir, kelime meali ve konu dosyasında "yüklenemedi" satırı, yeniden açınca yeniden indirme, girdisi olmayan ayette "bulunamadı", iki arayüz dili (jsdom)
test/sayfa_ok_tuslari_test.mjs      Sayfa çevirme okları: yalnızca düz Sol/Sağ çeviriyor; Alt/Ctrl/Meta/Shift+ok, tüketilmiş olay, IME bileşimi ve ok kullanan öğeler (yazı alanı, kaydırıcı...) çevirmiyor; Yaz klavyesiyle birlikte, rastgele diziler (jsdom)
test/sekme_gezintisi_test.mjs     Sekme listeleri (Cüz, Ezber): ok tuşu gezintisi, tek Tab durağı, tabindex/aria-selected tutarlılığı, sayfa çevirmeyle çakışmama, rastgele diziler (jsdom)
test/ezber_secici_test.mjs       Ezber Sure ve Kârî seçicileri: ortak yapı, odak (giriş, Geri, satır seçimi, kapanış), etkin satırın ortalanması, Oku/Yaz'da seçici açıkken kapatma, rastgele diziler (jsdom)
test/ezber_aralik_test.mjs       Ezber aralık alanları: geçersiz aralıktan sonra uyarı siliniyor (alan düzenlenince, modal açılınca, Sure seçilince), sekme başına kapsam, rastgele diziler (jsdom)
test/modal_liste_aria_test.mjs     Modal listeleri (Sure, Cüz, Ezber seçicileri): etkin satır/ayet düğmesi aria-current, ayet düğmesi adı "<Sure> Suresi, <N>. ayet", ayet ızgarasının role="group" + adı ("<Sure> Suresi ayetleri"), Ezber düğmelerinde aria-haspopup yok, rastgele diziler, axe-core (jsdom); satır metinleri ve düğme adları iki dilde
test/liste_gezintisi_test.mjs      Modal listelerinde ok tuşu gezintisi ve tek Tab durağı: saf targetCell (tüm küçük matrisler x model), GERÇEK kablolama (Sure, Cüz, Ezber seçicileri), rastgele diziler x model (jsdom)
test/izgara_gezintisi_test.mjs     Ayet düğmeleri ızgarası: CSS'ten türetilen düzen modeli (Chromium satır uzunluklarıyla doğrulanmış), saf targetChip (tüm küçük yerleşimler x model), GERÇEK kablolama (Bakara, Fâtiha), rastgele diziler x model (jsdom)
test/uygulama_kaynagi.mjs         Testlerin ortak yardımcısı (test değil): uygulama modüllerinin birleşik kaynağı appSource, moduleSource, importedNames (bkz. "Modül haritası")
test/foy_test.mjs                 Elle test föyünün tutarlılığı: kart yapısı, GELISTIRICI.md'deki ER/PW maddelerinin hepsi kapsanıyor, «...» uygulama metinleri ve `...` başvuruları kodda var, sonuç tablosu boş (Node)
test/modul_siniri_test.mjs        Modül sınırı: import grafiği, çevrimsel gruptaki her modül İLK modül olarak yüklenebiliyor (jsdom, ayrı süreç), eksik import taraması, tek escapeHtml, app.js yalnızca açılış (Node + jsdom)
test/i18n_test.mjs                Arayüz dili: iki tablo aynı anahtar / sıra / {ad} imleri, index.html'deki her işaret tabloda ve Türkçe tabloyla aynı, işaretsiz Türkçe metin kalmadı (yalnız JS yönetimli sekiz öğe), dil seçimi önceliği, Türkçe ayrılma eki, Türkçe uygulamak DOM'u değiştirmiyor, tr -> en -> tr gidiş-dönüş, setLang / initLanguage / dil düğmesi, bağlantılar (Node + jsdom)
test/lang_data_test.mjs           Dile göre veri yükleme: createLangData sahte ağla (tek indirme, dil başına önbellek, yedek dil, başarısız indirme), wordmeal.js gerçek iki dosyayla, kablolar (Node)
test/word_meal_en_test.mjs        İngilizce kelime meali verisi: biçim, js/wordmeal.js sözleşmesi (6236 ayet, mushaf.json'a karşı), kartlar, örnekler, betik ve belge tutarlılığı (Node)
test/meal_en_test.mjs             İngilizce meal: biçim (6236 ayet, dipnot-işaret tutarlılığı), js/meal.js sözleşmesi (dipnot, atıf, Türkçe çıktı değişmedi), ayet paneli ve modallar, arama, betik ve belge tutarlılığı (Node)
test/topics_en_test.mjs           İngilizce Konu Fihristi: Türkçe dosyayla aynı yapı (id, sıra, ana/ilişkili konu, ayet), açıklama etiketleri, dile göre yükleme ve dizin, rozetler, modal ve ayet paneli, popüler konu çipleri, betik ve belge tutarlılığı (Node + jsdom)
test/surahinfo_en_test.mjs        İngilizce Sure Bilgisi: biçim ve özetler, Türkçe dosyayla aynı yapı, iki başlık düzeltmesi, bağlantı bütünlüğü, dile göre yükleme, sure adı erişimcisi, pencerenin iki dilde çizimi ve Türkçe çıktının değişmemesi, betik ve belge tutarlılığı (Node + jsdom)
```

## Çalıştırma

Canlı sürüm: https://mustafakilic13.github.io/dijital-mushaf/

Yerelde çalıştırmak için herhangi bir statik sunucu yeterli (derleme adımı
yok), ör.:

```bash
git clone https://github.com/mustafakilic13/dijital-mushaf.git
cd dijital-mushaf
python3 -m http.server 8000
# http://localhost:8000
```

Sayfayı `file://` ile açmak çalışmaz: ES modülleri ve `fetch` (veri dosyaları,
WASM) bir sunucu ister; servis worker da yalnızca `https:` ya da `localhost`
üzerinde kaydolur.

**Not:** `vendor/hb.wasm` tarayıcıda `WebAssembly.instantiateStreaming()`
ile yükleniyor, ki bu da sunucunun `.wasm` dosyasını tam olarak
`application/wasm` Content-Type'ıyla döndürmesini şart koşuyor. Python'ın
`http.server`'ı bunu yapıyor (Python 3.13'te `Content-type: application/wasm`
döndüğü doğrulandı); sunucun `.wasm`'ı başka bir türle sunarsa (eski bir
Python, ayarı bozuk bir sistem MIME tablosu...) konsolda şunu görürsün:

```
wasm streaming compile failed: ... Incorrect response MIME type ...
falling back to ArrayBuffer instantiation
```

Bu bir hata değil: `vendor/hb.js` (resmi HarfBuzz WASM yükleyicisi) bunu
zaten yakalayıp daha yavaş ama çalışan bir yola (`WebAssembly.instantiate`)
düşüyor, mushaf yine render oluyor. Konsolu temiz tutmak ve o küçük
gecikmeyi önlemek için `.wasm`'ı `application/wasm` ile sunan bir sunucu
kullan: Python'ın `http.server`'ı, Node'un `serve`'ü, Nginx, Cloudflare Pages
vb. çoğu bunu zaten doğru yapıyor; yine de bir kez tarayıcı konsolunu
kontrol etmekte fayda var.

**GitHub Pages:** Bu depoyu olduğu gibi Pages'ten `main`/`root` olarak
yayınlaman yeterli -- build adımı yok (kökteki boş `.nojekyll`, Jekyll
işlemesini kapatıyor; Pages `.wasm`'ı doğru MIME type'la sunuyor). Yayın
GitHub'ın kendi "pages build and deployment" iş akışıyla yapılıyor; testler
bundan ayrı ve her push'ta çalışıyor (bkz. "Testler ve CI").

## Testler ve CI

**Tek komut.** `cd test && npm ci && npm test`. `test/run_all.mjs`, `test/`
altındaki her `*_test.mjs` dosyasını KENDİ Node sürecinde (çalışma dizini
`test/`) sırayla çalıştırıyor: testler birbirinin global durumunu (jsdom
pencereleri, değiştirilmiş zamanlayıcılar) bozamıyor, biri çökerse ya da
takılırsa kalanlar yine çalışıyor, sonda hepsinin özeti çıkıyor. Bir test,
çıkış kodu 0 **ve** çıktısında `FAIL` ile başlayan satır yoksa geçmiş
sayılıyor (ikinci koşul, "FAIL yazıp 0 ile çıkan" bir hatanın yeşil
görünmesini önlüyor). Geçen testlerin çıktısı gösterilmiyor (`-v` ile
gösterilir); başarısız olanınki olduğu gibi basılıyor (300 satırı aşarsa
baştan ve sondan kırpılarak). Çıkış kodu: 0 hepsi geçti; 1 en az biri
başarısız oldu, çöktü ya da süre sınırını (test başına 300 sn) aştı; 2
hatalı kullanım (bilinmeyen seçenek ya da test adı, çalıştırılacak test
kalmadı -- yazım hatası yüzünden "hiçbir test çalışmadı ama sonuç yeşil"
çıkmasın); 130 Ctrl+C. Süre sınırını aşan ya da Ctrl+C ile kesilen test önce
SIGTERM, 3 sn sonra SIGKILL ile öldürülüyor: SIGTERM'i yok sayan bir test de
öksüz süreç olarak kalmıyor. Seçenekler: `npm test -- --only sw,topics`,
`--skip full_corpus`, `--list`, `-v`, `--timeout SN`. Kısayollar:
`npm run test:fast` (tam tarama hariç, ≈ 105-135 sn) ve `npm run test:corpus`
(yalnız tam tarama; ölçüm raporunun tamamını basar). 38 dosyanın hepsi ≈
2,5-3,5 dk sürüyor (2 çekirdekli sandbox; en uzunları tam tarama 53-86 sn, arama
arayüzü 19-22 sn, koşucu testi 12 sn, tefsir dil testi 8-12 sn, kapalı panel
testi 8-10 sn, Ezber klavye testi ≈ 8 sn, Ezber metin katmanı testi ≈ 5 sn,
tefsir sekme testi ≈ 6 sn, tefsir atıf testi ≈ 7-9 sn, sayfa ok tuşları testi ≈ 3-5 sn,
sekme gezinti testi ≈ 3-6 sn,
Ezber seçici testi ≈ 11-15 sn,
Ezber aralık testi ≈ 15-19 sn,
modal liste testi ≈ 8-12 sn,
liste gezinti testi ≈ 6-8 sn,
ızgara gezinti testi ≈ 16-18 sn,
modül sınırı testi ≈ 5-8 sn, arayüz dili testi ≈ 1-2 sn, elle test föyü, İngilizce README, katkı belgeleri ve mimari rehber testleri < 1 sn);
GitHub Actions'taki ilk koşuda işin tamamı 1 dk 25 sn sürdü.

**Tam tarama testi artık gerçekten doğruluyor.** `test/full_corpus_test.mjs`
604 sayfanın tamamını Node'da (jsdom + gerçek HarfBuzz + gerçek font) render
ediyordu ama yalnızca rapor basıyordu: bir sayfa istisna fırlatsa bile
sayılıp yazılıyor, çıkış kodu 0 kalıyordu -- yani hiçbir bozulmayı
yakalayamazdı. jsdom'un "canvas yok" uyarısı da (8.932 kez; `render.js`
`measureTextWidth` bu yüzden karakter başına tahmine düşüyor, bu yol yalnız
seçilebilir metin katmanının genişliğini etkiliyor, aşağıdaki ölçümleri
değil) 98 bin satırlık çıktıya yol açıyordu; artık sayılıp tek satırda
bildiriliyor, başka türden bir jsdom hatası gelirse test başarısız oluyor.
Şimdi 17 kontrol var: 604 sayfa hatasız render ediliyor; hizalı satırlar
sütunu ne eksik ne fazla dolduruyor (8.790 hizalı satırdan yalnız bilinen 4'ü
150 birimden fazla kısa, 1'i fazla uzun); xScale sıkıştırması taban
düzeyinde (2.955 satır, en kötü 0,770, ortalama 0,9383); kashida
uygulanıyor (genişletilen 5.835 satırın 3.322'sinde) ve boşluklar taban
düzeyinde genişliyor (ortalama 1,95, en çok 4,66 kat); 114 sure başlığı
satırı 114 ayrı sureye ait; başlıklı 98 sayfanın toplam yüksekliği
16.735-31.805 aralığında; 8.932 metin katmanı satırının hepsi gerçek metni
taşıyor ve 83.668 kelime span'ının her biri beklenen kimlik ve metinle
(Ezber'in kapak altı metni gizlemesi bunlara dayanıyor); Ezber->Yaz'ın 325.585
harf biriminin hepsi,
belgelenmiş tek istisna (sayfa 451, kelime 61960) dışında, metinden
hesaplanan sayıyla aynı. Eşikler bu yamadan önceki tabandan (main `228be5d`)
türetildi (en fazla 3.100 sıkışan satır, en kötü xScale >= 0,75, ortalama
>= 0,92, en az 3.000 kashidalı satır, boşluk ortalaması <= 2,2 ve en çok
<= 6, başlıklı sayfa yüksekliği [16.000, 32.500], >= 325.000 birim, bilinen
satırlar +100 birim payla). Bunlar REGRESYON bekçisi, "doğru düzen" tanımı
değil: düzeni bilerek değiştirirseniz (sure başlığı yüksekliği, kashida
kuralları...) dosya başındaki sabitleri yeni ölçüme göre güncelleyin; bilinen
bir satır/istisna düzelirse test başarısız olmuyor, yalnız "listeden
çıkarılabilir" notu düşüyor. Dosya artık çalışma dizininden bağımsız (eskiden
`cd test` şarttı), ≈ 58-72 sn sürüyor. Sınır: ölçülenler sütun doluluğu,
sıkıştırma, kashida kullanımı, başlık yüksekliği ve birim bölütleri;
kashidanın görsel kalitesi (hangi harfte ne kadar uzatıldığı) ve gerçek
tarayıcıdaki SVG çizimi ölçülmüyor. (Bu sınırın bir kısmı ölçülerek bulundu:
kashida hiç uygulanmasa bile satırlar boşluk açılarak doluyor ve ilk
sürümdeki hiçbir kontrol kırılmıyordu -- kashida/boşluk kontrolleri bu
yüzden eklendi.)

**Bağımlılıklar kilitli.** `test/package-lock.json` artık depoda (daha önce
`.gitignore`'daydı): `npm ci` her yerde aynı sürümleri kuruyor -- jsdom
25.0.1, axe-core 4.14.0, wawoff2 2.0.1, yaml 2.9.1, geçişli paketlerle 64
paket, ≈ 2 sn (`yaml` yalnız testlerde var: ISC lisanslı, başka paket
getirmiyor, uygulamaya girmiyor; sorun formlarını GitHub'ın okuduğu gibi
okumak için). axe-core'un yeni bir sürümü kuralları değiştirip testleri
kendiliğinden kıramaz. Güncellemek için `cd test && npm update` ve kilit
dosyasını commit'lemek yeter. Kilit dosyasındaki 64 adresin hepsi
`registry.npmjs.org`.

**CI (GitHub Actions).** `.github/workflows/test.yml`: `main`'e her push'ta,
her çekme isteğinde ve elle (`workflow_dispatch`) Node 22'de `npm ci && npm
test`; yetki yalnız `contents: read`; iş zaman aşımı 20 dk; aynı çekme
isteğinin eski koşusu yenisi gelince iptal ediliyor; `actions/checkout@v7`
ve `actions/setup-node@v7` (npm önbelleği kilit dosyasına bağlı). Başarısız
bir test Actions'ta dosyaya bağlı hata notu (`::error`) ve iş özetinde
tablo olarak görünüyor.

**İlk gerçek koşu.** İş akışı ilk kez `main`'deki `5238aae` push'unda GitHub'da
çalıştı (Actions > Testler #1) ve yeşil bitti: "Testler (Node 22)" işi 1 dk
25 sn sürdü -- 16 dosyanın hepsi, yerelde ≈ 2 dk. (Actions listesinde koşunun
toplam süresi 9 dk 12 sn görünüyordu; işin kendi süresi 1 dk 25 sn.)
Push'tan önce iş akışı actionlint 1.7.12 ile (sözdizimi ve ifadeler; bilerek
bozulmuş bir kopyada 2 hata veriyor, yani denetçi çalışıyor) ve temiz bir
klonda Node 22.22.0 / npm 10.9.4 ile `npm ci && npm test` olarak denenmişti.
`test/ci_test.mjs` (53 kontrol) iş akışının ve bağımlılık dosyalarının en
olası kırılma noktalarını koruyor: kilit dosyası ile `package.json` uyumu
(aksi hâlde `npm ci` hata verir), yalnız `registry.npmjs.org` adresleri ve
sha512 özetleri, `.gitignore`'un kilit dosyasını yutmaması, iş akışında yetki
/ zaman aşımı / `npm ci` sırası / önbellek yolu / sürüm etiketleri / Node
sürümü, testlerin `package.json`'da olmayan bir pakete bağlanmaması. Zamana
bağlı eşikler yavaş bir çalıştırıcıda sürpriz çıkarabilir: `search_test`'te 6
duvar saati eşiği var, yerelde ölçülen değerlerin en az ≈ 7 katı pay
bırakıyor (en sıkısı tefsirde tek arama: 12,7-14,5 ms < 100 ms); gerçek
koşuda hepsi geçti.

Testlerin kendileri de sınandı: `test/run_all_test.mjs` (56 kontrol: sahte
test dizinleriyle çıkış kodları, keşif kuralları, `--only`/`--skip`/`--list`/
`-v`, hatalı kullanım, zaman aşımı + SIGKILL + öksüz süreç, Ctrl+C, çıktı
kırpma, Actions çıktısı, gerçek dizin keşfi), `test/ci_test.mjs` (53 kontrol)
ve `full_corpus_test` (17 kontrol). Her parça tek tek bozularak (mutasyon
testi) 45 mutasyon denendi ve hepsi en az bir testi kırdı: tam tarama için 10
(xScale'in hiç uygulanmaması ya da %20 fazla
sıkıştırması, sure başlığından sonraki boşluğun +800 / -1500 olması, boş
Ezber->Yaz bölütleri, hançer elifin ayrı birim sayılması, başlıklı sayfalarda
istisna, beklenmeyen jsdom hatası, eksik sayfa, kashidanın kapanması);
koşucu için 18 (çıkış kodları, FAIL satırı yoklaması, zaman aşımı ve
SIGKILL'e yükseltme, bilinmeyen ad doğrulaması, çıktı gizleme, çalışma
dizini, Actions kaçışları ve özet dosyası, Ctrl+C, çıktı üst sınırı, keşif
kuralları, `--skip`, ilk başarısızlıkta durma); CI yapısı için 17 (kilit
dosyası uyumsuzluğu, ayna adresi, eksik özet, `.gitignore`, zaman aşımı,
yetki, `npm install`, `@main`, önbellek yolu, eski Node, `npm test` komutu,
bildirilmemiş paket, bozuk betik adı, `working-directory`, eksik iş akışı /
kilit dosyası / tetikleyici).

**Proje yapısı bölümü de sınanıyor.** `test/readme_test.mjs` (16 kontrol; dosya
adı belgeler ayrılmadan kalma), bu belgenin "Proje yapısı" ağacının depoyla
uyumunu denetliyor: listelenen her yol depoda var; `js/`, `css/`, `tools/`,
`test/`, `data/`, `.github/workflows/` ve `.github/ISSUE_TEMPLATE/` altındaki
her dosya, kökteki `index.html` / `sw.js` / `manifest.json` /
`THIRD_PARTY_NOTICES.md` / `LICENSE` / `VERI_KAYNAKLARI.md` / `README.md` /
`README.tr.md` / `CONTRIBUTING.md` / `ARCHITECTURE.md` / `GELISTIRICI.md`,
`.github/PULL_REQUEST_TEMPLATE.md` ve her üst düzey klasör listede;
`README.md`, `README.tr.md`, `CONTRIBUTING.md`, `ARCHITECTURE.md` ve bu belgenin kod
bloklarındaki `python3` / `node` komutları var olan betikleri çağırıyor,
`npm run` örnekleri `test/package.json`'da tanımlı. Bu denetim gerçek sapmalardan sonra eklendi:
README, depoda hiç olmamış bir `serve.py`'yi anlatıyordu (`python3 serve.py
8000` çalışmıyordu) ve sekiz veri/betik dosyası, `THIRD_PARTY_NOTICES.md` ile
`audio/`, `icons/` klasörleri ağaçta yoktu -- test, o günkü README'ye karşı
çalıştırıldığında bunların hepsini buluyor. Yeni bir dosya eklediğinizde test,
bu belgede hangi satırın eksik olduğunu söyler. Belgeler ayrılmadan önce 15
mutasyonun hepsi yakalandı (var olmayan dosya ya da klasör listelenmesi,
listeden çıkarılan dosya / klasör / kök dosya, virgüllü listede bozuk ad, var
olmayan betik ya da `npm run` betiği, eksik başlık, kapanmayan kod bloğu, tek
boşluklu girdi, listelenmeyen yeni dosya ya da klasör); ayrımdan sonra yeni
düzene karşı 7 mutasyon daha denendi ve hepsi yakalandı (ağaçtan çıkan
`README.md` / `GELISTIRICI.md` / yeni test satırı, var olmayan test dosyası,
yeniden adlandırılan "Proje yapısı" başlığı, `README.md`'de var olmayan betik ya
da tanımsız `npm run` betiği). Kullanıcı belgesi iki dile ayrıldıktan sonra 4
mutasyon daha denendi ve hepsi yakalandı (ağaçtan çıkan `README.tr.md` ya da
`test/readme_en_test.mjs` satırı, `README.md`'de var olmayan betik, `README.tr.md`'de
tanımsız `npm run` betiği).
Katkı belgeleri eklendikten sonra 8 mutasyon daha denendi ve hepsi yakalandı
(ağaçtan çıkan `CONTRIBUTING.md`, PR şablonu, `test_report.yml` ya da
`test/katki_belgeleri_test.mjs` satırı, ağaçta olmayan ya da ağaca yazılmayan
bir sorun formu, `CONTRIBUTING.md`'de var olmayan betik ya da tanımsız `npm run`
betiği).
Mimari rehber eklendikten sonra 3 mutasyon daha denendi ve hepsi yakalandı
(ağaçtan çıkan `ARCHITECTURE.md` ya da `test/mimari_rehber_test.mjs` satırı,
ağaçta var olmayan bir rehber yolu).

**Belgelerin bağlantıları ve ayrımı da sınanıyor.**
`test/belge_baglantilari_test.mjs` (52 kontrol, < 1 sn), iki kullanıcı belgesi
(`README.md` İngilizce, `README.tr.md` Türkçe) ile bu belgenin ayrı kalmasını ve
birbirine bağlı olmasını denetliyor: `README.md`, `README.tr.md`,
`CONTRIBUTING.md`, `ARCHITECTURE.md`, `GELISTIRICI.md`, `VERI_KAYNAKLARI.md`,
`THIRD_PARTY_NOTICES.md` ve `TEST_FOYU.md`'deki göreli Markdown bağlantılarının hedef dosyası var ve
`#bağlantı`lar hedef belgede gerçek bir başlığa çözülüyor (GitHub'ın kuralıyla:
küçük harf, noktalama atılır, boşluk "-" olur; aynı bağlantıyı üreten iki
başlık yok); bu belgenin "İçindekiler" listesi "## " başlıklarıyla aynı sırada
ve aynı adda, bağlantıları doğru; iki kullanıcı belgesi de aynı kurallarla
kullanıcı belgesi olarak kalıyor (bölüm adları dile göre: beklenen sekiz bölüm
ve lisans bölümü var, bu belgeye bağlanıyor, 400 satırı aşmıyor; `js/` / `css/` /
`test/` yolu, `.mjs` / `.js` / `.py` dosya adı, `jsdom`, `npm`, `aria-*` gibi
geliştirici ayrıntısı taşımıyor ve bu belgenin bölümlerini tekrarlamıyor); bu
belge Türkçe kullanıcı belgesine (`README.tr.md`) ve katkı rehberine
(`CONTRIBUTING.md`) bağlanıyor, iki kullanıcı belgesi de katkı rehberine ve
GitHub'ın yeni sorun ekranına (`issues/new/choose`) bağlanıyor, `README.tr.md`'deki
"Lisans ve telif" bölümü bu belgede yok ve ona yapılan her atıf `README.tr.md`'yi
anıyor; iki belgenin "Gizlilik" / "Privacy" bölümü hesap/reklam/izleme
olmadığını ve tek dış sunucuyu (`audio-cdn.tarteel.ai`) söylüyor, `index.html` /
`sw.js` / `manifest.json` / `js/` / `css/` içinde geçen dış adreslerin hepsi
bilinen listede (ses sunucusu, GitHub ve DigitalKhatt bağlantıları, SVG ad
alanı, QuranEnc atıf bağlantısı): koda yeni bir dış adres girerse test, gizlilik
cümlelerinin gözden geçirilmesini ister. Kullanıcı belgesi tek belgeyken 45
mutasyonun hepsi yakalandı: dört belgede ölü dosya ya da başlık bağlantısı (8
biçim), aynı bağlantıyı üreten iki başlık; "İçindekiler"den silinen satır, sırası
değişen satırlar, yanlış bağlantı, silinen etiket, araya karışan serbest satır,
listeye yazılmayan yeni bölüm; kullanıcı belgesine sızan yol, dosya adı ve araç
adı (10 biçim), 400 satırı aşan kullanıcı belgesi, bu belgeye hiç bağlanmayan
kullanıcı belgesi, yeniden adlandırılan kullanıcı belgesi ve bu belge bölümleri,
kullanıcı belgesinden çıkan ses sunucusu adı ya da "izleme yoktur" cümlesi,
kullanıcı belgesinde yinelenen geliştirici bölümü ve ikinci `# ` başlığı; bu
belgede kullanıcı belgesi bağlantısının kalkması, `README.tr.md`'deki
"Lisans ve telif" bölümünün buraya kopyalanması ya da ona kullanıcı belgesi
anılmadan atıf yapılması; koda
eklenen bilinmeyen dış adres (izleme pikseli, dış betik, CSS `@import`, `sw.js`)
ve ses adresinin başka sunucuya taşınması. İki dile ayrıldıktan sonra yeni
düzene karşı 13 mutasyon daha denendi ve hepsi yakalandı (yeniden adlandırılan
gizlilik başlığı ya da gerekli bölüm, `README.md`'ye sızan `js/` yolu, 400 satırı
aşan `README.md` ya da `README.tr.md`, bu belgeye hiç bağlanmayan `README.md`,
bozulan gizlilik cümlesi, ölü dosya ya da `#bağlantı`, bu belgede
`README.tr.md` bağlantısının kalkması ya da `README.tr.md`'deki
"Lisans ve telif" atfının `README.md`'ye yapılması, ikinci `# ` başlığı, koda
eklenen bilinmeyen dış adres); `README.md`'ye zararsız bir cümle eklemek ise testi bozmadı.
Katkı belgeleri eklendikten sonra 7 mutasyon daha denendi: 6'sı yakalandı (katkı
rehberinde ölü `LICENSE` bağlantısı, `README.md`, `README.tr.md` ya da bu
belgeden kalkan `CONTRIBUTING.md` bağlantısı, `README.md`'de değişen yeni sorun
adresi, `README.md`'ye sızan `npm` ayrıntısı), `README.md`'nin giriş cümlesini
yeniden yazmak ise testi bozmadı.
Mimari rehber eklendikten sonra 3 mutasyon daha denendi ve hepsi yakalandı
(`ARCHITECTURE.md`'de ölü dosya bağlantısı ve ikinci `# ` başlığı;
`CONTRIBUTING.md`'deki rehber bağlantısının ölü bir dosyaya gitmesi).

**İngilizce README de sınanıyor.** `README.md` İngilizce (GitHub'ın ilk
gösterdiği ve dışarıdan katkı verecek kişilerin okuduğu belge), `README.tr.md`
Türkçesi; ikisi birbirinin çevirisi olarak kalmalı. `test/readme_en_test.mjs`
(76 kontrol, < 1 sn) çeviri kalitesini değil yapısal tutarlılığı sınar: her
belgenin başlığından hemen sonra ötekine bağlanan dil anahtarı satırı; aynı
sayıda ve sırada "## " bölümü, her bölümde aynı sayıda alt bölüm, paragraf,
madde ve tablo satırı; her bölümde aynı sayılar (rakam dizileri), simgeler (←
→ ↑ ↓ 💡 © −), dış adresler, göreli bağlantılar ve kod aralıkları; tuş
tablosunun her satırında aynı ok tuşları (yön yanlışı en tehlikeli çeviri
hatası). Uygulama şimdilik Türkçe olduğu için İngilizce belge düğme ve pencere
adlarını aynen (Türkçe) anıp yanına İngilizcesini yazıyor: 33 arayüz etiketinin
hepsi iki belgede de aynen geçiyor ve uygulamada (`index.html`, `js/`) gerçekten
var; bir ad uygulamada değişirse test iki belgenin de güncellenmesini ister.
Arama bölümündeki "Git" örneklerinin hepsini gerçek ayrıştırıcı
(`parseSearchQuery` ve gerçek `data/surahs.json`) bir hedefe çözüyor ve örnekler
ayet, sure, cüz ve sayfa hedeflerinin dördünü de kapsıyor (İngilizce belgede
`al-baqarah 255`, `juz 30`, `page 50` gibi, Türkçe belgede `Bakara 255`, `cüz 30`,
`sayfa 50` gibi yazılışlar kullanılıyor). İngilizce metinde, kod aralıkları,
tırnaklı metinler, arayüz etiketleri ve özel adlar atılınca Türkçe harf
(ğ ı İ ş) ve Türkçe işlev sözcüğü kalmıyor (aynı süzgeç Türkçe belgede 50'den
çok sözcük buluyor: süzgeç gerçekten çalışıyor); hiçbir satır sayıyla
başlamıyor (satır kırılırken devam satırı "3. ayet" diye başlarsa GitHub bir
numaralı liste açar). Son olarak iki belge de arayüzün şimdilik yalnızca Türkçe
olduğunu söylüyor ve bu söz `index.html`'in `lang="tr"` olmasına bağlı:
İngilizce arayüz eklendiğinde bu notlar ve bu denetim bilerek güncellenir. 42
mutasyonun hepsi yakalandı (kaldırılan bölüm, madde, tablo satırı ya da ok
yönünün tersine çevrilmesi, bölünen paragraf, fazladan alt bölüm, değişen sayı /
dış adres / bağlantı hedefi / kod aralığı, İngilizce belgede Türkçe sözcüğe
çevrilen düğme adı, uygulamada yeniden adlandırılan düğme, ayrıştırıcının kabul
etmediği ya da hedef türünü değiştiren arama örneği, sızan Türkçe cümle ve harf,
eşsiz tırnak, silinen ya da bozulan dil anahtarı, sayıyla başlayan devam satırı,
silinen "yalnızca Türkçe" notu, `lang` değişen `index.html`); sekiz zararsız
değişiklik (yeniden kaydırılan ya da yeniden yazılan cümle, "e.g." yerine "for
example", geçerli başka bir arama örneği, Türkçe belgede satır birleştirme)
testi bozmadı.
Mimari rehber eklendikten sonra 1 mutasyon daha denendi ve yakalandı
(`README.tr.md`'den silinen rehber cümlesi: iki belgenin her bölümü aynı
bağlantıları taşımalı).
Sınır: test çevirinin doğruluğunu ve doğal olup olmadığını
bilemez; İngilizce metni bir insanın okuması gerekir.

**Katkı belgeleri de sınanıyor.** [`CONTRIBUTING.md`](CONTRIBUTING.md)
(İngilizce katkı rehberi), `.github/ISSUE_TEMPLATE/` altındaki sorun formları ve
`.github/PULL_REQUEST_TEMPLATE.md` dışarıdan gelecek kişilerin ilk gördüğü
yüzdür ve sessizce bozulur: GitHub bozuk bir sorun formunu hata vermeden
listeden düşürür, rehberdeki komut bir betik adı değişince eskir, Safari raporu
isteyen cümle Safari koşulduktan sonra da yazılı kalır.
`test/katki_belgeleri_test.mjs` (83 kontrol, < 1 sn) dokuz şeyi sınar: (1)
dosyalar var ve `ISSUE_TEMPLATE/` klasöründe yalnız YAML dosyaları var; (2) üç
sorun formu GitHub'ın form şemasına uyuyor: `yaml` paketiyle ve GitHub'ın
kullandığı YAML 1.1 kuralıyla ayrıştırılıyor (tırnaksız `Yes` / `No` mantıksal
değer olur), üst düzey anahtarlar, öğe türleri ve öznitelikleri, eşsiz `id` ve
etiketler, dropdown seçenekleri, `checkboxes`, `validations`, her formda en az
bir zorunlu alan ve farklı bir başlık öneki denetleniyor; doğrulayıcının kendisi
de bozuk örneklerle sınanıyor (yoksa hiçbir şeyi yakalamayan bir denetim
olabilirdi); (3) `config.yml` şemaya uyuyor ve depoda olan bir dosyaya
bağlanıyor; (4) şablonlardaki her adres bu depoya ya da yayın sitesine çıkıyor
ve `/blob/main/<dosya>` bağlantılarının dosyası var; (5) test raporu formu
`TEST_FOYU.md` ile tutuyor: anılan kart kodları föyün sonuç tablosunda var, dört
sonuç kodu (G K Y ?) anlatılıyor, föyün "Durum" paragrafı ile "Sonuç tablosu"
bölümü gerçekten var, föy de formun adını anıyor; (6) `CONTRIBUTING.md`'de
beklenen bölümler, komutlar (`cd test` / `npm ci` / `npm test`, `python3 -m
http.server`), iş akışındakiyle aynı Node sürümü, gerçek test adlarıyla `--only`
örnekleri, depoda var olan her ters tırnaklı yol ve gerçek bölüm / form / iş
akışı adları; (7) PR şablonunda işaretsiz onay kutuları, `npm test` ve var olan
dosya adları var, göreli bağlantı yok (PR gövdesinde çözülmez); (8) dürüstlük:
"yalnızca Türkçe" notları `index.html`'in `lang="tr"` olmasına bağlı (İngilizce
arayüz eklendiğinde bu denetim bilerek güncellenir) ve rehberin "Test on real
devices and browsers" maddesi (en çok Safari, masaüstü Firefox ve ekran okuyucu
raporu istiyor) föyün "Durum" paragrafıyla tutuyor: föy bunlardan birinin
koşulduğunu söylerse test, maddeden onu çıkarmanızı ister (paragraf yan tümce
yan tümce okunuyor: "masaüstü Firefox koşuldu, Safari koşulmadı" Safari'yi hâlâ
eksik sayar); (9) İngilizce metinde (rehber, formlar, şablon) Türkçe harf ve
Türkçe işlev sözcüğü yok ve hiçbir satır sayıyla başlamıyor. 68 mutasyonun 64'ü
yakalandı (bozuk sorun formu: eksik `description` ya da `options`, yanlış öğe
türü, yinelenen `id` ya da etiket, tırnaksız `Yes`, `validations`'lı
`checkboxes`, aralık dışı `default`, `None` seçeneği, boşluklu `id`,
`markdown`'a `id`, sekme girintisi, zorunlu alansız form, aynı adlı iki form;
bozuk `config.yml`: boş sorunun kapatılması, silinen `about`, bilinmeyen
anahtar, var olmayan dosyaya bağlantı; dış adres, başka depoya giden adres, ölü
föy bağlantısı; föyde olmayan kart kodu, anlatılmayan `?` sonuç kodu, değişen
alan kimliği, kalkan "Durum" anışı, formun adını anmayan föy; rehberde silinen
bölüm, `npm install`, değişen port, klon adresi, Node sürümü ya da koşucu
seçeneği, var olmayan test adı ve depo yolu, yanlış bölüm / form / iş akışı adı,
ölü ya da kalkan bağlantı, sayıyla başlayan satır, yeniden adlandırılan madde,
değişen sunucu adı; rehberde ve formda kalkan "Turkish only" notu; rehberde,
formda ve PR şablonunda sızan Türkçe cümle ya da harf; PR şablonunda 8'in altına
inen kutu sayısı, önceden işaretli kutu, silinen test komutu, göreli bağlantı,
kapanmayan HTML yorumu, yanlış belge adı; İngilizce arayüze geçmiş `index.html`;
föyün "Durum" paragrafında koşuldu sayılan Safari ya da masaüstü Firefox, kalkan
"ekran okuyucu" ibaresi; klasöre giren YAML olmayan dosya ya da geçersiz yeni
form); dört zararsız değişiklik (rehbere yeni bölüm, yeniden yazılan cümle,
forma isteğe bağlı alan, klasöre geçerli yeni form) testi bozmadı.
Mimari rehber eklendikten sonra 2 mutasyon daha denendi: katkı rehberinin
başvurduğu "Adding a module" başlığı rehberde yeniden adlandırılınca test
başarısız oldu, katkı rehberine zararsız bir cümle eklemek testi bozmadı.
Sınır: test,
GitHub'ın formları gerçekte nasıl gösterdiğini bilemez (şemayı GitHub'ın
belgelerinde okunduğu hâliyle uygular); formlar depoya girdikten sonra "New
issue" ekranına bir kez elle bakmak gerekir. Formlar `bug`, `test-report` ve
`translation` etiketlerini ister; GitHub depoda olmayan etiketi eklemez, bu
etiketleri depo sahibi oluşturmalıdır (yalnız `bug` GitHub'ın varsayılan
etiketlerindendir). Test ayrıca rehberdeki kuralların (katkı lisansı, veri ve
bağımlılık kuralları, yanıt süresi sözü) yerinde olup olmadığını bilemez; onları
depo sahibi belirler.

**Mimari rehberi de sınanıyor.** [`ARCHITECTURE.md`](ARCHITECTURE.md),
yukarıdaki "Modül haritası"nın dışarıdan gelecek geliştiriciler için kısa
İngilizce özetidir ve bu tür özetler sessizce eskir: modül eklenir, rehber eski
haritayı anlatmayı sürdürür; "kütüphane modülleri uygulama modüllerini içe
aktarmaz" cümlesi bir `import` eklenince yalan olur; veri tablosu yeni bir
`data/` dosyasını bilmez; önbellek adı değişir, rehberde eskisi kalır.
`test/mimari_rehber_test.mjs` (170 kontrol, < 1 sn) rehberin sayılabilir her
iddiasını gerçek kodla karşılaştırır: (1) yapı: tek `# ` başlığı, sabit "## " /
"### " sırası, tablo dışı satırlar 80 sütunu aşmıyor, sekme ve satır sonu
boşluğu yok, hiçbir kod aralığı satır sonuna bölünmüyor, rehber 400 satırı
aşmıyor; "Repository map" kökteki her klasörü ve `.html` / `.js` / `.json`
dosyasını anıyor, rehber kökteki her `.md` belgesine bağlanıyor; ters tırnakla
anılan her depo yolu depoda var, her göreli bağlantı bir dosyaya çözülüyor; (2)
"Modules" bölümündeki beş grup `js/` altındaki her dosyayı tam bir kez sayıyor
(kütüphane grubu `LIBRARY_MODULES` ile, öteki dördü `APP_MODULES` ile aynı
küme); (3) bağımlılık kuralları gerçek içe aktarma grafiğine karşı: her `import`
tek biçimde ve var olan bir dosyaya gidiyor, dinamik `import()` ile varsayılan /
yıldızlı ihraç yok, dosya başına en fazla bir `export { }` bloğu var ve o
dosyanın son ifadesi; `state.js` ile `html.js` hiçbir şey içe aktarmıyor, kimse
`app.js`'i içe aktarmıyor, kütüphane modülleri yalnız `html.js`'e ve
birbirlerine bağlanıyor, grafikte tam bir döngü (Tarjan) var, üyeleri rehberin
saydığı modüllerle aynı ve hepsi uygulama modülü; döngünün güvenli olduğunun
kanıtı, rehberin de andığı `test/modul_siniri_test.mjs` (her modülü ayrı süreçte
ilk modül olarak yüklüyor); (4) başlangıç: `index.html` üç klasik betiği ve en
sonda tek modül betiği `js/app.js`'i yüklüyor, `app.js` yalnızca `main()` ve
`registerServiceWorker()`'ı bildiriyor, her `setup*` işlevi çağrılıyor, veriler
`Promise.all` ile paralel yükleniyor; (5) veri tablosu: `data/` altındaki her
dosya ve klasör tabloda tam bir kez geçiyor, "start-up" satırları `app.js`'in
`loadJSON` listesiyle aynı, tembel yüklenen dosyayı "Loaded" sütunundaki modül
gerçekten çekiyor ve `app.js` açılışta yüklemiyor, "Made by" sütunundaki betik
var ve dosyanın adını anıyor, betiği olmayan satırı hiçbir `tools/*.py` anmıyor,
`tools/` altındaki her betik rehberde anılıyor; (6) `sw.js`, CI ve test koşucusu
rehberin anlattığı gibi: üç önbelleğin adı rehberde aynen yazılı, ses sunucusu,
ses ve veri için "cache first", kabuk için "network first" dalları, kurulumda ve
etkinleşmede olanlar, "ASLA değiştirmeyin" uyarısı, kota temizliği ve `Range`
istekleri, `PRECACHE_URLS`'in her açılış verisini içermesi, CI'nin her çekme
isteğinde ve `main`'e her push'ta `npm test` çalıştırması, koşucunun her
`*_test.mjs` dosyasını ayrı süreçte çalıştırması; (7) erişilebilirlik: bölümde
anılan her modül var ve başka bir modülce içe aktarılıyor (ölü modül
anlatılmıyor), `#nav-announcer` ile `#ayah-nav` gerçekten var, "roving tabindex"
modülleri gerçekten `tabindex` yönetiyor, `modal-odak.js` Tab'ı içeride tutuyor;
(8) ters tırnakla anılan işlev, değişken ve işaret adları (`LineRenderer`,
`showPage`, `pageCache`, `requestId`, `setupArama`, `// <ezber-picker>` ...)
kodda var, her `goTo*` işlevi `showPage`'i çağırıyor; (9) rehber öteki
belgelere, `CONTRIBUTING.md` / `README.md` / `README.tr.md` / bu belge rehbere
bağlanıyor, rehberin çift tırnakla andığı her Türkçe ad (örneğin "Modül
haritası") gerçek bir başlık ya da bir arayüz adı; İngilizce metinde Türkçe harf
ve Türkçe işlev sözcüğü yok (aynı süzgeç bu belgede 50'den çok sözcük buluyor:
süzgeç gerçekten çalışıyor); ayrıştırıcıların (başlık, madde, tablo, alıntı,
Tarjan) kendisi bozuk örneklerle sınanıyor.

Rehberi kodla karşılaştırırken ilk taslakta kodla uyuşmayan birkaç cümle bulundu
ve düzeltildi (örneğin kütüphane modüllerinin neye bağlanabildiği, CI
tetikleyicilerinin anlatımı, ses önbelleği satırı). 116 mutasyonun hepsi
beklenen sonucu verdi. 106'sı yakalandı: bozulan yapı (başlık, 80 sütun, sekme,
satır sonuna taşan kod aralığı, ölü bağlantı, var olmayan yol); bozulan modül
grupları (gruptan çıkan, iki grupta duran ya da yanlış gruptaki modül); koda
sokulan kural ihlalleri (`state.js` ya da `html.js`'in içe aktarma yapması,
`app.js`'i içe aktaran modül, uygulama modülüne bağlanan kütüphane modülü,
ikinci döngü, döngüye katılan yeni modül, varsayılan ihraç, ikinci ya da dosya
sonunda olmayan `export` bloğu, dinamik `import()`) ve rehberde bu kurallara
karşılık gelen cümlelerin bozulması; başlangıçta fazladan ya da yer değiştirmiş
betik, kalkan `setup*` ve `showPage` çağrıları; veri tablosunda eksik, fazla ya
da yanlış satır ve "Loaded" / "Made by" hücresi; `sw.js`'te değişen önbellek
adı, ses sunucusu ve strateji, kalkan ısıtma, "ASLA" uyarısı ve kota temizliği,
kurulumda açılmayan `DATA_CACHE`; CI'de kalkan tetikleyici ve değişen komut;
kalkan erişilebilirlik kimlikleri ve Tab tuzağı; yeniden adlandırılan çapa
adları; kalkan ya da yanlış belgeler arası bağlantı ve alıntı; sızan Türkçe
cümle ve harf. 10 zararsız değişiklik testi bozmadı: rehbere yeni paragraf,
yeniden yazılan cümle, değişen tablo açıklaması, `LIBRARY_MODULES`'a ve rehbere
doğru kaydedilen yeni kütüphane modülü, `sw.js` ya da `app.js`'e yorum, "Where
to look" tablosuna yeni satır, `README.md`'ye cümle, yeniden sıralanan veri
satırları, "Made by" hücresine açıklama. Karıştırma denemesi bir boşluk gösterdi
ve kapatıldı: kurulumda `DATA_CACHE` açıldığını denetleyen ifade kurulum
işleyicisinin dışındaki bir işlevi de tarıyordu, bu yüzden kurulumdan o satır
silinince test yine geçiyordu; şimdi yalnızca işleyicinin gövdesine bakıyor.

Sınır: test sayılabilir iddiaları (ad, yol, yön, strateji, sayı) sınar;
anlatımın açıklığını, İngilizcenin doğallığını ya da yeni gelen birinin
rehberden kodu gerçekten anlayıp anlamadığını bilemez -- İngilizce metni bir
insanın okuması gerekir. Uygulamanın gerçek tarayıcıda açılması bu testin
kapsamında değil (Node + jsdom).

**Lisans ve telif belgeleri de sınanıyor.** `test/lisans_test.mjs` (139 kontrol),
bu belgelerin depoyla uyumunu denetliyor: `LICENSE` tanınan bir lisans metni ve
resmi metinle birebir (GPL-3.0 ve Apache-2.0 için SHA-256; MIT için şablon) ve
`README.tr.md` ile `README.md`'deki lisans adıyla aynı; `vendor/` altındaki her dosya
`THIRD_PARTY_NOTICES.md`'de anılıyor, HarfBuzz ("Old MIT"), Brotli ve
DigitalKhatt bildirimleri tam metniyle var, ikili dosyalar (`hb.wasm`,
`decompress.wasm`) bildirim gerektiren kodu gerçekten içeriyor; `data/`,
`audio/`, `fonts/`, `icons/` ve `tools/raw-data/` altındaki her dosya
`VERI_KAYNAKLARI.md`'de kayıtlı (yeni bir veri dosyası eklenip kaynağı
yazılmazsa test başarısız olur); belgedeki sayılar (konu sayıları, sure bilgisi
başlık dağılımı) ve eûzü kliplerinin etiketlerinden yapılan alıntılar veriyle
tutuyor; `data/tafsir-saadi.json`, belgede sabitlenen SHA-256 özetiyle aynı
(QuranEnc.com'un "değişiklik yapmama" şartı); altbilgideki "Kaynaklar ve
lisanslar" bağlantısı var ve depoda olan `VERI_KAYNAKLARI.md`'ye gidiyor;
Sa'dî tefsirinin uygulamadaki atfı (adres, sürüm, görünen cümle) belgelerdeki
ifadeyle tutuyor ve belgeler atfın "yok" olduğunu iddia etmiyor (aşağıya
bakın); `CONTRIBUTING.md`'nin "License of contributions" bölümü ve PR şablonu
`LICENSE`'taki lisansı söylüyor (katkı aynı lisansla yayımlanır; veri, ses ve
yazı tipi dosyalarının kendi şartları var); belgelerde (katkı belgeleri, mimari
rehber ve sorun formları dahil) e-posta adresi yok. 43 mutasyonun hepsi yakalandı (ikisi
`readme_test.mjs` tarafından): silinen ya da bozulan `LICENSE`, değişen lisans
adı, bozulan ya da eksilen README / bildirim paragrafları, ağaçtan çıkan
satırlar, bildirimsiz yeni `vendor/` dosyası, kaydı olmayan yeni veri / ses /
yazı tipi dosyası, değişen tefsir dosyası ya da yanlış özeti, yanlış konu
sayısı, başlık dağılımı ya da ID3 alıntısı, bozuk özet tablo, sızan e-posta
adresi, silinen / yanlış dosyaya giden / sırası değişen altbilgi bağlantısı,
`flex-wrap`'siz CSS.
Belgeler ayrıldıktan sonra, `README.md` ve `GELISTIRICI.md`'yi okuyan hâliyle bu
testin 14 mutasyonu daha denendi ve hepsi yakalandı (kullanıcı belgesinin lisans
bölümünden değişen ya da silinen ifadeler, bu belgede bozulan ağaç / açık işler
/ "Kaynağa atıf" paragrafı, iki belgede sızan e-posta adresi -- denemede uydurma
bir adres kullanıldı). Kullanıcı belgesi iki dile ayrıldıktan sonra, İngilizce ve
Türkçe README'nin lisans bölümleri için 13 mutasyon daha denendi ve hepsi
yakalandı (değişen lisans adı, bozulan telif satırı, değişen Corpus ya da
QuranEnc adresi, silinen "hukuki görüş değildir" cümlesi, değişen atıf cümlesi
ya da "doğrulanmadı" notu, "kapsamında DEĞİL" / "are NOT covered by"
ifadesinin bozulması, anılmayan "Kaynaklar ve lisanslar" bağlantısı, her iki
belgede sızan e-posta adresi).
Katkı belgeleri eklendikten sonra 6 mutasyon daha denendi ve hepsi yakalandı
(katkı rehberinde sızan e-posta adresi, `GPL-3.0-only`'ye çevrilen lisans adı,
silinen "right to submit it under that license" cümlesi; PR şablonunda silinen
lisans adı ve sızan e-posta adresi; sorun formunda sızan e-posta adresi --
denemede uydurma adresler kullanıldı).
Mimari rehber eklendikten sonra 1 mutasyon daha denendi ve yakalandı (rehberde
sızan e-posta adresi -- denemede uydurma bir adres kullanıldı).

**Tefsir atfı da sınanıyor.** `test/tafsir_atif_test.mjs` (88 kontrol, ≈ 7-10
sn): kredi verisi (çeviri adı ve dili, kaynak adı `QuranEnc.com`,
`https://quranenc.com` altında adres, sürüm numarası; tam beş anahtar) ve
üretilen satır (görünen cümle birebir; iki öğe ve dört düğüm; bağlantının
`target`/`rel` öznitelikleri ve başka hiçbir öznitelik taşımaması, yani
saklanmamış ve klavyeyle erişilebilir olması; kopya dönmesi; beş alanın
kaçışlanması); ayet panelinde verideki 6236 ayetin hepsi için içerik "metin +
atıf" (metin yoksa "bulunamadı", atıfsız), 1739 farklı metnin hepsinde atıf
DOM'da üst düzey son kardeş ve atıf çıkarılınca kalan DOM metnin kendi
DOM'uyla birebir aynı; kablolama (`ayah-panel.js`'te yalnızca metin dalında,
`arama.js`'te yalnızca tefsir bölümünde ve başlığın hemen altında; iki
dosyada aynı kaynak kimliği); gerçek `index.html` ve `arama.js` ile jsdom'da:
tefsir yüklenmeden, yüklenirken ve yüklenemeyince atıf yok, yüklenince tefsir
bölümünde tek, diğer bölümlerde yok, "Tümünü gör"/"Daralt" sonrası da tek,
tefsirde sonuç yoksa yok, bağlantıya tıklamak aramada gezinme yapmıyor ve
tıklamayı iptal etmiyor; CSS (biçim var, gizlenmemiş, sınıf adı işaretlemeyle
aynı). Kapanan panelden atfın metinle birlikte kalkması
`tefsir_sekme_aria_test.mjs`'te; renk kontrastı (yazı ve bağlantı, panel ve
modal zemininde, en az 4,5:1) `erisilebilirlik_test.mjs`'te CSS'in kendisinden
hesaplanıyor; belge ile kod arasındaki tutarlılık (adres, sürüm, görünen cümle,
"doğrulanmadı" notu, atfın "yok" denmemesi) `lisans_test.mjs`'te. 72
mutasyonun hepsi yakalandı (48'i bu testte, 17'si `lisans_test.mjs`'te, 3'ü
`erisilebilirlik_test.mjs`'te, 2'si `tefsir_sekme_aria_test.mjs`'te, 1'er
tanesi `tafsir_dil_test.mjs` ve `readme_test.mjs`'te): değişen ad, adres ya da
sürüm; silinen `target`/`rel`; eklenen `hidden`, `aria-hidden` ya da
`tabindex="-1"`; kopya vermeyen kredi; kaçışsız değerler; metin yokken, "yakında
eklenecek" ekranında, tefsir yüklenirken ya da yüklenemeyince atıf; atfın
metnin önüne konması, iki kez eklenmesi, başlığın üstüne, satırların ya da
notun altına, başka bir bölüme ya da bir düğmenin içine konması; tıklamayı
iptal eden işleyici; kapanınca silinmeyen atıf; altı çizgisi kalkan bağlantı,
gizlenen, çok açık renkli ya da 10 px atıf, odak halkasının kalkması; koddaki
sürüm ya da adresin belgelerden ayrışması, belgelerde "atıf yok" cümlelerinin
geri gelmesi, "doğrulanmadı" notunun silinmesi. Satır Yama 39'da QuranEnc'in
kalıbına getirilirken 146 mutasyon daha denendi (aşağıda, "Sa'dî tefsirinin
atıf satırı da aynı kalıpta").

**Elle test föyü de sınanıyor.** [`TEST_FOYU.md`](TEST_FOYU.md) gerçek cihazda
elle koşulan bir belge olduğu için kodla ve bu belgedeki kontrol listeleriyle
sessizce ayrışabilir; `test/foy_test.mjs` (34 kontrol, < 1 sn) bu ayrışmayı
yakalar (föyü çalıştırmaz): kart yapısı (bölümler A-G, kartlar `X<n>` ve 1'den
boşluksuz numaralı, her kartta Kaynak ve Gerekir satırı, en az 2 numaralı adım,
en az bir "Beklenen" maddesi); kapsam (yukarıdaki iki kontrol listesinin HER
maddesi en az bir kartta, kartların "ER-n", "PW-n" ve "README: başlık"
başvuruları gerçek ("README: başlık", Türkçe README'nin (`README.tr.md`) başlığıdır);
"Kaynak maddeleri" tablosu her numarayı maddenin ilk
sözcüklerine bağlıyor, yani listeye madde araya girip numaralar kayarsa kartlar
sessizce yanlış maddeye bağlı kalmaz); «...» ile yazılan uygulama metinlerinin
hepsi `index.html`, `sw.js` ya da `js/` altında geçiyor (yorumlar hariç; yorum
süzgeci bir kanarya denetimiyle sınanıyor); `...` ile yazılan başvurular gerçek
(`#kimlik`, `sw.js`'ten türetilen önbellek adları, dosya yolları, `aria-*`,
`lang` ve `tabindex` öznitelikleri, ses sunucusu adresi, "kotanın %80" eşiğinin
`AUDIO_HIGH_WATER` ile aynı olması); "Gerekir" terimleri bilinen sözlükten;
sonuç tablosu boş bir form (her kart için bir satır, Sonuç ve Not hücreleri boş:
doldurulmuş bir kopya depoya girmesin) ve rapor şablonunun alanları tam; belge
bağları (iki kontrol listesi ve `README.tr.md`'nin "Bilinen sınırlar" bölümü föye
bağlanıyor); GitHub'da yanlış görünecek şeyler yok (gizlenen çıplak `<etiket>`;
satır başında ya da girintili "1. sayfa" gibi sayı ya da madde işaretine
benzeyip iç içe liste yapan satırlar: adımlar ve maddeler sayıyla başlamaz,
satır kırılırken de devam satırı sayıyla başlamaz). 108 mutasyonun (85 bozucu,
23 masum) hepsi beklendiği gibi sonuçlandı. Bozucuların hepsi beklenen iletiyle
yakalandı: listeye ER-28 ya da PW-5 eklenip kart eklenmemesi, araya madde girip
numaraların kayması, silinen ER-27, tekrarlanan ya da atlanan kart ve adım
numaraları, yanlış bölümde kart, eksik Gerekir ya da Beklenen, yer değiştiren ya
da çok kısa etiketler, kodda değişen ya da yalnızca yorumda kalan arayüz metni
(JS satır / blok yorumu, HTML yorumu), yeniden adlandırılan kimlik, önbellek adı
ya da dosya, değişen kota eşiği, sözlükte olmayan terim, dolu sonuç hücresi,
silinen sonuç satırı, kopan belge bağları, çıplak `<Sure>`, sayıyla başlayan
adım ya da madde, sayıyla ya da "- " ile başlayan girintili devam satırı, alıntı
bloğu. Masum değişikliklerin hiçbiri yanlış alarm vermedi: yeni kart ve madde
eklemenin doğru sırası, yeniden yazılan "Beklenen", NFD, CRLF ve BOM'lu
dosyalar, dizgede `//` ya da `/*`, düzenli ifadede tırnak, iç içe şablon, satır
ortasındaki "50. sayfa". Sınırı: test föyün gerçek cihazda ne vereceğini
bilemez; kartın anlattığının listedeki maddenin anlamıyla uyumunu (yalnızca
maddenin başını) ve föydeki ses sunucusu adının yazım hatasını (yalnızca doğru
yazımın kodda olduğunu) denetlemez. Kullanıcı belgesi iki dile ayrıldıktan sonra
3 mutasyon daha denendi ve hepsi yakalandı (föye bağlanmayan `README.tr.md`,
`README.tr.md`'ye bağlanmayan föy, Türkçe README'de olmayan bir "README: başlık"
kaynağı).

**Arayüz dili de sınanıyor.** `test/i18n_test.mjs` (103 kontrol, ≈ 1-2 sn; Node
ve jsdom), "Arayüz dili"nin sessizce bozulabilecek yerlerini bekler: Türkçe
tablo ile `index.html` ayrışabilir (biri düzeltilir, öteki unutulur) ve "Türkçe
arayüz değişmedi" sözü yalan olur; biri `index.html`'e işaretsiz bir Türkçe
metin ekler ve İngilizce arayüzde sessizce Türkçe kalır; İngilizce tablo eksik
ya da fazla anahtar taşır, Türkçenin kopyası olur ya da `{ad}` imlerini bozar;
dil seçiminin önceliği ya da uygulanışı (tr -> en -> tr) bozulur. Altı grup: (1)
tablolar: iki dilde aynı anahtarlar aynı sırada, anahtar biçimi `alan.ad`,
tekrar eden anahtar yok, değerler boş değil ve baş/son boşluk taşımıyor, `{ad}`
imleri aynı, İngilizcede Türkçe harf yok, İngilizce Türkçenin kopyası değil (iki
dilde de aynı yazılan altı terim istisna listesinde), 29 harf adı iki dilde de
birbirinden ayrı; (2) `index.html`: her işaretin anahtarı iki tabloda var,
işaretli öğe yalnız metin taşıyor, Türkçe metin Türkçe tabloyla aynı, bilinmeyen
`data-i18n*` özniteliği yok, işaretsiz Türkçe metin ya da öznitelik kalmadı
(Arapça ve `JS_MANAGED`'daki sekiz öğe hariç; listedeki her öğenin yazan satırı
hâlâ kodda), tablodaki her anahtar kullanılıyor, `js/` altındaki her
`t("anahtar")` çağrısı tabloda var; (3) saf mantık: `withAblative` (1..999'un
eki, sayının son okunan sözcüğünden ses kurallarıyla çıkarılan ekle aynı),
`normalizeLang` (16 girdi),
`detectLang` (14 durum: öncelik adres > depolanan > tarayıcı > Türkçe), `t()`
(yedek sırası, `{ad}` doldurma, `$&` gibi dizilerin yorumlanmaması,
`constructor` gibi prototip adlarının işlev döndürmemesi); (4) DOM'a uygulama,
gerçek `index.html` üzerinde: Türkçe uygulamak çıktıyı bayt bayt aynı bırakıyor,
tr -> en -> tr bayt bayt aynı, İngilizcede her işaret İngilizce ve görünen
metinde Türkçe harf kalmıyor, JS yönetimli öğelere dokunulmuyor; `setLang`,
`initLanguage` (öncelik, `?lang=`'in depolanmaması, bozuk ya da erişilemeyen
`localStorage`, beklenmedik hata) ve `setupLangSwitch` (bağlama, tek seferlik
bağlama, tıklama başına bir olay, `aria-pressed`); (5) bağlantılar: `app.js`
`initLanguage`'i `main()`'in ilk işi olarak çağırıyor, `sw.js` üç dosyayı
önbelleğe alıyor, üç dosya `LIBRARY_MODULES`'ta, `i18n.js` yalnız iki tabloya
bağlı, belgelerde bölümler var ve `t()` çağıran modüllerin sayısı ile adları
belgede doğru (koddan sayılıyor); (6) yardımcıların (işaretsiz metin tarayıcısı,
`t()` anahtarı çıkarıcı) kendi sınamaları. Denetimler metnin kendisini değil
tablodaki karşılığını bekler: bir çevirmen İngilizce bir ifadeyi düzeltince test
kırılmaz.

79 mutasyonun hepsi beklenen sonucu verdi (betik depoda değil). 65 bozucu
değişikliğin hepsi yakalandı: bir anahtarı silmek, iki anahtarın sırasını
değiştirmek, İngilizce değerde Türkçe harf, Türkçenin kopyası, tek tabloda
`{n}`, yinelenen anahtar, boş değer, ölü ya da biçimsiz anahtar, birbirine
benzeyen iki harf adının aynı olması; `index.html`'de işaretsiz Türkçe metin ya
da `aria-label`, bilinmeyen anahtar ya da `data-i18n-*` özniteliği, sessizce
değişen Türkçe metin, işaretli öğede alt öğe, kaldırılan işaret (metin,
`<title>`, `meta`), `<html lang="en">`, işaretlenen ya da yazma kodu değişen JS
yönetimli öğe; `i18n.js`'te öncelik sırasının bozulması, `AUTO_DETECT = true`,
açılışta seçimin depolanması, olayın ya da `<html lang>`'in yazılmaması,
`aria-pressed`'in güncellenmemesi, boşluğun korunmaması, `lang` özniteliğinin
izlenmemesi, `content` ve `placeholder` özniteliklerinin çevrilmemesi, Türkçe
yedeğin ya da `{ad}` doldurmanın kalkması, prototip adları, küçük harfe
çevirmenin ya da bölge ekini ayırmanın kalkması, çift bağlama, `initLanguage`'in
hatayı yutmaması ve düğmeleri bağlamaması, `localStorage`'ı okuyan ya da yazan
kodun korumasız olması, desteklenmeyen dilin kabulü, `persist`'in yok sayılması,
depolama ve olay adlarının değişmesi; `sw.js`'ten, `app.js`'ten ya da
`LIBRARY_MODULES`'tan kalkan satırlar, `i18n.js`'in `html.js`'e bağlanması, yeni
bir ihraç, belgelerde eksilen anma. 12 zararsız değişiklik testi bozmadı (yorum,
doğru eklenen yeni metin, tablo dosyasına yorum ve boş satır, aynı anahtarla
ikinci öğe, işaretsiz Arapça metin ya da simge, belgeye paragraf, İngilizce
ifadelerin düzeltilmesi). İki değişiklik davranışı hiç değiştirmediği için
(eşdeğer mutant) ayrıca sayıldı: `String.prototype.replace` işlevin döndürdüğünü
zaten dizgeye çevirir; `readStoredLang` ve `storeLang` `storageOf`'u zaten kendi
`try` bloklarında çağırır. Mutasyon çalışması iki boşluk gösterdi ve kapatıldı:
ilk sürüm İngilizce ifadelerin kendisini bekliyordu (çevirmen bir kelimeyi
düzeltince kırılırdı) ve `initLanguage`'in düğmeleri bağlamasını hiçbir kontrol
sınamıyordu.

Gerçek tarayıcıda bir kez ayrıca denendi (Playwright ile Chromium, yerel sunucu;
betik depoda yok): Türkçe varsayılan açılış, değişmemiş orijinal siteyle bayt
bayt aynı ekran görüntüsü, aynı başlık, görünen metin, 258 öznitelik ve `lang`
değerleri veriyor (390 ve 1280 px genişlikte) ve konsol temiz; `?lang=en`
açılışı hatasız, İngilizce başlık, etiket ve modal metinleriyle görünüyor;
çalışma anında en -> tr geçişi sayfayı orijinalin imzasına döndürüyor, tr -> en
ilk İngilizce imzayı veriyor; servis worker üç yeni dosyayı önbelleğe alıyor ve
çevrimdışıyken `/?lang=en` İngilizce açılıyor.

Sınır: test mantık ve tutarlılığı sınar; İngilizce metnin kalitesini (anlam,
ton, terim seçimi), gerçek ekran okuyucudaki okunuşunu ve Firefox ile
Safari'deki davranışı sınamaz; yavaş bağlantıda açılıştaki kısa Türkçe görünüm
de ölçülmedi.

**Ezber ve Oynat metinleri iki dilde de sınanıyor.** Bu metinler `t()`'ye
geçtiğinde Türkçe beklentiler eski testlerde yazılı olarak kaldı; aynı
dosyalara İngilizce (`?lang=en`) geçişi eklendi: `test/ezber_klavye_test.mjs`
(Oku / Yaz duyuruları, ipucu, Ezber düğmesi), `test/ezber_aralik_test.mjs`
(aralık iletileri, sure adı), `test/ezber_secici_test.mjs` (sure satırları,
ayet sayısı, kârî adları) ve `test/erisilebilirlik_test.mjs` (Oynat
düğmesinin adı ve etiketin dili). İngilizce beklenen metin tablodan okunuyor
(`t()`), böylece çevirmen bir ifadeyi düzeltince test kırılmaz. Kaynaktan kod
çıkarıp çalıştıran düzenekler artık gerçek `t()` ve `surahName` alıyor.

112 mutasyon denendi (betik depoda yok): 84 bozucu değişikliğin hepsi
yakalandı, 28 zararsız değişiklik (24'ü İngilizce ifadenin düzeltilmesi) testi
bozmadı. İlk koşuda iki bozucu değişiklik sessizce geçti (sabit İngilizce kârî
adı ve Türkçe kârî adının değişmesi): kârî adı için yazılı Türkçe beklenti
yoktu; `ezber_secici_test.mjs`'e iki dilde kârî adı kontrolü eklendi ve ikisi
de yeniden denendi.

Gerçek tarayıcıda bir kez ayrıca denendi (Playwright ile Chromium, yerel sunucu;
betik depoda yok): Türkçede Oynat adı, düğme metinleri, seçiciler, aralık
iletileri, Oku / Yaz duyuruları ve Oynat'a basınca geçen durum dizisi eski
sürümle birebir aynı; 390 ve 1280 px ekran görüntüleri aynı, yalnız 390 px ana
ekranda Ezber düğmesinin köşesinde 38 pikselde en çok 8/255'lik kenar yumuşatma
farkı var (nedeni düğme metninin açılışta yeniden yazılması; yazım kaldırılınca
fark sıfırlanıyor; gözle görünmüyor). `?lang=en` İngilizce, 320 px'te taşma yok,
konsol temiz.

**Sure ve cüz pencerelerinin metinleri de iki dilde sınanıyor.** `test/modal_liste_aria_test.mjs`, Sure penceresinin satır metinlerini,
ayet listesini açan düğmenin, ayet ızgaralarının ve ayet düğmelerinin adlarını ve Cüz / Hizb / Rub / Menzil satırlarını her dil için ayrı
bir ortamda kurup okuyor: Türkçe beklenen metin testte yazılı, İngilizce beklenen metin tablodan (`t()`) ve veriden (`nameSimple`);
sayfası bilinmeyen birim ("sayfa ?") ve İngilizcede Türkçe sözcük kalmadığı da sınanıyor. 51 mutasyon denendi (betik depoda yok): 42 bozucu
değişikliğin hepsi yakalandı, 9 zararsız değişiklik (5'i İngilizce ifadenin düzeltilmesi) testi bozmadı. Gerçek Chromium'da (38 kontrol)
Türkçe metinler ve erişilebilirlik ağacı eski sürümle birebir, 390 ve 1280 px'te pencere görüntüleri piksel olarak aynı çıktı; `?lang=en`
İngilizce, 320 px'te taşma yok, konsol temiz.

**Birim satırlarının eki ve yönü de sınanıyor.** Cüz / Hizb / Rub / Menzil
satırlarında iki eski hata vardı: ek her sayıda "'den" yazılıyordu (337 satırın
139'unda yanlış) ve Arapça sure adı ayet numarasıyla ekin arasında görünüyordu
(yön karışması). Eki artık `js/i18n.js` `withAblative` sayının okunuşuna göre
yazıyor, `.modal-item-arabic` de `unicode-bidi: isolate` ile ayrıldı.
`test/i18n_test.mjs` 1..999'un ekini sayının son okunan sözcüğünden ayrıca
hesaplıyor; `test/modal_liste_aria_test.mjs` Rub'un ilk beş satırını yazılı
metinle bekliyor ve ayırma kuralını `css/style.css`'te denetliyor. 54 mutasyon
denendi (betik depoda yok): 45 bozucu değişikliğin hepsi yakalandı, 9 zararsız
ya da davranışı değiştirmeyen değişiklik testi bozmadı. Gerçek Chromium'da
(64 kontrol) eski sürümde 337 satırın hepsinde ad numara ile ek arasındaydı,
yenisinde hiçbirinde değil; 390 ve 1280 px'te sure listesi, ayet ızgarası,
Ezber seçicisi ve arama satırı piksel olarak aynı, İngilizcede hiçbir şey
değişmedi, 320 px'te taşma yok, konsol temiz.

**Ayet adı yazan yerler de iki dilde sınanıyor.** `test/erisilebilirlik_test.mjs`
ayet panelinin işlevlerini (`wordMealRefLabel`, `openWordMealStructure`,
`closeWordMeal`) ve konum anonsunu, `test/ayet_gezgini_test.mjs` gezgin
düğmelerini iki dilde çalıştırıyor: Türkçe beklenen metin testte yazılı,
İngilizce beklenen metin tablodan (`t()`) ve `nameSimple`'dan. Gezgin testi,
dil değişince aynı sayfada düğmelerin yeniden kurulmasını ve düğme olmayan yere
tıklamanın hata vermemesini de denetliyor. 62 mutasyon denendi (betik depoda
yok): 49 bozucu değişikliğin hepsi yakalandı, 13 zararsız ya da davranışı
değiştirmeyen değişiklik testi bozmadı. Gerçek Chromium'da (52 kontrol) Türkçe
metinler eski sürümle birebir, panel açık ve kapalı görüntüleri 390 ve 1280
px'te piksel olarak aynı; `?lang=en`'de eski sürümden tek görsel fark panel
başlığı; 320 px'te en uzun İngilizce adda ("Al-Muddaththir 56") taşma yok,
konsol temiz.

**Tefsir bölümü de iki dilde sınanıyor.** `test/tafsir_atif_test.mjs` İngilizce
arayüzde verideki 1739 farklı metnin hepsinde içeriğin `lang="tr"`
sarmalayıcısı ve İngilizce etiketli atıf satırı olduğunu, sarmalayıcının metni
birebir taşıdığını ve her metin parçasının dilinin belli olduğunu denetliyor
(veri bunu her yerde kendisi söylemiyor: 26:123'te Arapça bloktan sonraki Türkçe
satırların bir kısmı işaretsiz). `test/tefsir_sekme_aria_test.mjs` İngilizce
arayüzde bölüm adını, düğmeyi ve açıp kapamayı gerçek panel işlevleriyle
çalıştırıyor. İngilizce beklenen metinler dil tablosundan. 59 mutasyon denendi
(betik depoda yok): 49 bozucu değişikliğin hepsi yakalandı, 9 zararsız
değişiklik testi bozmadı, biri (sarmalayıcıya fazladan sınıf) bilgi amaçlıydı ve
yakalandı. Gerçek Chromium'da (65 kontrol) Türkçe metinler, işaretleme ve
yerleşim eski sürümle birebir, açık tefsir görüntüleri 390 ve 1280 px'te piksel
olarak aynı; `?lang=en`'de metnin yerleşimi eskisiyle aynı ve 26:123'te eski
sürümde dili `en` görünen 18 Türkçe parça artık `tr`; 320 px'te taşma yok, konsol
temiz. Gerçek bir ekran okuyucuyla dinlenmedi.

**Arama penceresi de iki dilde sınanıyor.** `test/arama_ui_test.mjs` aynı adımları
Türkçe ve İngilizce arayüzde koşuyor (ilk ekran, hedef satırları, bölümler ve
sayaçlar, açıp daraltma, liste sınırı, tekil / çoğul, kısmi eşleşme, tefsir
düğmesi / yükleniyor / yüklenemedi / hazır, sonuçsuz ve Arapça sorgu, meal
yüklenemeyince). Türkçe beklentiler harf harf yazılı, İngilizceler dil tablosundan;
İngilizcede Türkçe arayüz metni kalmadığı ve `lang="tr"`'nin yalnız Türkçe metni
gösteren elemanlarda olduğu denetleniyor; ipucundaki örnekler iki dilde de gerçek
sorgu ayrıştırıcısıyla bir hedefe dönüşüyor. 154 mutasyon denendi (betik depoda
yok): 145 bozucu değişikliğin hepsi yakalanıyor, 9 zararsız değişiklik testi
bozmuyor (ilk turda üç boşluk çıktı: Arapça sorgunun durum satırı, sınırı aşan
bölümün "Tümünü gör" ve "Daha fazla göster" sayıları; testlere eklendi). Gerçek
Chromium'da (93 kontrol) Türkçe pencere, yükleniyor ve indirme hatası durumları
dahil, işaretleme ve durum satırıyla eski sürümle birebir, 390 ve 1280 px
görüntüleri piksel olarak aynı; `?lang=en`'de ipucundaki dört örnek hedefe
gidiyor, metin parçalarının dili doğru, 320 px'te taşma yok, konsol temiz. Gerçek
bir ekran okuyucuyla dinlenmedi.

**Dile göre veri ve İngilizce kelime meali de sınanıyor.**
`test/lang_data_test.mjs` (63 kontrol, ≈ 0,5 sn; Node, sahte `fetch`) "Dile göre
veri"nin sessizce bozulabilecek yerlerini bekler: önbellek dil başına değil de
tek olursa ilk yüklenen dilin metni öbür dilde de görünür ve hata çıkmaz; aynı
dosya her çağrıda ya da aynı anda gelen iki çağrıda yeniden indirilir (1,8 MB);
başarısız bir indirme önbelleğe girer ve o dil oturum boyunca veri göstermez;
dosyası olmayan bir dil ya da `constructor` gibi bir ad çöker ya da boş döner;
argümansız çağrı dili `i18n.js`'ten almazsa çağıranlar yanlış dilin verisini
alır. Üç grup: (1) `createLangData`, sahte ağla: kurulum hataları, `fileFor`
(yedek dil, prototip adları), yüklenmeden önce `isReady` ve `get` (indirme
başlatmıyorlar), bir dili yükleme (tek indirme; öbür dil hazır DEĞİL),
eşzamanlı çağrılar (tek indirme, aynı söz), iki dilin ters sırayla gelmesi,
başarısız indirme (HTTP ve ağ hatası: önbelleğe girmiyor, sonraki çağrı yeniden
deniyor, eşzamanlı çağıranlar aynı hatayı görüyor), argümansız çağrının arayüz
dilini izlemesi, yükleyicilerin birbirinden bağımsızlığı; (2) `js/wordmeal.js`,
gerçek iki veri dosyası ve sahte `fetch`le: arayüz en iken
`data/word-meal-en.json`, tr iken `data/word-meal.json` isteniyor, sarmalayıcılar
hem argümansız hem dil argümanıyla çalışıyor, kartlar arayüz dilinin verisiyle
kuruluyor, boş kart iletisi arayüz dilinde, `.wbw-tr`'de `lang` yok; (3)
kablolar: yükleyici iki dosyayla kuruluyor, eski tek önbellek değişkenleri
kalmadı, `lang-data.js`'te modül düzeyinde değişken durum yok, Türkçe etiketin
ve boş kart iletisinin değerleri değişmedi (bu iki metin tabloya taşınmadan önce
düz Türkçe dizgiydi: "Türkçe arayüz değişmedi" sözü), ayet paneli bölüm
etiketini `t("wordmeal.label")` ile yazıyor.

`test/word_meal_en_test.mjs` (37 kontrol, ≈ 0,4 sn) İngilizce dosyanın bugün
`js/wordmeal.js` sözleşmesine uyduğunu, üretici betiği çalıştırmadan (QUL
dosyası depoda yok) ve betikten bağımsız ikinci bir yazımla (`data/mushaf.json`
ve `data/ayahs.json`) doğrular. Gerekçe: QUL'un ihracatı sözleşmeyi
kendiliğinden sağlamıyordu (her ayetin sonunda "(N)" yazan fazladan bir girdi,
6236 tane, ve 497 karşılıkta baş/son boşluk); betik bunları düzeltiyor, dosya
elle düzeltilirse ya da başka bir ihracattan yeniden üretilirse sözleşmeyi bozan
her şey burada kırılır. Beş grup: (1) biçim: sıkıştırılmış JSON bayt bayt aynı,
anahtarlar (sure, ayet, konum) sırasında ve tekrarsız, değerler boş olmayan,
kenar boşluksuz düz ASCII ve `<`, `>`, `&` yok (Ezber duyurusu dil işaretsiz
canlı bölgeye yazıyor); (2) sözleşme, 6236 ayetin hepsinde: her girdi gerçek bir
kelime konumunda, işaret konumunda girdi yok, her ayetin 1. konumu var,
karşılığı olmayan konumlar TAM OLARAK bilinen üçü (2:181:4, 8:6:5, 13:37:9) ve
liste betikteki listeyle aynı; (3) kartlar: `buildWordMealCards` 6236 ayetin
hepsinde bağımsız yazılmış beklenen kartlarla aynı sonucu veriyor; (4)
örnekler: Fâtiha 1:1, son girdi 114:6:3, Âyet'el-Kürsî'de 42. karşılığın "His
Seat" olması, dosyanın Türkçenin kopyası olmaması; (5) betik ve belgeler:
kaynak ve çıktı özetleri `VERI_KAYNAKLARI.md`'de yazılı, durum "Kısmen
doğrulandı" kalıyor, QUL'un lisans cümlesi, Corpus bağlantısı ve açık iş 11
duruyor, iki README dosyayı anıyor.

92 mutasyonun hepsi beklenen sonucu verdi (betik depoda değil; taban olan on
bir test önce temiz geçiyor). 81 bozucu değişikliğin hepsi yakalandı:
`createLangData`'da varsayılan dil dosyası şartının kalkması, dilin arayüzden
değil varsayılandan alınması (`fileFor`, `isReady`, `get` ve `load` için ayrı
ayrı), prototip adlarının dosya sayılması, bilinmeyen dilin Türkçe yedeğe
düşmemesi, bir dilin verisinin öbürüne sızması, sözün paylaşılmaması, başarısız
indirmenin ya da HTTP hatasının takılı kalması, indirilenin önbelleğe
yazılmaması, modül düzeyinde değişken durum; `wordmeal.js`'te yanlış ya da
Türkçe dosya, dil argümanını yutan üç sarmalayıcı, sabit Türkçe boş kart iletisi,
kaçırılmayan karşılık, `.wbw-tr`'ye `lang`, geri gelen tek önbellek değişkeni;
iki tabloda `wordmeal.*` anahtarının silinmesi, İngilizce değerin Türkçenin
kopyası ya da Türkçe harfli olması, Türkçe değerin sessizce değişmesi; ayet
panelinin etiketinin düz dizgiye dönmesi ya da yanlış anahtardan okunması;
`sw.js`'ten ve `LIBRARY_MODULES`'tan kalkan satırlar, İngilizce dosyanın önceden
indirilmesi; veride Arapça harf, silinen, olmayan ayete ait ya da ayetin kelime
sayısını aşan girdi, geri gelen ayet sonu işareti, bilinen üç boşluktan birinin
dolması, 1. konumun yokluğu, baş boşluk, çift boşluk, `<`, boş değer, bozuk
anahtar sırası, biçimli yazım, sondaki satır sonu, örneklerin değişmesi, Türkçe
dosyanın kopyası, özetin belgeden ayrışması; betikte bilinen üç konumdan birinin
ya da kaynak özetinin silinmesi; belgelerde özet tabloda yanlış durum ya da
silinen satır, `VERI_KAYNAKLARI.md` bölüm 4'te eksilen lisans cümlesi, Corpus
farkı, üç boşluktan biri ve eski özetler, bölüm 1'deki istisna, bölüm 10'daki
anmalar, açık iş 11; iki README'de dosyanın anılmaması, yalnız İngilizce
README'ye giren yeni sayı; `ARCHITECTURE.md`'de veri tablosu satırı, yanlış
"Made by" hücresi, `Modules` listesi; `GELISTIRICI.md` ağacındaki dört satır. 10
zararsız değişiklik testi bozmadı (üç yorum; iki İngilizce ifadenin ve bir
karşılığın başka geçerli bir İngilizceyle değişmesi; bölüm 10'daki iki anmadan
birinin kalkması, çünkü biri yeter; bölüm 4'te tarih; QUL cümlesinin başka
satırdan kırılması; belgeye paragraf). Bir değişiklik davranışı hiç
değiştirmediği için (eşdeğer mutant) ayrıca sayıldı: başarılı indirmede
`pending.delete(file)`'ı kaldırmak; `load` önce `cache.has`'a baktığı için
bekleyen girdi bir daha okunmuyor. Mutasyon çalışması testlerde bir boşluk
gösterdi ve kapatıldı: Türkçe etiketin ve boş kart iletisinin değerlerini hiçbir
kontrol sabitlemiyordu, yani Türkçe arayüz sessizce değişebilirdi.

Gerçek tarayıcıda bir kez ayrıca denendi (Playwright ile Chromium, yerel sunucu;
betik depoda yok; 31 denetim, hepsi geçti): Türkçe varsayılan açılışta ayet
paneli değişmemiş orijinal siteyle aynı HTML'i ve panel açıkken bayt bayt aynı
ekran görüntüsünü veriyor (390 ve 1280 px), konsol temiz; `?lang=en` ile bölüm
etiketi "Word by Word", 1:2'nin dört kartı İngilizce dosyayla birebir, konsol
temiz; 23 419 ayrı İngilizce karşılığın hepsi 390 ve 320 px genişlikte kartlara
sığıyor (en geniş kart 132 px, taşan yok); `?lang=en` ile "merciful" araması
kelime meali bölümünde 120 eşleşme veriyor; servis worker `lang-data.js`'i
kurulumda önbelleğe alıyor, iki kelime meali dosyasını almıyor, İngilizce dosya
ilk İngilizce panelden sonra önbelleğe giriyor (Türkçe dosya girmiyor) ve
çevrimdışıyken `/?lang=en` İngilizce kartlarla açılıyor. Aynı çalışma "Bilinen
sınırlar"ın dördüncü maddesini de doğruladı: çalışma anında en -> tr geçilince
açık panel kendini yeniden çizmiyor ve arama dizini ilk kullanımdaki dille kurulu
kalıyor (dil düğmesi olmadığı için bugün yalnız test koşullarında görülür).

Sınır: testler yapıyı, sözleşmeyi ve tutarlılığı sınar; karşılıkların
doğruluğunu (anlam, kayma), İngilizce metnin kalitesini, kaynağın kökenini ve
Firefox ile Safari'deki davranışı sınamaz. Kayma için yalnız üretici betiğin
sezgisel taraması var (sınırları betiğin başında ve "Kelime meali verisi"
bölümünde yazılı: kıt kelimelerdeki kaymayı görmez).

**İngilizce Konu Fihristi de sınanıyor.** `test/topics_en_test.mjs` (109
kontrol, ≈ 0,7 sn) İngilizce konu dosyasının bugün `js/topics.js` ve konu
penceresinin sözleşmesine uyduğunu, üretici betiği çalıştırmadan (QUL dosyası
depoda yok) doğrular. Gerekçe: İngilizce dosya Türkçe dosyayla AYNI yapıda olmak
zorunda (uygulama ikisini aynı kodla okuyor) ve açıklamalar `innerHTML` olarak
yazılıyor; dosya elle değiştirilirse ya da başka bir ihracattan yeniden
üretilirse bozulan her şey burada kırılır. On grup: (1) biçim: dosya
`JSON.stringify(veri, null, 1)` ile bayt bayt aynı, 2512 kayıt, her kayıtta tam
olarak on iki anahtar; (2) yapı Türkçe dosyayla aynı: kimlikler ve sıra, ana ve
ilişkili konular, bayraklar, ayetler, Arapça adlar; ad ve açıklama gerçekten
İngilizce (Türkçenin kopyası değil, Türkçe harf yok); (3) bütünlük: her başvuru
çözülüyor, ana konu zinciri döngüye girmiyor, açıklamalardaki etiketler yalnız
dört bilinen etiket ve sıralı kapanıyor; (4) adlar: kenar boşluğu, satır sonu,
sekme, `<`, `>`, `&` yok; ada göre yinelenen adlar TAM OLARAK bilinen üç ad;
ASCII dışı karakterler TAM OLARAK bilinen on iki karakter (ﷺ U+FDFA ve Ⱬ U+2C6B
dahil); QUL'un yazım hataları bilerek düzeltilmedi; (5) örnekler (Allah, Kıyamet
Günü, Kalp, Arınma ve alt konuları, altı arama çipi); (6) kategori etiketleri ve
metin tabloları: Türkçe değerler konu penceresinin eski sabit metinleriyle
birebir aynı, İngilizce değerler de sabit (bir İngilizce ifadeyi iyileştiren
yama testteki tabloyu da günceller); (7) dile göre yükleme, sahte `fetch` ile:
her dosya bir kez iniyor, diller karışmıyor, açık dil argümanı arayüz dilini
eziyor (arayüz İngilizceyken `loadTopicsData("tr")` Türkçe dosyayı indiriyor),
dizin dosya başına bir kez kuruluyor, başarısız indirme takılı kalmıyor; (8)
konu penceresi: gerçek `<topics-modal>` bloğu jsdom'da, iki dilde başlık, rozet,
düğme ve boş durum iletileri, Türkçe çıktı eskisiyle aynı; (9) kaynak
bağlantıları: `topics-modal.js`'te sabit Türkçe metin kalmadı, ayet paneli
etiketi ve sıralaması dile göre, aramanın ilk ekran çipleri `popularTopics()`
ile kuruluyor ve iki dilde aynı altı konuya gidiyor, İngilizce dizinde arama
çalışıyor; (10) betik ve belgeler: betiğin kaynak özeti ve sütunları,
`VERI_KAYNAKLARI.md` bölüm 6'nın özetleri, QUL'un lisans cümlesinin iki tarihli
okuması, Clear Quran uyarısı ve İngilizce dosyanın "Haklar" cümleleri, sayılar,
yazım hataları, özel karakterler, özet tablodaki "Kısmen doğrulandı", açık iş
12, iki README ve bu dosya: belgeler "doğrulandı" demeye başlarsa ya da
dürüstlük cümlelerini silerse test kırılır. Var olan testlerde değişenler:
`i18n_test` (konu penceresi başlığı artık `t("topics.title")`),
`topic_links_test` (modal bloğu `t`, `topicCategoryKeys` ve `topicCategoryLabel`
ile çalışıyor), `erisilebilirlik_test` (değişken adı), `sw_test`
(`data/topics-en.json` önceden indirilmeyen ikincil listede),
`word_meal_en_test` (QUL lisans cümlesini değiştirdi: bölüm 1 iki tarihli
okumayı yazıyor).

145 mutasyonun (betik depoda yok; her biri ilgili testlerle koşturuldu; taban
olan on beş test önce temiz geçti) 137 bozucu olanının hepsi yakalandı:
`js/topics.js`'te yanlış ya da Türkçe dosya, dil argümanını yutan dört
sarmalayıcı (`isTopicsDataReady`, `getCachedTopicsData`, `loadTopicsData`,
`getTopicsIndex`), dizinin dosya başına değil tek değişkende ya da her çağrıda
yeniden kurulması, geri gelen modül düzeyinde `let`, doğrudan `fetch`, kategori
etiketinin Türkçe sabit yazılması; konu penceresinde Türkçe sabit bölüm etiketi,
rozet ya da düğme metni, rozet sınıfının etikete bağlanması, açıklamanın ham
basılması; ayet panelinde sabit `tr` sıralama ya da Türkçe etiket; aramada
Türkçe çip listesi ve bir İngilizce çipin başka konuya gitmesi; iki metin
tablosunda silinen, kopyalanan ya da değişen değer; veride silinen kayıt, kaymış
kimlik, kopuk ana konu ya da döngü, kopuk ayet, açıklamada izinsiz etiket,
Türkçe metin, bozulan biçim, geri gelen satır sonu ya da sekme; betikte özet ve
sütunların ayrışması; belgelerde özet tabloda yanlış durum, silinen QUL cümlesi,
Clear Quran uyarısı ya da "bilerek düzeltilmedi" notu, eski özetler, yanlış
kimlikler ve sayılar, iki README'de ve `ARCHITECTURE.md`'de kalkan anma. 8
zararsız değişiklik testi bozmadı (üç yorum; veride bir adın ve bir açıklamanın
başka geçerli bir İngilizceyle değişmesi, yani İngilizce metnin doğruluğu
sınanmaz; rozet etiketinden `escapeHtml`'in kalkması, çünkü etiketler tablodan
gelen düz metin ve bugün davranış aynı; bölüm 6'da tarih; belgeye paragraf).
Mutasyon çalışması testlerde üç boşluk gösterdi ve kapatıldı: açık dil
argümanını yutan `loadTopicsData`'yı hiçbir kontrol görmüyordu (ilk yükleme hep
arayüz diliyle yapılıyordu; şimdi arayüz İngilizceyken `loadTopicsData("tr")` ve
taze bir modül örneğinde Türkçe varsayılan yol ayrı ayrı sınanıyor); aramanın
ilk ekran çiplerinin `popularTopics()` yerine Türkçe sabit listeden kurulması
gözden kaçıyordu (kaynak denetimi eklendi); `VERI_KAYNAKLARI.md` bölüm 6'nın
İngilizce dosya alt bölümünden "yeniden kullanıma izin veren bir lisans
bulunamadı" cümlesinin silinmesi gözden kaçıyordu, çünkü aynı ifade bölümün
Türkçe kısmında da geçiyor (alt bölümün kendi hak cümleleri ayrıca sabitlendi).

Gerçek tarayıcıda da denendi (Playwright ile Chromium; değişmemiş orijinal site
`b2c336a` ve yamalı çalışma kopyası iki yerel sunucuda; betik depoda yok; 60
denetim, hepsi geçti). Türkçe varsayılan açılışta ayet paneli (Konular satırı
dahil) orijinal siteyle aynı HTML'i ve konu çipleri açıkken bayt bayt aynı ekran
görüntüsünü veriyor (390 ve 1280 px); çipten konu penceresini açmak, pencere
içinde bir çipe geçmek ve geri dönmek orijinalle aynı HTML'i veriyor; 2512
konunun hepsinde konu penceresi (başlık, rozetler, bölümler, çip ve ayet
sayıları, açıklama, gövde HTML'inin özeti) orijinalle aynı (0 fark); konsol
temiz. `?lang=en` ile panelde bölüm etiketi "Topics", 1:2'nin beş çipi İngilizce
dosyayla birebir ve aynı sırada ("Allah (153)", "Allah names (64)", "Judgement
day (119)", "only god worthy of worship (4)", "Praise (65)"); konu penceresinin
başlığı, bölüm etiketleri ("Description", "Parent Topic", "Child Topics",
"Verses (153)"), rozetleri ("Ontology", "Thematic"), açıklaması ve "Go to Verse
in the Mushaf" düğmesi İngilizce, pencere içinde gezinme ve geri çalışıyor; 2512
konunun hepsinde başlık ve açıklama dosyadakiyle aynı, bölüm, çip ve ayet
sayıları ve rozet sınıfları Türkçe pencereyle aynı, etiket, rozet ve düğmelerde
Türkçe harf yok, 390 px'te yatay taşma yok. 2509 ayrı İngilizce ve 2330 ayrı
Türkçe konu adı çip olarak 390 ve 320 px genişlikte sığıyor (taşan çip ve yatay
kayma yok; en yüksek çip 390 px'te 3, 320 px'te 4 satır). Aramada Türkçe
varsayılanda altı popüler konu çipi ve "Sabır" çipinin açtığı konu penceresi
orijinalle aynı; `?lang=en` ile çipler Patience, Prayer, Dua, Repentance, Zakat,
Paradise ve her biri doğru konuyu açıyor, "patience" aramasının ilk konu sonucu
"Patience" (87 ayet, "General"). Servis worker `data/topics-en.json`'ı kurulumda
önbelleğe almıyor, ilk İngilizce panelden sonra önbelleğe giriyor (Türkçe dosya
girmiyor) ve çevrimdışıyken `/?lang=en` İngilizce konu çipleriyle açılıyor. Aynı
çalışma "Bilinen sınırlar"ın dördüncü maddesini de doğruladı: çalışma anında en
-> tr geçilince açık konu penceresi kendini yeniden çizmiyor ve içinde bir çipe
tıklamak, Türkçe dosya yüklenmediği için "Konu bulunamadı." gösteriyor (dil
düğmesi olmadığı için bugün yalnız test koşullarında görülür). Bu Chromium'da ﷺ
(U+FDFA) "Unifont" yedek yazı tipiyle, Ⱬ (U+2C6B) "Liberation Sans" ile
çiziliyor; gerçek cihazlarda denenmedi.

Sınır: testler yapıyı, sözleşmeyi ve tutarlılığı sınar; İngilizce konu adlarının
ve açıklamalarının doğruluğunu ve kalitesini (QUL'un yazım hataları dahil),
tematik ve genel konuların hak durumunu, Firefox ve Safari'deki davranışı ve ﷺ
ile Ⱬ'nın gerçek cihazlardaki görünümünü sınamaz. Konu penceresinin ayet listesi
bu yamada hâlâ Türkçe meali ve Türkçe sure adlarını gösteriyordu (meal sonra
Yama 36'da İngilizce oldu; sure adları sonraki yamalarda).

**İngilizce meal de sınanıyor.** `test/meal_en_test.mjs` (123 kontrol, ≈ 1 sn)
İngilizce meal dosyasının (`data/meal-en.json`), `js/meal.js`'in dile göre
yüklemesinin ve dipnot / atıf çiziminin bugün sözleşmeye uyduğunu, üretici
betiği çalıştırmadan (QuranEnc'in CSV'si depoda yok) doğrular. Gerekçe:
İngilizce metin QuranEnc'in şartlarıyla duruyor (metne dokunulmaz, dipnotlar
metnin altında, yayıncı, kaynak ve sürüm her metnin altında) ve aynı çizim
işlevi üç yerde kullanılıyor (ayet paneli, Konu Fihristi, Sure Bilgisi); dosya
başka bir CSV'den yeniden üretilirse ya da biri atıf satırını, dipnotları ya da
sürümü bozarsa burada kırılır. Yedi grup ve bir ara grup: (1) biçim: dosya
`JSON.stringify(veri)` ile bayt bayt aynı, ilk anahtar `_info` (QuranEnc'in
bilgi bloğu, karakter karakter), sonra `data/ayahs.json` sırasıyla 6236 ayet,
her kayıtta yalnız `t` (ve varsa `f`); (2) bütünlük: metindeki her "[n]"
işaretinin dipnotu, her dipnotun işareti var (1904 dipnot, 1613 dipnotlu ayet,
numaralar 2'den 2017'ye artıyor), kenar boşluğu yok, ASCII dışı karakterler TAM
OLARAK bilinen on altı karakter (ﷺ U+FDFA ve çeviri işaretleri dahil), tek
denetim karakteri 4:12 dipnotundaki satır sonu, bilinen örnekler (1:1, 1:2,
3:32, 112:1) QuranEnc'in yazdığı gibi (3:32'de "you": QUL'un "they"i değil;
bilerek değiştirilmedi); (3) özetler: veri dosyasının ve kaynak CSV'nin
SHA-256'sı testte, betikte ve `VERI_KAYNAKLARI.md`'de aynı, sürüm ve tarih
betikte, atıfta ve bilgi bloğunda aynı; (4) çizim: 1:1 baytı baytına beklenen
HTML; her ayette işaret, dipnot ve atıf sayıları (6236 ayette toplam 1904 üst
simge ve 1904 dipnot); bilinmeyen "[7]" ve "[All]" yerinde; kaçış (metin ve
dipnot); boş metin iletisi iki dilde; `getMealNotes`, `getMealText` ve
`mealCredit` sözleşmesi; Türkçe çıktı değişmedi (6236 ayetin hepsi eski biçimle
aynı, dipnotsuz ve bağlantısız); (5) dile göre yükleme, sahte `fetch` ile: her
dosya bir kez iniyor, diller karışmıyor, açık dil argümanı arayüz dilini eziyor;
(6) kablolar: `js/meal.js`'in `createLangData` bağı ve atıf bilgisinin tek yerde
(dondurulmuş) durması, ayet paneli, konu penceresi ve Sure Bilgisi'nin
dipnotları okuyup çizmesi ve meal dosyasını sabit bir dille istememesi, aramanın
şimdilik Türkçe meal dosyasını istemesi (`js/app.js`) ve `mealEntries`'in
İngilizce dosyaya hazır olması, metin tabloları, CSS kuralları (altı çizili atıf
bağlantısı, odak halkası); (6b) konu penceresi, meal dosyası henüz
yüklenmemişken (aramadan açılış: arama yalnız Türkçe mealı yüklüyor): gerçek
`<topics-modal>` bloğu, gerçek konu verisi ve gerçek meal çizimi, dosyanın ne
zaman geleceğine testin karar verdiği denetimli bir sahte `fetch` ile: dosya
gelene kadar ayet listesinin yerinde tek bir "yükleniyor" satırı ("No
translation was found…" yok, başlık baştan doğru), dosya gelince ayetler (gövde
baştan kurulmadan: odak ve kaydırma yerinde), indirme hatası (HTTP ve ağ) ve
yeniden deneme, yükleme sürerken konu değiştirme ve pencerenin kapanması,
ayetlerin sure ve ayet sırasıyla gelmesi (ayetli 2330 konunun 248'inde veri
sırasız), ayeti olmayan konu, Türkçede aynı yol; (7) betik ve belgeler: betiğin
sabitleri, `VERI_KAYNAKLARI.md` (özet tablodaki "Kısmen doğrulandı", bölüm 3,
bölüm 10, 13. açık iş, bölüm 13), iki README, bu dosya ve `ARCHITECTURE.md`:
belgeler "doğrulandı" demeye başlarsa ya da dürüstlük cümlelerini (sürüm
çelişkisi, çevirmen adı, bildirilmeyen farklar) silerse test kırılır. Var olan
testlerde değişenler: `topic_links_test` ve `topics_en_test` (konu penceresi
bloğu artık `isMealDataReady`, `loadMealData` ve `WORD_MEAL_LOADING_HTML` ile
çalışıyor), `sure_bilgisi_odak_test` ve `tefsir_sekme_aria_test` (`getMealNotes`
verildi), `sw_test` (`data/meal-en.json` önceden indirilmeyen ikincil listede),
`belge_baglantilari_test` (`quranenc.com` artık Sa'dî tefsiri ve İngilizce meal
atıf bağlantılarını anıyor).

236 mutasyonun (betik depoda yok; her biri ilgili testlerle koşturuldu; taban
olan on beş test önce temiz geçti) 220 bozucu olanının hepsi yakalandı (218'ini
ilk `meal_en` yakaladı; biri `sw`: `sw.js`'in İngilizce dosyayı kurulumda
indirmesi; biri `readme_en`: yalnız İngilizce README'ye eklenen yeni sayı).
Dağılım (16 zararsız olan dahil): 48 veride (silinen ya da yer değiştiren ayet;
eksik, sonda, değişmiş ya da satır sonu bozulmuş `_info`; fazladan anahtar;
yetim ya da işaretsiz dipnot, artmayan ya da kaymış numara; kenar boşluğu,
sekme; yeni ASCII dışı karakter; silinen ya da değişen ﷺ; 3:32 "you" yerine
"they"; bozuk `f`; Türkçe dosyanın kopyası; girintili ya da `ensure_ascii`
yazım; özet güncellenmeden değişen veri), 4 Türkçe dosyada (dipnot, `_info`,
silinen ayet, fazladan anahtar), 53 `js/meal.js`'te (dil argümanını yutan
sarmalayıcılar, geri gelen modül düzeyinde `let`, doğrudan `fetch`, kaçışsız
metin ya da dipnot, eksik atıf ya da bağlantı özniteliği, Türkçede çıkan atıf),
36 çağıranlarda (ayet paneli 5, konu penceresi 26, `js/state.js` 1, Sure Bilgisi
2, `js/app.js` 2: dipnotların verilmemesi, dosyanın sabit dille istenmesi; konu
penceresinde yükleniyor satırının hiç konmaması ya da meal yüklüyken konması,
hata bayrağının bekleyen satırı etkilememesi ya da sıfırlanmaması, yüklemenin
başlatılmaması, bitince satırın doldurulmaması, yığının dibindeki konunun
doldurulması, gövdenin baştan basılması, ayetlerin sıralanmaması, hata
işleyicisinin ya da konsol kaydının silinmesi), 5 `js/search.js`'te, 10 metin
tablosunda, 7 CSS'te, 1 `sw.js`'te, 7 betikte ve 65 belgede
(`VERI_KAYNAKLARI.md` 41, iki README 10, `ARCHITECTURE.md` 4, bu dosya 10:
yanlış durum, silinen dürüstlük cümleleri, yanlış sayı ve özet). 16 zararsız
değişiklik testi bozmadı: iki yorum, sekiz eşdeğer değişiklik (yedi kod, bir
belge), belgede pinli olmayan iki ifade (bölüm 3'te çevirmen satırının etiketi
ve karşılaştırma tarihi), iki ek paragraf ve veride iki sınır durumu: bir
metinde aynı uzunlukta başka bir harf ya da U+2019'un ASCII kesmeyle değişmesi,
yani metnin doğruluğu yalnız SHA-256 ile korunuyor, içeriğiyle sınanmıyor.
Mutasyon çalışması testlerde bir boşluk gösterdi ve kapatıldı: `.wm-meal-source
a` CSS kuralının silinmesini hiçbir kontrol görmüyordu (`:focus-visible` kuralı
aynı deseni karşılıyordu; şimdi kural gövdeleri ayrı ayrı sınanıyor: altı çizili
bağlantı, odak halkası). Bir de fazla sıkı bir denetim gevşetildi: konu
penceresinin kaynak denetimi eşdeğer bir kod değişikliğini hata sayıyordu
(davranış senaryolara bırakıldı, kaynakta yalnız üç içe aktarma ve `mealFailed`
varsayılanı denetleniyor).

Gerçek tarayıcıda da denendi (Playwright ile Chromium; değişmemiş orijinal site
`1bed75a` ve yamalı çalışma kopyası iki yerel sunucuda; betik depoda yok; 87
denetim, hepsi geçti). Türkçe varsayılanda ayet paneli (1:1 ve 1:2) orijinal
siteyle aynı HTML'i ve bayt bayt aynı ekran görüntüsünü veriyor (390 ve 1280
px); panelden açılan konu penceresi ("Allah": aynı HTML, aynı ekran görüntüsü)
ve aramadaki "Sabır" çipinin açtığı konu penceresi (87 ayet) orijinalle aynı;
2512 konunun hepsinde konu penceresi gövdesi (30687 ayet kutusu dahil)
orijinalle aynı (0 fark); 6236 ayetin meal HTML'i (1407440 karakter) aynı; Sure
Bilgisi'nde `/2/284-286` ve `/2/67-73` bağlantılarının ayrıntı görünümü aynı;
konsol temiz. `?lang=en` ile panelde bölüm etiketleri "Topics", "Word by Word",
"Translation", "Tefsir"; "Translation" bölümü on örnek ayette (1:1, 1:2, 2:185,
3:32, 4:12, 7:143, 112:1, 2:255, 2:23 ve 59:23; en çok dipnotlu 59:23 [8], ﷺ'li
ilk ayet 2:23, en uzun dipnotlar 1:1'de) veriyle birebir: metin, üst simge
numaraları, dipnot listesi ve numaraları, `aria-label="Footnotes"`, atıf satırı,
bağlantının adresi, `target` ve `rel` öznitelikleri; 1:2'deki "[All]" ve "[due]"
metinde oldu gibi kalıyor, Türkçe 4:12 dipnotsuz ve bağlantısız. Atıf
bağlantısına fare tıklaması QuranEnc adresini yeni sekmede (`noopener`) açıyor
ve panel açık kalıyor; Tab ile bağlantıya 17 basışta ulaşılıyor, odak halkası 2
px altın, Enter bağlantıyı açıyor; ölçülen kontrast: metin 13,57:1, dipnotlar ve
atıf metni 6,69:1, üst simge ve bağlantı 10,35:1 (CSS yorumundaki iddialarla
aynı). Konu penceresi: ayet panelinden (Ramadan, 2:185 ve 2:187) ayetler dipnot
ve atıflarla veriyle birebir. Aramadan "Patience" çipi İngilizce arayüzde ilk
denemede 87 ayetin hepsinde "No translation was found for this verse." gösterdi
(arama yalnız Türkçe mealı yüklüyor, konu penceresi İngilizce dosyayı
beklemiyordu): hata bu yamada düzeltildi; şimdi dosya 2,5 sn geç gelse bile ayet
listesinin yerinde tek bir "yükleniyor" satırı duruyor, dosya gelince 87 ayetin
hepsi veriyle birebir (87 atıf satırı), dosya bir kez isteniyor, odak yerinde
kalıyor; dosya 503 verirse 87 ayet "No translation…" ile geliyor, hata konsola
yazılıyor ve pencere yeniden açılınca indirme yeniden deneniyor, 87 ayet mealla
geliyor. Sure Bilgisi'nde `/2/284-286` (3 ayet, 1 dipnot) ve `/2/67-73` (7 ayet,
2 dipnot) İngilizce mealla geliyor, her ayet veriyle birebir. Yatay taşma yok:
1:1'de (en uzun dipnotlar) 320, 390 ve 1280 px'te; konu pencerelerinde
(Inheritance 9 ayet 11 dipnot, Bismillah 3 ayet 2 dipnot, Pork 5 ayet 7 dipnot)
320 ve 390 px'te. Servis worker `data/meal-en.json`'ı kurulumda önbelleğe
almıyor (Türkçe `data/meal.json` giriyor), ilk İngilizce panelden sonra
önbelleğe giriyor ve çevrimdışıyken `/?lang=en` İngilizce mealı dipnotları ve
atfıyla gösteriyor. Bu Chromium'da ﷺ (U+FDFA) "Unifont" yedek yazı tipiyle
çiziliyor; gerçek cihazlarda denenmedi.

Sınır: testler yapıyı, sözleşmeyi ve tutarlılığı sınar; İngilizce meal metninin
doğruluğunu (anlam, yazım; bilinen farklar için bkz. `VERI_KAYNAKLARI.md`, bölüm
3), QuranEnc'in listesindeki "V1.1.3" etiketinin ne olduğunu, Firefox
ve Safari'deki davranışı, ﷺ'nın gerçek cihazlardaki görünümünü ve ekran
okuyucunun dipnot listesini nasıl okuduğunu sınamaz. İngilizce arayüze bugün
yalnız `?lang=en` ile ulaşılıyor (`AUTO_DETECT` kapalı). Arama hâlâ yalnız
Türkçe mealde arıyor ve Türkçe meal gösteriyor.

**Atıf satırı QuranEnc'in istediği biçimde.** QuranEnc'in 2026-12-14 tarihli
yanıtı çevirinin yayımlandığı adla, yayıncısına atıfla, "Source: QuranEnc.com"
ve sürüm numarasıyla gösterilmesini istiyordu. Önceki satır çeviri adı olarak
"Saheeh International" yazıyor ve "Source:" yerine "via" diyordu; proje sahibi
2026-12-19'da yeni sözcükleri onayladı: "English Translation - Noor
International Center · Source: QuranEnc.com · Version 1.1.2" ("QuranEnc.com"
bağlantı, "Source: " etiketi bağlantının dışında). `ENGLISH_CREDIT`'ten
`publisher` alanı kalktı (ad zaten yayıncıyı içeriyor); "Saheeh International"
adı uygulamada artık gösterilmiyor, çünkü QuranEnc çevirmen adı vermiyor ve bu
adın bu çeviri için kullanılıp kullanılmadığı doğrulanamadı
(`VERI_KAYNAKLARI.md`, bölüm 3). `test/meal_en_test.mjs` 123 kontrole çıktı
(+5): satır onaylanan sözcüklerle düz metin olarak da yazılı (şablondan kurulan
sabit kendi şablonunu tek başına doğrulamaz); "Source: " etiketi bağlantının
hemen önünde ve bağlantının dışında, bağlantı yalnız "QuranEnc.com", satırda üç
düğüm ve iki U+00B7 ayracı; eski sözcükler (`Saheeh`, `via`, virgül, küçük
harfli `version`) yok; satırın geçtiği her belge yeri (`VERI_KAYNAKLARI.md`'de
üç yer, iki README, bu dosyada iki yer) yeni sözcüklerle yazılı ve "henüz
uygulanmadı" ya da "hizalamak" cümleleri kalmadı. 107 mutasyon denendi: 93
bozucu değişikliğin (ayraçlar, "Source: " ve "Version" etiketleri, bağlantı
öznitelikleri, `ENGLISH_CREDIT` alanları ve dondurulması, `mealCredit`, atıf
paragrafının yeri, belge cümleleri) hepsi yakalandı, 5 zararsız değişiklik testi
bozmadı, 9'u bilgi amaçlıydı (değerlerde özel karakter olmadığından dört eşdeğer
kaçış değişikliği geçti; anahtar sırasının değişmesi ve `.wm-meal-source a`
kuralının silinmesi yakalandı; üç belge ifadesi pinli değil). Mutasyon iki
boşluk gösterdi ve kapatıldı: satırın `VERI_KAYNAKLARI.md`'de iki geçtiği yerden
"Atıf" maddesindeki sabitlenmemişti (kontrol öteki geçişle sağlanıyordu) ve
`ENGLISH_CREDIT` denetimindeki "yorumda eski cümle kalmadı" kontrolü `code()`
yorum satırlarını attığı için hiç çalışmıyordu (şimdi ham kaynağı okuyor).
Gerçek tarayıcıda da denendi (Playwright ile Chromium; değişmemiş orijinal site
`f25aadf` ve yamalı çalışma kopyası iki yerel sunucuda; betik depoda yok; 51
denetim, hepsi geçti): 6236 ayetin `renderMealHTML` çıktısı Türkçede orijinalle
bayt bayt aynı, İngilizcede "orijinal + yalnız atıf paragrafı" (6236/6236; atıf
paragrafı her ayette sonda ve tek); Türkçe ayet paneli (1:1, 4:12, 2:255)
orijinalle bayt bayt aynı; `?lang=en` ile ayet paneli (fare tıklamasıyla 1:1; on
örnek ayet), konu penceresi (Ramadan) ve Sure Bilgisi ayet kartları (9 bağlantı,
146 kart) satırı harfi harfine gösteriyor, bağlantının erişilebilir adı
"QuranEnc.com"; yatay taşma yok (320, 390 ve 1280 px'te en uzun dipnotlu ayet ve
Inheritance konu penceresi; satır 1:1'de sırasıyla 3, 2 ve 1 satıra yayılıyor);
konsol temiz.

**Sa'dî tefsirinin atıf satırı da aynı kalıpta.** Proje sahibi 2026-12-21'de
Sa'dî satırının da İngilizce meal satırıyla aynı biçime getirilmesini istedi.
Eski satır "Türkçe çeviri: QuranEnc.com (Kur'an-ı Kerim Ansiklopedisi), sürüm
V1.0.0." idi; şimdi
"الترجمة التركية - تفسير السعدي · Kaynak: QuranEnc.com · Sürüm V1.0.0"
("QuranEnc.com" çevirinin QuranEnc sayfasına bağlanıyor, "Kaynak: " etiketi ve
sürüm bağlantının dışında). Sözcükleri proje sahibi ayrıca onaylamadı: "aynı
biçim" talimatından çıkardığım bir öneri ve İngilizce satırdan üç farkı var.
Ad Arapça, çünkü QuranEnc'in çeviri sayfasının başlığı ve ana başlığı bu
(başka ad vermiyor; satırda `<bdi lang="ar">` içinde duruyor). Yayıncı adı yok,
çünkü QuranEnc bu çeviri için bir yayıncı ya da çevirmen adı vermiyor
(İngilizce satırdaki "Noor International Center" gibi bir ad burada yok).
Etiketler Türkçe ("Kaynak", "Sürüm"), çünkü tefsir bölümü şimdilik yalnızca
Türkçe; QuranEnc'in sayfaları "Source" ve "Version" yazıyor, bu farkın kabul
edilip edilmediği QuranEnc'e sorulacak (`VERI_KAYNAKLARI.md`, açık iş 2).
`credit` alanları `name`, `nameLang`, `source`, `url` ve `version` oldu
(`description` kalktı). Sürüm QuranEnc'in çeviri sayfasında "Version V1.0.0
Last update 27/07/2026" olarak yazıyor (2026-12-21'de yeniden okundu); bu
çeviri QuranEnc'in API listesinde yok, o yüzden sürümün tek kaynağı sayfa.
`test/tafsir_atif_test.mjs` 88 kontrole çıktı (+8): satırın `textContent`'i
yazılı sabitle ve kredi alanlarından kurulan cümleyle aynı; dört düğüm (ad,
" · Kaynak: ", bağlantı, " · Sürüm V1.0.0") ve tam iki U+00B7 ayracı; `<bdi>`
yalnız `lang="ar"` taşıyor; bağlantı metni yalnız "QuranEnc.com"; ad,
QuranEnc'in yayımladığı ad ve yalnız Arapça harf, boşluk ve tireden oluşuyor;
kredi tam beş anahtar taşıyor; eski sözcükler (`Türkçe çeviri:`, `Ansiklopedisi`, parantez,
küçük harfli `sürüm`) yok; beş alanın hepsi kaçışlanıyor. `lisans_test.mjs` 152
kontrole çıktı (+13): belgelerdeki satır, üç fark, Türkçe etiketler, alan listesi,
açık iş 2 ve eski cümlenin artık satır olarak verilmemesi. 146 mutasyon
denendi (betik depoda yok; taban olan dokuz test önce temiz geçti): 138 bozucu
değişikliğin hepsi yakalandı (90'ı `tafsir_atif_test.mjs`'te: ad, dil, kaynak,
adres ve sürüm değerleri, fazladan alanlar, kopya vermeyen kredi, ayraçlar,
etiketler, `<bdi>` ve bağlantı öznitelikleri, kaçışlar; 47'si
`lisans_test.mjs`'te, 1'i `readme_en_test.mjs`'te: belge cümleleri), 4 zararsız
değişiklik testi bozmadı, 4'ü bilgi amaçlıydı (anahtar sırasının değişmesi,
"Üç fark var" sayısı ve `VERI_KAYNAKLARI.md` başlığındaki tarih pinli değil;
`lang="ar"`ın veriden okunmak yerine sabit yazılması çıktıyı değiştirmediği
halde yakalandı, çünkü test `nameLang`'ın kaçışlandığını kaynakta arıyor).
Mutasyon iki belge boşluğu gösterdi ve kapatıldı: `GELISTIRICI.md`'deki kredi
alanları listesi ve `VERI_KAYNAKLARI.md`'de bu çevirinin API listesinde
"yok" denmesi sabitlenmemişti (ikincisinde yalnız "API listesinde" sözcüğü
aranıyordu). Gerçek tarayıcıda da denendi (Playwright ile Chromium; değişmemiş
orijinal site ve yamalı çalışma kopyası iki yerel sunucuda; betik depoda yok;
34 denetim): 6236 ayetin tefsir metni orijinalle bayt bayt aynı (SHA-256);
ayet paneli (1:1, 2:255, 4:12) orijinalden yalnız atıf paragrafıyla ayrılıyor;
fare tıklamasıyla açılan 1:1 panelinde satır harfi harfine yukarıdaki gibi, tek
tane, metnin altında son öğe, bağlantının erişilebilir adı "QuranEnc.com",
Arapça ad sağdan sola çiziliyor (ilk sözcük satırın sağında); Türkçe aramada
("sabır") "Tefsir (Sa'dî)" bölümünün başında aynı tek satır; `?lang=en` ile de
aynı satır (tefsir bölümü hâlâ Türkçe); yatay taşma yok (320, 390 ve 1280 px;
satır 320 ve 390'da üç, 1280'de iki satıra yayılıyor); konsol temiz. Gerçek
bir ekran okuyucuyla Arapça adın nasıl okunduğu denenmedi.

**İngilizce Sure Bilgisi de sınanıyor.** `test/surahinfo_en_test.mjs` (136
kontrol, ≈ 10 sn) `data/surah-info-en.json`'un, `js/surahinfo.js`'in dile göre
yüklemesinin, `js/surah-names.js`'in ve Sure Bilgisi penceresinin iki dilde
bugün sözleşmeye uyduğunu doğrular. Gerekçe: dosya QUL'un kendi İngilizce
ihracatıdır, Türkçe dosya aynı ihracatın çevirisidir; ikisi pencerede aynı
kodla okunur ve `text` alanı `innerHTML` olarak verilir. Veri başka bir
ihracattan yeniden üretilirse, biri bir başlığı, bağlantıyı ya da etiketi
bozarsa ya da pencere sabit bir dile bağlanırsa burada kırılır. Dokuz grup: (1)
biçim ve özetler: dosya `JSON.stringify(veri)` ile bayt bayt aynı (QUL'un
sıkıştırılmış yazımı, 950022 bayt), SHA-256 testte, üretim betiğinde ve
`VERI_KAYNAKLARI.md`'de aynı; iki başlık düzeltmesi geri alınınca QUL
dosyasının baytları ve SHA-256'sı (950035 bayt) çıkıyor, yani dosya QUL'un
dosyası artı o iki düzeltmedir, başka fark yoktur; 114 girdi, her girdide aynı
dört anahtar, `surah_name` = `data/surahs.json`'daki `nameSimple`; (2) yapı
Türkçe dosyayla aynı: her surede aynı etiket sayıları, aynı blok yapısı ve
bağlantıların bu bloklardaki yeri, aynı bağlantı adresleri ve öznitelikleri;
metin gerçekten İngilizce (yalnız ASCII ve iki kıvrık tırnak; Türkçenin kopyası
değil); yalnızca bilinen etiketler, öznitelikler ve varlıklar, sayılarıyla (iki
dosyada da h2 396, h3 8, p 1345, ol 38, li 208, strong 84, a 446, em 678, s 1,
span 1; İngilizcede `&amp;` 5, `&nbsp;` 2 ve `&gt;` 1, Türkçede `&amp;` 4) ve
bu kümeler üretim betiğinin izin listeleriyle birebir aynı; (3) 22. ve 101.
surenin ilk başlığı "Name", hiçbir yerde sıfır genişlikli karakter yok,
başlıklar boş değil ve kenar boşluksuz; (4) bağlantı bütünlüğü (GERÇEK
`parseInfoLink` ve `splitInfoSections`): 446 bağlantının hepsi çözülüyor,
yalnızca bilinen "/13/34-48" sure sonunu aşıyor, 396 bölüm, başlıktan önce
giriş metni yalnız 113. ve 114. surede; (5) dile göre yükleme, sahte `fetch`
ile: her dosya bir kez iniyor, diller karışmıyor, açık dil argümanı arayüz
dilini eziyor, eşzamanlı ilk yüklemeler dosya başına tek indirme yapıyor,
başarısız indirme hatırlanmıyor; (6) `surahName` (dil, yedek ad, bilinmeyen
kayıt; 114 surenin İngilizce adı dosyadaki `surah_name` ile aynı) ve on bir
yeni metin anahtarı (iki tabloda var, Türkçesi eski sabit metinlerle aynı); (7)
pencere: GERÇEK `js/surahinfo-modal.js` kaynağı, gerçek `index.html`, gerçek
`t`, `surahName`, yükleyici ve meal işlevleri ve gerçek veri dosyalarıyla
jsdom'da, iki dilde: başlık, istatistik şeridi, Arapça ad, bölüm başlıkları,
açılış durumu, giriş metni, "yükleniyor", "yüklenemedi" ve "bulunamadı"
iletileri, dil değişince önbelleğin karışmaması; 114 surenin ana görünümü ve
446 bağlantının hepsi tıklanıp ayrıntı görünümü (sure etiketi, ayet kartları,
Arapça metin, o dilin meali, düğmeler, 13. surenin 34-43 kesmesi, kayıtta
olmayan sureye bağlantı); (8) kaynak: `js/surahinfo-modal.js`'te sabit Türkçe
metin ve doğrudan sure adı okuması kalmadı, kullandığı `t()` anahtarları iki
tabloda var, bekleme satırı tek yerden (`loadingHTML()`) geliyor; (9) belgeler:
`VERI_KAYNAKLARI.md` (bölüm 7'nin İngilizce dosya altbölümü, özet tablo, açık
iş 1), iki README ve bu dosya: belgeler "doğrulandı" demeye başlarsa ya da
dürüstlük cümlelerini (izin durumu "Doğrulanamadı", Mevdûdî'nin sure
girişleriyle örtüşme olasılığı, insan gözden geçirmesi yok) silerse test
kırılır. Var olan testlerde değişenler: `i18n_test` (pencere başlığı artık
`t("info.title")` ile yazılıyor), `sure_bilgisi_odak_test`,
`tefsir_sekme_aria_test` ve `topic_links_test` (modal blokları artık
`loadingHTML` ve `surahName` ile çalışıyor; bekleme satırı elle yazılmıyor:
`test/uygulama_kaynagi.mjs`'teki `realLoadingHTML` onu `js/ayah-panel.js`'ten
kesip çalıştırıyor), `topics_en_test` (konu penceresinin ayet başlığı artık
İngilizce sure adıyla: "Al-Fatihah 1"; Yama 36'da "Fâtiha 1" bilinen sınırdı),
`meal_en_test` (konu penceresinde bekleme satırının metni iki dilde sınanıyor:
"Loading…" ve "Yükleniyor…"), `sw_test` (`data/surah-info-en.json` önceden
indirilmeyen ikincil listede) ve `test/uygulama_kaynagi.mjs`
(`js/surah-names.js` kütüphane modülü olarak tanınıyor).

254 mutasyonun (betik depoda yok; her biri ilgili testlerle koşturuldu; taban
olan on dokuz test önce temiz geçti) 239 bozucu olanının hepsi yakalandı:
237'si ilk turda, ikisi (`VERI_KAYNAKLARI.md`'deki iki düzeltmenin sure
numarasının değişmesi: 22 → 23 ve 101 → 102) numaralar sınanır hale
getirildikten sonra. 12 zararsız değişiklik testi bozmadı; 3 değişikliğin
sonucu önceden belirsizdi: biri yakalandı (Türkçe dosyada bir başlığın
değişmesi), ikisi yalnız yorumdu. Dağılım (zararsız ve belirsiz olanlar dahil):
54 İngilizce veride (bozulan, boş ya da fazladan başlık, eksik paragraf, var
olmayan ya da başka ayete giden bağlantı, sure sonunu aşan ikinci bağlantı,
`javascript:` adresi, sıfır genişlikli karakter, ASCII dışı harf ve boşluk,
geri gelen 22. ve 101. sure hataları, değişen `surah_name`, yer değiştiren,
fazla ya da eksik girdi, fazladan anahtar, Türkçe metin, metne `<script>`,
`<img onerror>`, `<iframe>`, `onclick`, `style`, `&nbsp;`, `&lt;`, çıplak `&`,
`&#39;`, eksik `&amp;`, `rel` ve `target` olmayan bağlantı, girintili ya da
ASCII-kaçışlı yazım, özet güncellenmeden değişen veri), 6 Türkçe dosyada, 11
`js/surah-names.js`'te (ters ya da sabit dil, silinen yedek adlar, bilinmeyen
sureyle hata), 11 `js/surahinfo.js`'te (dosyanın seçimi, dil argümanını yutan
sarmalayıcılar), 9 `js/lang-data.js`'te (denetlenmeyen yanıt, hatırlanan hata,
paylaşılmayan bekleyen indirme, ters ya da sabit dil), 49
`js/surahinfo-modal.js`'te (başlık, ayet ve sure etiketleri, bekleme,
yüklenemedi ve bulunamadı iletileri, nüzul yeri, düğmeler, sure sonu kırpması,
hep tek dilin dosyası, ayet kartında eksik parça), 16 metin tablosunda, 4
`js/ayah-panel.js`'te (`loadingHTML`), 4 `js/topics-modal.js`'te (ayet etiketi,
bekleme satırı), 2 `sw.js`'te (kabuk modülü önbellekte yok, İngilizce dosya
kurulumda iniyor), 1 `test/uygulama_kaynagi.mjs`'te, 12 üretim betiğinde ve 75
belgede (`VERI_KAYNAKLARI.md` 42, iki README 14, `ARCHITECTURE.md` 4, bu dosya
15: yanlış durum, silinen dürüstlük cümleleri, yanlış sayı ve özet, dosya
ağacında eksik satır). Mutasyon çalışması testlerde altı boşluk gösterdi ve
kapatıldı: metne eklenen varlıklar (`&nbsp;`, `&lt;`, çıplak `&`, `&#39;`,
eksik `&amp;`) görülmüyordu (şimdi her dosyada varlık sayımı var); üretim
betiğinin izin listeleri testteki kümelerden ayrışabiliyordu (şimdi eşleşmeleri
sınanıyor); kayıtta olmayan sureye bağlantının etiketi
(`info.surahlabel.unknown`) sınanmıyordu (şimdi pencereye "/999" bağlantısı
eklenip tıklanıyor, iki dilde); konu penceresindeki bekleme satırı sabit Türkçe
ya da İngilizce olsa görülmüyordu (`meal_en_test` iki dilde sınıyor); özet
tablonun satırının üretim betiğini anması şart değildi;
`VERI_KAYNAKLARI.md`'deki iki düzeltmenin sure numaraları pinli değildi (22
yerine 23 yazılınca test geçiyordu). Bir de fazla sıkı denetimler gevşetildi:
pencere kaynağının biçimine bağlı kontroller çıkarıldı, davranış senaryolara
bırakıldı (kaynakta yalnız sabit Türkçe metin, doğrudan sure adı okuması, `t()`
anahtarlarının varlığı ve `loadingHTML()` kullanımı aranıyor). Bilinen sınır
(mutasyon çalışmasında "SINIR" diye ayrıldı): bir metinde aynı uzunlukta bir
yazım hatası ve ardından özetlerin yeniden yazılması testi geçiyor; yani
İngilizce metnin doğruluğu yalnız SHA-256 ile korunuyor, içeriğiyle sınanmıyor
(özetler yeniden yazılmazsa test kırılır).

Gerçek tarayıcıda da denendi (Playwright ile Chromium; değişmemiş orijinal site
`ec5dda3` ve yamalı çalışma kopyası iki yerel sunucuda; betik depoda yok; 39
denetim, hepsi geçti). Türkçe varsayılanda 114 surenin Sure Bilgisi ana
görünümü (başlık ve gövde HTML'i) orijinalle aynı (0 fark); 446 bağlantının
hepsi tıklandı ve ayrıntı görünümü aynı, tek fark 13. surenin "/13/34-48"
bağlantısı: orijinalde 15 kart (34-48), yamada 10 kart (34-43). Gerçek fare
tıklamasıyla sure başlığından açılan pencere ("2. Bakara"; 390 ve 1280 px) ve
"/2/67-73" ayrıntısı orijinalle aynı HTML'i veriyor; ekran görüntüleri 390
px'te bayt bayt aynı, 1280 px'te çekimden çekime değişen 3-11 piksellik (en çok
3 renk birimi) fark çıkıyor. Bu fark yamadan gelmiyor, oluşturma gürültüsü:
aynı orijinal sayfayı iki kez çekince bile 4-11 piksel farklı çıkıyor ve yamalı
sayfanın on çekiminin her biri, orijinalin yirmi çekiminde görülen dört
çıktıdan biriyle bayt bayt aynı; betik bu yüzden 50 pikseli ve 4 renk birimini
geçmeyen farkı gürültü sayıp farkı raporluyor. Konsol temiz. `?lang=en` ile 114
surenin penceresi veriyle birebir: başlık "N. Ad", "Verses", "Place of
Revelation" ve "Juz" şeridi, Arapça ad, 396 bölüm başlığı ve metni, giriş
metni, 446 bağlantı; Türkçe harf ve sabit Türkçe metin yok. 446 bağlantının
hepsi tıklandı (5 sure bağlantısı, 3958 ayet kartı): etiketler, Arapça metin,
İngilizce meal (dipnot ve atıf dahil) ve düğmeler veriyle birebir; 13. surenin
"/13/34-48" bağlantısı 10 kart gösteriyor. Fareyle ve klavyeyle: sure başlığına
tıklamak "2. Al-Baqarah" penceresini açıyor (286 Verses, Madani, 1 Juz; bölüm
başlıkları "Name", "Sequence", "Historical Background", "Theme: Guidance", yani
verideki `<h2>`'ler); "/2/67-73" 7 kart gösteriyor ("Al-Baqarah 67" ...
"Al-Baqarah 73", yedi atıf satırı); "Go to Verse in the Mushaf" (2:69)
pencereyi kapatıp sayfayı 10'a götürüyor; 3. surenin çıplak "/2" bağlantısı
"Surah 2: Al-Baqarah" ve "Go to Surah in the Mushaf" gösteriyor, düğme sayfayı
2'ye götürüyor; Tab ile bölüm düğmesine gelinip Enter ile bölüm açılıp
kapanıyor; Escape pencereyi kapatıyor; konsol temiz. Yatay taşma yok: iki dilde
320, 390 ve 1280 px'te (2., 33. ve 1. sure tüm bölümler açık; ayrıntılar
2:67-73, 13:34-48 ve 2:284-286). Servis worker `js/surah-names.js`'i kurulumda
önbelleğe alıyor, iki Sure Bilgisi dosyasını almıyor; İngilizce pencere
açılınca yalnız `data/surah-info-en.json` önbelleğe giriyor; çevrimdışıyken
`/?lang=en` açılıp "2. Al-Baqarah" penceresi İngilizce metinle geliyor. İlk
çalıştırmada iki kırmızı çıktı, ikisi de betiğin kendi beklentisindendi
(paragraflar arasına fazladan boşluk koyuyordu ve 2. surenin başlıklarını
yanlış varsayıyordu); ürün hatası değildi.

Sınır: testler yapıyı, sözleşmeyi ve tutarlılığı sınar; İngilizce Sure Bilgisi
metninin doğruluğunu (yazım, anlam; QUL'un kendi yazım ve terim tutarsızlıkları
dahil: bazı sure adları metnin içinde `surah_name` alanından farklı yazılıyor
ve bilerek düzeltilmedi), metnin Mevdûdî'nin Tefhîmü'l-Kur'ân sure girişleriyle
örtüşüp örtüşmediğini ve hak sahibini (QUL'un kaynak sayfası lisans için "Not
yet confirmed." diyor; `VERI_KAYNAKLARI.md`, bölüm 7), Firefox ve Safari'deki
davranışı, Arapça yazının gerçek cihazlardaki görünümünü ve ekran okuyucunun
pencereyi nasıl okuduğunu sınamaz. İngilizce arayüze bugün yalnız `?lang=en`
ile ulaşılıyor (`AUTO_DETECT` kapalı). Arama hâlâ yalnız Türkçe mealde arıyor
ve Türkçe meal gösteriyor.

## Sayfa boyutlandırma mantığı

Okuyucu, PDF görüntüleyicilerin "Page Width" moduyla aynı mantıkla çalışıyor
(digitalkhatt.org da böyle): sayfa her zaman mevcut **genişliğe** tam
oturacak şekilde büyütülüyor, yükseklik buna bağlı olarak kendiliğinden
belirleniyor. `.reader-scroll` alanı dikeyde kayıyor, gerekirse.

Sure başlıkları da tam bu genişliğe oturuyor (`js/render.js`,
`LineRenderer.headerMetrics`): yükseklik, genişliğe orantılı olarak
kendiliğinden çıkıyor (fontun kendi en-boy oranından). Bir başlıktan önce ve
sonra 1'er satır (`GAP_BEFORE_HEADER`, `GAP_AFTER_HEADER`) boşluk
bırakılıyor — bu yüzden sayfanın toplam yüksekliği, üzerindeki sure başlığı
sayısına göre biraz değişiyor. Konteynerin yüksekliği her sayfa için ayrı
ayrı, o sayfanın gerçek toplam yüksekliğinden hesaplanıyor (`page-layout.js`,
`state.currentTotalHeight`), sabit bir oran değil.

## Veriyi güncellemek

QUL'dan yeni bir export indirirsen, ham dosyaları bir klasöre çıkar ve:

```bash
python3 tools/build_data.py /ham/dosyalar/klasörü data
```

(İkinci argüman verilmezse `../data`'ya yazar; hiç argüman verilmezse ham
dosyaları `tools/raw-data/` altında arar.)

`build_data.py`'yi yeni bir QUL exportuyla tekrar çalıştırırsan,
`tools/patch_word_meal.py`'yi de arkasından çalıştır -- bilinen 2:267
düzeltmesini (üstteki "Kelime meali verisi" bölümüne bakın) yeni dosyaya
yeniden uygular; export o hatayı kendiliğinden düzeltmişse zaten hiçbir
şey yapmaz.

```bash
python3 tools/patch_word_meal.py
```

**İngilizce kelime meali** (`data/word-meal-en.json`) `build_data.py` ile üretilmez: QUL'un "English Word by Word Translation" exportundaki
(translation id 92) `english-wbw-translation.json` dosyasından ayrı bir betikle üretilir (ham dosya depoda yok; QUL'dan indirilir):

```bash
python3 tools/build_word_meal_en.py /yol/english-wbw-translation.json [çıktı.json]
```

(Varsayılan çıktı `data/word-meal-en.json`.) Betik, QUL dosyasının SHA-256'sını kendi içindeki özetle karşılaştırır (farklıysa uyarır: QUL yeni bir
sürüm yayımlamış olabilir) ve denetimlerden biri tutmazsa 1 koduyla çıkar; kayma taramasının sonucunu ve sınırlarını yazar. Depodaki dosya, betiğin
QUL'un dosyasından ürettiği çıktıyla bayt bayt aynı. Yeni bir export kullanılırsa: `VERI_KAYNAKLARI.md` bölüm 4'teki iki SHA-256'yı, QUL sayfasındaki
lisans cümlesini ve Corpus karşılaştırmasını yeniden gözden geçirin (`test/word_meal_en_test.mjs` özetlerin tutmadığını söyler).

**İngilizce Konu Fihristi** (`data/topics-en.json`) de `build_data.py` ile üretilmez: QUL'un "Topics and Concepts" exportunun SQLite dosyasından
(`topics.db`, `topics.db.zip` içinde; QUL kaynağı ayah-topics/45; ham dosya depoda yok, QUL'dan indirilir) ayrı bir betikle üretilir:

```bash
python3 -I tools/build_topics_en.py /yol/topics.db [çıktı.json]
```

(Varsayılan çıktı `data/topics-en.json`.) Betik veritabanını salt okunur açar ve QUL'un metnine DOKUNMAZ: tek değişiklik adlardaki boşluktur (satır
sonu ve sekme dizileri tek boşluğa çevrilir, uçlardaki boşluk atılır; 70 ad); yazım hataları düzeltilmez. Kimliklerin benzersizliğini ve sırasını,
ana / ilişkili konu başvurularını (var olan konu, kendisi değil, döngü yok), `ayahs` parçalarının gerçek ayetler olduğunu ve açıklamalarda yalnız
`<b>`, `<span class="ar">`, `<topic data-id>` ve `<topic>` etiketlerinin (sıralı kapanmış, kopuk `data-id` yok) bulunduğunu denetler (açıklamalar
`innerHTML` olarak yazıldığı için); biri tutmazsa 1 koduyla çıkar. QUL dosyasının SHA-256'sı betikteki özetten farklıysa uyarır (QUL yeni bir sürüm
yayımlamış olabilir). Depodaki dosya, betiğin QUL'un dosyasından ürettiği çıktıyla bayt bayt aynı. İki dil dosyası AYNI yapıda olmak zorunda: yeni bir
export kimlikleri, sırayı, ana konuları ya da ayetleri değiştirirse `test/topics_en_test.mjs` Türkçe dosyayla farkı söyler, o zaman Türkçe dosyanın da yeni
exporta göre yeniden çevrilmesi gerekir. Yeni bir export kullanılırsa `VERI_KAYNAKLARI.md` bölüm 6'daki özetleri (zip ve db SHA-256, MD5, çıktı
SHA-256), yazım hatası ve yinelenen ad listelerini ve QUL sayfasındaki lisans cümlesini yeniden gözden geçirin.

**İngilizce meal** (`data/meal-en.json`) de `build_data.py` ile üretilmez: QuranEnc.com'un `english_saheeh` çevirisinin CSV indirmesinden
(`english_saheeh_v1.1.2-csv.1.csv`; ham dosya depoda yok, tarayıcıyla https://quranenc.com/en/home/download/csv/english_saheeh adresinden indirilir)
ayrı bir betikle üretilir:

```bash
python3 -I tools/build_meal_en.py /yol/english_saheeh_v1.1.2-csv.1.csv [çıktı.json] [--compare-sqlite /yol/english_saheeh.sqlite]
```

(Varsayılan çıktı `data/meal-en.json`.) QuranEnc'in şartı gereği betik metne ve dipnotlara DOKUNMAZ (kırpma, boşluk düzeltme, yeniden numaralama ya da
yazım düzeltmesi yok); tek işi dipnot hücresini "[n] " ile başlayan satırlarda bölmektir ve bölmenin kayıpsız olduğunu kanıtlar (hücre parçalardan
yeniden kurulup özgünüyle karşılaştırılır). 6236 ayetin `data/ayahs.json` ile aynı sırada olduğunu, metindeki işaretlerin ayetin dipnot numaralarıyla birebir
aynı olduğunu, numaraların baştan sona yükseldiğini ve bilgi bloğunun `english_saheeh`'i ve bir "Last update: ... (vX.Y.Z-csv.N)" satırını taşıdığını
denetler; biri tutmazsa 1 koduyla çıkar. CSV'nin SHA-256'sı, sürümü ya da tarihi betikteki değerlerden farklıysa yalnız uyarır (QuranEnc yeni bir dosya
yayımlamış olabilir). `--compare-sqlite`, QuranEnc'in aynı çeviri için verdiği SQLite dosyasıyla farkları bildirir (bilgi amaçlı, hata değil). Depodaki
dosya, betiğin CSV'den ürettiği çıktıyla bayt bayt aynıdır. Yeni bir dosya kullanılırsa üç yer birlikte güncellenir: `js/meal.js`'teki
`ENGLISH_CREDIT.version`, `VERI_KAYNAKLARI.md` bölüm 3 (sürüm, tarih, atıf satırı, iki SHA-256, karşılaştırma bulguları) ve betikteki `SOURCE_SHA256`,
`EXPECTED_VERSION`, `EXPECTED_LAST_UPDATE`; `test/meal_en_test.mjs` biri unutulursa söyler.

**Hizb / rub' / menzil sınırları** için tam boru hattını çalıştırmak gerekmiyor:
QUL'un "Quran metadata" exportlarından `quran-metadata-hizb.json`,
`quran-metadata-rub.json`, `quran-metadata-manzil.json` dosyalarını
`tools/raw-data/` altına koyup

```bash
python3 tools/build_hizb_rub_manzil.py [ham-klasör] [ayahs.json] [çıktı-klasörü]
```

çalıştırmak yeter (varsayılanlar: `tools/raw-data`, `data/ayahs.json`, `data/`;
sayfa numaralarını `data/ayahs.json`'dan alıyor). Depodaki ham dosyalarla
yeniden üretilen `data/hizb.json`, `rub.json`, `manzil.json` mevcutlarla
bayt bayt aynı çıkıyor.

**Sesli okuma kelime zamanlamaları** için QUL'un "Recitations and segments
data" exportundaki `ayah-recitation-*.json` dosyası `tools/raw-data/` altına
konup

```bash
python3 tools/build_recitation.py [husary|abdulsamad] [çıktı-klasörü]
```

çalıştırılıyor (varsayılan: `husary`, `data/`). Betik, ham dosyadaki her ayet
adresinin `.../quran/<cdn_slug>/SSSAAA.mp3` kalıbına uyduğunu doğruluyor
(uymazsa üretimi durduruyor; bkz. "Sesli okuma"). Yeni bir okuyucu eklemek
için betikteki `RECITERS` sözlüğüne ve `js/playback.js`'teki `RECITERS` kaydına
birer giriş eklenir (ikisi birbirinin aynası). Depodaki iki ham dosyayla
yeniden üretilen `data/recitation-*.json` dosyaları da mevcutlarla bayt bayt
aynı çıkıyor.

`data/ruku.json` için depoda üretim betiği yok; `js/lookup.js`'in yorumuna göre
QUL'un `quran-metadata-ruku.json` dosyasından türetilmiş.

**Yeni bir veri, ses ya da yazı tipi dosyası eklerken** `VERI_KAYNAKLARI.md`'ye
bir satır ekle: kaynağı, lisans durumu (doğrulandı / doğrulanamadı) ve varsa
atıf şartı. `test/lisans_test.mjs`, kaydı olmayan dosyada başarısız olur;
kaynağı QUL ise de QUL'un o kaynağın lisans sayfasında ne dediğine (çoğunda: "We
don't have copyright information for this resource.") bakıp yazmak gerekir.

## Yapılacaklar

Orijinal hedef listesindeki üç maddenin hepsi tamamlandı: **arama** (bkz.
"Arama"), **kelime vurgulu ses çalma** (bkz. "Sesli okuma") ve **ezber** (bkz.
"Ezber"). Bunlara ek olarak üzerinde durduğumuz ama henüz karara
bağlamadığımız konular aşağıda. Kuranmeali.com verisi kullanılmama kararı
kesinleşti (bkz. proje notları) -- kelime tahlili ve El-Müfredât için artık
yalnızca QUL/bağımsız açık kaynaklar arasından seçim yapmak kaldı.

### Lisans ve telif: açık işler

Proje lisansı ve üçüncü taraf bildirimleri tamam (bkz. README.tr.md, "Lisans ve telif"); veri,
ses ve yazı tipi kaynaklarının büyük bölümünün hak sahibi ve izin durumu ise
doğrulanamadı. Öncelik sırası (ayrıntı `VERI_KAYNAKLARI.md`, "Açık işler"):

1. Sure Bilgisi (`data/surah-info-tr.json` ve `data/surah-info-en.json`): kaynak metnin sahibini ve izin durumunu belirlemek (metin Mevdûdî'nin sure
   girişleriyle örtüşüyor); İngilizce metni Mevdûdî'nin yayımlanmış metniyle 114 sure üzerinde karşılaştırmak; hak sahibi belli olunca pencereye atıf satırı
   koymak; izin alınamazsa ya da belirlenemezse iki dosyayı da değiştirmek ya da kaldırmak.
2. Sa'dî tefsiri (`data/tafsir-saadi.json`): QUL kopyasını QuranEnc metniyle
   karşılaştırıp atıfta gösterilen sürümün (V1.0.0) kopyayla aynı olduğunu
   doğrulamak, çevirmenin ya da yayıncının adını bulmak, arama özetleri dahil
   bu kullanımın ek izin gerektirip gerektirmediğini QuranEnc'e sormak ve aynı
   mesajda Türkçe satırdaki etiketlerin ("Kaynak", "Sürüm"; QuranEnc'in
   İngilizce meal için istediği "Source: QuranEnc.com" yerine) kabul edilip
   edilmediğini sormak. Atıf satırı QuranEnc'in 2026-12-14 tarihli yanıtındaki
   kalıba getirildi.
3. Tematik konular (Clear Quran kaynaklı): izin durumunu belirlemek.
4. Eûzü klipleri (`audio/euzu*.mp3`, etiketlerinde VerseByVerseQuran.com):
   kullanım koşullarını öğrenmek.
5. `QCF_SurahHeader_COLOR` sure başlığı yazı tipinin lisansını bulmak.
6. Tarteel kullanım şartlarını okumak (ses CDN'ine doğrudan bağlanma).
7. Elmalılı baskısını, kelime mealinin ve Arapça metnin asıl kaynağını
   belirlemek.
8. QUL'a GitHub üzerinden kaynakların lisans bilgisini sormak.
9. Konu Fihristi penceresinde Quranic Arabic Corpus'a doğrudan atıf ve bağlantı
   göstermek (şimdi atıf, altbilgideki "Kaynaklar ve lisanslar" bağlantısı
   üzerinden iki adımda).
10. Altbilgideki GitHub simgesinin (`THIRD_PARTY_NOTICES.md`, bölüm 5) yolunun
    kaynağını bulmak ve renginin GitHub logo kuralına uyup uymadığını
    denetlemek; olmazsa simgeyi kaldırıp yalnızca metin bırakmak.
11. İngilizce kelime meali (`data/word-meal-en.json`): QUL 92'nin yayıncısını
    ve izin durumunu belirlemek, Corpus'tan türetildiğini doğrulamak; türetilmişse
    Corpus'a doğrudan atıf (madde 9 ile birlikte); izin yoksa dosyayı değiştirmek
    ya da kaldırmak; karşılıkların bir insan tarafından örneklenmesi.
12. İngilizce Konu Fihristi (`data/topics-en.json`): tematik konuların (Clear
    Quran) ve genel konuların İngilizce metninin hak sahibini ve izin
    durumunu belirlemek (madde 3 ile birlikte); ontoloji açıklamalarının
    Corpus'tan geldiğini doğrulamak; izin yoksa ya da belirlenemezse dosyayı
    değiştirmek ya da kaldırmak; QUL'un yazım hatalarını (`VERI_KAYNAKLARI.md`,
    bölüm 6) bir insanın gözden geçirmesi ve düzeltmelerin
    `tools/build_topics_en.py`'de açık bir düzeltme tablosu olarak yazılması.
13. İngilizce meal (`data/meal-en.json`): listedeki "V1.1.3" etiketinin ne olduğunu ve çevirmenin adının (QuranEnc'in sayfaları yalnız yayıncıyı anıyor)
    bilinip bilinmediğini QuranEnc'e sormak (geliştirici bölümündeki en son dosya elimizdeki 1.1.2 ile aynı, dosya yenilenmedi); QuranEnc'te yeni bir
    sürüm çıkınca `tools/build_meal_en.py`'yi çalıştırıp dosyayı, `js/meal.js`'teki sürümü ve `VERI_KAYNAKLARI.md` bölüm 3'ü güncellemek ve bildirilen
    farkların (3:32 "you", 4:12 ve 7:143 dipnotları; QuranEnc'e bildirildi) düzeltilip düzeltilmediğine bakmak; arama sonuçlarında İngilizce meal
    gösterilmeye başlandığında atıf satırını oraya da eklemek. Atıf satırı QuranEnc'in 2026-12-14 tarihli yanıtına göre hizalandı ("English Translation -
    Noor International Center", "Source: QuranEnc.com" ve sürüm numarası); çeviri adı ya da sürüm değişirse `js/meal.js`'teki `ENGLISH_CREDIT`, iki README,
    `VERI_KAYNAKLARI.md` ve `test/meal_en_test.mjs` birlikte değişir.

### Arayüz dili ve İngilizce içerik: açık işler

Altyapı, `index.html`'in sabit metinleri, kelime meali (etiket ve veri), Konu Fihristi (metinler ve veri), meal (etiket, dipnot ve veri) ve Sure Bilgisi (metinler, sure adları ve veri) tamam (bkz. "Arayüz dili"); İngilizceyi tamamlamak için sıra (her adım ayrı yama):

1. Modüllerin çalışma anında yazdığı metinleri `t()`'ye geçirmek TAMAM (Konu Fihristi penceresi, ayet panelinin konu satırı, Sure
   Bilgisi penceresi, Ezber ve Oynat, sure ve cüz pencereleri, ayet adı yazan yerler, ayet panelinin tefsir bölümü, arama penceresi ve
   açılış hatası iletisi). Yeni bir metin eklenirken kurallar: geçen her öğe `JS_MANAGED` listesinden çıkar (metni her açılışta değişen
   öğeler, `#topics-modal-title` ve `#surah-info-modal-title` gibi, `t()` kullansa da listede kalır); kaynağı düzenli ifadeyle okuyan
   testlerin (Ezber seçici, liste gezintisi...) dizgi beklentileri aynı yamada güncellenir.
2. Dil düğmesi: eklenmeyecek (karar: 2026-12-30; uygulama dili tarayıcıdan alacak, madde 5; gerekçe ve bedeli "Arayüz dili"nde).
3. İngilizce veri: kelime meali TAMAM (`data/word-meal-en.json`; kaynak ve izin durumu `VERI_KAYNAKLARI.md`'de "Kısmen doğrulandı"); Konu Fihristi
   TAMAM (`data/topics-en.json`, QUL'un kendi İngilizce metni; `VERI_KAYNAKLARI.md`'de "Kısmen doğrulandı", yazım hataları ve haklar açık iş 12);
   meal TAMAM (`data/meal-en.json`; QuranEnc.com `english_saheeh`, Saheeh International; QuranEnc'in koşullarıyla: metne dokunulmadı, yayıncı ve
   QuranEnc anılıyor, sürüm gösteriliyor, atıf satırı QuranEnc'in istediği biçimde; `VERI_KAYNAKLARI.md`'de "Kısmen doğrulandı", "V1.1.3" etiketi, çevirmen adı ve bildirilen farklar açık iş 13; konu ve Sure
   Bilgisi pencerelerinin ayet listelerindeki meal de İngilizce oldu); Sure Bilgisi TAMAM (`data/surah-info-en.json`, QUL'un kendi İngilizce metni;
   `VERI_KAYNAKLARI.md`'de "Doğrulanamadı", Mevdûdî örtüşmesi açık iş 1; pencerenin metinleri `t()`'de, sure adları `surahName`'de).
   Sırada ilk iş: İngilizce arama (madde 4).
   Tefsir (Sa'dî) şimdilik yalnız Türkçe; tefsir Kur'an'ı anlamanın birinci aracı
   olduğundan bu İngilizce kullanıcı için yeterli sayılmaz: İngilizce tefsir eklenmeden `AUTO_DETECT` açılmaz (madde 5). Kaynak seçildi (proje
   sahibinin kararı): Tazkirul Quran (QUL'dan; yayıncısı CPS International / Goodword). Kararlaştırılan ilkeler: QUL'daki metin değiştirilmeden
   gösterilir ve QUL'daki metnin yayıncının basılı baskısından farklı olabileceği ekranda söylenir; tefsir sekmeleri `sources` kaydındaki `lang`
   alanıyla (şimdilik metni işaretlemek için kullanılıyor) arayüz diline göre süzülür; tefsir yayına girdikten sonra proje sahibi yayıncıya kısa ve nazik bir bilgilendirme e-postası
   gönderir (taslağı tefsir yamasıyla birlikte hazırlanır).
4. İngilizce arama: sure adları ve meal İngilizce aranabilsin; kelime meali araması arayüz dilindeki dosyayı zaten arıyor (bkz. "Kelime meali verisi"),
   ama İngilizce çekimler (-s, -ed, -ing, "y" / "ies") için kök bulma yok. Meal şimdilik Türkçe dosyada aranıyor (`js/app.js`: `loadMealData: () =>
   loadMealData("tr")`); İngilizce mealde aranacaksa sonuç satırlarına QuranEnc atfı eklenmeli (`VERI_KAYNAKLARI.md`, bölüm 3, "Atıf") ve arama
   katlamasına "ā", "ḥ" gibi işaretli harflerin eşlemesi konmalı.
5. İngilizce arama (madde 4) ve İngilizce tefsir (madde 3) tamamlanınca `AUTO_DETECT`'i açmak: algılama kuralı "tarayıcının dil listesinde Türkçe
   varsa Türkçe, yoksa İngilizce" olacak (`js/i18n.js` `detectLang` ve testleri; bkz. "Arayüz dili"); README.md, README.tr.md ve CONTRIBUTING.md'deki
   "yalnız Türkçe" notlarını ve onları sınayan testleri güncellemek.
6. İngilizce metinlerin bir insan tarafından okunması; `TEST_FOYU.md`'ye İngilizce arayüz için bir kart eklenmesi.

### Erişilebilirlik: gerçek cihaz/ekran okuyucu testi

Bu maddelerin adım adım denenebilir hâli [TEST_FOYU.md](TEST_FOYU.md)'dedir:
kartlar bu listeye "ER-n" (n, aşağıdaki sıra numarası) diye başvurur ve
`test/foy_test.mjs` her maddenin en az bir kartta karşılığı olduğunu denetler.
Listeye madde eklerken föye de kart ekle; numaraları ortadan kaydırma (föyün
"Kaynak maddeleri" tablosu numaraları maddelerin başlarına bağlar).

Yukarıdaki "Erişilebilirlik" bölümünde açıklanan otomatik/yapısal
kontroller geçti, ama gerçek bir NVDA+Chrome (Windows) ve bir VoiceOver
(iOS/Mac) testi hâlâ yapılmadı — bu ortamda mümkün değildi. Gerçek bir
Android 16 telefonda Firefox 160 ile yalnızca ekran okuyucu gerektirmeyen
kartlar koşuldu (föyde A, D3, G3, G5; 26 Kasım 2026); TalkBack test
telefonunda kararlı çalıştırılamadığı için ekran okuyucu kartlarının hiçbiri
koşulmadı ve ekran okuyucu kullanan gönüllülerin denemesi bekleniyor. Güncel
durum föyün "Durum" paragrafında. Özellikle şu noktalar doğrulanmalı:

1. Sayfa geçişinde `#nav-announcer`'ın anonsu ("Sayfa N, <Sure> Suresi,
   M. ayet") duyuluyor mu, ve sayfanın Arapça metni **kendiliğinden
   okunmuyor** mu (`#page-container` artık canlı bölge değil -- beklenen bu).
2. `foreignObject` içindeki metin katmanı gezinilerek okunabiliyor mu
   (bilinen risk: bu desen tarayıcı+ekran-okuyucu kombinasyonlarında
   tutarsız olabiliyor) ve Arapça metin Arapça sesle mi okunuyor (metin
   katmanı satırları artık `lang="ar"` taşıyor, belge dili `tr`; ama bunun
   işe yaraması için cihazda bir Arapça ses yüklü ve ekran okuyucunun
   otomatik dil değiştirme seçeneği açık olmalı -- NVDA'da Konuşma
   ayarlarında, VoiceOver/TalkBack'te ses paketlerinde bakılacak). Aynı
   kontrolü üst çubuktaki Arapça sure adında, Oynat düğmesinde ve sure
   listesinde de yap. Ayet panelinde Tefsir bölümünü açınca da (ör. Fâtiha:
   "إياك : Sana") Arapça alıntılar Arapça sesle, "(takva sahiplerine)" gibi
   parantezli Türkçe ifadeler Türkçe sesle okunuyor mu (verideki hatalı
   `hi-Latn`/`de` gibi etiketler yamadan önce başka bir dilin sesini
   seçtirebilirdi)? Ayet satırları artık kelime başına bir `<span>`: satır
   yine tek akıcı satır olarak mı okunuyor, kelimeler tek tek ya da
   aralarında kesintiyle mi okunuyor?
3. Bir ayete dokununca (fareyle tıklayınca) "<Sure> <ayet> detayı açıldı"
   duyuluyor mu; panel gövdesinin ilk içeriği en fazla bir kez okunuyor mu
   (yeni eklenen bir canlı bölgenin ilk içeriğini bazı ekran okuyucular
   okur, bazıları okumaz). Klavyeyle/ekran okuyucuyla aynı panele ve Sure
   Bilgisi'ne artık ayet gezgininden ulaşılıyor (bkz. 8-11. maddeler); bu
   madde fare/dokunma yolu için. Not: o yol hâlâ yalnızca sayfa SVG'sine
   gelen `click` ile çalışıyor (`els.pageContainer` işleyicisi, ayet
   `pointToAyah(e.clientX, e.clientY, ...)` ile imleç konumundan
   bulunuyor); bir ekran okuyucunun "etkinleştir" hareketinin bu SVG'ye
   `click` üretip üretmediği sınanmadı.
4. Tefsir düğmesine odaklanınca "daraltılmış", basınca "genişletilmiş", tekrar
   basınca yine "daraltılmış" duyuluyor mu (`aria-expanded`); açılınca tefsir
   metni okunuyor mu ve bu duyuru düğmenin durum duyurusuyla çakışmadan ya da
   birbirini kesmeden geliyor mu (metin binlerce karakter; canlı bölge);
   kapatınca metin artık okunmuyor mu (okuma/tarama modunda düğmenin altında
   tefsir metni kalmamalı).
5. Kapat düğmesine/Esc'ye basınca "Ayet detayı kapatıldı" duyuluyor mu.
6. Bir modal açılınca (ör. üst çubuktan Sure Seç) ekran okuyucu başlığı ve
   rolü okuyor mu ("Sure Seç, iletişim kutusu" gibi), odak modalın içinde
   mi, Tab/Shift+Tab modalın dışına çıkmadan dönüyor mu.
7. Kapat/Esc/perdeye dokunma/bir öğe seçme ile kapanınca odak modalı açan
   düğmeye dönüyor mu ve ekran okuyucu oradaki düğmeyi okuyor mu. Safari/iOS
   tıklanan düğmeye odak vermediği için açan öğe orada "son tıklanan
   etkileşimli öğe"den (en fazla 1 sn önce) bulunuyor -- özellikle iPhone'da
   doğrula. Arama -> konu gibi zincirde odak başa, yani Arama düğmesine
   dönmeli.
8. Ayet gezgini (`#ayah-nav`): Tab ile gelince ekran okuyucu "Sayfa gezgini"
   bölgesini, "Sure başlıkları" ve "Sayfadaki ayetler" listelerini ve
   düğmeleri okuyor mu ("Fâtiha Suresi, 3. ayet, düğme"; seçili ayette
   "geçerli", panel açıkken "genişletilmiş" gibi); `aria-describedby`
   ipucu ("Ayetler arasında gezinmek için yukarı ve aşağı ok tuşlarını,
   ayrıntıyı açıp kapatmak için Enter tuşunu kullanın.") okunuyor mu.
9. Yukarı/Aşağı ile ayet değiştirirken **çift okuma** var mı (odaklanan
   düğmenin adı + `#nav-announcer`'ın "Sayfa N, <Sure> Suresi, M. ayet"
   anonsu)? Varsa ve rahatsız ediyorsa biri kaldırılmalı; şimdilik güvenli
   taraf olarak ikisi de duruyor.
10. Enter ile panel açılınca odak panelde mi ve "<Sure> <ayet> detayı,
    bölge" okunuyor mu; Tab panelin içindeki düğmelere/konu etiketlerine
    gidiyor mu; Esc/Kapat ile kapanınca odak o ayet düğmesine dönüyor ve
    okunuyor mu. VoiceOver (iOS/Mac) ve TalkBack'te "etkinleştir"
    hareketi gezgin düğmesine `click` üretip paneli açıyor mu.
11. NVDA/JAWS tarama modunda ok tuşlarını ekran okuyucu kendisi kullanır,
    gezginin Yukarı/Aşağı işleyicisi orada çalışmaz: sanal imleçle bir ayet
    düğmesine gelip Enter'a basmak paneli açıyor mu (ayet seçili değilse
    önce seçip açıyor mu), sure başlığı düğmesi Sure Bilgisi'ni açıyor mu.
12. Ayet paneli açıkken sayfa metni ekran okuyucuyla gezinilirken **bir kez**
    mi okunuyor (sayfa, sonra panel; panelin altında sayfa metni tekrar
    başlamıyor mu)? VoiceOver/TalkBack'te panelin altındaki satırların
    üstünde parmakla gezinince ne duyuluyor: alt kopya `aria-hidden` olduğu
    için sessizlik beklenir. Bu rahatsız ederse alt kopyayı bütünüyle
    gizlemek yerine, üst kopyada kesimin altında kalan satırlar ile alt
    kopyada kesimin üstünde kalanları tek tek gizleyen (okuma sırası görsel
    sıraya uyar) bir yönteme geçilebilir; o durumda gerçek SVG'ye işaret
    koymak gerektiğinden, kapanışta ve sayfa değişiminde temizlenmesi ayrıca
    sınanmalı.
13. Oynat düğmesi: Tab ile gelince ekran okuyucu "Oynat, بسم الله الرحمن
    الرحيم, düğme" gibi okuyor mu (Türkçe eylem Türkçe sesle, ibare Arapça
    sesle)? Enter/Space/dokunmayla çalmaya başlayınca odaktaki düğmenin
    yeni adı ("Duraklat …") duyuruluyor mu (bazı ekran okuyucular odaktaki
    öğenin değişen adını söylemez; öyleyse en azından ayet anonsu yeni
    içerik veriyor mu), tekrar basınca ad "Oynat"a dönüyor mu, "basılı" /
    "geçiş düğmesi" gibi bir durum duyulmuyor mu? Sesle kumanda (iOS'ta Ses
    Kontrolü, Windows'ta Sesli Erişim) "Oynat" dediğinde ya da ekrandaki
    Arapça ibareyi söylediğinde düğmeye basıyor mu?
14. Görünüm: telefonda düşük parlaklıkta ya da güneş altında, ayrıca Windows
    Yüksek Karşıtlık / iOS "Kontrastı Artır" açıkken bağlantılar (Sure Bilgisi,
    konu açıklamaları), "Ontoloji" rozeti, çalan Oynat düğmesi ve alt rüku
    rakamları okunuyor mu; alt rüku rakamı sayfanın siyahından hâlâ ayırt
    ediliyor mu (bilinçli ödünleşme, yukarıdaki "Renk kontrastı" paragrafı)?
    Ezber alanlarına Tab ile gelince odak halkası net görünüyor mu?
15. Konu modalı (ayet panelinde bir konu etiketi -> "Allah" gibi bir konu):
    açıklamadaki "Kur'an" ve "İslam" Tab ile gelince ekran okuyucu "Kur'an,
    bağlantı" gibi okuyor mu (bağlantı sayısı/konumu duyuluyorsa doğru mu)?
    Enter (dokunmatik ekran okuyucuda çift dokunuş) konuya götürüyor mu ve
    ardından "Kur'an, iletişim kutusu" gibi yeni başlık duyuluyor mu? Space
    hiçbir şey yapmıyor mu, çipe Enter basınca da başlık duyuluyor mu? Odak
    halkası bağlantının çevresinde net görünüyor mu? Hedefsiz etiketler (ör.
    "Kalp" konusunda "vücut azaları") düz metin olarak okunuyor, cümlenin
    akışını bozmuyor mu? Kökte hiç "Geri dön" düğmesi duyulmuyor mu; bir
    ya da iki adım gidip Geri'ye basınca önceki konunun başlığı ("Allah,
    iletişim kutusu") duyuluyor mu, odak sayfanın başına kaçmıyor mu?
16. Ezber, "Sure Seç" açıkken: Dinle/Oku/Yaz sekmeleri artık okunmuyor ve Tab
    durağı değil mi (yalnızca seçici içeriği)? Seçiciden dönünce sekmeler geri
    geliyor mu?
17. Sure Bilgisi (gezginin "<Sure> Suresi hakkında bilgi" düğmesi -> metindeki
    "Bakara" ya da "1-32" gibi bir bağlantı): bağlantıya Enter basınca ekran
    okuyucu "<Sure>, iletişim kutusu" diye başlığı okuyor mu (başlık
    değişmediği için yeni görünüme girildiği anlaşılıyor mu, yoksa ayrıntı
    paneline bir ad/başlık mı gerekir)? Tab "Kapat"a, sonra "Geri dön"e
    gidiyor mu; Geri'ye basınca odak aynı bağlantıya dönüp okunuyor mu?
    "Mushaf'a Sureye Git" / "Mushaf'ta Ayete Git"ten sonra odak gidilen
    ayetin gezgin düğmesinde mi; sayfa yeniden kurulana kadar (yaklaşık
    40-60 ms) eski açan düğmenin kısa süre okunması rahatsız ediyor mu?
18. Sure Bilgisi, kapalı bölümler (ör. Âl-i İmrân'da yalnızca "İsim" açık):
    Tab yalnızca "Kapat"a, bölüm başlıklarına ve açık bölümün bağlantılarına
    mı gidiyor (kapalı bölümlerin bağlantıları atlanıyor mu)? Ekran okuyucu
    kapalı bölümün metnini (göz atma kipinde de) okumuyor mu; bir başlıkta
    Enter/Space ile açınca içerik hemen okunur oluyor mu? Modal açılışında
    Shift+Tab son bölümün başlığına mı gidiyor?
19. Ezber > Oku (klavyeyle başlat; Fâtiha 1-2 gibi kısa bir aralık yeter):
    oturum başlayınca ekran okuyucu "Oku çalışması başladı", sayfa/ayet ve "Bu
    ayette 4 kelime var" diye okuyor mu; odak "Sıradaki kelimeyi aç, düğme"de
    mi ve düğme ekranda görünüyor mu? Enter/Space (dokunmatik ekran okuyucuda
    çift dokunuş) her seferinde "1. kelime: adıyla" gibi bir satır okutuyor
    mu; art arda hızlı basınca yalnızca sonuncusunun okunması mı, yoksa
    hepsinin kuyruğa girip gecikmesi mi oluyor (hangisi daha az rahatsız
    ediyor)? "Ayet tamamlandı" ile ayetin sesli okunması konuşmanın üstüne
    biniyor mu? Ayet okunurken düğmeye basmak sessiz kalıyor: kullanıcıyı
    şaşırtıyor mu ("bekleyin" duyurusu gerekir mi)? Kapaklı kelimeler artık
    sayfa metninden gizli (`aria-hidden`): göz atma kipinde ya da dokunarak
    gezinirken açılmamış kelimeler hiç okunmuyor, açılan kelime kapağı
    kalkınca okunuyor mu (satırın geri kalanı akıcı mı, kelimeler arasında
    gereksiz duraklama yok mu)? Göz atma kipi arabelleği oturum sırasında
    güncel kalıyor mu, imleç kayıyor mu? Açılan Arapça kelimeyi duymak için
    sayfa metnine gitmek gerekiyor: bu akış kullanılabilir mi? Bitince
    ("Ezber çalışması bitti") odak "Ezber" düğmesinde mi, sayfa metni yeniden
    tam okunuyor mu; Yaz'da "Sıradaki kelimeyi aç" hiç duyulmuyor mu?
20. Ezber > Yaz (klavyeyle başlat; Fâtiha 1-2 yeter): oturum başlayınca ekran
    okuyucu "Yaz çalışması başladı", sayfa/ayet ve "Bu ayette 19 harf var"
    diye okuyor mu; odak ilk tuşta ("ا elif, düğme") ve odak halkası görünüyor
    mu? Klavyeye gelince "Arapça harf klavyesi, grup" duyuluyor mu; tuş adları
    ("ب be" vb.) anlaşılır mı, Türkçe okunuşlar (elif, be, te, se, cim, ha,
    hı, dal, zel, ra, ze, sin, şın, sad, dad, tı, zı, ayn, gayn, fe, kaf, kef,
    lam, mim, nun, he, vav, ye, hemze) doğru ve uygun mu (Arapça sesi olan bir
    okuyucuda harf ve okunuş art arda okununca gereksiz yineleme oluyor mu)?
    Doğru tuş "Doğru", yanlış tuş "Bu harf değil", kelime sonunda "Doğru.
    Kelime tamamlandı" okunuyor mu; hızlı art arda basışta yalnızca
    sonuncusunun okunması rahatsız ediyor mu? Açılan harfin kendisi okunmuyor
    (yalnızca tuşun adı): yeterli mi? 💡 "İpucu: <karşılık>" okutuyor, tekrar
    basınca "İpucu kapatıldı" mı? Oklar (Sol/Sağ/Yukarı/Aşağı) odağı tuşlar
    arasında gezdiriyor ve sayfayı çevirmiyor mu (NVDA/JAWS göz atma kipinde
    oklar ve harf tuşlarını okuyucu kendisi tüketebilir: Tab + Enter yolu
    yeterli mi)? Arapça klavye düzeniyle (donanım ya da ekran klavyesi) bir
    harfe basmak doğrudan o harfi açıyor mu? Ayet okunurken tuşlar sessiz
    kalıyor: kullanıcıyı şaşırtıyor mu? Sayfa metni: bir kelime son harfi
    yazılana kadar okunmuyor, tamamlanınca okunuyor mu (yarım kelime hiç
    okunmuyor mu; ayet sonu işaretleri okunuyor mu)? Bitince odak "Ezber"
    düğmesinde mi?
21. Sayfa çevirme okları: düz Sol/Sağ eskisi gibi çeviriyor mu (Sol sonraki,
    Sağ önceki; "Sayfa N, ..." anonsu duyuluyor mu)? Alt+Sol/Sağ (macOS'ta
    Cmd+Sol/Sağ) tarayıcıyı geri/ileri götürüyor ve uygulama sayfayı
    ÇEVİRMİYOR mu (dönüşte son kalınan sayfada mı açılıyor)? Ezber > Yaz
    sürerken bir ekran tuşunda Shift+Sol oturumu bitirmiyor mu? Ekran
    okuyucunun kendi ok kısayolları (ör. VoiceOver'da Ctrl+Option+Sol/Sağ)
    sayfa çevrilmeden çalışıyor mu? Tuşu basılı tutunca sayfalar akıyor ve
    ekran okuyucu yalnızca sonuncusunu mu söylüyor?
22. Cüz (Cüz/Hizb/Rub/Menzil) ve Ezber (Dinle/Oku/Yaz) sekmeleri: ekran
    okuyucu sekmenin adını, konumunu ("2/4" gibi) ve seçili durumunu söylüyor
    mu? Tab, Kapat'tan sonra seçili sekmeye geliyor ve bir sonraki Tab
    doğrudan panelin ilk öğesine geçiyor mu (sekmeler tek durak mı)? Sol/Sağ
    komşu sekmeye geçiyor, son sekmeden başa sarıyor, her adımda yeni sekme
    "seçili" diye okunuyor ve panel değişiyor mu? Home/End ilk/son sekmeye
    gidiyor mu? Sağ oku basılı tutmak ekran okuyucuyu boğuyor mu? Sekmeye
    gelince odak halkası net görünüyor mu? Pencereyi kapatıp açınca ilk sekme
    seçili mi?
23. Ezber'de Kârî ve Sure alanları: ekran okuyucu düğmeyi alan adı ve değeriyle
    ("Kârî Husarî (Mücevved)", "Sure 3. Âl-i İmrân") okuyor mu? "Liste kutusu"
    gibi bir ipucu VERMİYOR mu (`aria-haspopup` kaldırıldı)? Düğmeye basınca
    "Sure Seç" / "Kârî Seç" başlığı okunuyor mu, ardından Tab önce Geri'ye,
    sonra şu anki satıra (listenin tek durağı, madde 26) geçiyor mu? Satır
    seçince ya da Geri'ye basınca odak düğmeye dönüyor ve düğme yeni değeriyle
    okunuyor mu? Seçici açıkken Esc modalı kapatıyor ve odak Ezber düğmesine
    dönüyor mu? Kârî düğmesinde Aşağı ok bir şey yapmıyor, değer yalnızca
    listeden değişiyor mu? (Mevcut satırın "geçerli" diye okunması madde 25'te.)
24. Ezber'de (Dinle, Oku, Yaz) geçersiz aralık: başlangıcı bitişten büyük
    (5-2) ya da sure uzunluğunu aşan (3. sure için 5-999) bir aralıkla
    Uygula'ya basınca uyarı okunuyor mu ("Bitiş ayeti, başlangıç ayetinden
    küçük olamaz." / "Bu sure 200 ayetten oluşuyor.") ve odak Bitiş alanında
    mı? Bitişi düzeltip (yazarak ya da sayı okuyla) Uygula'ya basınca oturum
    başlıyor mu? Esc'le kapatıp yeniden açınca Uygula çalışıyor mu? Ekran
    okuyucu düzeltme sırasında eski uyarıyı yeniden okuyor mu?
25. Modal listeleri (Sure, Cüz/Hizb/Rub/Menzil, Ezber'in Sure ve Kârî
    seçicileri): ekran okuyucu şu anki satırı "geçerli" diye okuyor mu (Sure 3
    açıkken "3 ... Âl-i İmrân, geçerli")? Etkin olmayan satırlar "geçerli"
    demiyor, başka satıra geçince eski satırdan işaret kalkıyor mu? Sure
    satırındaki "ayetlerini listele" düğmesiyle ayet düğmeleri açılınca düğme
    "Âl-i İmrân Suresi, 3. ayet" diye okunuyor, seçili ayet "geçerli" mi ve
    ayet gezgininin düğmeleriyle aynı biçimde mi? Ezber'in dört seçici düğmesi
    "liste kutusu" demiyor mu?
26. Modal listelerinde ok tuşu gezintisi (Sure, Cüz/Hizb/Rub/Menzil, Ezber'in
    Sure ve Kârî seçicileri): Tab listeye TEK durakla giriyor mu (Sure modalında
    Kapat'tan sonra şu anki sure, Cüz'de şu anki satır) ve sonraki Tab listeden
    çıkarıyor mu (Sure modalında başa, Kapat'a dönüyor)? Ekran okuyucu satırı
    adıyla ve "geçerli" durumuyla okuyor mu? Yukarı/Aşağı bir satır, Home/End
    ilk/son satır, PageUp/PageDown yaklaşık bir ekran atlıyor mu; odaklanan
    satır her adımda ekranda ve her adımda okunuyor mu; uçlarda odak yerinde
    kalıyor mu? Sure satırlarında Sağ/Sol sure düğmesi ile "ayetlerini listele"
    düğmesi arasında geçiyor, Yukarı/Aşağı sütunu koruyor mu?
    Cüz/Hizb/Rub/Menzil listelerinde ve Ezber seçicilerinde Sol/Sağ bir şey
    yapmıyor mu? NVDA/JAWS göz atma kipinde ok tuşlarını okuyucu kendisi
    tüketiyor mu (satıra Tab'la gelince ok tuşu çalışıyor mu, yoksa odak/form
    kipine geçmek mi gerekiyor)? Sanal imleç (Tab'sız) `tabindex="-1"` satırlara
    da gidiyor mu? Ok tuşunu basılı tutmak okuyucuyu boğuyor mu? Enter satırı
    seçiyor, modal kapanıyor ve odak açan düğmeye dönüyor mu? Ayet düğmeleri
    (açılan ızgara) bu gezintiye girmiyor, kendi gezintisi var mı (madde 27)?
27. Ayet düğmeleri ızgarası (Sure modalında "ayetlerini listele"): Tab ızgaraya
    TEK durakla giriyor mu (seçili ayet varsa o, yoksa 1. ayet; Bakara'da 286
    Tab değil 1) ve sonraki Tab ızgaradan çıkarıyor mu (modalın başına,
    Kapat'a)? Ekran okuyucu düğmeyi "Bakara Suresi, 255. ayet" diye ve seçiliyse
    "geçerli" diye okuyor mu? Izgaraya girerken önce "Bakara Suresi ayetleri" ve
    bir grup olduğu duyuluyor mu (ok tuşuyla gezerken yeniden okunmuyor mu),
    düğme adındaki aynı sure adı ardından can sıkıcı bir tekrar mı? Sağ/Sol bir
    önceki/sonraki ayet (satır sonunda yandaki satıra geçiyor), Yukarı/Aşağı bir
    üst/alt satırda yatay olarak en yakın düğme (Bakara'da 100. ayetten sonra
    satıra 9 yerine 8 düğme sığıyor: odak görsel olarak "tam üstüne/altına" mı
    gidiyor?), Home/End ilk/son ayet, PageUp/PageDown 10 satır (yaklaşık bir
    ekran) atlıyor mu; odaklanan düğme her adımda ekranda ve her adımda okunuyor
    mu; uçlarda odak yerinde kalıyor mu? NVDA/JAWS göz atma kipinde ok tuşlarını
    okuyucu kendisi tüketiyor mu (düğmeye Tab'la gelince ok tuşu çalışıyor mu,
    yoksa odak/form kipine geçmek mi gerekiyor)? Sanal imleç (Tab'sız)
    `tabindex="-1"` ayet düğmelerine de gidiyor mu? Ok tuşunu basılı tutmak
    okuyucuyu boğuyor mu? Enter ayeti seçiyor, modal kapanıyor ve odak açan
    düğmeye dönüyor mu? Sesli okuma sürerken (sayfa ve seçili ayet ilerlerken)
    ızgarada gezen kullanıcının odağı yerinde kalıyor mu? Telefonu yatırınca ya
    da yazı boyutunu büyütünce satırlar doğru hesaplanıyor mu (Yukarı/Aşağı yeni
    yerleşime göre mi gidiyor)?

Beklenenden farklı çıkarsa canlı bölge değişikliği, dil işaretleri, modal odak
yönetimi, ayet gezgini, alt kopyanın gizlenmesi, Oynat düğmesinin adı, renk
kontrastı / Ezber odak halkası, konu bağlantılarının klavye erişimi, `hidden`
kuralı / Geri düğmesi, hedefsiz konu etiketlerinin düz metin görünümü, Sa'dî
tefsirinin dil işaretleri, Sure Bilgisi ayrıntı görünümünün odağı, Sure
Bilgisi'nde kapalı bölümlerin gizlenmesi, Ezber > Oku'nun klavye yolu (iki
küçük düzeltmesiyle birlikte: Oku'da Türkçe karşılık verisinin yüklenmesi, ses
başarısızken ayet atlama), Ezber > Yaz'ın klavye yolu, Ezber'de kapak altı
metnin ağaçtan çıkarılması, tefsir sekme düğmesinin durumu ve sayfa çevirme
oklarının yalnızca düz Sol/Sağ'a daraltılması, Cüz/Ezber sekmelerinin ok
tuşu gezintisi, Ezber'in Kârî seçicisi (Sure seçiciyle aynı kalıp, odak
düzeltmeleriyle), Ezber aralık uyarısının silinmesi, modal listelerinin ekran
okuyucu anlamı (`aria-current`, ayet düğmesi adı, `aria-haspopup`), modal
listelerinin ok tuşu gezintisi (tek Tab durağı), ayet düğmeleri ızgarasının ok
tuşu gezintisi ve ayet düğmeleri ızgarasının adlı grubu ayrı ayrı tek
commit'tir, geri alınabilir.

### PWA: gerçek tarayıcıda ses önbelleği testi

Bu maddelerin adım adım denenebilir hâli [TEST_FOYU.md](TEST_FOYU.md)'nin
"G. Ses sunucusu, çevrimdışı ve kurulum" bölümündedir (kartlar "PW-n" diye
başvurur; kurallar yukarıdaki ER listesindekiyle aynı).

Yukarıdaki "Ses önbelleği ve `Range`" ile "Ses önbelleği kotası" ölçümleri
başsız Chromium 153'te, yerel bir sahte CDN'e karşı yapıldı; gerçek ses CDN'i ve
yayın adresi bu ortamdan erişilemediği için burada hiç denenmedi. Gerçek bir
Android 16 telefonda Firefox 160 ile 26 Kasım 2026'da elle denenenler: madde
3'ün Android'deki Firefox yarısı (föyde G3: ayet sesi çalıyor, uçak modunda
eûzü çalıyor) ve kurulum ile çevrimdışı açılış (föyde G5); ikisi de geçti.
Safari/iOS (madde 3'ün öbür yarısı), masaüstü Firefox ve DevTools isteyen
1, 2 ve 4. maddeler denenmedi. Gerçek tarayıcıda ve cihazda doğrulanması
gerekenler:

1. Gerçek CDN'in `Range` davranışı: DevTools > Network'te `audio-cdn.tarteel.ai`
   isteği 206 mı 200 mü dönüyor, yanıtta `Content-Range` ve
   `Access-Control-Allow-Origin` var mı? Bir ayet ilk kez çalarken ses hemen
   başlıyor mu (eskiden indirme süresi kadar gecikiyordu)? Application > Cache
   Storage > `dijital-mushaf-audio-v1`'de kayıt oluşuyor mu, o ayet uçak modunda
   baştan sona çalıyor mu?
2. Yayındaki (github.io) eûzü klibi: ilk ziyaretten sonra uçak modunda
   Fâtiha'dan Oynat (ya da Ezber > Dinle, Fâtiha) -> eûzü çalıyor mu? Konsolda
   "Partial response (status code 206) is unsupported" uyarısı çıkmıyor mu?
   Cache Storage > `dijital-mushaf-shell-v1`'de `audio/euzuhusari.mp3` ve
   `audio/euzuabdulsamad.mp3` var mı; Abdülbâsıt seçiliyken (Ezber > Dinle) de
   çalıyor mu?
3. Safari/iOS ve Firefox: ayet sesi çalıyor mu, uçak modunda eûzü çalıyor mu?
   (Safari/WebKit'in medya isteklerinde 206 + `Content-Range` beklediği
   biliniyor; çevrimdışı eûzü dilimlemesi bunun içindi, denenmedi.)
4. Kota: birkaç yüz ayet dinledikten sonra DevTools > Application > Storage'daki
   kullanım ve kota ne durumda? (Chromium'da opak yanıtlar gerçek boylarından
   çok daha fazla kota sayıyor: sahte CDN'de 98 KB'lık klip başına ≈ 6,8 MB.)
   Kullanım kotanın %80'ine gelince (ya da bir `[sw] önbelleğe alınamadı` ...
   `QuotaExceededError` uyarısından sonra) Cache Storage >
   `dijital-mushaf-audio-v1`'deki ilk (en eski) kayıtlar siliniyor mu, çalma
   sürüyor mu, `dijital-mushaf-shell-v1` ile `dijital-mushaf-data-v1` olduğu
   gibi duruyor mu? `navigator.storage.estimate()`'in bildirdiği kota gerçek
   sınıra yakın mı? (Sahte ortamdaki bellek-içi profilde gerçek sınır
   bildirilenin ≈ %19-21'iydi.)

Beklenenden farklı çıkarsa düzeltme `sw.js`'te; ses `Range` kuralı, yazmayı
beklememe ve eûzü önbelleği tek commit'tir, kota tahliyesi ayrı bir commit'tir;
ikisi de geri alınabilir.

### Kelime tahlili

Ekran görüntüsündeki gibi her kelimenin altında isim/fiil/harf, bâb,
zaman, şahıs, cem-i müzekker/müennes gibi geleneksel Arapça gramer
bilgisi göstermek istiyoruz. Üç seçenek var, üçü de aynı ~77.430 kelimeyi
kapsıyor:

- **QUL'un root/stem/lemma exportu** (`qul.tarteel.ai/resources/morphology`)
  -- yalnızca kök/gövde/sözlük hali veriyor, POS/gramer bilgisi yok.
  Tek başına yetmez.
- **corpus.quran.com** (Quranic Arabic Corpus, Kais Dukes, Leeds Üniversitesi)
  -- QUL'un root/stem/lemma'sının asıl kaynağı; ama kendisi çok daha
  zengin: her kelimeyi POS + tam morfolojik özelliklerle (zaman, şahıs,
  cinsiyet, i'rab hâli...) etiketliyor, üstelik **bilhassa geleneksel
  Arapça nahiv/sarf çerçevesine göre** (bkz. proje sayfası). Format:
  `(6:76:7:1) qaAla | STEM POS:V PERF LEM:qaAla ROOT:qwl 3MS`. GNU
  GPL ile `corpus.quran.com/download/`'dan indirilebiliyor (GPL
  "paylaş-aynı-şekilde" şartı taşıyor -- proje de `GPL-3.0-or-later` olduğundan
  uyumlu; bkz. README.tr.md, "Lisans ve telif").
- **sina.birzeit.edu/quran** (QuranMorph, Birzeit Üniversitesi/SinaLab)
  -- daha yeni, 3 dilbilimci tarafından elle etiketlenmiş, Qabas
  sözlüğüne bağlı lemma'lar ve 40 etiketli daha zengin bir tagset
  (SAMA/Qabas) kullanıyor, açık kaynak.

Üçünün de POS etiketleri İngilizce/Latin kısaltma (`V`, `PERF`, `3MS`
gibi) -- asıl iş, hangi kaynağı seçersek seçelim, bu etiketleri "Fi'l-i
Mazi", "Cem'i Müzekker Muhatab", "İftiâl Bâbı" gibi Türkçe geleneksel
terimlere çeviren bir eşleme sözlüğü kurmak (~40 etiket + fiil bâbları).
Bu, kelime meali/meal/tefsir'den çok daha büyük bir iş; hangi kaynaktan
başlayacağımıza (muhtemelen corpus.quran.com -- daha köklü/belgeli) karar
verip ilerleyeceğiz.

### El-Müfredât

Kuranmeali.com'un elmufredat.sql'i (Ragıb el-İsfahânî'nin El-Müfredât'ı,
Abdulbaki Güneş–Mehmet Yolcu çevirisi) kullanılmama kararı kesinleşti
(bkz. proje notları) — kalan yol: Arapça aslını (~1000 yıllık, kamu malı)
Şamele gibi açık bir kaynaktan çekip üstüne kendi/lisanslı bir Türkçe
karşılık koymak. Bu, kelime meali/meal/tefsir'den çok daha büyük, ayrı
bir proje olur; henüz başlanmadı.
