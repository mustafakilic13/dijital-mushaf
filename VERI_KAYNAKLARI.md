# Veri, ses ve yazı tipi kaynakları

Son denetim: 2026-11-14 (bölüm 1'deki QUL lisans sayfalarının metni, bölüm 4'teki İngilizce kelime meali ve bölüm 6'daki
İngilizce konular: 2026-12-06; bölüm 3'teki İngilizce meal: 2026-12-08). Bu belge bir hukuki görüş DEĞİLDİR; projenin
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
| `data/meal-en.json` | İngilizce meal (Saheeh International), dipnotlarıyla | QuranEnc.com, çeviri kimliği `english_saheeh` ("English Translation - Noor International Center"), sürüm 1.1.2 CSV dosyası; `tools/build_meal_en.py` ile üretildi, metne dokunulmadı | Kısmen doğrulandı (QuranEnc.com şartları okundu: yeniden yayım şartlı serbest; atıf, sürüm numarası ve çeviri bilgisi uygulamada ve dosyada duruyor; QuranEnc'in listesi daha yeni bir sürüm, V1.1.3, yazıyor; çevirmenin adı doğrulanamadı; bulunan farklar QuranEnc'e bildirilmedi: bölüm 3, açık iş 13) |
| `data/word-meal.json` | Türkçe kelime kelime meal | QUL translation id 99 "Turkish wbw translation" | Doğrulanamadı |
| `data/word-meal-en.json` | İngilizce kelime kelime meal | QUL translation id 92 "English Word by Word Translation" (yazar, yayıncı ve kaynak belirtilmemiş); `tools/build_word_meal_en.py` ile temizlendi | Kısmen doğrulandı (QUL'un lisans sayfası okundu: "lisans henüz doğrulanmadı, yayıncının koşullarına bakın"; metin Quranic Arabic Corpus'un kelime çevirisiyle karşılaştırılan üç yerde (Fâtiha, 2:255, 10:2) neredeyse aynı, bu yüzden Corpus'un GPL v3 + atıf şartı bu veri için de geçerli sayıldı; asıl kaynak ve izin doğrulanamadı, bkz. bölüm 4) |
| `data/tafsir-saadi.json` | Türkçe Sa'dî tefsiri | QUL tafsir id 484 "Tafsir As-Saadi - Turkish"; çevirinin asıl kaynağı QuranEnc.com (proje sahibi bildirdi) | Kısmen doğrulandı (QuranEnc.com şartları okundu: yeniden yayım şartlı serbest; atıf ve sürüm numarası uygulamada gösteriliyor; QUL kopyasının QuranEnc metniyle ve gösterilen sürümle aynılığı ile çevirmen adı doğrulanamadı, bkz. bölüm 5) |
| `data/topics-tr.json` | 2512 konu (ontoloji, tematik, genel) | QUL ayah-topics id 45; Türkçesi bu projede üretildi | Kısmen doğrulandı (ontoloji: GPL v3 + atıf şartı); tematik ve genel: Doğrulanamadı |
| `data/topics-en.json` | aynı 2512 konu, İngilizce | QUL ayah-topics id 45'in İngilizce özgün metni (çeviri değil); `tools/build_topics_en.py` yalnızca ad boşluklarını temizledi | Kısmen doğrulandı (ontoloji: GPL v3 + atıf şartı; QUL'un lisans sayfası okundu: "lisans henüz doğrulanmadı"); tematik ve genel: Doğrulanamadı (tematik adlar Clear Quran'ın sözcükleri olabilir) |
| `data/surah-info-tr.json` | 114 sure bilgisi | QUL surah-info id 3 (İngilizce); Türkçesi bu projede üretildi | Doğrulanamadı |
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
  2026-11-14 okumasıdır.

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
  International Center"ı anıyor. Uygulamada gösterilen "Saheeh International"
  adı çeviri kimliğinden (`english_saheeh`) ve QUL'daki aynı metnin adından
  geliyor; QuranEnc ya da yayıncı bu adı bu çeviri için kullanıyor mu,
  doğrulanamadı (açık iş 13).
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
    "Saheeh International (Noor International Center), via QuranEnc.com,
    version 1.1.2". ("QuranEnc.com" kısmı
    https://quranenc.com/en/browse/english_saheeh adresine bağlanır ve yeni
    sekmede açılır.) Satırı `js/meal.js` (`mealCredit`, `renderMealHTML`)
    üretir, `test/meal_en_test.mjs` doğrular. Arama sonuçları şimdilik Türkçe
    mealde arayıp Türkçe meal gösteriyor; İngilizce arama yapıldığında atıf
    satırı oraya da eklenecek (açık iş 13). Bu belgede ve README'de de
    QuranEnc.com anılıyor; altbilgideki "Kaynaklar ve lisanslar" bağlantısı
    bu belgeye gider.
  - Sürüm numarası: gösterilen sürüm ("1.1.2"), indirilen dosyanın kendi bilgi
    bloğundaki sürümdür ("Last update: 2025-06-24 16:37:27 (v1.1.2-csv.1)").
    QuranEnc'in sürüm denetim sayfası
    (https://quranenc.com/check/english_saheeh/v1.1.2-csv.1) bu sürümün güncel
    olduğunu söylüyor; ama QuranEnc'in İngilizce listesi aynı çeviri için
    "04/11/2026 - V1.1.3" yazıyor (ikisi 2026-12-08'de okundu, 2026-12-09'da
    yeniden okundu; yanıt değişmedi). İki sayfa çelişiyor: V1.1.3'ün ayrı bir
    CSV içerip içermediği ve elimizdeki dosyanın en son dosya olup olmadığı
    bilinmiyor; kabuktan quranenc.com'a erişilemiyor ve CSV indirme adresi
    okuma sırasında sunucu hatası verdi. Açık iş 13.
  - Çeviri bilgisi (künye): dosyanın başındaki bilgi bloğu ("Translation
    Info: ... PLEASE DON'T REMOVE THIS IMPORTANT INFORMATION!")
    `data/meal-en.json`'da `_info` anahtarında karakter karakter duruyor;
    uygulama yalnızca "sure:ayet" anahtarlarını okuyor ve bu anahtara
    dokunmuyor.
  - Notların bildirilmesi: karşılaştırmada bulunan farklar (aşağıda)
    QuranEnc'e henüz bildirilmedi (https://quranenc.com/en/home/contact_us).
    Açık iş 13.
  - Güncelleme: QuranEnc'te yeni bir sürüm çıkıp çıkmadığı izlenmiyor. Dosya
    yenilenirse `tools/build_meal_en.py` yeniden çalıştırılır (GELISTIRICI.md,
    "Veriyi güncellemek"), atıftaki sürüm (`js/meal.js`) ve bu bölüm
    güncellenir.
  - Reklam: uygulamada reklam yok.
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
  yazdığı gibi bırakıldı; farklar QuranEnc'e bildirilecek (açık iş 13).
- Sınırlar: metin bu proje için bir insan tarafından gözden geçirilmedi.
  QuranEnc'in yazımıyla duruyor ("Allāh", "ḥ", "ū" gibi işaretli harfler) ve
  145 yerde "ﷺ" işareti (U+FDFA) var; işaretin görünümü cihazın yazı tipine
  bağlı (yazı tipinde yoksa kutu ya da boşluk çıkabilir). Metindeki köşeli
  parantezli sözcükler ("[All]", "[due]") çevirmenin eklemeleridir, dipnot
  işareti değil; yalnızca rakam içeren "[n]" işaretleri dipnot sayılır.
  Durum: Kısmen doğrulandı (QuranEnc'in şartları okundu ve karşılandı;
  çevirmenin adı, sürüm çelişkisi ve bulunan farklar doğrulanamadı ya da
  bildirilmedi: açık iş 13).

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
  doğrulanamadı.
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
    çıkıyor: "Türkçe çeviri: QuranEnc.com (Kur'an-ı Kerim Ansiklopedisi),
    sürüm V1.0.0." ("QuranEnc.com" kısmı
    https://quranenc.com/tr/browse/turkish_saadi adresine bağlanır ve yeni
    sekmede açılır.) Satırı `js/tafsir.js` (`tafsirCreditHTML`) üretir,
    `test/tafsir_atif_test.mjs` doğrular. Ayet panelinde metin tamdır ve atıf
    yalnızca metin varken gösterilir; arama sonuçlarında metnin yalnızca bir
    özeti (en çok ~260 karakter, aranan kelime vurgulu) görünür. Bu belgede ve
    README'de de QuranEnc.com anılıyor; altbilgideki "Kaynaklar ve lisanslar"
    bağlantısı bu belgeye gider.
  - Sürüm numarası: gösterilen sürüm ("V1.0.0"), QuranEnc'in Türkçe listesinde
    bu çeviri için yazan sürümdür (27/07/2026). Elimizdeki kopya QUL'dan geldi
    ve depoya 2026-09-14'te yüklendi; kopyanın tam olarak bu sürüm olduğu
    doğrulanmadı (yalnızca sure 1'in ilk bölümünün başı QuranEnc sayfasıyla
    karşılaştırıldı ve uyuştu; metnin geri kalanı karşılaştırılmadı). Açık iş 2.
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
| QuranEnc.com (Sa'dî tefsirinin Türkçesi): yayıncıya ve kaynağa açık atıf, sürüm numarası, değişiklik yapmama | Atıf: uygulamada ayet panelinde (metnin altında) ve arama sonuçlarında "Tefsir (Sa'dî)" bölümünün başında gösteriliyor; bu belgede ve `README.md`'de de var. Sürüm: V1.0.0 gösteriliyor (QuranEnc'in listesindeki sürüm; kopyanın aynı sürüm olduğu doğrulanmadı, açık iş 2). Dosya değişmedi (bölüm 5) |
| QuranEnc.com (İngilizce meal): yayıncıya ve kaynağa açık atıf, sürüm numarası, çeviri bilgisinin korunması, değişiklik yapmama | Atıf: uygulamada İngilizce meal gösterilen yerlerde (ayet paneli, Konu Fihristi ve Sure Bilgisi pencerelerinin ayet listeleri) metnin altında gösteriliyor; arama sonuçları şimdilik Türkçe meal gösterdiği için orada yok (açık iş 13); bu belgede ve `README.md`'de de var. Sürüm: 1.1.2 gösteriliyor (indirilen dosyanın sürümü; QuranEnc'in listesi V1.1.3 yazıyor, açık iş 13). Çeviri bilgisi `data/meal-en.json`'da duruyor, metin değişmedi (bölüm 3) |
| DigitalKhatt (MIT) bildirimi | `THIRD_PARTY_NOTICES.md` |
| harfbuzzjs, HarfBuzz, WOFF2, Brotli bildirimleri | `THIRD_PARTY_NOTICES.md`, `vendor/LICENSE*` |
| Tanzil (CC BY 3.0), metin ona dayanıyorsa | Dayanıp dayanmadığı doğrulanamadı; dayanıyorsa bildirim eksik |
| QUL (SSS: atıf önerilir) | `README.md`'de ve bu belgede anılıyor |

## 11. Açık işler

Öncelik sırası, doğrulanamayan konuların ağırlığına göre:

1. `data/surah-info-tr.json`: kaynak metnin sahibini ve izin durumunu
   belirlemek; izin alınamazsa içeriği değiştirmek ya da kaldırmak.
2. `data/tafsir-saadi.json`: QUL kopyasını QuranEnc metniyle karşılaştırıp
   atıfta gösterilen sürümün (V1.0.0; QuranEnc listesinde 27/07/2026)
   kopyayla aynı olduğunu doğrulamak; Türkçe çevirmenin ya da yayıncının adını
   (çeviri bilgisini) bulmak; arama sonuçlarındaki özetler dahil bu kullanımın
   ek izin gerektirip gerektirmediğini QuranEnc'e sormak
   (https://quranenc.com/tr/home/contact_us); QuranEnc'te yeni bir sürüm
   çıktığında kopyayı ve atıftaki sürümü (`js/tafsir.js`) güncellemek.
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
13. `data/meal-en.json`: QuranEnc'te V1.1.3'ün (listede 04/11/2026) ayrı bir
    CSV içerip içermediğini ve indirilen 1.1.2 dosyasının güncel olup
    olmadığını doğrulamak (CSV'yi tarayıcıdan yeniden indirip bilgi
    bloğundaki sürüme bakmak); daha yeniyse `tools/build_meal_en.py`'yi
    çalıştırıp dosyayı, `js/meal.js`'teki sürümü ve bölüm 3'ü güncellemek.
    Bulunan farkları (3:32 "you", 4:12 ve 7:143 dipnotları) QuranEnc'e
    bildirmek (https://quranenc.com/en/home/contact_us). "Saheeh
    International" adının QuranEnc ve yayıncı tarafından bu çeviri için
    kullanıldığını sormak. Arama sonuçlarında İngilizce meal gösterilmeye
    başlandığında atıf satırını oraya da eklemek.

## 12. Hak sahibiyseniz

Bu projede hakkınız bulunan bir içerik varsa ve atıfın düzeltilmesini ya da
içeriğin kaldırılmasını istiyorsanız, lütfen proje deposunda bir issue açın:
https://github.com/mustafakilic13/dijital-mushaf/issues

## 13. Yeni veri eklerken

Depoya yeni bir veri, ses ya da yazı tipi dosyası eklemeden önce bu belgeye
satır ekleyin: kaynağı, lisans durumunu (doğrulandı / doğrulanamadı) ve varsa
atıf şartını yazın. `test/lisans_test.mjs`, kaydı olmayan dosyada başarısız olur.
Yeni bir tefsir kaynağı eklenirse atfı (ad, adres, sürüm) `js/tafsir.js`'teki
kaynak tanımının `credit` alanına yazın; uygulama o satırı tefsir metninin
altında ve arama sonuçlarında gösterir. `test/tafsir_atif_test.mjs`, atfı olmayan
kaynakta başarısız olur.
İngilizce meal atfı (ad, yayıncı, kaynak, adres, sürüm) `js/meal.js`'teki
`ENGLISH_CREDIT`'te durur; dosya yenilenirse sürüm orada ve bölüm 3'te birlikte
değişir, `test/meal_en_test.mjs` ikisinin uyumunu denetler.
