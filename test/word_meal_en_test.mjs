// İngilizce kelime meali verisi: data/word-meal-en.json (QUL 92'den tools/build_word_meal_en.py ile üretildi) ve js/wordmeal.js
// sözleşmesi. Regresyon kontrolü.
//
// Neden var: js/wordmeal.js'in başındaki sözleşme (işaret kelimesinin girdisi yok; her ayetin 1. konumu var; konum gerçek kelime sayısını
// aşmaz; karşılığı olmayan kelime bir önceki karta katılır) Türkçe dosya için elle doğrulanmıştı. QUL'un İngilizce ihracatı bunu
// kendiliğinden sağlamıyordu: her ayetin sonunda "(N)" yazan fazladan bir girdi (6236 tane) ve 497 karşılıkta baş/son boşluk vardı.
// Üretici betik bunları düzeltiyor; bu test, depodaki dosyanın BUGÜN sözleşmeye uyduğunu betiği çalıştırmadan (QUL dosyası depoda yok) ve
// betikten bağımsız bir ikinci yazımla (data/mushaf.json + data/ayahs.json'dan) doğruluyor. Dosya elle düzeltilirse ya da başka bir QUL
// ihracatından yeniden üretilirse sözleşmeyi bozan her şey burada kırılır.
//
// Burada kontrol edilenler:
//   (1) Biçim: dosya sıkıştırılmış JSON (JSON.stringify ile bayt bayt aynı: tek satır, sonda satır sonu yok, tekrar eden anahtar yok);
//       anahtarlar "sure:ayet:konum" biçiminde ve (sure, ayet, konum) sırasında; değerler boş olmayan, kenar boşluksuz, çift boşluksuz,
//       yazdırılabilir ASCII, <, > ve & içermeyen düz metin (Arapça harf yok: Ezber duyurusu dil işaretsiz canlı bölgeye yazıyor);
//   (2) Sözleşme (6236 ayetin hepsi, mushaf.json + ayahs.json'a karşı): her girdi var olan bir ayetin gerçek kelime konumunda (işaret
//       konumunda girdi YOK); her ayetin 1. konumu var; karşılığı olmayan gerçek konumlar TAM OLARAK bilinen üçü (2:181:4, 8:6:5,
//       13:37:9) ve bu liste üretici betikteki listeyle aynı;
//   (3) Kartlar: buildWordMealCards 6236 ayetin hepsinde, betikten ve wordmeal.js'ten bağımsız yazılmış beklenen kartlarla aynı: karşılığı olan
//       konum yeni kart açıyor, karşılığı olmayan bir öncekine katılıyor, Arapça kelime kaybolmuyor ve işaret kelimesi katılmıyor, her kartın
//       karşılığı dolu; iki kelimeli kart TAM OLARAK üç (js/wordmeal.js'teki "üç yerde katılma" notu), üç kelimeli yok;
//   (4) Örnekler: Fâtiha 1:1 (dört kart), son girdi 114:6:3, Âyet'el-Kürsî 2:255 (50 kelime, 42. karşılık "His Seat"), İngilizce dosyanın
//       Türkçe dosyanın kopyası olmadığı;
//   (5) Betik ve belgeler: tools/build_word_meal_en.py'nin ve VERI_KAYNAKLARI.md'nin bu dosyayla tutarlılığı (üretici betiğin kaynak özeti ve
//       dosyanın özeti belgede yazılı; durum "Kısmen doğrulandı" kalır, QUL'un lisans cümlesi, Corpus bağlantısı ve açık iş 11 yazılı; iki
//       README dosyayı anıyor).
//
// NOT: bunlar biçim ve sözleşme denetimleridir; karşılıkların DOĞRULUĞUNU (anlam, kayma) denetlemez. Kayma için üretici betiğin sezgisel
// taraması var ve sınırları betiğin başında yazılı (kıt kelimelerdeki kaymayı görmez); doğruluk için insan gözü gerekir.
//
//   node word_meal_en_test.mjs

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MARKER, buildWordMealCards } from "../js/wordmeal.js";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TEST_DIR, "..");

let failures = 0;
let checks = 0;
function check(name, cond, detail) {
  checks++;
  if (!cond) {
    failures++;
    console.error(`FAIL: ${name}`);
    if (detail !== undefined) console.error(`      ${String(detail).slice(0, 900)}`);
  }
}

const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8");
const readBuf = (...parts) => fs.readFileSync(path.join(ROOT, ...parts));
const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const list = (items, max = 12) => items.slice(0, max).join(", ") + (items.length > max ? ` … (+${items.length - max})` : "");

