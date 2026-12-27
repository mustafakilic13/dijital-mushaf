# Veri, ses ve yazı tipi kaynakları

Son denetim: 2026-11-14 (bölüm 1'deki QUL lisans sayfalarının metni, bölüm 4'teki İngilizce kelime meali ve bölüm 6'daki
İngilizce konular: 2026-12-06; bölüm 3'teki İngilizce meal: 2026-12-08, QuranEnc'in yanıtı: 2026-12-14, atıf satırının o yanıta göre
değiştirilmesi: 2026-12-20; bölüm 5'teki Sa'dî tefsirinin QuranEnc sayfalarının yeniden okunması ve atıf satırının aynı kalıba
getirilmesi: 2026-12-21; bölüm 7'deki İngilizce sure bilgisi: 2026-12-14). Bu belge bir hukuki görüş DEĞİLDİR; projenin
kullandığı verilerin nereden geldiğini ve kullanım koşullarının ne kadarının
doğrulanabildiğini kaydeder. Kod ve yazı tipi lisansları için
`THIRD_PARTY_NOTICES.md`'ye, projenin kendi lisansı için `LICENSE`'a bakın.

**Aşağıdaki veri, ses ve yazı tipi dosyaları projenin kendi lisansının
kapsamında DEĞİLDİR; her biri kendi sahibinin koşullarına tabidir.** Projenin
kendi lisansı yalnızca bu projede yazılan kodu, testleri, belgeleri ve bu
projede üretilen çeviri/derleme emeğini kapsar; çevrilen ya da dönüştürülen
kaynak metinlerin hakları, o metinlerin sahiplerindedir.

## Nasıl okunur

- **Doğrulandı**: lisans metni ya da lisans sayfası okundu (yalnızca denetim
  tarihindeki hâli; sonradan değişmiş olabilir).
- **Doğrulanamadı**: lisans/hak sahibi bilgisi bulunamadı, kaynak belirtilmemiş
  ya da sayfa okunamadı. "Doğrulanamadı" izin YOK demek değildir; izin olup
  olmadığının bilinmediği anlamına gelir.
- **Kısmen doğrulandı**: kaynağın ya da lisansın bir kısmı okundu veya bir kısmı için
  koşullar belli; kalanı doğrulanamadı. Satırda hangi kısmın hangisi olduğu yazılır.
- **Olgusal**: yalnızca numara/sınır bilgisi (sayfa, cüz, ayet sayısı gibi).
  Telif açısından ayrıca incelenmedi.
- **Bu projede üretildi**: kod, simge, çeviri ve derleme çıktıları.

## Özet tablo

| Dosya | İçerik | Kaynak | Durum |
|---|---|---|---|
| `data/mushaf.json` | 604 sayfalık Arapça metin ve satır düzeni | QUL "Digital Khatt V2 script - Word by word" (id 48) + QUL "Digital Khatt(KFGQPC V2 1421H print) layout" (id 21) | Doğrulanamadı |
| `data/ayahs.json`, `data/page-first-ayah.json`, `data/surah-pages.json` | ayet/sayfa dizinleri | mushaf verisinden bu projede türetildi | Olgusal |
| `data/surahs.json` | sure adları, ayet sayıları, iniş yeri | QUL "Quran metadata" + Türkçe adlar bu projede eklendi | Olgusal |
| `data/juz.json`, `data/hizb.json`, `data/rub.json`, `data/manzil.json`, `data/ruku.json` | bölüm başlangıçları | QUL "Quran metadata" exportları | Olgusal |
| `data/meal.json` | Elmalılı meali | QUL translation id 233 "Elmalili Hamdi Yazir" | Doğrulanamadı |
| `data/meal-en.json` | İngilizce meal (Saheeh International), dipnotlarıyla | QuranEnc.com, çeviri kimliği `english_saheeh` ("English Translation - Noor International Center"), sürüm 1.1.2 CSV dosyası; `tools/build_meal_en.py` ile üretildi, metne dokunulmadı | Kısmen doğrulandı (QuranEnc.com şartları okundu: yeniden yayım şartlı serbest; atıf, sürüm numarası ve çeviri bilgisi uygulamada ve dosyada duruyor; QuranEnc'in geliştirici bölümündeki en son dosya bizimkiyle aynı sürüm (proje sahibi bildirdi, 2026-12-14), ama listesi V1.1.3 yazıyor ve bu etiket açıklanmadı; bulunan farklar 2026-12-13'te bildirildi ve QuranEnc ekibine ulaştı; atıf satırı QuranEnc'in 2026-12-14'te istediği biçimde (çeviri adı, "Source: QuranEnc.com", sürüm); çevirmenin adı doğrulanamadı: bölüm 3, açık iş 13) |
| `data/word-meal.json` | Türkçe kelime kelime meal | QUL translation id 99 "Turkish wbw translation" | Doğrulanamadı |
| `data/word-meal-en.json` | İngilizce kelime kelime meal | QUL translation id 92 "English Word by Word Translation" (yazar, yayıncı ve kaynak belirtilmemiş); `tools/build_word_meal_en.py` ile temizlendi | Kısmen doğrulandı (QUL'un lisans sayfası okundu: "lisans henüz doğrulanmadı, yayıncının koşullarına bakın"; metin Quranic Arabic Corpus'un kelime çevirisiyle karşılaştırılan üç yerde (Fâtiha, 2:255, 10:2) neredeyse aynı, bu yüzden Corpus'un GPL v3 + atıf şartı bu veri için de geçerli sayıldı; asıl kaynak ve izin doğrulanamadı, bkz. bölüm 4) |
| `data/tafsir-saadi.json` | Türkçe Sa'dî tefsiri | QUL tafsir id 484 "Tafsir As-Saadi - Turkish"; çevirinin asıl kaynağı QuranEnc.com (proje sahibi bildirdi) | Kısmen doğrulandı (QuranEnc.com şartları okundu: yeniden yayım şartlı serbest; atıf ve sürüm numarası uygulamada gösteriliyor; QUL kopyasının QuranEnc metniyle ve gösterilen sürümle aynılığı ile çevirmen adı doğrulanamadı, bkz. bölüm 5) |
| `data/topics-tr.json` | 2512 konu (ontoloji, tematik, genel) | QUL ayah-topics id 45; Türkçesi bu projede üretildi | Kısmen doğrulandı (ontoloji: GPL v3 + atıf şartı); tematik ve genel: Doğrulanamadı |
| `data/topics-en.json` | aynı 2512 konu, İngilizce | QUL ayah-topics id 45'in İngilizce özgün metni (çeviri değil); `tools/build_topics_en.py` yalnızca ad boşluklarını temizledi | Kısmen doğrulandı (ontoloji: GPL v3 + atıf şartı; QUL'un lisans sayfası okundu: "lisans henüz doğrulanmadı"); tematik ve genel: Doğrulanamadı (tematik adlar Clear Quran'ın sözcükleri olabilir) |
| `data/surah-info-tr.json` | 114 sure bilgisi, Türkçe | QUL surah-info id 3 (İngilizce); Türkçesi bu projede üretildi | Doğrulanamadı (bölüm 7, açık iş 1) |
| `data/surah-info-en.json` | 114 sure bilgisi, İngilizce | QUL surah-info id 3 "Surah Info - English" (QUL'un metni, iki başlık hatası dışında değiştirilmeden); `tools/build_surah_info_en.py` denetledi | Doğrulanamadı (QUL sayfası yazar, yayıncı ve lisans vermiyor, lisans alanı "Not yet confirmed."; metin Mevdûdî'nin sure girişleriyle örtüşüyor: bölüm 7, açık iş 1) |
| `data/recitation-abdulsamad-mujawwad.json`, `data/recitation-husary-mujawwad.json` | ayet ses adresleri ve kelime zamanlamaları | QUL "Recitations and segments data" exportları | Doğrulanamadı |
| `data/surah-headers/` (114 dosya) | sure başlığı kutularının SVG yolları | `QCF_SurahHeader_COLOR` yazı tipinden bu projede üretildi | Doğrulanamadı |
| `tools/raw-data/QCF_SurahHeader_COLOR-Regular.woff2` | sure başlığı renkli yazı tipi (ham girdi) | QUL / Quran.com kaynaklı olduğu sanılıyor; kayıt yok | Doğrulanamadı |
| `tools/raw-data/ayah-recitation-*.json`, `tools/raw-data/quran-metadata-*.json` | QUL ham exportları | QUL | Doğrulanamadı / Olgusal |
| `audio/euzuabdulsamad.mp3`, `audio/euzuhusari.mp3` | eûzü klipleri (~6 sn) | etiketlerinde VerseByVerseQuran.com | Doğrulanamadı |
| ayet sesleri (depoda YOK) | `audio-cdn.tarteel.ai` adreslerinden akıtılır | Tarteel CDN | Doğrulanamadı |
| `fonts/DigitalKhattV2.woff2` | Arapça yazı tipi | DigitalKhatt (MIT) | Doğrulandı (depo lisansı) |
| `icons/*.png` | uygulama simgeleri (geçici) | bu projede üretildi | Bu projede üretildi |

## 1. QUL ne söylüyor

Kaynakların çoğu QUL'dan (Quranic Universal Library, https://qul.tarteel.ai)
indirildi. QUL bir dağıtım yeridir; kaynakların sahibi değildir:

- Credits sayfası: "The majority of the resources currently available in QUL
  were created or curated by the community, not Tarteel."
- SSS sayfası: kaynakların telif durumu değişir; bazıları kamu malı, bazıları
  lisanslıdır; kullanmadan önce her kaynağın yazarının lisans bilgisine
  bakılması önerilir. Ticari kullanım için "evet" denir, ama "bazı verilerin
  kısıtlaması ya da atıf şartı olabilir" eklenir. Kaynakların herkese açık bir
  GitHub deposunda yayımlanması, ses dosyalarının barındırılması ya da CDN'in
  kullanımı soruları yanıtlanmamış, GitHub issue'ya yönlendirilmiştir.
- Kaynak sayfaları: bu projenin kullandığı QUL kaynaklarının lisans sayfaları
  (`/resources/<tür>/<id>/licence`) iki tarihte okundu ve QUL aradaki sürede
  sayfaların cümlesini değiştirmiş:
  - 2026-11-14, dokuz sayfa: hepsi aynı cümleyi veriyordu: "We don't have
    copyright information for this resource." Okunan sayfalar: translation/233
    (Elmalılı), translation/99 (kelime meali), tafsir/484 (Sa'dî, Türkçe),
    ayah-topics/45 (konular), quran-script/48 (Arapça metin), font/247
    (DigitalKhatt V2), font/237 (V4 Surah Name Color), recitation/114
    (Abdülbâsıt), surah-info/3 (sure bilgisi, İngilizce).
  - 2026-12-06, on sayfa (bu dokuzu ve translation/92, İngilizce kelime
    meali): hepsi aynı yeni cümleyi veriyor: "We have not confirmed the licence
    of this resource yet. Check the terms with its publisher before you use it
    in a product." Lisans alanı "Not yet confirmed".
  İki okumada da QUL bir kaynak için lisans ya da telif bilgisi vermiyor;
  değişen yalnızca cümle ("telif bilgimiz yok" yerine "lisansı henüz
  doğrulamadık, yayıncının koşullarına bakın"). Bu belgenin öteki bölümlerinde
  alıntılanan "We don't have copyright information for this resource."
  2026-11-14 okumasıdır. 2026-12-14'te surah-info/3'ün kaynak sayfası (lisans
  sayfası değil) ayrıca okundu: lisans alanı yine "Not yet confirmed."; sayfada
  telif bildirimi ya da lisans bağlantısı yok (ayrıntı bölüm 7).

Dolayısıyla "QUL'dan indirildi" bir lisans değildir; her kaynağın gerçek hak
sahibi ve koşulları ayrıca belirlenmelidir. Aşağıdaki bölümler bunun
denetimde ne kadar yapılabildiğini kaydeder.

## 2. Arapça metin ve sayfa düzeni

- `data/mushaf.json`: QUL "Digital Khatt V2 script - Word by word" ve "Digital
  Khatt(KFGQPC V2 1421H print) layout" kaynaklarından (`tools/build_data.py`).
  Lisans sayfası: "We don't have copyright information for this resource."
- QUL Credits sayfası; Kur'an metnini hazırlayıp denetleyenler arasında
  Tanzil'i, DigitalKhatt yazı tiplerini geliştirenler arasında Dr. Amin
  Anane'yi, basılı mushaf görsellerini ve yazı tiplerini yayımlayanlar arasında
  King Fahd Quran Printing Complex'i sayıyor. Bu verinin hangisine dayandığı
  söylenmiyor.
- Metnin Tanzil'e dayandığı doğrulanamadı. Dayanıyorsa Tanzil metin lisansı
  geçerlidir: "Creative Commons Attribution 3.0", "Copyright (C) 2007-2021
  Tanzil Project"; metin değiştirilemez, telif bildirimi türev eserlerde uygun
  biçimde yeniden üretilmelidir (https://tanzil.net/docs/Text_License).
  Uygulama metni değiştirmeden gösterir (kelime kelime ayırıp çizer).
- Sayfa ve satır düzeni Medine mushafı baskısını (KFGQPC 1421H) izliyor. Bu
  düzenin telif durumu araştırılmadı.

## 3. Meal

**Türkçe dosya (`data/meal.json`)**

- `data/meal.json`: QUL translation id 233, "Elmalili Hamdi Yazir". Sayfada
  kaynak, baskı ya da sadeleştiren belirtilmemiş; lisans bilgisi yok.
- Elmalılı Muhammed Hamdi Yazır 1942'de öldü. Türk telif mevzuatında koruma
  süresi genel olarak ölümden sonra 70 yıldır (FSEK m. 27; yeniden
  doğrulanmadı), yani özgün eserin süresi dolmuş görünüyor. Ancak modern
  yazım ya da sadeleştirilmiş baskılar ayrı haklar taşıyabilir; QUL'un hangi
  baskıyı aldığı bilinmiyor. Doğrulanamadı.

**İngilizce dosya (`data/meal-en.json`)**

- Kaynak: QuranEnc.com, çeviri kimliği `english_saheeh`
  (https://quranenc.com/en/browse/english_saheeh). Çeviri sayfasının başlığı
  "English Translation - Noor International Center"; QuranEnc'in İngilizce
  listesindeki (https://quranenc.com/en/home) açıklama "Issued by Noor
  International Center." Dosya, QuranEnc'in CSV indirmesidir
  (`english_saheeh_v1.1.2-csv.1.csv`; proje sahibinin sağladığı kopyanın dosya
  tarihi 2026-12-02) ve `tools/build_meal_en.py` ile üretildi. QuranEnc'in aynı
  çeviri için verdiği SQLite dosyası ile QUL'daki üç kopya
  (`en-sahih-international-*`: dipnot etiketli, satır içi dipnotlu, parçalı)
  yalnızca karşılaştırmak için okundu, veriye girmedi. Veri QuranEnc'ten
  alındı, çünkü QuranEnc yeniden yayım için yazılı şartlar koyuyor; QUL ise
  kaynağın lisansını doğrulamadığını söylüyor (bölüm 1).
- Çevirmen: okunan QuranEnc sayfaları (çeviri sayfası, liste, dosyanın bilgi
  bloğu) tek bir çevirmenin adını vermiyor, yalnızca yayıncıyı, "Noor
  International Center"ı anıyor. Bu belgede ve README'de çeviriye "Saheeh
  International" adıyla da değiniliyor; bu ad çeviri kimliğinden
  (`english_saheeh`) ve QUL'daki aynı metnin adından geliyor; QuranEnc ya da
  yayıncı bu adı bu çeviri için kullanıyor mu, doğrulanamadı (açık iş 13).
  QuranEnc'in 2026-12-14 tarihli yanıtı (aşağıda, "QuranEnc'in yanıtı")
  çeviri adının QuranEnc'te yayımlandığı gibi kullanılmasını istiyor; bu ad
  "English Translation - Noor International Center"dır ve uygulamadaki atıf
  satırı bu adı gösteriyor: "Saheeh International" adı uygulamada gösterilmiyor.
- Şartlar: QuranEnc'in "Hakkında" sayfası (https://quranenc.com/en/home/about,
  2026-12-08'de okundu) bölüm 5'tekiyle aynı yedi şartı sayıyor (sayfanın
  şartlarının özeti): içerikte değişiklik, ekleme ya da silme yapılmayacak;
  yayıncıya ve kaynağa (QuranEnc.com) açıkça atıf yapılacak; yeniden
  yayımlarken sürüm numarası belirtilecek ve çeviri bilgisi belgede
  korunacak; çeviri hakkındaki notlar kaynağa bildirilecek; çeviri kaynaktaki
  son sürüme göre güncellenecek; çeviriler gösterilirken uygunsuz reklam
  konmayacak. Çeviri sayfası ayrıca çevirinin hatasız olamayacağını söylüyor
  ve notları bekliyor. Sayfa bir lisans adı vermiyor.
- Bu şartlara uyum:
  - Değişiklik: dosya betikle üretildi ve metne dokunulmadı: her ayetin metni
    (`t`) ve her dipnot (`f`) CSV'deki gibi, karakter karakter duruyor;
    kırpma, boşluk düzeltme, yeniden numaralama ya da yazım düzeltmesi yok.
    Betiğin yaptığı tek şey dipnot hücresini "[n] " ile başlayan satırlarda
    bölmek; bölme kayıpsız (hücre parçalardan yeniden kurulur ve özgünüyle eşit
    olmak zorundadır, değilse betik durur). Dosya özetleri (değişirse bu
    bölümün gözden geçirilmesi için burada sabitlenir ve
    `test/meal_en_test.mjs` ile denetlenir): kaynak CSV'nin SHA-256'sı
    `6029cb17db0365e93856f2fec15561db64f3609dba90e28c72358ce71cacbc5e`;
    `data/meal-en.json`'ın SHA-256'sı
    `7127613d5fe6511cb6175648660973ef16b7bf1a01d2eecebe86e839fa224365`.
  - Atıf: uygulama kaynağı gösteriyor. İngilizce meal nerede gösteriliyorsa
    (ayet panelinde dipnotların altında; Konu Fihristi ve Sure Bilgisi
    pencerelerindeki ayet listelerinde her ayetin altında) şu satır çıkıyor:
    "English Translation - Noor International Center · Source: QuranEnc.com ·
    Version 1.1.2". ("QuranEnc.com" kısmı
    https://quranenc.com/en/browse/english_saheeh adresine bağlanır ve yeni
    sekmede açılır; "Source: " etiketi bağlantının dışındadır.) Satırı
    `js/meal.js` (`mealCredit`, `renderMealHTML`) üretir,
    `test/meal_en_test.mjs` doğrular. Arama sonuçları şimdilik Türkçe mealde
    arayıp Türkçe meal gösteriyor; İngilizce arama yapıldığında atıf satırı
    oraya da eklenecek (açık iş 13). Bu belgede ve README'de de QuranEnc.com
    anılıyor; altbilgideki "Kaynaklar ve lisanslar" bağlantısı bu belgeye
    gider. Satırın sözcükleri QuranEnc'in 2026-12-14'te istediği biçimdir
    (aşağıda, "QuranEnc'in yanıtı"): çeviri adı QuranEnc'te yayımlandığı gibi
    (adın içinde yayıncı, Noor International Center, geçiyor), "Source:
    QuranEnc.com" ve sürüm numarası, metnin altında. Proje sahibi bu
    sözcükleri 2026-12-19'da onayladı.
  - Sürüm numarası: gösterilen sürüm ("1.1.2"), indirilen dosyanın kendi bilgi
    bloğundaki sürümdür ("Last update: 2025-06-24 16:37:27 (v1.1.2-csv.1)").
    QuranEnc'in sürüm denetim sayfası
    (https://quranenc.com/check/english_saheeh/v1.1.2-csv.1) bu sürümün güncel
    olduğunu söylüyor; ama QuranEnc'in İngilizce listesi aynı çeviri için
    "04/11/2026 - V1.1.3" yazıyor (ikisi 2026-12-08'de okundu, 2026-12-09'da
    yeniden okundu; yanıt değişmedi; liste 2026-12-14'te yeniden okundu ve
    hâlâ "V1.1.3, 04/11/2026" yazıyor). İki sayfa çelişiyor. QuranEnc'in yanıtı
    (aşağıda) bunu şöyle bağlıyor: en son sürüm ve indirmeler geliştirici
    bölümünde (https://quranenc.com/en/home#devs_api) ve o bölüm "her zaman en
    son yayımlanan dosyaları" içeriyor. Proje sahibi o bölümdeki dosyanın daha
    önce indirdiğimiz sürümle aynı olduğunu bildirdi (2026-12-14); 2026-12-13'te
    de CSV'nin yeni bir sürümü olmadığını, sürüm numarasının hâlâ 1.1.2
    göründüğünü bildirmişti. Yani QuranEnc'in yayımladığı en son dosya
    elimizdeki 1.1.2 CSV'dir; listedeki "V1.1.3" etiketinin neyi gösterdiği
    açıklanmadı. Bu karşılaştırmayı proje sahibi yaptı; kabuktan
    quranenc.com'a erişilemediği ve geliştirici bölümü okunan sayfa metninde
    yer almadığı için burada yeniden yapılmadı. Açık iş 13.
  - Çeviri bilgisi (künye): dosyanın başındaki bilgi bloğu ("Translation
    Info: ... PLEASE DON'T REMOVE THIS IMPORTANT INFORMATION!")
    `data/meal-en.json`'da `_info` anahtarında karakter karakter duruyor;
    uygulama yalnızca "sure:ayet" anahtarlarını okuyor ve bu anahtara
    dokunmuyor.
  - Notların bildirilmesi: karşılaştırmada bulunan farklar (aşağıda: 3:32,
    4:12, 7:143) proje sahibi tarafından 2026-12-13'te QuranEnc'in iletişim
    sayfasından (https://quranenc.com/en/home/contact_us) bildirildi. QuranEnc
    ekibi 2026-12-14'te üç notun da doğrudan kendisine ulaştığını yazdı;
    düzeltme yapılıp yapılmayacağını belirtmedi. Yeni bir sürüm çıkarsa üç yer
    yeniden karşılaştırılmalı. Açık iş 13.
  - Güncelleme: QuranEnc'te yeni bir sürüm çıkıp çıkmadığı izlenmiyor. Dosya
    yenilenirse `tools/build_meal_en.py` yeniden çalıştırılır (GELISTIRICI.md,
    "Veriyi güncellemek"), atıftaki sürüm (`js/meal.js`) ve bu bölüm
    güncellenir.
  - Reklam: uygulamada reklam yok.
- QuranEnc'in yanıtı (2026-12-14): proje sahibi karşılaştırma notlarını ve sürüm
  sorusunu QuranEnc'in iletişim sayfasından gönderdi; yanıtı IslamHouse.com
  ekibinden Abdullah Radman yazdı ve proje sahibi bu belgeyi yazan kişiye
  aktardı. Yanıtın içeriği (özet): (1) 3:32, 7:143 ve 4:12 hakkındaki notlar
  QuranEnc ekibine ulaştı; (2) en son sürüm ve indirmeler geliştirici bölümünde
  (https://quranenc.com/en/home#devs_api), o bölüm "her zaman en son yayımlanan
  dosyaları" içeriyor; (3) atıf: çevirinin adı QuranEnc'te yayımlandığı gibi
  kullanılacak, yayıncısına (Noor International Center) atıf yapılacak ve metnin
  yanında "Source: QuranEnc.com" ile sürüm numarası gösterilecek. Yanıt bir lisans
  belgesi değildir; sayfadaki yazılı şartların yerini tutmaz, atıf biçimini
  somutlaştırır. Uygulamadaki satır ("English Translation - Noor International
  Center · Source: QuranEnc.com · Version 1.1.2") bu istekle aynı sözcüklerle
  yazıldı: çeviri adı olarak QuranEnc'in başlığı, "Source: QuranEnc.com" ve
  sürüm numarası; yayıncı (Noor International Center) başlığın içinde anılıyor.
- Karşılaştırmalar (2026-12-08): CSV 6236 ayet içeriyor, hepsi
  `data/ayahs.json`'daki sırayla. 1904 dipnot var (numaralar 2'den 2017'ye
  yükselir ve 111 yerde bir ya da birkaç numara atlanır: numara dipnotun
  kimliğidir, sıra numarası değil); 1613 ayette dipnot bulunuyor; metindeki
  her "[n]" işaretinin dipnotu ve her dipnotun işareti var. Aynı çevirinin
  QuranEnc SQLite dosyası metinde CSV'yle aynı, dipnotta yalnızca 7:143'te
  ayrılıyor. QUL'daki üç kopya QuranEnc metninden yalnızca 3:32'de ayrılıyor:
  QUL "But if they turn away", QuranEnc (CSV, SQLite ve web API'si) "But if
  you turn away"; Arapça fiil ("tevellev") üçüncü çoğul şahıs olduğundan "they"
  beklenir. Dipnotlar QuranEnc'te 1904, QUL'da 1903; 4:12 ve 7:143'te
  ayrılıyorlar. Metin, "değişiklik yapılmayacak" şartı gereği QuranEnc'in
  yazdığı gibi bırakıldı; farklar QuranEnc'e bildirildi (yukarıda, "Notların
  bildirilmesi"; açık iş 13).
- Sınırlar: metin bu proje için bir insan tarafından gözden geçirilmedi.
  QuranEnc'in yazımıyla duruyor ("Allāh", "ḥ", "ū" gibi işaretli harfler) ve
  145 yerde "ﷺ" işareti (U+FDFA) var; işaretin görünümü cihazın yazı tipine
  bağlı (yazı tipinde yoksa kutu ya da boşluk çıkabilir). Metindeki köşeli
  parantezli sözcükler ("[All]", "[due]") çevirmenin eklemeleridir, dipnot
  işareti değil; yalnızca rakam içeren "[n]" işaretleri dipnot sayılır.
  Durum: Kısmen doğrulandı (QuranEnc'in sayfadaki şartları okundu ve
  karşılandı; atıf satırı QuranEnc'in 2026-12-14'te istediği biçimde;
  çevirmenin adı ve listedeki "V1.1.3" etiketi doğrulanamadı ya da
  açıklanmadı; bulunan farklar bildirildi, düzeltilip düzeltilmeyeceği
  bilinmiyor: açık iş 13).

## 4. Kelime meali

**Türkçe (`data/word-meal.json`)**

- `data/word-meal.json`: QUL translation id 99, "Turkish wbw translation"
  ("The meaning of each word of the Quran in Turkish"). Sayfa kaynak ve lisans
  vermiyor.
- QUL Credits sayfası QuranWBW.com'un "word-by-word translations in multiple
  languages" sağladığını söylüyor; bu Türkçe setin oradan gelip gelmediği
  doğrulanamadı.
- `tools/patch_word_meal.py` kaynaktaki bilinen bir kaymayı (2:267) düzeltir;
  bu, kaynak verinin sahibini değiştirmez.

**İngilizce (`data/word-meal-en.json`)**

- QUL translation id 92, "English Word by Word Translation"
  (https://qul.tarteel.ai/resources/translation/92; sayfadaki güncelleme tarihi
  4 Aralık 2025; sayfa Aralık 2026'da okundu, son olarak 2026-12-06'da). Sayfa
  yazar, yayıncı ya da kaynak vermiyor. Lisans sayfası: "We have not confirmed
  the licence of this resource yet. Check the terms with its publisher before
  you use it in a product." (QUL bu cümleyi artık bütün kaynakları için
  veriyor, bölüm 1.) Yani QUL kaynağın lisansını kendisinin doğrulamadığını ve
  kullanmadan önce yayıncının koşullarına bakılmasını söylüyor; yayıncı
  belirtilmemiş.
- Olası asıl kaynak: Quranic Arabic Corpus (bölüm 6). Metin, Corpus'un kelime
  kelime İngilizce çevirisiyle büyük ölçüde örtüşüyor: Fâtiha'nın tamamı (29
  kelime), 2:255 (50 kelime) ve 10:2 (26 kelime), corpus.quran.com'un "word by
  word" sayfalarıyla (Aralık 2026'da) karşılaştırıldı. Karşılıklar, kelimelerin
  başındaki ve sonundaki noktalama ve tırnak işaretleri dışında aynı (Corpus
  sayfası iki satırda, 1:5:1 ve 1:5:3'te, karşılığın önüne okunuşu da yazıyor:
  "iyyāka"); tek anlamlı fark 2:255:42 (QUL "His Seat", Corpus "His Throne").
  Bu örtüşme verinin Corpus'tan türetildiğini güçlü biçimde düşündürüyor, ama
  bunu ne QUL ne Corpus söylüyor; yalnızca 105 kelime karşılaştırıldı,
  türetmenin kapsamı ve QUL'un ya da bir aracısının metinde değişiklik yapıp
  yapmadığı bilinmiyor. QUL Credits sayfası QuranWBW.com'un birçok dilde kelime
  kelime çeviri sağladığını söylüyor (Türkçe set için de aynı not geçerli); bu
  İngilizce setin oradan gelip gelmediği doğrulanamadı.
- Koşullar: Corpus'tan türetilmişse Corpus'un koşulları (GNU GPL v3; kaynak
  açıkça belirtilecek ve http://corpus.quran.com'a bağlantı verilecek, bölüm 6)
  bu veri için de geçerli sayıldı ve bölüm 10'daki atıfla karşılanmaya
  çalışılıyor; İngilizce kartlarda doğrudan atıf yok. Doğrudan atıf, türetmenin
  doğrulanması, yayıncının belirlenmesi ve izin durumu: açık iş 11.
- Üretim: QUL dosyası (`english-wbw-translation.json`) olduğu gibi
  kullanılmadı. `tools/build_word_meal_en.py` metne dokunmadan üç şey yapar:
  her ayetin sonundaki "(N)" girdilerini (6236 ayet sonu işareti;
  `js/wordmeal.js`'in sözleşmesine göre işaretin girdisi olmaz) atar, 497
  karşılığın başındaki ya da sonundaki boşluğu kırpar ve anahtarları sayısal
  sırayla, sıkıştırılmış yazar. Çıktıyı `data/mushaf.json` ve
  `data/ayahs.json`'a karşı denetler (betiğin başında sayılı). Karşılığı olmayan
  üç gerçek konum (2:181:4, 8:6:5, 13:37:9: "ba'da" + "ma", QUL ikisini "after
  what" olarak tek karşılıkla veriyor) olduğu gibi bırakıldı; `js/wordmeal.js`
  bunları bir önceki karta katar.
- Dosya özetleri (değişirse bu bölümün gözden geçirilmesi için burada sabitlenir
  ve `test/word_meal_en_test.mjs` ile denetlenir): QUL dosyasının SHA-256'sı
  `42992eec66ae5dd98659cda9bff9d350def46d953edb2622a8e3a444d56313b9`; `data/word-meal-en.json`'ın SHA-256'sı
  `9225e8a934c4a8ae3228db1e7510abed576c830f0c6152c4bce81cbcd95e9d86`.
- Sınırlar: 77.429 karşılığın doğruluğu tek tek denetlenmedi; betiğin kayma
  taraması sezgiseldir ve sınırları betiğin başında yazılı (yalnız bir kez geçen
  kelimeyi ve tek bir yanlış karşılığı görmez). Durum: Kısmen doğrulandı
  (QUL'un lisans sayfası ve Corpus'un koşulları okundu, örtüşme kısmen
  karşılaştırıldı); asıl kaynak ve izin doğrulanamadı.

## 5. Sa'dî tefsiri

- `data/tafsir-saadi.json`: QUL tafsir id 484, "Tafsir As-Saadi - Turkish". Proje
  sahibi, Türkçe çevirinin kaynağının QuranEnc.com olduğunu bildirdi
  (https://quranenc.com/tr/home). QuranEnc'in Türkçe listesinde "Tafsir
  As-Saadi" çevirisi görünüyor (https://quranenc.com/tr/browse/turkish_saadi;
  listede V1.0.0, 27/07/2026). QUL kopyasının QuranEnc metniyle aynı olup
  olmadığı ve hangi sürüm olduğu karşılaştırılmadı; QUL'un lisans sayfasında
  lisans bilgisi yok.
- Çevirmenin ya da yayıncının adı ne QUL'da ne de QuranEnc'in tefsir sayfasında
  yazıyor. Arapça aslın yazarı Abdurrahman b. Nâsır es-Sa'dî'dir; çevirmen
  doğrulanamadı. QuranEnc'in çeviri sayfası
  (https://quranenc.com/tr/browse/turkish_saadi, 2026-12-21'de yeniden okundu)
  bu çeviri için yalnızca bir ad veriyor: sayfa başlığı ve ana başlık Arapça,
  "الترجمة التركية - تفسير السعدي"
  ("Türkçe çeviri - Sa'dî tefsiri"); altbilgide "QuranEnc.com © 2026" yazıyor,
  yayıncı ya da çevirmen adı yok. Sayfa ayrıca "Version V1.0.0 Last update
  27/07/2026" diyor. Bu çeviri QuranEnc'in API listesinde
  (https://quranenc.com/api/v1/translations/list) da yok: liste yalnızca
  Kur'an çevirilerini veriyor (2026-12-20'de 78 girdi); kabuktan
  quranenc.com'a erişilemediği için sayfalar ve liste WebFetch ile okundu.
  Yani adın tek kaynağı çeviri sayfasının kendisidir.
- QuranEnc'in "Hakkında" sayfası (https://quranenc.com/tr/home/about,
  2026-11-14'te okundu) çevirilerin indirilip yeniden yayımlanabileceğini şu
  şartlarla söylüyor (aşağıdaki, sayfanın şartlarının özetidir): içerikte değişiklik, ekleme ya da silme yapılmayacak; yayıncıya
  ve kaynağa (QuranEnc.com) açıkça atıf yapılacak; yeniden yayımlarken sürüm
  numarası belirtilecek ve çeviri bilgisi belgede korunacak; çeviri hakkındaki
  notlar kaynağa bildirilecek; çeviri kaynaktaki son sürüme göre güncellenecek;
  çeviriler gösterilirken uygunsuz reklam konmayacak. Sayfa bir lisans adı
  vermiyor ve gömme ya da ticari kullanım için ayrı bir şart yazmıyor.
- Bu şartlara uyum:
  - Değişiklik: dosya depoya bir kez (2026-09-14) yüklendi ve sonra
    değişmedi. Uygulama metne dokunmuyor; çizim anında yalnızca `lang`
    işaretleyicileri ekliyor, metin aynı kalıyor (`test/tafsir_dil_test.mjs`
    doğruluyor). Dosyanın bugünkü özeti, değişirse bu belgenin de gözden
    geçirilmesi için burada sabitlenir ve testle denetlenir:
    SHA-256 `2d94d87b2b52db3c99b31c9b1624fbf0d7aae20c1774a1471dbaa659857571fa`.
  - Atıf: uygulama kaynağı gösteriyor. Ayet panelinde tefsir metninin hemen
    altında ve arama sonuçlarında "Tefsir (Sa'dî)" bölümünün başında şu satır
    çıkıyor:
    "الترجمة التركية - تفسير السعدي · Kaynak: QuranEnc.com · Sürüm V1.0.0"
    ("QuranEnc.com" kısmı https://quranenc.com/tr/browse/turkish_saadi
    adresine bağlanır ve yeni sekmede açılır; "Kaynak: " etiketi ve sürüm
    bağlantının dışındadır; Arapça ad, ekran okuyucu Arapça okusun diye
    `lang="ar"` ile işaretlidir.) Satırın
    kalıbı İngilizce meal satırıyla aynıdır (bölüm 3) ve QuranEnc'in
    2026-12-14 tarihli yanıtındaki istekten gelir: çeviri adı QuranEnc'te
    yayımlandığı gibi, kaynak olarak QuranEnc.com ve sürüm numarası, metnin
    altında. Üç fark var: ad Arapça (QuranEnc bu çeviriyi öyle adlandırıyor),
    yayıncı adı yok (QuranEnc bu çeviri için bir yayıncı ya da çevirmen adı
    vermiyor) ve etiketler Türkçe ("Kaynak", "Sürüm"; QuranEnc'in sayfaları bu
    etiketleri İngilizce yazıyor, açık iş 2; İngilizce arayüzde, `?lang=en`,
    etiketler de "Source" ve "Version" olur). Satırı `js/tafsir.js` (`tafsirCreditHTML`) üretir,
    `test/tafsir_atif_test.mjs` doğrular. Ayet panelinde metin tamdır ve atıf
    yalnızca metin varken gösterilir; arama sonuçlarında metnin yalnızca bir
    özeti (en çok ~260 karakter, aranan kelime vurgulu) görünür. Bu belgede ve
    README'de de QuranEnc.com anılıyor; altbilgideki "Kaynaklar ve lisanslar"
    bağlantısı bu belgeye gider.
  - Sürüm numarası: gösterilen sürüm ("V1.0.0"), QuranEnc'in bu çevirinin
    sayfasında yazan sürümdür ("Version V1.0.0 Last update 27/07/2026"; sayfa
    2026-12-21'de yeniden okundu, Türkçe listede de aynıydı). Elimizdeki kopya
    QUL'dan geldi ve depoya 2026-09-14'te yüklendi; kopyanın tam olarak bu sürüm
    olduğu doğrulanmadı (yalnızca sure 1'in ilk bölümünün başı QuranEnc
    sayfasıyla karşılaştırıldı ve uyuştu; metnin geri kalanı karşılaştırılmadı).
    Açık iş 2.
  - Çeviri bilgisi (künye): elimizdeki kopyada yok; çevirmenin ya da
    yayıncının adı QuranEnc'in sayfalarında da bulunamadı. Açık iş 2.
  - Güncelleme: QuranEnc'te yeni bir sürüm çıkıp çıkmadığı izlenmiyor. Kopya
    güncellenirse atıftaki sürüm de (`js/tafsir.js`) güncellenmeli. Açık iş 2.
  - Reklam: uygulamada reklam yok.
- Bu, uygulamanın en büyük metin varlığıdır (~8,7 MB).

## 6. Konu Fihristi

`data/topics-tr.json` (2512 konu), QUL ayah-topics id 45 kaynağının Türkçe
çevirisidir; `data/topics-en.json` aynı kaynağın İngilizce özgün metnidir
(aşağıda "İngilizce dosya"). QUL sayfası konuları üç gruba ayırır ve
kaynaklarını şöyle yazar: "Ontology topics are sourced from Quran corpus
project." "Thematic topics are sourced from Clear Quran translation." Genel
konuların kaynağı belirtilmemiş. Lisans sayfası (2026-12-06): "We have not
confirmed the licence of this resource yet. Check the terms with its publisher
before you use it in a product." (bölüm 1; 2026-11-14'te sayfa "We don't have
copyright information for this resource." diyordu).

| Grup | Konu sayısı | Kaynak (QUL'a göre) | Durum |
|---|---|---|---|
| Ontoloji | 284 (17'si aynı zamanda tematik) | Quranic Arabic Corpus | GNU GPL v3 + atıf şartı |
| Tematik | 695 | Clear Quran çevirisi | Doğrulanamadı |
| Genel | 1550 | belirtilmemiş | Doğrulanamadı |

- **Ontoloji (Quranic Arabic Corpus, https://corpus.quran.com)**: Kais Dukes,
  Leeds Üniversitesi Dil Araştırma Grubu; quran.com ekibince bakımı
  yapılıyor. Lisans sayfası: "GNU General Public License, Version 3, 29 June
  2007"; "Copyright © Kais Dukes, 2009-2017. Maintained by the quran.com team.
  This is an open source project." (https://corpus.quran.com/license.jsp).
  İndirme sayfasındaki kullanım koşulu: "This annotation can be used in any
  website or application, provided its source (the Quranic Arabic Corpus) is
  clearly indicated, and a link is made to http://corpus.quran.com to enable
  users to keep track of changes." (https://corpus.quran.com/download).
  Ontoloji sayfası (https://corpus.quran.com/ontology.jsp) ayrı bir lisans
  belirtmiyor; Corpus'un genel koşulları geçerli sayıldı.
  **Atıf**: Bu veri Quranic Arabic Corpus'a dayanır: https://corpus.quran.com
- **İngilizce kelime meali**: `data/word-meal-en.json` da büyük olasılıkla
  Corpus'a dayanıyor (bölüm 4); bu bölümdeki Corpus koşulları onun için de
  geçerli sayıldı.
- **Tematik**: Clear Quran, Dr. Mustafa Khattab'ın yayımlanmış bir çevirisidir.
  Tematik fihristinin yeniden kullanımına izin veren bir lisans bulunamadı.
- **Genel**: kaynak ve lisans bilinmiyor.
- Konuların ad, Arapça ad ve açıklama metinlerinin Türkçesi bu projede
  üretildi (İngilizce kaynak metinlerin çevirisi). Çeviri emeği projeye aittir;
  çevrilen metinlerin hakları ayrıdır. İngilizce açıklamaların yazarı
  belirtilmemiş.

**İngilizce dosya (`data/topics-en.json`)**

- Kaynak: QUL ayah-topics id 45, "Topics"
  (https://qul.tarteel.ai/resources/ayah-topics/45; "Ayah topics, ayah by
  ayah. SQLite files."; güncelleme tarihi 26 Mayıs 2025; SQLite, 142,1 KB;
  MD5 `ca782ce127b5e3d35d8096a67fd7fdc4`; indirmek için ücretsiz hesap
  gerekir; sayfa 2026-12-06'da okundu). Lisans alanı: "Not yet confirmed".
  Dosya, `data/topics-tr.json`'un çevrildiği kaynağın kendisidir: aynı 2512
  konu; kimlikler, ana konular, bayraklar, ayetler, ilişkili konular ve Arapça
  adlar iki dosyada aynıdır (`test/topics_en_test.mjs` denetliyor); yalnızca ad
  ve açıklama metinleri (ve arayüzün kullanmadığı `wiki_link`) farklıdır.
- QUL sayfasının belgelediği alanlar (topic_id, topic_name, arabic_name,
  verse_key, is_ontology, is_thematic, parent_topic_id, description) indirilen
  veritabanının gerçek sütunlarıyla (topic_id, name, arabic_name, parent_id,
  thematic_parent_id, ontology_parent_id, description, wiki_link, thematic,
  ontology, ayahs, related_topics; tek tablo `topics`) uyuşmuyor; uygulama ve
  üretici betik gerçek sütunları kullanıyor.
- Üretim: `tools/build_topics_en.py` `topics.db`'yi okur ve Türkçe dosyayla
  aynı biçimde yazar. Metne dokunmaz; tek değişiklik `name` alanındaki
  boşluklardır: 68 adda QUL düzenleyicisinin bıraktığı satır sonları ve
  sekmeler, iki adda ("Joseph ", "Anti-terrorism law ") sondaki boşluk
  temizlenir (70 ad; her boşluk dizisi tek boşluk olur). Başka her alan,
  `wiki_link` dahil (2238 boş, 274 şemasız bağlantı), QUL'un değeridir. Betik
  çıktıyı denetler: başvurular çözülüyor, ayetler geçerli, ana konu zincirleri
  döngüsüz, açıklamalarda yalnızca dört güvenli etiket var (ayrıntı betiğin
  başında).
- Dosya özetleri (değişirse bu bölümün gözden geçirilmesi için burada sabitlenir
  ve `test/topics_en_test.mjs` ile denetlenir): `topics.db.zip`'in SHA-256'sı
  `836ad98b66736b576c2316e2c0a7a11b7a2f48f6b07ff0cdcf3fb15d574d2e11`;
  `topics.db`'nin SHA-256'sı
  `1190772e8735965a8035b3f886c2f44cab04a204352f16edce59b7a5acf760ad`;
  `data/topics-en.json`'ın SHA-256'sı `c039d9272874bd8f9a8bdc4a2a5398f4c5a9d13a4a14d878478ae4d4985e1f26`.
- Haklar: Bu dosya bir çeviri değil, QUL'un metninin kendisidir ve
  değiştirilmeden dağıtılıyor. Ontoloji konuları Corpus'a dayandığı için
  Corpus'un koşulları (GNU GPL v3, atıf) geçerli sayıldı. Tematik konuların
  kaynağı QUL'a göre Clear Quran çevirisidir: İngilizce tematik adlar ve
  açıklamalar Clear Quran'ın kendi sözcükleri olabilir ve yeniden kullanıma
  izin veren bir lisans bulunamadı (açık iş 3 ve 12). Genel konuların kaynağı
  belirtilmemiş. Türkçe çeviri bu projenin emeğidir (yukarıdaki not).
- Sınırlar: İngilizce metin bir insan tarafından gözden geçirilmedi ve QUL'un
  kendi yazım hatalarını taşıyor; hiçbiri bilerek düzeltilmedi (düzeltme
  gerekirse betiğe açık bir düzeltme tablosu eklenmeli). Örnekler: "Issac"
  (2307), "Muhammd" (2350), boşluksuz parantezler ("Prophets(25 mentioned by
  name)", 2284) ve 2314: ad "Job the Baptist (ﷺ)" ("Job" ile "the Baptist"
  sekmeyle ayrılmış), oysa konu Eyyub'dur (Türkçe dosyada "Eyyub
  (aleyhisselam)"). 19 adda ﷺ işareti (U+FDFA) var; 2379'un adı ("Ⱬul-Qarnain")
  Latin Genişletilmiş-C harfi U+2C6B ile başlıyor (QUL'un yazımı); ikisinin de
  görünümü cihazın yazı tipine bağlı. Üç ad iki konuda yinelenir (Joseph: 826 ve 2264; punishment
  for: 752 ve 910; righteous will be rewarded: 495 ve 1141); ayet paneli ve
  arama bunları ada göre tekilleştirir. Durum: Kısmen doğrulandı (QUL'un lisans
  sayfası ve Corpus'un koşulları okundu); tematik ve genel konuların asıl
  kaynağı ve izni doğrulanamadı.

## 7. Sure Bilgisi

**Türkçe dosya (`data/surah-info-tr.json`)**

- `data/surah-info-tr.json`: QUL surah-info id 3 ("Surah Info - English",
  "Surah information in English language") kaynağının bu projede üretilmiş
  Türkçe çevirisidir. QUL sayfası yazar, kaynak ya da lisans vermiyor.
- Gözlem: Türkçe metinler, Mevdûdî'nin (Sayyid Ebu'l-A'lâ el-Mevdûdî)
  Tefhîmü'l-Kur'ân sure girişleriyle örtüşüyor. Fâtiha'nın "İsim" ve "İniş
  Dönemi" bölümleri, IIUM sitesinde "Syed Abu-Ala' Maududi's Chapter
  Introductions to the Quran" olarak yayımlanan İngilizce metinle cümle cümle
  aynı yapıda; bölüm başlıklarının dağılımı (İsim 112 surede, İniş Dönemi 111,
  Tema ve Konu 60, Tarihî Arka Plan 18) ve Felak/Nâs surelerindeki sorular da
  bu eserin yapısına benziyor. Yalnızca Fâtiha metni ve başlık dağılımı
  karşılaştırıldı; 114 sure tek tek karşılaştırılmadı. QUL'un hangi İngilizce
  metni ya da baskıyı aldığı ve bunun için izin olup olmadığı doğrulanamadı.
- Metin gerçekten bu eserden geliyorsa iki sonuç doğar: eser sahibine açıkça
  atıf yapılmalı, ve Türkçe çeviri bir türev eser olduğundan hak sahibinin izni
  gerekebilir. Bu iki konu açıktır (bkz. "Açık işler").

**İngilizce dosya (`data/surah-info-en.json`)**

- Kaynak: QUL surah-info id 3, "Surah Info - English"
  (https://qul.tarteel.ai/resources/surah-info/3; sayfa 2026-12-14'te okundu).
  Sayfanın açıklaması şimdi "English introduction to each surah. JSON, SQLite and
  CSV files." (yukarıdaki Türkçe dosya notundaki daha eski okumada "Surah
  information in English language" idi); dil English, etiketler "English, Surah
  info", durum "Stable", güncelleme tarihi 26 Mayıs 2025, veri biçimi
  `surah_number`, `surah_name`, `text`, `short_text`; indirmek için ücretsiz
  hesap gerekir. Sayfa yazar, yayıncı ya da kaynak vermiyor (altbilgide yalnızca
  "Quranic Universal Library, by Tarteel and contributors" yazıyor); lisans alanı
  "Not yet confirmed."; telif bildirimi ya da lisans bağlantısı yok (bölüm 1).
  Dosya, proje sahibinin QUL'dan indirip sağladığı `surah-info-en.json`'dır (zip:
  301.035 bayt, MD5 `67d6ecdecae7e09f586d96018b86a89e`; içindeki JSON 950.035
  bayt; dosyanın kendi tarihi sayfadaki güncelleme tarihiyle aynı, 26 Mayıs
  2025). Sayfa CSV indirmesinin ayrıntısını gösteriyor (293 KB, MD5
  `4a35e312bde11601d5b62456fb0da50e`); JSON indirmesi için bir özet
  görmedik, bu yüzden elimizdeki dosyanın sayfadaki güncel dosya olduğu
  doğrulanamadı.
- Türkçe dosyayla ilişkisi: `data/surah-info-tr.json` bu metnin çevirisi olarak
  üretildi. İki dosyanın yapısı aynıdır: 114 sure, 396 `<h2>` başlığı, 1345
  paragraf, 446 bağlantı ve bağlantı adreslerinin sırası (`test/surahinfo_en_test.mjs`
  denetler). Türkçe dosyanın çevrildiği dosyanın bu dosya olup olmadığı yalnızca bu
  yapı eşitliğinden anlaşılıyor; çeviri sırasındaki dosya depoda yok.
- Haklar: QUL metnin yazarını, yayıncısını ve lisansını vermiyor; hak sahibi ve
  izin durumu doğrulanamadı. Metnin yapısı (başlıklar: "Name" 112 surede,
  "Period of Revelation" 108, "Theme and Subject Matter" 52, "Historical
  Background" 18) Mevdûdî'nin Tefhîmü'l-Kur'ân sure girişlerininkine benziyor;
  yukarıdaki gözlem, Türkçe dosyanın kaynağı olan bu metin için de geçerli. Bu
  belge yazılırken İngilizce dosya Mevdûdî'nin yayımlanmış İngilizce metniyle ayrıca
  karşılaştırılmadı. Proje sahibi, bu örtüşmeyi bilerek, dosyanın "Doğrulanamadı"
  kaydıyla eklenmesine karar verdi (2026-12-02). Metin gerçekten bu eserden
  geliyorsa yukarıdaki iki sonuç İngilizce dosya için de geçerlidir: eser sahibine
  açıkça atıf yapılmalı ve yeniden yayım için hak sahibinin izni gerekebilir.
  Sure Bilgisi penceresinde şimdilik atıf satırı yok; yalnızca altbilgideki
  "Kaynaklar ve lisanslar" bağlantısı bu belgeye gider (açık iş 1).
- Üretim: QUL dosyası olduğu gibi kullanılmadı; `tools/build_surah_info_en.py`
  onu okur, denetler ve QUL'un yazdığı biçimde yazar (sıkıştırılmış JSON, sonda
  satır sonu yok). Metne dokunulmaz; iki istisna dışında çıktı kaynakla bayt bayt
  aynıdır. İstisnalar kaynağın iki yazım hatasıdır; ikisi de Türkçe dosyada da
  düzeltilmişti: 22. surenin ilk başlığı "xName" (öne bir harf kaçmış) "Name"
  olur; 101. surenin ilk başlığı "<em>U+FEFF</em>Name" (görünmez bir karakter
  taşıyan boş bir `<em>`) "Name" olur. Çıktı kaynaktan 13 bayt kısadır. Betik şu
  durumlarda durur: anahtarlar tam olarak "1".."114" değilse, bir girdinin dört
  alanı ve türleri tutmuyorsa, `surah_name` `data/surahs.json`'daki `nameSimple`'dan
  farklıysa, metinde izin verilmeyen bir etiket, öznitelik, varlık ya da karakter
  varsa, bir bağlantı `js/surahinfo.js`'in okuduğu iki biçimden birinde değilse ya
  da var olmayan bir sureyi gösteriyorsa, bir başlık boşsa ya da görünmez karakter
  taşıyorsa (ayrıntı betiğin başında). Sayımlar: 114 sure, 396 başlık, 1345
  paragraf, 446 bağlantı.
- Dosya özetleri (değişirse bu bölümün gözden geçirilmesi için burada sabitlenir ve
  `test/surahinfo_en_test.mjs` ile denetlenir): QUL dosyasının (`surah-info-en.json`)
  SHA-256'sı `8e34712118186458a71e8b3c815e5954dbc20fb65dbbbf0ba76ae7350c8c7a03`;
  `data/surah-info-en.json`'ın SHA-256'sı
  `f0dfcc6467d04cea22fd55c85b329ae56811adcbc52f11598c79528b44016396`.
- Bilinen kaynak hatası: 13. surenin metnindeki bir bağlantı ("/13/34-48"), sure 43
  ayetli olduğu hâlde 48. ayete kadar gidiyor; Türkçe dosyada da aynı bağlantı var.
  Bağlantı olduğu gibi bırakıldı; uygulama ayet listesini surenin son ayetinde keser
  (34-43).
- Sınırlar: İngilizce metin bir insan tarafından gözden geçirilmedi ve QUL'un kendi
  yazımını taşıyor (yazım ve terim tutarsızlıkları, ayet aralıkları için "vv."
  gibi kısaltmalar); iki başlık hatası dışında hiçbiri düzeltilmedi. Başlık adları
  sureden sureye değişiyor (örneğin "Theme and Subject Matter" 52 surede, "Subject
  Matter and Topics" 12, "Theme and Topics" 11); uygulama başlığı olduğu gibi
  gösterir. Durum: Doğrulanamadı (QUL'un sayfası yazar, yayıncı ve lisans vermiyor;
  metin Mevdûdî'nin sure girişleriyle örtüşüyor olabilir; izin durumu bilinmiyor:
  açık iş 1).

## 8. Ses

- **Ayet sesleri** depoda yoktur: uygulama `https://audio-cdn.tarteel.ai/quran/
  <okuyucu>/SSSAAA.mp3` adreslerine doğrudan bağlanır (okuyucular: Abdülbâsıt
  Abdüssamed ve Mahmûd Halîl el-Husarî, Mücevved). QUL kiraat sayfası "Download
  high-quality audio files of Quranic recitations" der; kaynak ve lisans satırı
  yoktur (recitation/114: "We don't have copyright information for this
  resource."). QUL Credits sayfası kiraatleri EveryAyah.com ve
  QuranicAudio.com'un topladığını, kelime zamanlamalarını Collin Fair'in
  ürettiğini söyler.
- Tarteel'in kullanım şartları (https://www.tarteel.ai/terms) okunamadı (sayfa
  betikle yükleniyor; yalnızca başlığı alınabildi). CDN'e doğrudan bağlanmaya
  izin verilip verilmediği doğrulanamadı.
- Resmî olmayan görüşler: islamic.network topluluk forumunda sesin çoğunun
  "kamu malı" sayıldığı ve everyayah.com ya da globalquran.com'dan alındığı,
  telifin yine de kariye ait kaldığı ve açık bir hak verilmediği yazıyor
  (https://community.islamic.network/d/231-clarification-on-licensing-and-usage-rights-for-quran-recitation-api).
  QuranicAudio.com: "Mp3s on this site may be downloaded and used for personal
  use free of charge"; ticari kullanım yasak
  (https://www.quranicaudio.com/about). Bunlar bu projenin kullanımını izinli
  ya da yasak kılmaz; yalnızca belirsizliği gösterir.
- **Yerel eûzü klipleri** (`audio/euzuabdulsamad.mp3`, `audio/euzuhusari.mp3`,
  her biri ~6 sn) depoda ve GitHub Pages'te barındırılır. ID3 etiketleri:
  - `euzuabdulsamad.mp3`: sanatçı "Abdulbasit Abdussamad Mujawad", albüm
    "VerseByVerseQuran Abdulbasit Abdussamad Mujawad", yorum
    "(C) VerseByVerseQuran.com".
  - `euzuhusari.mp3`: sanatçı "Mahmood Khaleel Al Husaree Mujawwad", albüm
    "Mahmood Khaleel Al Husaree Mujawwad (VerseByVerseQuran.com)", yorum
    "4Quran.Com MP3s".
  VerseByVerseQuran.com'un kullanım koşulları bulunamadı.

## 9. Yazı tipleri ve sure başlıkları

- `fonts/DigitalKhattV2.woff2`: DigitalKhatt deposundan; depo lisansı MIT
  (`THIRD_PARTY_NOTICES.md`, bölüm 3).
- `tools/raw-data/QCF_SurahHeader_COLOR-Regular.woff2`: sure başlığı
  kutularının renkli COLR yazı tipi; `tools/build_data.py` katmanlarını SVG yoluna
  çevirip `data/surah-headers/*.json` dosyalarına gömer. Bu projedeki kayıtlarda
  tam kaynağı yazılı değil; QUL "V4 Surah Name Color Font" (id 237) ya da
  Quran.com varlıklarından gelmiş olabilir, doğrulanamadı. QUL lisans sayfası
  (font/237): "We don't have copyright information for this resource."
- Medine Mushafı yazı tiplerini yayımlayan King Fahd Glorious Quran Printing
  Complex'in (KFGQPC) yazı tipi lisansı, denetimde okunan özetlere göre
  (https://openhub.net/licenses/KFGQPC; https://fonts.qurancomplex.gov.sa/wp02/en/?p=19):
  ücretsiz kullanım, kopyalama ve dağıtıma izin verir; satışı, değiştirmeyi,
  çevirmeyi ve tersine mühendisliği yasaklar. Bu lisansın `QCF_SurahHeader_COLOR`
  için de geçerli olup olmadığı doğrulanamadı. Geçerliyse iki soru açıktır:
  yazı tipi dosyasının depoda tek başına durması, ve glif şekillerinin SVG
  yoluna çevrilip veriye gömülmesi.
- Quran Foundation, kendi API ve CDN'i için yazı tiplerinin yalnızca uygulamanın
  bütünleşik parçası olarak dağıtılabileceğini, ayrıca sunulamayacağını ve
  kendisine atıf yapılması gerektiğini yazıyor
  (https://api-docs.quran.foundation/legal/mushaf-fonts-and-images/). Bu proje
  Quran Foundation API'sini kullanmaz; yani bu koşul onu bağlamaz, yalnızca
  sektördeki uygulamayı gösterir.

## 10. Atıf yükümlülükleri

| Yükümlülük | Durum |
|---|---|
| Quranic Arabic Corpus: kaynak açıkça belirtilecek, https://corpus.quran.com bağlantısı verilecek (Konu Fihristi ontolojisi; İngilizce kelime meali de büyük olasılıkla, bölüm 4) | `README.md` ve bu belgede var. Uygulama içinde: Ezber penceresi altbilgisindeki "Kaynaklar ve lisanslar" bağlantısı bu belgeye gidiyor (Corpus bağlantısı bölüm 6'da); Konu Fihristi penceresinde ve İngilizce kelime meali kartlarında doğrudan atıf yok (açık işler 9 ve 11) |
| QuranEnc.com (Sa'dî tefsirinin Türkçesi): yayıncıya ve kaynağa açık atıf, sürüm numarası, değişiklik yapmama | Atıf: uygulamada ayet panelinde (metnin altında) ve arama sonuçlarında "Tefsir (Sa'dî)" bölümünün başında gösteriliyor ("الترجمة التركية - تفسير السعدي · Kaynak: QuranEnc.com · Sürüm V1.0.0": QuranEnc'in 2026-12-14'te istediği kalıpta, çeviri adı QuranEnc'te yayımlandığı gibi); bu belgede ve `README.md`'de de var. Sürüm: V1.0.0 gösteriliyor (QuranEnc'in çeviri sayfasındaki sürüm; kopyanın aynı sürüm olduğu doğrulanmadı, açık iş 2). Dosya değişmedi (bölüm 5) |
| QuranEnc.com (İngilizce meal): yayıncıya ve kaynağa açık atıf, sürüm numarası, çeviri bilgisinin korunması, değişiklik yapmama | Atıf: uygulamada İngilizce meal gösterilen yerlerde (ayet paneli, Konu Fihristi ve Sure Bilgisi pencerelerinin ayet listeleri) metnin altında gösteriliyor; arama sonuçları şimdilik Türkçe meal gösterdiği için orada yok (açık iş 13); bu belgede ve `README.md`'de de var. Sürüm: 1.1.2 gösteriliyor (indirilen dosyanın sürümü; QuranEnc'in geliştirici bölümündeki en son dosya da aynı sürüm, proje sahibi 2026-12-14'te bildirdi; listedeki "V1.1.3" etiketi açıklanmadı, açık iş 13). Atıf satırı QuranEnc'in 2026-12-14'te istediği biçimde ("English Translation - Noor International Center · Source: QuranEnc.com · Version 1.1.2"). Çeviri bilgisi `data/meal-en.json`'da duruyor, metin değişmedi (bölüm 3) |
| Sure Bilgisi (`data/surah-info-en.json` ve Türkçesi): metin Mevdûdî'nin sure girişleriyle örtüşüyor olabilir (bölüm 7) | Yükümlülük doğrulanamadı. Uygulamada atıf satırı yok; bu belge ve `README.md` örtüşmeyi ve hak sahibinin belirlenmediğini söylüyor. Hak sahibi belirlenirse Sure Bilgisi penceresine atıf eklenmeli (açık iş 1) |
| DigitalKhatt (MIT) bildirimi | `THIRD_PARTY_NOTICES.md` |
| harfbuzzjs, HarfBuzz, WOFF2, Brotli bildirimleri | `THIRD_PARTY_NOTICES.md`, `vendor/LICENSE*` |
| Tanzil (CC BY 3.0), metin ona dayanıyorsa | Dayanıp dayanmadığı doğrulanamadı; dayanıyorsa bildirim eksik |
| QUL (SSS: atıf önerilir) | `README.md`'de ve bu belgede anılıyor |

## 11. Açık işler

Öncelik sırası, doğrulanamayan konuların ağırlığına göre:

1. `data/surah-info-tr.json` ve `data/surah-info-en.json`: kaynak metnin sahibini
   ve izin durumunu belirlemek (metin Mevdûdî'nin sure girişleriyle örtüşüyor,
   bölüm 7); İngilizce metni Mevdûdî'nin yayımlanmış İngilizce metniyle 114 sure
   üzerinde karşılaştırmak (şimdiye kadar yalnızca Fâtiha'nın iki bölümü ve
   başlık dağılımı karşılaştırıldı); hak sahibi belli olunca Sure Bilgisi
   penceresine atıf satırı koymak; izin alınamazsa ya da belirlenemezse iki
   dosyayı da değiştirmek ya da kaldırmak.
2. `data/tafsir-saadi.json`: QUL kopyasını QuranEnc metniyle karşılaştırıp
   atıfta gösterilen sürümün (V1.0.0; QuranEnc'in çeviri sayfasında 27/07/2026)
   kopyayla aynı olduğunu doğrulamak; Türkçe çevirmenin ya da yayıncının adını
   (çeviri bilgisini) bulmak; arama sonuçlarındaki özetler dahil bu kullanımın
   ek izin gerektirip gerektirmediğini QuranEnc'e sormak
   (https://quranenc.com/tr/home/contact_us) ve aynı mesajda Türkçe satırdaki
   etiketlerin ("Kaynak", "Sürüm"; QuranEnc'in İngilizce meal için istediği
   "Source: QuranEnc.com" yerine) kabul edilip edilmediğini sormak;
   QuranEnc'te yeni bir sürüm çıktığında kopyayı ve atıftaki sürümü
   (`js/tafsir.js`) güncellemek. Atıf satırı QuranEnc'in 2026-12-14 tarihli
   yanıtındaki kalıba getirildi (bölüm 5, "Atıf"); ad ya da sürüm değişirse
   `js/tafsir.js`'teki `credit`, etiket değişirse dil tabloları
   (`js/strings-tr.js`, `js/strings-en.js`), ayrıca iki README, bu belge ve
   `test/tafsir_atif_test.mjs` ile `test/lisans_test.mjs` birlikte değiştirilir.
3. Tematik konular (Clear Quran): izin durumunu belirlemek.
4. `audio/euzu*.mp3`: VerseByVerseQuran.com koşullarını öğrenmek; gerekirse
   klipleri değiştirmek.
5. `QCF_SurahHeader_COLOR` yazı tipinin lisansını bulmak.
6. Tarteel kullanım şartlarını okumak (CDN'e bağlanma).
7. Elmalılı baskısını belirlemek; kelime meali ve Arapça metnin asıl
   kaynağını (Tanzil mi?) belirlemek.
8. QUL'a GitHub üzerinden lisans bilgisi sormak
   (https://github.com/TarteelAI/quranic-universal-library).
9. Konu Fihristi penceresinde Quranic Arabic Corpus'a doğrudan atıf ve
   bağlantı göstermek (şimdi atıf, altbilgideki "Kaynaklar ve lisanslar"
   bağlantısı üzerinden iki adımda: uygulama, bu belge, corpus.quran.com).
10. Altbilgideki GitHub simgesinin (`THIRD_PARTY_NOTICES.md`, bölüm 5) yolunun
    kaynağını bulmak ve renginin GitHub logo kuralına uyup uymadığını
    denetlemek; olmazsa simgeyi kaldırıp yalnızca metin bırakmak.
11. `data/word-meal-en.json`: QUL 92'nin yayıncısını ve izin durumunu
    belirlemek; Corpus'tan türetildiğini doğrulamak (QUL'a ya da Corpus'un
    bakımcılarına sormak); türetilmişse Corpus'a doğrudan atıf ve bağlantı
    göstermek (Konu Fihristi ile birlikte, madde 9); izin yoksa ya da
    belirlenemezse İngilizce kelime mealini değiştirmek ya da kaldırmak;
    karşılıkların doğruluğunu örnekleyerek bir insanın denetlemesi.
12. `data/topics-en.json`: tematik konuların (Clear Quran) ve genel konuların
    İngilizce metninin hak sahibini ve izin durumunu belirlemek (madde 3 ile
    birlikte); ontoloji açıklamalarının Corpus'tan geldiğini doğrulamak; izin
    yoksa ya da belirlenemezse İngilizce konu dosyasını değiştirmek ya da
    kaldırmak; QUL'un yazım hatalarını (bölüm 6) bir insanın gözden geçirmesi
    ve düzeltmelerin `tools/build_topics_en.py`'de açık bir düzeltme tablosu
    olarak yazılması.
13. `data/meal-en.json`: QuranEnc'in listesindeki "V1.1.3" (04/11/2026)
    etiketinin neyi gösterdiğini ve çevirmenin adının (QuranEnc'in sayfaları
    yalnızca yayıncıyı anıyor) bilinip bilinmediğini QuranEnc'e sormak
    (https://quranenc.com/en/home/contact_us): geliştirici bölümündeki en son dosya
    elimizdeki 1.1.2 ile aynı olduğundan dosya yenilenmedi. QuranEnc'te yeni bir
    sürüm çıktığında (geliştirici bölümü, https://quranenc.com/en/home#devs_api)
    `tools/build_meal_en.py`'yi çalıştırıp dosyayı, `js/meal.js`'teki sürümü ve
    bölüm 3'ü güncellemek ve bildirilen farkların (3:32 "you", 4:12 ve 7:143
    dipnotları; 2026-12-13'te bildirildi, QuranEnc ekibine ulaştı) düzeltilip
    düzeltilmediğine bakmak. Arama sonuçlarında İngilizce meal gösterilmeye
    başlandığında atıf satırını oraya da eklemek. Atıf satırı QuranEnc'in
    2026-12-14 tarihli yanıtına göre hizalandı (bölüm 3, "Atıf"); çeviri adı ya
    da sürüm değişirse `js/meal.js`'teki `ENGLISH_CREDIT`, iki README, bu belge
    ve `test/meal_en_test.mjs` birlikte değiştirilir.

## 12. Hak sahibiyseniz

Bu projede hakkınız bulunan bir içerik varsa ve atıfın düzeltilmesini ya da
içeriğin kaldırılmasını istiyorsanız, lütfen proje deposunda bir issue açın:
https://github.com/mustafakilic13/dijital-mushaf/issues

## 13. Yeni veri eklerken

Depoya yeni bir veri, ses ya da yazı tipi dosyası eklemeden önce bu belgeye
satır ekleyin: kaynağı, lisans durumunu (doğrulandı / doğrulanamadı) ve varsa
atıf şartını yazın. `test/lisans_test.mjs`, kaydı olmayan dosyada başarısız olur.
Yeni bir tefsir kaynağı eklenirse atfı (ad, adın dili, kaynak, adres, sürüm)
`js/tafsir.js`'teki kaynak tanımının `credit` alanına yazın; uygulama o satırı
tefsir metninin altında ve arama sonuçlarında gösterir.
`test/tafsir_atif_test.mjs`, atfı olmayan kaynakta başarısız olur.
İngilizce meal atfı (ad, kaynak, adres, sürüm) `js/meal.js`'teki
`ENGLISH_CREDIT`'te durur; dosya yenilenirse sürüm orada ve bölüm 3'te birlikte
değişir, `test/meal_en_test.mjs` ikisinin uyumunu denetler.
