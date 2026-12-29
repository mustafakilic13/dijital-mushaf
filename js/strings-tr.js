// strings-tr.js -- Turkish interface strings (the default language and the fallback for every missing key).
//
// One flat table: key -> text. The keys are used by `data-i18n*` attributes in index.html and by t("key") calls in the
// modules (see js/i18n.js). RULES (test/i18n_test.mjs enforces them):
//   - this file and js/strings-en.js have exactly the same keys in the same order, so the two can be compared line by line;
//   - every text that index.html shows by default is repeated here WORD FOR WORD (the Turkish interface does not change when
//     a `data-i18n` mark is added);
//   - {name} marks a value the code fills in: t("key", { name: ... }); both languages must use the same marks;
//   - no leading/trailing spaces (the attribute-driven code keeps the whitespace that index.html already has).

export const STRINGS_TR = {
  // Belge ve açılış
  "doc.title": "Mushaf — Dijital Kur'an-ı Kerim",
  "doc.description": "Digital Khatt V2 mushaf dizgisiyle birebir sayfa görünümlü Kur'an-ı Kerim okuyucu.",
  "loading.text": "Mushaf yükleniyor…",
  "loading.error": "Yükleme hatası: {message}",

  // Birimler: üst çubuk ve Cüz sekmeleri
  "unit.juz": "Cüz",
  "unit.hizb": "Hizb",
  "unit.rub": "Rub",
  "unit.manzil": "Menzil",
  "unit.page": "Sayfa",
  "unit.surah": "Sure",

  // Sayfa okları ve ayet gezgini
  "nav.next": "Sonraki sayfa",
  "nav.next.title": "Sonraki sayfa (←)",
  "nav.prev": "Önceki sayfa",
  "nav.prev.title": "Önceki sayfa (→)",
  "ayahnav.label": "Sayfa gezgini",
  "ayahnav.surahs": "Sure başlıkları",
  "ayahnav.ayahs": "Sayfadaki ayetler",
  "ayahnav.hint": "Ayetler arasında gezinmek için yukarı ve aşağı ok tuşlarını, ayrıntıyı açıp kapatmak için Enter tuşunu kullanın.",
  "ayahnav.hint.short": "↑ ↓ ayet seç · Enter ayrıntı · Esc kapat",

  // Alt çubuk
  "ezber.reveal": "Sıradaki kelimeyi aç",
  "search.button": "Arama",

  // Ezber > Yaz: Arapça harf klavyesi (harf adları Unicode karakter adlarını izler: birbirine benzeyen çiftler kulakla ayrılsın)
  "yaz.keyboard": "Arapça harf klavyesi",
  "yaz.letter.alef": "elif",
  "yaz.letter.beh": "be",
  "yaz.letter.teh": "te",
  "yaz.letter.theh": "se",
  "yaz.letter.jeem": "cim",
  "yaz.letter.hah": "ha",
  "yaz.letter.khah": "hı",
  "yaz.letter.dal": "dal",
  "yaz.letter.thal": "zel",
  "yaz.letter.reh": "ra",
  "yaz.letter.zain": "ze",
  "yaz.letter.seen": "sin",
  "yaz.letter.sheen": "şın",
  "yaz.letter.sad": "sad",
  "yaz.letter.dad": "dad",
  "yaz.letter.tah": "tı",
  "yaz.letter.zah": "zı",
  "yaz.letter.ain": "ayn",
  "yaz.letter.ghain": "gayn",
  "yaz.letter.feh": "fe",
  "yaz.letter.qaf": "kaf",
  "yaz.letter.kaf": "kef",
  "yaz.letter.lam": "lam",
  "yaz.letter.meem": "mim",
  "yaz.letter.noon": "nun",
  "yaz.letter.heh": "he",
  "yaz.letter.waw": "vav",
  "yaz.letter.yeh": "ye",
  "yaz.letter.hamza": "hemze",
  "yaz.hint.label": "İpucu: kelimenin Türkçe anlamı",

  // Ortak
  "common.close": "Kapat",
  "common.back": "Geri dön",
  "common.gotoverse": "Mushaf'ta Ayete Git",
  "common.gotosurah": "Mushaf'a Sureye Git",
  "common.loading": "Yükleniyor…",
  "common.loadfailed": "Yüklenemedi, lütfen tekrar deneyin.",
  "common.versecount": "{n} ayet",
  "common.ayahname": "{name} Suresi, {n}. ayet",

  // Seçim pencereleri
  "pick.surah": "Sure Seç",
  "pick.juz": "Cüz Seç",
  "pick.page": "Sayfaya Git",
  "pick.reciter": "Kârî Seç",

  // Sure ve cüz pencerelerinin modülün yazdığı satırları ve düğme adları (js/modal-lists.js)
  "list.surah.expand": "{name} ayetlerini listele",
  "list.surah.grid": "{name} Suresi ayetleri",
  // {from}: ayet adresi, Türkçede ayrılma ekiyle birlikte ("2:26'dan"); ek i18n.js withAblative ile sayıya göre yazılır
  "list.unit.start": "{from} başlar · sayfa {page}",

  // Sayfaya Git
  "page.dec": "Bir önceki sayfa",
  "page.input": "Sayfa numarası",
  "page.inc": "Bir sonraki sayfa",
  "page.go": "Git",
  "page.slider": "Sayfa kaydırıcı",

  // Ezber penceresi
  "ezber.title": "Ezber",
  "ezber.tab.dinle": "Dinle",
  "ezber.tab.oku": "Oku",
  "ezber.tab.yaz": "Yaz",
  "ezber.reciter": "Kârî",
  "ezber.surah": "Sure",
  "ezber.range": "Başlangıç / Bitiş Ayet",
  "ezber.from": "Başlangıç ayeti",
  "ezber.to": "Bitiş ayeti",
  "ezber.repeat": "Ayet Tekrar Sayısı",
  "ezber.repeat.hint": "(her ayet kaç kez okunsun)",
  "ezber.repeatall": "Aynısını Tekrar Sayısı",
  "ezber.repeatall.hint": "(tüm aralık kaç kez baştan alınsın)",
  "ezber.apply.dinle": "Uygula ve Dinlemeye Başla",
  "ezber.apply.oku": "Uygula ve Okumaya Başla",
  "ezber.apply.yaz": "Uygula ve Yazmaya Başla",
  "ezber.oku.hint": "Ayetler bulanıklaştırılır; sayfaya her dokunuşunda bir kelime daha netleşir. Ayetin son kelimesi netleşince o ayet seslendirilir ve sıradakine geçilir.",
  "ezber.yaz.hint": "Ayetler bulanıklaştırılır; alttaki Arapça klavyeyle harf harf yazarsın. Doğru harf o birimi netleştirir; 💡 ipucu o kelimenin Türkçe anlamını gösterir.",

  // Ezber ve Oynat: modüllerin çalışma anında yazdığı metinler (düğmeler, seçici satırı, doğrulama, ekran okuyucu duyuruları)
  "ezber.button": "Ezber",
  "ezber.button.finish": "Bitir",
  "ezber.range.order": "Bitiş ayeti, başlangıç ayetinden küçük olamaz.",
  "ezber.range.count": "Bu sure {n} ayetten oluşuyor.",
  "ezber.say.words": "Bu ayette {n} kelime var",
  "ezber.say.letters": "Bu ayette {n} harf var",
  "ezber.say.word": "{n}. kelime",
  "ezber.say.versedone": "Ayet tamamlandı",
  "ezber.say.right": "Doğru",
  "ezber.say.right.word": "Doğru. Kelime tamamlandı",
  "ezber.say.right.verse": "Doğru. Ayet tamamlandı",
  "ezber.say.wrong": "Bu harf değil",
  "ezber.say.start.oku": "Oku çalışması başladı",
  "ezber.say.start.yaz": "Yaz çalışması başladı",
  "ezber.say.end": "Ezber çalışması bitti",
  "ezber.say.hint": "İpucu: {meaning}",
  "ezber.say.hintclosed": "İpucu kapatıldı",
  "ezber.say.nomeaning": "anlam bulunamadı",
  "ezber.hint.none": "(anlam bulunamadı)",
  "play.play": "Oynat",
  "play.pause": "Duraklat",
  "reciter.husary": "Husarî (Mücevved)",
  "reciter.abdulsamad": "Abdülbâsıt Abdüssamed (Mücevved)",

  // Pencere altı bağlantıları
  "footer.source": "Kaynak Kod — GitHub",
  "footer.licenses": "Kaynaklar ve lisanslar",

  // Sure Bilgisi
  "info.link": "Bağlantı",
  "info.title": "Sure Bilgisi",
  "info.verses": "Ayet",
  "info.place": "Nüzul Yeri",
  "info.place.makkah": "Mekkî",
  "info.place.madinah": "Medenî",
  "info.notfound": "Bu sure için bilgi bulunamadı.",
  "info.surahlabel": "{n}. {name} Sûresi",
  "info.surahlabel.unknown": "{n}. Sûre",

  // Arama
  "search.title": "Arama",
  "search.placeholder": "Sure, ayet veya kelime ara…",
  "search.input": "Ara",
  "search.clear": "Aramayı temizle",
  // Arama penceresi: js/arama.js'in yazdığı metinler (sure adları surahName ile, konu kategorileri topics.* ile gelir)
  // İlk ekran: son aramalar, popüler konular, ipucu (ipucundaki örnekler sorgu ayrıştırıcısının tanıdığı yazılışlar)
  "search.recent.title": "Son aramalar",
  "search.recent.clear": "Temizle",
  "search.recent.remove": "{query} aramasını sil",
  "search.popular": "Popüler konular",
  "search.hint": "Doğrudan gitmek için “2:255”, “Bakara 255”, “cüz 30” veya “sayfa 50” yazın.",
  // "Git" bölümünün satırları
  "search.jump.ayah": "{name} suresi, {n}. ayet",
  "search.jump.ayah.sub": "Ayete git",
  "search.jump.surah": "{name} suresi",
  "search.jump.surah.sub": "{n} ayet · Sureye git",
  "search.jump.outofrange": "{name} suresi {n} ayettir",
  "search.jump.juz": "{n}. cüz",
  "search.jump.juz.sub": "Cüze git",
  "search.jump.page": "{n}. sayfa",
  "search.jump.page.sub": "Sayfaya git",
  // Bölüm başlıkları, sayaçları ve düğmeleri
  "search.section.go": "Git",
  "search.section.surahs": "Sureler",
  "search.section.topics": "Konular",
  "search.section.ayahs": "Ayetler",
  "search.section.words": "Kelime meali",
  "search.section.arabic": "Arapça metin",
  "search.section.tafsir": "Tefsir (Sa'dî)",
  // Tekil/çoğul: İngilizce 1 için ayrı yazar, Türkçede iki satır aynıdır
  "search.count.one": "{n} sonuç",
  "search.count.other": "{n} sonuç",
  "search.verses.one": "{n} ayet",
  "search.verses.other": "{n} ayet",
  "search.collapse": "Daralt",
  "search.seeall": "Tümünü gör ({n})",
  "search.more": "Daha fazla göster ({n})",
  "search.truncated": "İlk {n} sonuç gösteriliyor — aramayı daraltmak için kelime ekleyin.",
  // Tefsir düğmesi, yükleme ve hata notları
  "search.tafsir.button": "Sa'dî tefsirinde de ara",
  "search.tafsir.size": "(≈8 MB indirilir)",
  "search.tafsir.loading": "Tefsir yükleniyor… (ilk seferde birkaç saniye sürebilir)",
  "search.tafsir.failed": "Tefsir yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.",
  "search.meal.loading": "Meal yükleniyor…",
  "search.meal.failed": "Meal yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.",
  "search.partial.ayahs": "Tüm kelimeleri içeren ayet yok; bir kısmını içerenler gösteriliyor.",
  "search.partial.tafsir": "Tüm kelimeleri içeren yorum yok; bir kısmını içerenler gösteriliyor.",
  // Gösterecek sonuç yokken
  "search.empty.invalid": "Geçerli bir sure adı, ayet numarası (2:255) ya da en az iki harflik bir kelime yazın.",
  "search.empty.title": "“{query}” için sonuç bulunamadı.",
  "search.empty.hint": "Sure adı, ayet numarası (2:255) veya mealde geçen bir kelime deneyin.",
  // Ekran okuyucuya bildirilen durum satırı (.arama-status)
  "search.status.loading.meal": "Meal yükleniyor",
  "search.status.loading.tafsir": "Tefsir yükleniyor",
  "search.status.jumps": "{n} hedef",
  "search.status.surahs": "{n} sure",
  "search.status.topics": "{n} konu",
  "search.status.ayahs": "{n} ayet",
  "search.status.words": "{n} kelime meali eşleşmesi",
  "search.status.arabic": "{n} Arapça metin eşleşmesi",
  "search.status.tafsir": "{n} tefsir eşleşmesi",
  "search.status.found": "{parts} bulundu",
  "search.status.none": "Sonuç bulunamadı",

  // Ayet adı yazan yerler: ayet paneli başlığı ve duyuruları (js/ayah-panel.js), ayet gezgini (js/ayet-gezgini.js; ayet düğmelerinin
  // adı ortak common.ayahname), konum anonsu (js/announce.js)
  "ayahnav.surah": "{name} Suresi hakkında bilgi",
  "nav.location": "Sayfa {page}, {name} Suresi, {n}. ayet",
  "panel.label": "{ref} detayı",
  "panel.opened": "{ref} detayı açıldı",
  "panel.closed": "Ayet detayı kapatıldı",

  // Ayet paneli: kelime meali
  "wordmeal.label": "Kelime Meali",
  "wordmeal.empty": "Bu ayet için kelime meali bulunamadı.",

  // Ayet paneli: meal (ve altındaki dipnotlar; Türkçe mealde dipnot yok, İngilizcede var)
  "meal.label": "Meal",
  "meal.empty": "Bu ayet için meal bulunamadı.",
  "meal.notes": "Dipnotlar",

  // Ayet paneli: tefsir (js/ayah-panel.js); kaynağın düğmedeki adı ve atıf satırının etiketleri (js/tafsir.js; atıf satırı arama
  // sonuçlarında da görünür)
  "tafsir.label": "Tefsir",
  "tafsir.saadi": "Tefsîr-i Sa'dî",
  "tafsir.soon": "{name} yakında eklenecek.",
  "tafsir.empty": "Bu ayet için tefsir bulunamadı.",
  "tafsir.credit.source": "Kaynak:",
  "tafsir.credit.version": "Sürüm {version}",

  // Konu Fihristi: ayet paneli satırı ve konu penceresi
  "topics.label": "Konular",
  "topics.title": "Konu",
  "topics.missing": "Konu bulunamadı.",
  "topics.ontology": "Ontoloji",
  "topics.thematic": "Tematik",
  "topics.general": "Genel",
  "topics.description": "Açıklama",
  "topics.parent": "Ana Konu",
  "topics.related": "İlişkili Konular",
  "topics.children": "Alt Konular",
  "topics.verses": "Ayetler",
  "topics.noverses": "Bu konuya bağlı ayet bulunamadı.",
};