const FILE = "data/word-meal-en.json";
const text = read("data", "word-meal-en.json");
const data = JSON.parse(text);
const keys = Object.keys(data);

// ---- (1) Biçim ---------------------------------------------------------------------------------------------------------------

check(`${FILE}: sıkıştırılmış JSON, JSON.stringify ile bayt bayt aynı (tek satır, sonda satır sonu yok, tekrar eden anahtar yok)`, JSON.stringify(data) === text);
check(`${FILE}: kontrol vakumlu değil (> 70000 girdi)`, keys.length > 70000, keys.length);

const KEY = /^([1-9]\d{0,2}):([1-9]\d{0,2}):([1-9]\d{0,2})$/;
const parsed = keys.map((key) => {
  const m = KEY.exec(key);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
});
const badKeys = keys.filter((_, i) => parsed[i] === null);
check(`anahtarların hepsi "sure:ayet:konum" (başında sıfır yok): bozuk ${badKeys.length}`, badKeys.length === 0, list(badKeys));

const unsorted = [];
for (let i = 1; i < parsed.length; i++) {
  const [a, b] = [parsed[i - 1], parsed[i]];
  if (!a || !b) continue;
  const order = a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  if (order >= 0) unsorted.push(`${keys[i - 1]} -> ${keys[i]}`);
}
check(`anahtarlar (sure, ayet, konum) sırasında ve tekrarsız: ${unsorted.length} sıra bozuk`, unsorted.length === 0, list(unsorted));

const badValues = keys.filter((key) => {
  const value = data[key];
  return (
    typeof value !== "string" ||
    value.length === 0 ||
    value !== value.trim() ||
    value.includes("  ") ||
    !/^[\x20-\x7e]+$/.test(value) ||
    /[<>&]/.test(value)
  );
});
check(
  `değerlerin hepsi boş olmayan, kenar boşluksuz, çift boşluksuz, yazdırılabilir ASCII, <>& içermeyen metin: bozuk ${badValues.length}`,
  badValues.length === 0,
  list(badValues.map((key) => `${key}=${JSON.stringify(data[key])}`))
);
const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
const withArabic = keys.filter((key) => ARABIC.test(String(data[key])));
check(`hiçbir karşılıkta Arapça harf yok (Ezber duyurusu dil işaretsiz canlı bölgeye yazıyor): ${withArabic.length}`, withArabic.length === 0, list(withArabic));
const markerLike = keys.filter((key) => /^\(\d+\)$/.test(data[key]));
check(`hiçbir karşılık ayet numarası işareti "(N)" değil (QUL'un ayet sonu girdileri atıldı): ${markerLike.length}`, markerLike.length === 0, list(markerLike));

// ---- (2) Sözleşme: data/mushaf.json + data/ayahs.json'a karşı ---------------------------------------------------------------

// Betikten bağımsız ikinci yazım: kelime kimliği -> metin, her ayetin [ilk, son] kimlik aralığı (son kelime ayet sonu işareti).
const mushaf = JSON.parse(read("data", "mushaf.json"));
const ayahTable = JSON.parse(read("data", "ayahs.json"));
const wordText = new Map();
for (const page of mushaf.pages) for (const line of page) for (const w of line.w || []) wordText.set(w.i, w.t);

const ayahs = []; // { surah, ayah, raw: [{i, t}] (işaret dahil), real: sayı }
let structureProblems = 0;
for (let surah = 1; surah <= 114; surah++) {
  ayahTable[String(surah)].forEach(([, first, last], index) => {
    const raw = [];
    for (let id = first; id <= last; id++) raw.push({ i: id, t: wordText.get(id) });
    const markerLast = raw.length > 1 && raw[raw.length - 1].t.startsWith(MARKER) && !raw.slice(0, -1).some((w) => w.t.startsWith(MARKER));
    if (!markerLast) structureProblems++;
    ayahs.push({ surah, ayah: index + 1, raw, real: raw.length - 1 });
  });
}
const byKey = new Map(ayahs.map((a) => [`${a.surah}:${a.ayah}`, a]));
const realWordTotal = ayahs.reduce((sum, a) => sum + a.real, 0);
check(`veri varsayımı: ${ayahs.length} ayet (6236) ve her birinde ayet sonu işareti yalnız son kelime (bozuk ${structureProblems})`, ayahs.length === 6236 && structureProblems === 0);
check(`veri varsayımı: gerçek kelime toplamı makul (${realWordTotal})`, realWordTotal > 77000 && realWordTotal < 78000);

const strayAyah = [];
const beyondWords = [];
parsed.forEach((p, i) => {
  if (!p) return;
  const ayah = byKey.get(`${p[0]}:${p[1]}`);
  if (!ayah) strayAyah.push(keys[i]);
  else if (p[2] > ayah.real) beyondWords.push(`${keys[i]} (ayette ${ayah.real} kelime var)`);
});
check(`her girdi var olan bir ayete ait: ${strayAyah.length} yabancı`, strayAyah.length === 0, list(strayAyah));
check(`her girdinin konumu ayetin gerçek kelime sayısını aşmıyor (işaret konumunda girdi yok): ${beyondWords.length} aşan`, beyondWords.length === 0, list(beyondWords));

const noFirst = ayahs.filter((a) => !Object.hasOwn(data, `${a.surah}:${a.ayah}:1`)).map((a) => `${a.surah}:${a.ayah}`);
check(`her ayetin 1. konumu var (katılacak kart hep var): ${noFirst.length} eksik`, noFirst.length === 0, list(noFirst));

const missing = [];
for (const a of ayahs) for (let pos = 1; pos <= a.real; pos++) if (!Object.hasOwn(data, `${a.surah}:${a.ayah}:${pos}`)) missing.push(`${a.surah}:${a.ayah}:${pos}`);
const KNOWN_UNGLOSSED = ["2:181:4", "8:6:5", "13:37:9"]; // "ba'da" + "ma": QUL ikisini "after what" olarak tek karşılıkla veriyor
check(`karşılığı olmayan gerçek konumlar TAM OLARAK bilinen üçü (${KNOWN_UNGLOSSED.join(", ")}); bulunan: ${missing.join(", ") || "yok"}`, missing.join(",") === KNOWN_UNGLOSSED.join(","));
check(`girdi sayısı = gerçek kelime sayısı - 3 (${keys.length} = ${realWordTotal} - 3)`, keys.length === realWordTotal - KNOWN_UNGLOSSED.length);

// ---- (3) Kartlar: buildWordMealCards, gerçek veri x 6236 ayet ---------------------------------------------------------------

// Betikten ve wordmeal.js'ten bağımsız beklenen kartlar: karşılığı olan her konum yeni bir kart açar, karşılığı olmayan konum bir önceki
// karta katılır (ayetin ilk konumunun karşılığı hep var). Kelime sayısı Arapça metindeki boşluklardan SAYILMAZ: 37:130'daki "إِلْ يَاسِينَ"
// tek mushaf kelimesi ama içinde boşluk var.
function expectedCards(a) {
  const cards = [];
  a.raw.slice(0, -1).forEach((word, index) => {
    const key = `${a.surah}:${a.ayah}:${index + 1}`;
    if (Object.hasOwn(data, key)) cards.push({ arabic: word.t, translation: data[key], words: 1 });
    else {
      const card = cards[cards.length - 1];
      card.arabic += ` ${word.t}`;
      card.words++;
    }
  });
  return cards;
}
{
  const different = [];
  const multi = [];
  for (const a of ayahs) {
    const cards = buildWordMealCards(a.raw, data, a.surah, a.ayah);
    const expected = expectedCards(a);
    const same = cards.length === expected.length && cards.every((c, i) => c.arabic === expected[i].arabic && c.translation === expected[i].translation);
    if (!same) different.push(`${a.surah}:${a.ayah}`);
    for (const card of expected) if (card.words > 1) multi.push(`${a.surah}:${a.ayah}${card.words > 2 ? ` (${card.words} kelime)` : ""}`);
  }
  check(
    `buildWordMealCards, 6236 ayetin hepsinde beklenen kartları veriyor (karşılığı olan konum = yeni kart; karşılığı olmayan konum bir öncekine katılır; Arapça kelime kaybolmuyor, işaret katılmıyor; her kartın karşılığı dolu): ${different.length} ayette farklı`,
    different.length === 0,
    list(different)
  );
  check(`iki kelimeli kart TAM OLARAK üç ve üç yerde (js/wordmeal.js'teki "üç yerde katılma" notu), üç kelimeli yok: ${multi.join(", ") || "yok"}`, multi.join(",") === "2:181,8:6,13:37");
  const folded = KNOWN_UNGLOSSED.map((key) => key.split(":").map(Number)).map(([surah, ayah, pos]) => {
    const a = byKey.get(`${surah}:${ayah}`);
    const cards = buildWordMealCards(a.raw, data, surah, ayah);
    return cards[pos - 2].arabic === `${a.raw[pos - 2].t} ${a.raw[pos - 1].t}` && cards.length === a.real - 1;
  });
  check("karşılığı olmayan üç kelime ('ma') bir önceki karta ('ba\'da') katılıyor: kart = iki Arapça kelime, ayette bir kart eksik", folded.every(Boolean), folded.join(","));
}

// ---- (4) Örnekler -----------------------------------------------------------------------------------------------------------

{
  const fatiha = ["In (the) name", "(of) Allah", "the Most Gracious", "the Most Merciful"];
  check("1:1 (Fâtiha, besmele): dört kelime, dört karşılık", [1, 2, 3, 4].every((p, i) => data[`1:1:${p}`] === fatiha[i]) && !Object.hasOwn(data, "1:1:5"), JSON.stringify([1, 2, 3, 4, 5].map((p) => data[`1:1:${p}`])));
  check('son girdi 114:6:3 "and men" (dosya (sure, ayet, konum) sırasında tam sonlanıyor)', keys[keys.length - 1] === "114:6:3" && data["114:6:3"] === "and men");
  check('2:255 (Âyet\'el-Kürsî): 50 kelime ve 50 karşılık; 42. karşılık "His Seat" (Corpus\'ta "His Throne": VERI_KAYNAKLARI.md, bölüm 4)', byKey.get("2:255").real === 50 && Array.from({ length: 50 }, (_, i) => Object.hasOwn(data, `2:255:${i + 1}`)).every(Boolean) && data["2:255:42"] === "His Seat");
  const turkish = JSON.parse(read("data", "word-meal.json"));
  const same = keys.filter((key) => data[key] === turkish[key]).length;
  check(`İngilizce dosya Türkçe dosyanın kopyası değil: ortak değerli girdi ${same} / ${keys.length} (< %5; ortak olanlar Allah gibi özel adlar)`, same < keys.length * 0.05, same);
}

// ---- (5) Betik ve belge tutarlılığı -----------------------------------------------------------------------------------------

{
  const tool = read("tools", "build_word_meal_en.py");
  const known = /^KNOWN_UNGLOSSED = \{([^}]*)\}/m.exec(tool);
  const toolList = known ? [...known[1].matchAll(/\((\d+),\s*(\d+),\s*(\d+)\)/g)].map((m) => `${m[1]}:${m[2]}:${m[3]}`).sort() : [];
  check("tools/build_word_meal_en.py: KNOWN_UNGLOSSED listesi bu testteki listeyle aynı (iki yazım ayrışmasın)", toolList.join(",") === [...KNOWN_UNGLOSSED].sort().join(","), toolList.join(","));
  const sourceHash = /^SOURCE_SHA256 = "([0-9a-f]{64})"/m.exec(tool);
  check("tools/build_word_meal_en.py: SOURCE_SHA256 (QUL dosyasının özeti) tanımlı", !!sourceHash);

  const sources = read("VERI_KAYNAKLARI.md");
  const sec4 = /^## 4\. Kelime meali\s*$([\s\S]*?)(?=^## \d+\. )/m.exec(sources);
  check("VERI_KAYNAKLARI.md: '4. Kelime meali' bölümü var", !!sec4);
  const body = sec4 ? sec4[1] : "";
  const flat = (value) => value.replace(/\s+/g, " "); // belgedeki cümleler satır sonlarında kırılıyor: boşluk dizileri tek boşluk sayılır
  const QUL_SENTENCE = "We have not confirmed the licence of this resource yet";
  const outputHash = sha256(readBuf("data", "word-meal-en.json"));
  check(
    `VERI_KAYNAKLARI.md: bölüm 4 ${FILE}'ın bugünkü SHA-256 özetini taşıyor (dosya değişirse kaynak ve izin durumu yeniden gözden geçirilmeli); beklenen ${outputHash}`,
    body.includes(outputHash)
  );
  check("VERI_KAYNAKLARI.md: bölüm 4 üretici betiğin kaynak özetini (QUL dosyasının SHA-256'sı) taşıyor", !!sourceHash && body.includes(sourceHash[1]));

  // Dürüstlük: kaynak ve izin durumu bu veride doğrulanmadı. Belge bunu söylemeyi bırakırsa (durum sessizce "Doğrulandı"ya çevrilirse,
  // QUL'un lisans cümlesi ya da Corpus uyarısı silinirse) test kırılır; durumu değiştirmek bilinçli bir karar olmalı.
  check("VERI_KAYNAKLARI.md: bölüm 4, QUL sayfasını (translation/92) ve QUL'un 'lisansı doğrulamadık' cümlesini taşıyor", body.includes("translation/92") && flat(body).includes(QUL_SENTENCE));
  check("VERI_KAYNAKLARI.md: bölüm 4, Quranic Arabic Corpus ile örtüşmeyi ve Corpus'tan tek anlamlı farkı (\"His Seat\" / \"His Throne\") anıyor", body.includes("Quranic Arabic Corpus") && body.includes("His Seat") && body.includes("His Throne"));
  check("VERI_KAYNAKLARI.md: bölüm 4, karşılığı olmayan üç konumu anıyor (KNOWN_UNGLOSSED ile belge ayrışmasın)", KNOWN_UNGLOSSED.every((key) => body.includes(key)), KNOWN_UNGLOSSED.filter((key) => !body.includes(key)).join(","));

  const sec1 = /^## 1\. QUL ne söylüyor\s*$([\s\S]*?)(?=^## \d+\. )/m.exec(sources);
  // QUL lisans sayfalarının cümlesini değiştirdi: 2026-11-14'te dokuz sayfa "We don't have copyright information ...", 2026-12-06'da on sayfanın
  // (translation/92 dahil) hepsi "We have not confirmed the licence ...". Belge iki okumayı da tarihiyle yazar ve translation/92'yi artık
  // istisna saymaz; ikisinden biri sessizce silinirse ya da eski "biri dışında hepsi" iddiası geri gelirse test kırılır.
  check(
    "VERI_KAYNAKLARI.md: bölüm 1, QUL'un lisans cümlesinin iki tarihli okumasını (2026-11-14: \"We don't have copyright information ...\", 2026-12-06: \"We have not confirmed the licence ...\") ve translation/92'nin on sayfa arasında olduğunu yazıyor; istisna iddiası yok",
    !!sec1 &&
      sec1[1].includes("translation/92") &&
      flat(sec1[1]).includes(QUL_SENTENCE) &&
      flat(sec1[1]).includes("We don't have copyright information for this resource.") &&
      sec1[1].includes("2026-11-14") &&
      sec1[1].includes("2026-12-06") &&
      flat(sec1[1]).includes("on sayfa") &&
      !flat(sec1[1]).includes("biri dışında")
  );
  check("VERI_KAYNAKLARI.md: bölüm 4, translation/92'nin lisans cümlesini 'öteki kaynaklardan farklı' diye anmıyor (artık hepsi aynı cümleyi veriyor)", !flat(body).includes("öteki kaynaklardan farklı"));

  const row = /^\| `data\/word-meal-en\.json` \|([^|\n]*)\|([^|\n]*)\|([^|\n]*)\|\s*$/m.exec(sources);
  check("VERI_KAYNAKLARI.md: özet tabloda data/word-meal-en.json satırı var (4 hücre)", !!row);
  const status = row ? row[3].trim() : "";
  check(`VERI_KAYNAKLARI.md: data/word-meal-en.json durumu "Kısmen doğrulandı" ile başlıyor (kaynak ve izin doğrulanamadığı sürece "Doğrulandı" olamaz): "${status.slice(0, 40)}"`, status.startsWith("Kısmen doğrulandı"));
  check("VERI_KAYNAKLARI.md: özet tablodaki durum, QUL'un lisans sayfasını ve Corpus karşılaştırmasını anıyor", /lisans/.test(status) && /Corpus/.test(status));

  const sec10 = /^## 10\. Atıf yükümlülükleri\s*$([\s\S]*?)(?=^## \d+\. )/m.exec(sources);
  check("VERI_KAYNAKLARI.md: bölüm 10, Corpus atfı satırında İngilizce kelime mealini anıyor", !!sec10 && /Quranic Arabic Corpus[^\n]*İngilizce kelime meali/.test(sec10[1]));
  const sec11 = /^## 11\. Açık işler\s*$([\s\S]*?)(?=^## \d+\. )/m.exec(sources);
  check("VERI_KAYNAKLARI.md: bölüm 11, 11. açık iş data/word-meal-en.json'ı anıyor (yayıncı ve izin, Corpus türetmesi, doğrudan atıf)", !!sec11 && /^11\. `data\/word-meal-en\.json`/m.test(sec11[1]));

  for (const name of ["README.md", "README.tr.md"]) {
    const readme = read(name);
    check(`${name}: ${FILE}'ı ve QUL kaynağını (92) anıyor, Corpus'a doğrudan atıf olmadığını söylüyor`, readme.includes("data/word-meal-en.json") && /\b92\b/.test(readme) && /Corpus/.test(readme) && readme.includes("VERI_KAYNAKLARI.md"));
  }
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (${FILE}: ${keys.length} karşılık; biçim, sözleşme (6236 ayet), kartlar, örnekler, betik ve belge tutarlılığı; ${checks} kontrol).`);
}
