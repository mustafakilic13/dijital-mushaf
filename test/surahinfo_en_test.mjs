// İngilizce Sure Bilgisi: data/surah-info-en.json (QUL surah-info/3'ten tools/build_surah_info_en.py ile üretildi), dile göre yükleme ve Sure
// Bilgisi penceresinin iki dilde çizimi. Regresyon kontrolü.
//
// Neden var: js/surahinfo.js artık arayüz diline göre ayrı bir dosya yüklüyor (data/surah-info-tr.json ya da data/surah-info-en.json), pencerenin sabit
// metinleri t() ile, sure adı surahName() ile yazılıyor. İngilizce dosya QUL'un kendi İngilizce ihracatı; Türkçe dosya aynı ihracatın çevirisi. İkisi
// pencerede aynı kodla okunuyor ve `text` alanı innerHTML'e olduğu gibi veriliyor; bu yüzden aşağıdakilerin hepsi bugün doğru ve sınanmış olmalı: dosya
// QUL'un dosyası artı kaynağın iki başlık hatasının düzeltmesinden başka bir şey değil, yapı Türkçe dosyayla aynı (bölümler, paragraflar, listeler ve
// bağlantılar aynı sırada), metin yalnızca bilinen etiketleri taşıyor, her bağlantı çözülüyor ve pencere iki dilde doğru metni yazıyor. Veri başka bir
// QUL ihracatından yeniden üretilirse bozulan her şey burada kırılır.
//
// Burada kontrol edilenler:
//   (1) Biçim ve özetler: dosya `JSON.stringify(veri)` ile bayt bayt aynı (QUL'un sıkıştırılmış yazımı), 950022 bayt, SHA-256; iki başlık düzeltmesi geri
//       alınınca QUL dosyasının baytları ve SHA-256'sı çıkıyor (dosya = QUL dosyası artı iki düzeltme, başka fark yok); 114 girdi, her girdinin dört anahtarı,
//       türleri ve `surah_name` = data/surahs.json'daki `nameSimple`; tools/build_surah_info_en.py'nin kaynak özeti, iki düzeltmesi ve bilinen istisnası;
//   (2) Yapı Türkçe dosyayla aynı: her surede aynı etiket sayıları, aynı blok yapısı (h2, h3, p, ol, li) ve bağlantıların bu bloklardaki yeri, aynı bağlantı
//       adresleri ve öznitelikleri; metin gerçekten İngilizce (yalnızca ASCII ve iki kıvrık tırnak, Türkçe dosyanın kopyası değil); `text` innerHTML'e olduğu
//       gibi verildiği için yalnızca bilinen etiketler, öznitelikler ve varlıklar (sayılarıyla; üretim betiğinin izin listeleriyle aynı kümeler); başlık dağılımı;
//   (3) İki düzeltme ve görünmez karakterler: 22. ve 101. surenin ilk başlığı "Name"; hiçbir yerde sıfır genişlikli karakter yok; başlıklar boş değil,
//       kenar boşluksuz; etiket taşıyan tek iki başlık (8 ve 9. sureler) ve pencerede etiketsiz görünmeleri;
//   (4) Bağlantı bütünlüğü (GERÇEK parseInfoLink ve splitInfoSections): 446 bağlantının hepsi çözülüyor, başlangıç ayetleri var, yalnızca bilinen /13/34-48 sure
//       sonunu aşıyor; 396 bölüm; yalnızca 113 ve 114. surelerde başlıktan önce giriş metni var;
//   (5) Dile göre yükleme (sahte fetch): her dosya bir kez iner, diller karışmaz, açık dil argümanı arayüz dilini ezer, aynı anda ilk yüklemeler dosya başına
//       tek indirme yapar, başarısız indirme hatırlanmaz;
//   (6) surahName: dil, yedek ad, bilinmeyen kayıt; 114 surenin İngilizce adı dosyadaki surah_name ile aynı; metin tabloları (11 yeni anahtar, Türkçesi eski
//       sabit metinlerle aynı);
//   (7) Pencere: GERÇEK js/surahinfo-modal.js kaynağı, gerçek index.html, gerçek t / surahName / yükleyici / meal işlevleri ve gerçek veri dosyaları ile
//       jsdom'da; her iki dilde başlık, istatistik şeridi, Arapça ad, bölüm başlıkları, açılış durumu, giriş metni, "yükleniyor / yüklenemedi / bulunamadı"
//       iletileri, dil değişince önbelleğin karışmaması; 114 surenin ana görünümü ve 446 bağlantının hepsi tıklanıp ayrıntı görünümü (sure etiketi, ayet
//       kartları, Arapça metin, o dilin meali, düğmeler, 13. surenin 34-43 kesmesi, kayıtta olmayan sureye bağlantı) iki dilde kontrol ediliyor;
//   (8) Kaynak bağlantıları: surahinfo-modal.js kodunda sabit Türkçe metin ve doğrudan sure adı okuması kalmadı, kullandığı t() anahtarları iki tabloda var;
//   (9) Belgeler: VERI_KAYNAKLARI.md'nin (bölüm 7'nin İngilizce dosya altbölümü, özet tablo, açık iş 1), iki README'nin ve GELISTIRICI.md'nin bu dosya ve veriyle
//       tutarlılığı. Belgeler "doğrulandı" demeye başlarsa ya da dürüstlük cümlelerini silerse test kırılır; durumu değiştirmek bilinçli bir karar olmalı.
//
// NOT: bunlar biçim, yapı ve kablo denetimleridir; İngilizce metnin DOĞRULUĞUNU (yazım, anlam) ve hak sahibini denetlemez. QUL'un İngilizce metni bir insan tarafından
// gözden geçirilmedi, kendi yazım ve terim tutarsızlıklarını taşıyor ve bilerek düzeltilmedi; metin Mevdûdî'nin Tefhîmü'l-Kur'ân sure girişleriyle örtüşüyor
// olabilir ve izin durumu doğrulanamadı: bkz. VERI_KAYNAKLARI.md, bölüm 7.
//
//   node surahinfo_en_test.mjs

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { escapeHtml } from "../js/html.js";
import { setLang, t } from "../js/i18n.js";
import { getMealNotes, getMealText, renderMealHTML } from "../js/meal.js";
import { STRINGS_EN } from "../js/strings-en.js";
import { STRINGS_TR } from "../js/strings-tr.js";
import { surahName } from "../js/surah-names.js";
import { getSurahInfoEntry, parseInfoLink, splitInfoSections } from "../js/surahinfo.js";
import { appSource, moduleSource, realLoadingHTML, stripModuleSyntax } from "./uygulama_kaynagi.mjs";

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
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const norm = (s) => s.replace(/\s+/g, " ");
// Her dil bölümü sonunda Türkçeye döner: bu modülün durumu (dil) sonraki bölümlere sızmasın.
const useLang = (lang) => setLang(lang, { doc: null, persist: false });

const FILE = "data/surah-info-en.json";
const FILE_TR = "data/surah-info-tr.json";
const FILE_BYTES = 950022;
const SOURCE_BYTES = 950035; // QUL'un surah-info-en.json'u: iki düzeltme 13 bayt çıkarıyor
const SHA_FILE = "f0dfcc6467d04cea22fd55c85b329ae56811adcbc52f11598c79528b44016396";
const SHA_SOURCE = "8e34712118186458a71e8b3c815e5954dbc20fb65dbbbf0ba76ae7350c8c7a03";
const ENTRY_KEYS = ["surah_number", "surah_name", "text", "short_text"];
const NUMS = Array.from({ length: 114 }, (_, i) => String(i + 1));

const text = read("data", "surah-info-en.json");
const textTr = read("data", "surah-info-tr.json");
const data = JSON.parse(text);
const dataTr = JSON.parse(textTr);
const surahs = JSON.parse(read("data", "surahs.json"));

// Metnin okunuşu (uygulamanın kendi okuyuşuyla: splitInfoSections / parseInfoLink; burada yalnızca sayım ve karşılaştırma için).
const TAGS = ["h2", "h3", "p", "ol", "li", "strong", "a", "em", "s", "span"];
const BLOCK_TAGS = ["h2", "h3", "p", "ol", "li"];
const countTag = (html, tag) => (html.match(new RegExp(`<${tag}[\\s>]`, "g")) || []).length;
const tagSeq = (html, tags) => [...html.matchAll(/<(\/?)([a-z0-9]+)/g)].filter((m) => tags.includes(m[2])).map((m) => m[1] + m[2]).join(" ");
const hrefsOf = (html) => [...html.matchAll(/<a\s[^>]*?href=("[^"]*"|'[^']*'|[^\s>]+)/g)].map((m) => m[1].replace(/^["']|["']$/g, ""));
const anchorShapes = (html) => [...html.matchAll(/<a\s([^>]*)>/g)].map((m) => m[1].replace(/href=("[^"]*"|'[^']*'|[^\s>]+)/, "href=H")).join("|");
const headingsOf = (html) => [...html.matchAll(/<h2>(.*?)<\/h2>/gs)].map((m) => m[1]);
const plainTitle = (h) => h.replace(/<[^>]*>/g, "");
const INVISIBLE = /[\u200b\u200c\u200d\ufeff\u2060]/;

// ---- (1) Biçim ve özetler -------------------------------------------------------------------------------------------------------

check(`${FILE}: JSON.stringify(veri) ile bayt bayt aynı (sıkıştırılmış JSON, sonda satır sonu yok: QUL'un yazımı)`, JSON.stringify(data) === text);
check(`${FILE}: ${FILE_BYTES} bayt`, Buffer.byteLength(text, "utf8") === FILE_BYTES, Buffer.byteLength(text, "utf8"));
check(`${FILE}: SHA-256 ${SHA_FILE} (VERI_KAYNAKLARI.md bölüm 7'deki özet)`, sha256(readBuf("data", "surah-info-en.json")) === SHA_FILE, sha256(readBuf("data", "surah-info-en.json")));
check(`${FILE}: anahtarlar "1" .. "114", bu sırada`, same(Object.keys(data), NUMS));
{
  const bad = [];
  for (const k of NUMS) {
    const e = data[k];
    const ok =
      !!e && same(Object.keys(e), ENTRY_KEYS) &&
      Number.isInteger(e.surah_number) && e.surah_number === Number(k) &&
      typeof e.surah_name === "string" && e.surah_name === surahs[k].nameSimple &&
      typeof e.text === "string" && e.text.trim() !== "" &&
      typeof e.short_text === "string" && e.short_text.trim() !== "" && !/[<>&]/.test(e.short_text);
    if (!ok) bad.push(k);
  }
  check(`her girdinin tam olarak dört anahtarı var (${ENTRY_KEYS.join(", ")}; sırası Türkçe dosyayla aynı), türler doğru, surah_number anahtara eşit, surah_name data/surahs.json'daki nameSimple, short_text işaretsiz: bozuk ${bad.length}`, bad.length === 0, list(bad));
}
check(`${FILE_TR}: aynı anahtarlar ve aynı dört alan (karşılaştırma anlamlı)`, same(Object.keys(dataTr), NUMS) && NUMS.every((k) => same(Object.keys(dataTr[k]), ENTRY_KEYS) && dataTr[k].surah_number === Number(k)));

{
  // Kaynağın yeniden kurulması: iki düzeltme geri alınınca QUL'un dosyası çıkmalı. Dosya = QUL dosyası artı bu iki düzeltme, başka hiçbir fark yok.
  const source = structuredClone(data);
  const unfix = (k, fixed, broken) => {
    if (source[k].text.startsWith(fixed)) source[k].text = broken + source[k].text.slice(fixed.length);
  };
  unfix("22", "<h2>Name</h2>", "<h2>xName</h2>");
  unfix("101", "<h2>Name</h2>", "<h2><em>\ufeff</em>Name</h2>");
  const raw = Buffer.from(JSON.stringify(source), "utf8");
  check(`iki başlık düzeltmesi geri alınınca QUL'un surah-info-en.json'u çıkıyor: ${SOURCE_BYTES} bayt, SHA-256 ${SHA_SOURCE} (dosya QUL'un dosyası artı iki düzeltme)`, raw.length === SOURCE_BYTES && sha256(raw) === SHA_SOURCE, `${raw.length} bayt, ${sha256(raw)}`);
}
{
  const script = read("tools", "build_surah_info_en.py");
  check("tools/build_surah_info_en.py: SOURCE_SHA256 QUL dosyasının özeti", script.includes(`SOURCE_SHA256 = "${SHA_SOURCE}"`));
  check(
    "tools/build_surah_info_en.py: tam olarak iki düzeltme (22: xName -> Name; 101: boş <em> içindeki U+FEFF -> Name)",
    script.includes('("22", "<h2>xName</h2>", "<h2>Name</h2>")') && script.includes('("101", "<h2><em>\ufeff</em>Name</h2>", "<h2>Name</h2>")') && (script.match(/^    \("\d+", "<h2>/gm) || []).length === 2
  );
  check("tools/build_surah_info_en.py: sure sonunu aşan tek bilinen bağlantı /13/34-48", script.includes('KNOWN_BEYOND_END = {("13", "/13/34-48")}'));
  check("tools/build_surah_info_en.py: kendi sınavını (test/surahinfo_en_test.mjs) anıyor", script.includes("test/surahinfo_en_test.mjs"));
}

// ---- (2) Yapı Türkçe dosyayla aynı ----------------------------------------------------------------------------------------------

{
  const TOTALS = { h2: 396, h3: 8, p: 1345, ol: 38, li: 208, strong: 84, a: 446, em: 678, s: 1, span: 1 };
  for (const [label, d] of [[FILE, data], [FILE_TR, dataTr]]) {
    const got = Object.fromEntries(TAGS.map((tag) => [tag, NUMS.reduce((n, k) => n + countTag(d[k].text, tag), 0)]));
    check(`${label}: etiket toplamları ${JSON.stringify(TOTALS)}`, same(got, TOTALS), JSON.stringify(got));
  }
  const diff = (fn) => NUMS.filter((k) => !fn(k));
  const counts = diff((k) => TAGS.every((tag) => countTag(data[k].text, tag) === countTag(dataTr[k].text, tag)));
  check(`her surede aynı etiket sayıları (${TAGS.join(", ")}): farklı ${counts.length}`, counts.length === 0, list(counts));
  const blocks = diff((k) => tagSeq(data[k].text, [...BLOCK_TAGS, "a"]) === tagSeq(dataTr[k].text, [...BLOCK_TAGS, "a"]));
  check(`her surede aynı blok yapısı (${BLOCK_TAGS.join(", ")} açılış ve kapanışları) ve her bağlantı aynı blokta, aynı sırada: farklı ${blocks.length}`, blocks.length === 0, list(blocks));
  const hrefs = diff((k) => same(hrefsOf(data[k].text), hrefsOf(dataTr[k].text)) && anchorShapes(data[k].text) === anchorShapes(dataTr[k].text));
  check(`her surede aynı bağlantı adresleri ve <a> öznitelikleri (rel ve target var mı), aynı sırada: farklı ${hrefs.length}`, hrefs.length === 0, list(hrefs));
  const same1 = diff((k) => data[k].text !== dataTr[k].text && data[k].short_text !== dataTr[k].short_text);
  check(`hiçbir surenin text ve short_text'i Türkçe dosyadakiyle aynı değil: aynı ${same1.length}`, same1.length === 0, list(same1));
  const odd = [];
  for (const k of NUMS) {
    for (const field of ["text", "short_text"]) {
      const m = /[^\x20-\x7e\n\r\u201c\u201d]/.exec(data[k][field]);
      if (m) odd.push(`${k}.${field}: U+${m[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
    }
  }
  check(`metinler gerçekten İngilizce: yalnızca yazdırılabilir ASCII, satır sonu (LF, CR) ve iki kıvrık tırnak (U+201C, U+201D); Türkçe, Arapça ya da başka harf yok: ${odd.length}`, odd.length === 0, list(odd));
  check("CR her zaman LF ile birlikte (kaynağın CRLF satır sonları)", NUMS.every((k) => !/\r(?!\n)/.test(data[k].text) && !/\r(?!\n)/.test(data[k].short_text)));
  // `text` innerHTML'e olduğu gibi veriliyor: yalnızca bilinen etiketler ve öznitelikler olmalı (script, iframe, onclick, javascript: ... girerse test kırılır).
  // tools/build_surah_info_en.py aynı izin listesini uyguluyor; burada iki dosya için de, sayılarıyla, yeniden sayılıyor.
  const ATTRS = { 'a href': 446, 'a rel="noopener noreferrer"': 183, 'a target="_blank"': 183, 'li class="ql-indent-1"': 5, 'span style="color: rgb(77, 81, 86);"': 1, 'p align="center"': 1, 'p class="ql-align-center"': 1 };
  // Varlıklar (&amp; gibi): İngilizce metinde &amp; 5 (dördü ?font=v1&amp;translations=... bağlantı adreslerinde, biri metinde), &nbsp; 2 ve &gt; 1 (QUL'un
  // yazımı); Türkçe dosyada yalnızca bağlantılardaki dört &amp;. Başka varlık ya da çıplak '&' yok.
  const ENTITIES = { [FILE]: { "&amp;": 5, "&gt;": 1, "&nbsp;": 2 }, [FILE_TR]: { "&amp;": 4 } };
  for (const [label, d] of [[FILE, data], [FILE_TR, dataTr]]) {
    const unknown = new Set();
    const inventory = {};
    const entities = {};
    for (const k of NUMS) {
      for (const m of d[k].text.matchAll(/<\/?([A-Za-z][A-Za-z0-9]*)/g)) if (!TAGS.includes(m[1])) unknown.add(m[1]);
      for (const m of d[k].text.matchAll(/<([a-z0-9]+)((?:\s+[^>]*)?)>/g)) {
        for (const a of (m[2] || "").matchAll(/\s([a-z-]+)(?:=("[^"]*"|'[^']*'|[^\s>]+))?/g)) {
          const key = `${m[1]} ${a[1]}${a[1] === "href" ? "" : `=${a[2]}`}`;
          inventory[key] = (inventory[key] || 0) + 1;
        }
      }
      for (const m of d[k].text.matchAll(/&(#?[A-Za-z0-9]+;)?/g)) entities[m[1] ? m[0] : "&"] = (entities[m[1] ? m[0] : "&"] || 0) + 1;
    }
    check(`${label}: yalnızca bilinen etiketler (${TAGS.join(", ")}) ve öznitelikler (${Object.keys(ATTRS).join("; ")}), sayıları da bu: bilinmeyen etiket ${unknown.size}`, unknown.size === 0 && same(Object.entries(inventory).sort(), Object.entries(ATTRS).sort()), `${[...unknown].join(",")} ${JSON.stringify(inventory)}`);
    check(`${label}: yalnızca bilinen varlıklar, sayıları da bu: ${JSON.stringify(ENTITIES[label])} (başka varlık ve çıplak '&' yok)`, same(Object.entries(entities).sort(), Object.entries(ENTITIES[label]).sort()), JSON.stringify(entities));
  }
  {
    // Üretim betiğinin izin listeleri bu testinkilerle aynı kümeler: biri değişir de öteki unutulursa, ya da betiğe yeni bir etiket sızarsa kırılır.
    const script = read("tools", "build_surah_info_en.py");
    const blockOf = (name) => {
      const a = script.indexOf(`\n${name} = {\n`);
      const b = script.indexOf("\n}\n", a);
      return a >= 0 && b > a ? script.slice(a, b) : "";
    };
    const parents = [...blockOf("PARENTS").matchAll(/^    "([a-z0-9]+)": \{/gm)].map((m) => m[1]).sort();
    const attrs = [...blockOf("ATTRIBUTES").matchAll(/^    "([a-z0-9]+)": \{([^}]*)\}/gm)].flatMap((m) => [...m[2].matchAll(/"([a-z-]+)":/g)].map((x) => `${m[1]} ${x[1]}`)).sort();
    check(
      "tools/build_surah_info_en.py: izinli etiketler (PARENTS), öznitelikler (ATTRIBUTES) ve varlıklar (ENTITY) bu testinkilerle aynı",
      same(parents, [...TAGS].sort()) && same(attrs, Object.keys(ATTRS).map((key) => key.split("=")[0]).sort()) && script.includes('ENTITY = re.compile(r"&(?:amp|nbsp|gt);")'),
      `${parents} | ${attrs}`
    );
  }
}
const hCount = {};
for (const k of NUMS) for (const h of headingsOf(data[k].text)) hCount[h] = (hCount[h] || 0) + 1;
{
  const total = Object.values(hCount).reduce((a, b) => a + b, 0);
  check('başlık dağılımı: "Name" 112 surede, "Period of Revelation" 108, "Theme and Subject Matter" 52, "Historical Background" 18, "Subject Matter and Topics" 12, "Theme and Topics" 11; toplam 396 başlık, 63 ayrı ad',
    hCount.Name === 112 && hCount["Period of Revelation"] === 108 && hCount["Theme and Subject Matter"] === 52 && hCount["Historical Background"] === 18 && hCount["Subject Matter and Topics"] === 12 && hCount["Theme and Topics"] === 11 && total === 396 && Object.keys(hCount).length === 63,
    JSON.stringify(hCount).slice(0, 400));
  const notFirst = NUMS.filter((k) => headingsOf(data[k].text)[0] !== "Name");
  check('ilk başlık her surede "Name", yalnızca 4. ve 12. sure hariç (ikisinde "Name" hiç yok; Türkçe dosyada da "İsim" yok)', same(notFirst, ["4", "12"]) && NUMS.filter((k) => !headingsOf(dataTr[k].text).includes("İsim")).join() === "4,12", notFirst.join());
  const sections = (k) => headingsOf(data[k].text).length;
  const dist = {};
  for (const k of NUMS) dist[sections(k)] = (dist[sections(k)] || 0) + 1;
  check("surelerin bölüm sayıları: 3 bölümlü 83 sure, 4 bölümlü 22, 5 bölümlü 4, 6: 1, 7: 2, 8: 1, 11: 1 (33. sure; Türkçe dosyada da aynı)", same(dist, { 3: 83, 4: 22, 5: 4, 6: 1, 7: 2, 8: 1, 11: 1 }) && NUMS.every((k) => headingsOf(dataTr[k].text).length === sections(k)), JSON.stringify(dist));
}

// ---- (3) İki düzeltme ve görünmez karakterler -----------------------------------------------------------------------------------

check('22. sure: ilk başlık "Name" (kaynakta "xName" idi) ve metin "<h2>Name</h2>" ile başlıyor', headingsOf(data["22"].text)[0] === "Name" && data["22"].text.startsWith("<h2>Name</h2><p>") && !text.includes("xName"));
check('101. sure: ilk başlık "Name" (kaynakta boş bir <em> içinde U+FEFF vardı) ve metin "<h2>Name</h2>" ile başlıyor', headingsOf(data["101"].text)[0] === "Name" && data["101"].text.startsWith("<h2>Name</h2><p>"));
check("dosyanın hiçbir yerinde sıfır genişlikli karakter (U+200B, U+200C, U+200D, U+FEFF, U+2060) yok", !INVISIBLE.test(text));
{
  const bad = [];
  for (const k of NUMS) {
    for (const h of headingsOf(data[k].text)) {
      const title = plainTitle(h);
      if (!title.trim() || title !== title.trim() || /[\r\n&]/.test(title) || INVISIBLE.test(h)) bad.push(`${k}: ${JSON.stringify(h)}`);
    }
  }
  check(`başlıklar: boş değil, kenar boşluksuz, satır sonsuz, varlıksız, görünmez karaktersiz: bozuk ${bad.length}`, bad.length === 0, list(bad, 5));
  const tagged = NUMS.flatMap((k) => headingsOf(data[k].text).filter((h) => /</.test(h)).map((h) => `${k}:${h}`));
  check("etiket taşıyan başlıklar yalnızca iki tane (8. sure: Jihad, 9. sure: Bismillah, birer <em>)", same(tagged, ["8:Subject: Problems of <em>Jihad</em>", "9:Omission of <em>Bismillah</em>"]), tagged.join(" | "));
  check("splitInfoSections o iki başlığı etiketsiz veriyor (pencerede '<em>' yazısı görünmez)", same(splitInfoSections(data["8"].text).sections.map((s) => s.title).filter((x) => /Jihad/.test(x)), ["Subject: Problems of Jihad"]) && same(splitInfoSections(data["9"].text).sections.map((s) => s.title).filter((x) => /Bismillah/.test(x)), ["Omission of Bismillah"]));
}

// ---- (4) Bağlantı bütünlüğü (GERÇEK parseInfoLink ve splitInfoSections) ---------------------------------------------------------

{
  const kinds = { bare: 0, range: 0, single: 0, footnote: 0 };
  const bad = [];
  const beyond = [];
  let total = 0;
  for (const k of NUMS) {
    for (const href of hrefsOf(data[k].text)) {
      total++;
      const shape = /^\/?\d+(?:[/:](\d+)(?:-(\d+))?)?/.exec(href);
      const target = parseInfoLink(href);
      const meta = target && surahs[String(target.surah)];
      if (!shape || !target || !meta) {
        bad.push(`${k}: ${href}`);
        continue;
      }
      if (/^\/\d+:/.test(href)) kinds.footnote++;
      if (!shape[1]) kinds.bare++;
      else if (shape[2]) kinds.range++;
      else kinds.single++;
      if (target.type === "ayah") {
        if (target.ayahStart < 1 || target.ayahStart > meta.versesCount) bad.push(`${k}: ${href} (başlangıç ayeti yok)`);
        else if (target.ayahEnd > meta.versesCount) beyond.push(`${k}: ${href}`);
      }
    }
  }
  check(`bağlantılar: ${total} tane, hepsi parseInfoLink ile çözülüyor ve var olan bir sureyi gösteriyor, ayet bağlantılarının başlangıcı o surede var: bozuk ${bad.length}`, total === 446 && bad.length === 0, list(bad, 5));
  check("bağlantı türleri: 5 çıplak sure, 176 tek ayet, 265 aralık; dipnot biçimli 4 (iki dosyada aynı)", same(kinds, { bare: 5, range: 265, single: 176, footnote: 4 }), JSON.stringify(kinds));
  check("sure sonunu aşan bağlantı yalnızca 13. surenin /13/34-48'i (13. sure 43 ayet; Türkçe dosyada da var)", same(beyond, ["13: /13/34-48"]) && surahs["13"].versesCount === 43, beyond.join(", "));
}
{
  let sections = 0;
  const intros = [];
  const bad = [];
  for (const k of NUMS) {
    const { intro, sections: s } = splitInfoSections(data[k].text);
    sections += s.length;
    if (intro.trim()) intros.push(k);
    if (s.length !== splitInfoSections(dataTr[k].text).sections.length) bad.push(`${k}: bölüm sayısı`);
    for (const x of s) if (!x.title || x.title !== x.title.trim() || /[<>]/.test(x.title) || INVISIBLE.test(x.title)) bad.push(`${k}: ${JSON.stringify(x.title)}`);
  }
  check(`splitInfoSections: 396 bölüm, başlıklar düz metin, her surenin bölüm sayısı Türkçe dosyayla aynı: bozuk ${bad.length}`, sections === 396 && bad.length === 0, list(bad, 5));
  check('başlıktan önce giriş metni yalnızca 113 ve 114. surede ("Please note that the following introduction is for both ..."), Türkçe dosyada da aynı iki surede', same(intros, ["113", "114"]) && intros.every((k) => /the following introduction is for both/.test(splitInfoSections(data[k].text).intro)) && NUMS.filter((k) => splitInfoSections(dataTr[k].text).intro.trim()).join() === "113,114", intros.join());
  check("getSurahInfoEntry: sure numarası sayı ya da metin olabilir, olmayan sure ve boş veri null", getSurahInfoEntry(data, 2) === data["2"] && getSurahInfoEntry(data, "2") === data["2"] && getSurahInfoEntry(data, 115) === null && getSurahInfoEntry(data, 0) === null && getSurahInfoEntry(null, 2) === null);
}

// ---- (5) Dile göre yükleme (sahte fetch) ----------------------------------------------------------------------------------------

const realFetch = globalThis.fetch;
try {
  const fetched = [];
  globalThis.fetch = async (url) => {
    fetched.push(String(url));
    return { ok: true, json: async () => JSON.parse(read(...String(url).split("/"))) };
  };
  const m = await import("../js/surahinfo.js?yukleme-bir");
  const isTr = (d) => !!d && d["1"].text.startsWith("<h2>İsim</h2>");
  const isEn = (d) => !!d && d["1"].text.startsWith("<h2>Name</h2>");

  // Önce AÇIK dil argümanı, arayüz dilinden FARKLI bir dille: arayüz İngilizceyken Türkçe istenince Türkçe dosya inmeli (arayüz dilinin dosyası değil).
  // Argümanı yutan bir loadSurahInfoData / isSurahInfoDataReady / getCachedSurahInfoData ancak böyle yakalanır.
  useLang("en");
  check("başlangıç: hiçbir dosya yüklü değil (modül yüklenirken fetch yok)", !m.isSurahInfoDataReady("tr") && !m.isSurahInfoDataReady("en") && m.getCachedSurahInfoData() === null && fetched.length === 0);
  const first = await m.loadSurahInfoData("tr");
  check("İngilizce arayüzde açık dil: loadSurahInfoData('tr') Türkçe dosyayı indiriyor, arayüz dilinin dosyasını değil (1. surenin metni Türkçe)", same(fetched, [FILE_TR]) && isTr(first) && Object.keys(first).length === 114, fetched.join(", "));
  check("açık dille sorgular: 'tr' yüklü, 'en' yüklü değil; argümansız çağrılar arayüz dilini (İngilizce) sorduğundan hazır değil", m.isSurahInfoDataReady("tr") && m.getCachedSurahInfoData("tr") === first && !m.isSurahInfoDataReady("en") && m.getCachedSurahInfoData("en") === null && !m.isSurahInfoDataReady() && m.getCachedSurahInfoData() === null);

  useLang("tr");
  check("Türkçe arayüz: argümansız çağrılar Türkçe önbelleği veriyor, indirme yok; İngilizcesi hâlâ yüklü değil", m.isSurahInfoDataReady() && m.getCachedSurahInfoData() === first && (await m.loadSurahInfoData()) === first && fetched.length === 1 && !m.isSurahInfoDataReady("en"), fetched.join(", "));

  useLang("en");
  const second = await m.loadSurahInfoData();
  check("İngilizce arayüz: argümansız loadSurahInfoData İngilizce dosyayı indiriyor (1. surenin metni İngilizce), Türkçe önbellek bozulmuyor", same(fetched, [FILE_TR, FILE]) && isEn(second) && isTr(m.getCachedSurahInfoData("tr")) && m.getCachedSurahInfoData() === second && Object.keys(second).length === 114, fetched.join(", "));
  await Promise.all([m.loadSurahInfoData(), m.loadSurahInfoData("en"), m.loadSurahInfoData("tr")]);
  check("her dosya bir kez iniyor: yinelenen çağrılar (aynı anda ve sonra) yeniden indirmiyor", same(fetched, [FILE_TR, FILE]), fetched.join(", "));
  useLang("tr");
  check("dil Türkçeye dönünce argümansız çağrılar Türkçe önbelleği veriyor (indirme yok)", m.getCachedSurahInfoData() === first && m.isSurahInfoDataReady() && fetched.length === 2);

  // Aynı anda ilk yüklemeler (taze örnek): iki dil, üç çağrı, dosya başına tek indirme.
  const m2 = await import("../js/surahinfo.js?yukleme-iki");
  const mark = fetched.length;
  const [a, b, c] = await Promise.all([m2.loadSurahInfoData("en"), m2.loadSurahInfoData("en"), m2.loadSurahInfoData("tr")]);
  check("aynı anda ilk yüklemeler: üç çağrı (İngilizce, İngilizce, Türkçe) iki indirme yapıyor, aynı dil aynı nesneyi veriyor, diller karışmıyor", fetched.length - mark === 2 && a === b && isEn(a) && isTr(c) && a !== c, fetched.slice(mark).join(", "));

  // Türkçe arayüzün varsayılan yolu: argümansız yükleme Türkçe dosyayı indirir (taze örnek: önceki örnek Türkçeyi açık dille yükledi).
  const m3 = await import("../js/surahinfo.js?yukleme-uc");
  const mark3 = fetched.length;
  const viaDefault = await m3.loadSurahInfoData();
  check("Türkçe arayüz: argümansız loadSurahInfoData Türkçe dosyayı indiriyor, İngilizceyi değil", same(fetched.slice(mark3), [FILE_TR]) && isTr(viaDefault) && !m3.isSurahInfoDataReady("en"), fetched.slice(mark3).join(", "));

  // Başarısız indirme hatırlanmıyor: sonraki çağrı yeniden dener ve bu kez gelirse dosya yüklenir.
  let attempts = 0;
  let healthy = false;
  globalThis.fetch = async (url) => {
    attempts++;
    return healthy ? { ok: true, json: async () => JSON.parse(read(...String(url).split("/"))) } : { ok: false, status: 503, json: async () => ({}) };
  };
  const m4 = await import("../js/surahinfo.js?yukleme-dort");
  const failed1 = await m4.loadSurahInfoData("en").then(() => false, (err) => /503/.test(String(err.message)));
  const failed2 = await m4.loadSurahInfoData("en").then(() => false, () => true);
  check("başarısız indirme: söz reddediliyor (hata iletisinde durum kodu), hatırlanmıyor (iki çağrı iki deneme), dosya hazır görünmüyor", failed1 && failed2 && attempts === 2 && !m4.isSurahInfoDataReady("en") && m4.getCachedSurahInfoData("en") === null, `${failed1} ${failed2} ${attempts}`);
  healthy = true;
  const later = await m4.loadSurahInfoData("en");
  check("sunucu düzelince aynı örnek dosyayı yüklüyor", attempts === 3 && isEn(later) && m4.isSurahInfoDataReady("en"));
} finally {
  globalThis.fetch = realFetch;
  useLang("tr");
}

// ---- (6) surahName ve metin tabloları ---------------------------------------------------------------------------------------------

{
  const fatiha = surahs["1"];
  check('surahName (açık dil): Türkçe nameTurkish "Fâtiha", İngilizce nameSimple "Al-Fatihah"', surahName(fatiha, "tr") === "Fâtiha" && surahName(fatiha, "en") === "Al-Fatihah");
  useLang("en");
  check("surahName: dil verilmezse arayüz dilinin adı (İngilizce)", surahName(fatiha) === "Al-Fatihah");
  useLang("tr");
  check("surahName: dil verilmezse arayüz dilinin adı (Türkçe)", surahName(fatiha) === "Fâtiha");
  check("surahName: bilinmeyen sure (kayıt yok) boş metin verir", surahName(undefined) === "" && surahName(null, "en") === "" && surahName(undefined, "tr") === "");
  check("surahName: kendi adı olmayan dil Türkçe adı alır (t()'nin eksik metin yedeği gibi)", surahName(fatiha, "de") === "Fâtiha");
  check("surahName: istenen ad kayıtta yoksa öteki ad, ikisi de yoksa boş metin", surahName({ nameTurkish: "X" }, "en") === "X" && surahName({ nameSimple: "Y" }, "tr") === "Y" && surahName({}, "en") === "" && surahName({}, "tr") === "");
  const badEn = NUMS.filter((k) => !surahName(surahs[k], "en") || surahName(surahs[k], "en") !== data[k].surah_name);
  check(`114 sure: İngilizce ad İngilizce dosyadaki surah_name alanıyla aynı (metnin gövdesi bazı adları kendi yazımıyla anıyor ve olduğu gibi bırakıldı): ayrı ${badEn.length}`, badEn.length === 0, list(badEn));
  const badTr = NUMS.filter((k) => !surahName(surahs[k], "tr") || surahName(surahs[k], "tr") !== surahs[k].nameTurkish);
  check(`114 sure: Türkçe ad nameTurkish, hiçbiri boş değil: bozuk ${badTr.length}`, badTr.length === 0, list(badTr));
}
const NEW_STRINGS = {
  "common.gotosurah": ["Mushaf'a Sureye Git", "Go to Surah in the Mushaf"],
  "common.loading": ["Yükleniyor…", "Loading…"],
  "common.loadfailed": ["Yüklenemedi, lütfen tekrar deneyin.", "Could not load. Please try again."],
  "info.title": ["Sure Bilgisi", "Surah Information"],
  "info.verses": ["Ayet", "Verses"],
  "info.place": ["Nüzul Yeri", "Place of Revelation"],
  "info.place.makkah": ["Mekkî", "Makki"],
  "info.place.madinah": ["Medenî", "Madani"],
  "info.notfound": ["Bu sure için bilgi bulunamadı.", "No information was found for this surah."],
  "info.surahlabel": ["{n}. {name} Sûresi", "Surah {n}: {name}"],
  "info.surahlabel.unknown": ["{n}. Sûre", "Surah {n}"],
};
{
  // Türkçe metinler Yama 36'ya kadar modülün içine yazılı sabitlerdi; aynı kaldılar (bkz. Türkçe pencere denetimleri, (7)).
  const bad = Object.entries(NEW_STRINGS).filter(([key, [tr, en]]) => STRINGS_TR[key] !== tr || STRINGS_EN[key] !== en).map(([key]) => key);
  check(`11 yeni metin anahtarı iki tabloda doğru metinle var (Türkçeleri eski sabit metinlerle aynı): bozuk ${bad.length}`, bad.length === 0, list(bad));
  check("unit.juz iki dilde: Cüz / Juz (istatistik şeridi bunu kullanıyor)", STRINGS_TR["unit.juz"] === "Cüz" && STRINGS_EN["unit.juz"] === "Juz");
  check("common.gotoverse iki dilde: Mushaf'ta Ayete Git / Go to Verse in the Mushaf", STRINGS_TR["common.gotoverse"] === "Mushaf'ta Ayete Git" && STRINGS_EN["common.gotoverse"] === "Go to Verse in the Mushaf");
}

// ---- (7) Sure Bilgisi penceresi iki dilde (GERÇEK modül kaynağı, gerçek index.html, jsdom) ---------------------------------------

const MODAL_SOURCE = stripModuleSyntax(moduleSource("surahinfo-modal.js"));
const MODAL_IMPORTS = [...moduleSource("surahinfo-modal.js").matchAll(/^import\s*\{([^}]*)\}\s*from\s*"[^"]+";/gm)].flatMap((m) =>
  m[1].split(",").map((s) => s.trim().split(/\s+as\s+/).pop()).filter(Boolean)
);
const INDEX_HTML = read("index.html");
const SURAH_PAGES = JSON.parse(read("data", "surah-pages.json"));
const JUZ_START = JSON.parse(read("data", "juz.json"));
// js/data-load.js buildPageToUnitArray ile aynı: sayfa -> cüz.
const PAGE_TO_JUZ = (() => {
  const arr = new Array(605).fill(1);
  for (let n = 1; n <= 30; n++) for (let p = JUZ_START[String(n)].page; p <= 604; p++) arr[p] = n;
  return arr;
})();
const MEAL_FILES = { tr: "data/meal.json", en: "data/meal-en.json" };
const mealCache = {};
const mealOf = (lang) => (mealCache[lang] ||= JSON.parse(read(...MEAL_FILES[lang].split("/"))));

// Her dilin beklenen metinleri BAĞIMSIZ yazılı (t() ya da surahName çağrılmıyor): pencerenin bunlarla aynı çıktıyı vermesi gerekiyor.
const L = {
  en: {
    info: data, name: (m) => m.nameSimple, title: "Surah Information", verses: "Verses", place: "Place of Revelation", juz: "Juz", makkah: "Makki", madinah: "Madani",
    loading: "Loading…", failed: "Could not load. Please try again.", notfound: "No information was found for this surah.",
    goVerse: "Go to Verse in the Mushaf", goSurah: "Go to Surah in the Mushaf", surahLabel: (n, m) => `Surah ${n}: ${m.nameSimple}`, unknownLabel: (n) => `Surah ${n}`,
  },
  tr: {
    info: dataTr, name: (m) => m.nameTurkish, title: "Sure Bilgisi", verses: "Ayet", place: "Nüzul Yeri", juz: "Cüz", makkah: "Mekkî", madinah: "Medenî",
    loading: "Yükleniyor…", failed: "Yüklenemedi, lütfen tekrar deneyin.", notfound: "Bu sure için bilgi bulunamadı.",
    goVerse: "Mushaf'ta Ayete Git", goSurah: "Mushaf'a Sureye Git", surahLabel: (n, m) => `${n}. ${m.nameTurkish} Sûresi`, unknownLabel: (n) => `${n}. Sûre`,
  },
};

let instances = 0;
// Bir pencere ortamı: taze surahinfo.js ve meal.js örnekleri (boş önbellek), sahte fetch (gerçek dosyaları diskten verir; `modes` ile bozulabilir),
// modülün GERÇEK kaynağı (import / export satırları atılmış) kendi bağımlılıklarıyla `new Function` içinde çalışıyor. Bağımlılıklardan t, surahName, yükleyici, meal
// işlevleri, loadingHTML, escapeHtml, parseInfoLink ve splitInfoSections GERÇEK; Arapça metin, modal açma/kapama ve "git" işlevleri sahte (çağrıları kaydediliyor).
async function makeEnv(lang, { info = "real", meal = "real" } = {}) {
  const n = ++instances;
  const infoMod = await import(`../js/surahinfo.js?pencere-${n}`);
  const mealMod = await import(`../js/meal.js?pencere-${n}`);
  const modes = { info, meal };
  const fetched = [];
  globalThis.fetch = async (url) => {
    fetched.push(String(url));
    const mode = /surah-info/.test(url) ? modes.info : modes.meal;
    if (mode === "real") return { ok: true, json: async () => JSON.parse(read(...String(url).split("/"))) };
    if (mode === "empty") return { ok: true, json: async () => ({}) };
    return { ok: false, status: 500, json: async () => ({}) };
  };
  useLang(lang);
  const D = new JSDOM(INDEX_HTML).window.document;
  const els = {
    surahInfoModal: D.getElementById("surah-info-modal"),
    surahInfoTitle: D.getElementById("surah-info-modal-title"),
    surahInfoBody: D.getElementById("surah-info-body"),
    surahInfoDetail: D.getElementById("surah-info-detail"),
    surahInfoDetailBack: D.getElementById("surah-info-detail-back"),
    surahInfoDetailBody: D.getElementById("surah-info-detail-body"),
  };
  const state = { surahs, surahPages: SURAH_PAGES, pageToJuz: PAGE_TO_JUZ };
  const opened = [];
  const closed = [];
  const calls = [];
  const deps = {
    ayahArabicText: (s, a) => `AR ${s}:${a}`,
    loadingHTML: realLoadingHTML(t, escapeHtml),
    escapeHtml, t, surahName, parseInfoLink, splitInfoSections,
    getCachedMealData: mealMod.getCachedMealData, getMealNotes: mealMod.getMealNotes, getMealText: mealMod.getMealText,
    isMealDataReady: mealMod.isMealDataReady, loadMealData: mealMod.loadMealData, renderMealHTML: mealMod.renderMealHTML,
    closeModal: (el) => closed.push(el), modalFocus: { enter() {} }, openModal: (el) => opened.push(el),
    goToAyah: (s, a) => calls.push(`goToAyah:${s}:${a}`), goToSurah: (s) => calls.push(`goToSurah:${s}`),
    els, state,
    getCachedSurahInfoData: infoMod.getCachedSurahInfoData, getSurahInfoEntry: infoMod.getSurahInfoEntry,
    isSurahInfoDataReady: infoMod.isSurahInfoDataReady, loadSurahInfoData: infoMod.loadSurahInfoData,
  };
  const missing = MODAL_IMPORTS.filter((name) => !(name in deps));
  check("pencere düzeneği: modülün içe aktardığı her ad için bir bağımlılık var (yeni bir içe aktarma eklendiyse düzenek de güncellenmeli)", missing.length === 0, missing.join(", "));
  const api = new Function(...MODAL_IMPORTS, "document", `${MODAL_SOURCE}\nreturn { openSurahInfo, closeSurahInfoDetail, setupSurahInfoModal };`)(...MODAL_IMPORTS.map((name) => deps[name]), D);
  api.setupSurahInfoModal();
  const scratch = D.createElement("div");
  return {
    api, els, D, modes, fetched, opened, closed, calls,
    settle: () => new Promise((resolve) => setTimeout(resolve, 0)),
    loadMeal: () => mealMod.loadMealData(lang),
    parse(html) {
      scratch.innerHTML = html;
      return scratch;
    },
    stats: () => [...els.surahInfoBody.querySelectorAll(".info-stat")].map((s) => [s.querySelector(".info-stat-value").textContent, s.querySelector(".info-stat-label").textContent]),
    titles: () => [...els.surahInfoBody.querySelectorAll(".info-section-toggle span")].map((s) => s.textContent),
    ayahLinks: () => [...els.surahInfoBody.querySelectorAll("a[href]")].filter((a) => parseInfoLink(a.getAttribute("href"))?.type === "ayah"),
  };
}

// Bir ayet kartının (ya da renderMealHTML çıktısının) meal parçaları: metin, dipnotlar, kaynak satırı, "meal yok" iletisi.
const mealParts = (node) => ({
  text: node.querySelector(".wm-meal-text")?.textContent ?? null,
  notes: [...node.querySelectorAll(".wm-meal-notes li")].map((li) => li.textContent),
  source: node.querySelector(".wm-meal-source")?.textContent ?? null,
  empty: !!node.querySelector(".wm-meal-empty"),
});

try {
  const place = (X, meta) => (meta.revelationPlace === "makkah" ? X.makkah : X.madinah);
  const wantStats = (X, k) => [[String(surahs[k].versesCount), X.verses], [place(X, surahs[k]), X.place], [String(PAGE_TO_JUZ[SURAH_PAGES[k]]), X.juz]];

  // 7a) İngilizce, 1. sure: önce veri gelmeden, sonra veriyle.
  {
    const env = await makeEnv("en");
    env.api.openSurahInfo(1);
    const { els } = env;
    check("İngilizce, 1. sure, veri gelmeden: başlık '1. Al-Fatihah' (Fâtiha değil), pencere açıldı", els.surahInfoTitle.textContent === "1. Al-Fatihah" && env.opened.length === 1 && env.opened[0] === els.surahInfoModal);
    check("İngilizce, veri gelmeden: istatistik şeridi hazır (7 Verses, Makki Place of Revelation, 1 Juz), altında 'Loading…', yalnızca İngilizce dosya isteniyor", same(env.stats(), [["7", "Verses"], ["Makki", "Place of Revelation"], ["1", "Juz"]]) && els.surahInfoBody.querySelector(".word-meal-loading")?.textContent === "Loading…" && same(env.fetched, [FILE]), `${JSON.stringify(env.stats())} ${env.fetched.join()}`);
    await env.settle();
    const body = els.surahInfoBody;
    check("İngilizce, veri gelince: Arapça ad (lang=ar), istatistik şeridi aynı, 'Loading…' gitti", body.querySelector(".info-name-arabic")?.textContent === "الفاتحة" && body.querySelector(".info-name-arabic").getAttribute("lang") === "ar" && same(env.stats(), [["7", "Verses"], ["Makki", "Place of Revelation"], ["1", "Juz"]]) && !body.querySelector(".word-meal-loading"));
    check("İngilizce, 1. sure: bölüm başlıkları İngilizce dosyadaki başlıklar ('Name' ilk), ilk bölüm açık (aria-expanded=true, panel .open), ötekiler kapalı", same(env.titles(), headingsOf(data["1"].text).map(plainTitle)) && env.titles()[0] === "Name" && same([...body.querySelectorAll(".info-section-toggle")].map((b) => b.getAttribute("aria-expanded")), env.titles().map((_, i) => (i === 0 ? "true" : "false"))) && same([...body.querySelectorAll(".info-section-panel")].map((p) => p.classList.contains("open")), env.titles().map((_, i) => i === 0)), env.titles().join(" | "));
    const firstSection = splitInfoSections(data["1"].text).sections[0];
    check("İngilizce, 1. sure: ilk bölümün içeriği İngilizce dosyadaki metin (düz metin aynı)", body.querySelector(".info-section-content").textContent === env.parse(firstSection.bodyHTML).textContent && /^This Surah/.test(body.querySelector(".info-section-content").textContent), body.querySelector(".info-section-content").textContent.slice(0, 80));
    check("İngilizce: Türkçe dosya hiç istenmedi, meal de istenmedi (yalnızca bir ayet bağlantısı açılınca iner)", same(env.fetched, [FILE]), env.fetched.join());
    env.api.openSurahInfo(2);
    check("İngilizce, 2. sure (önbellekten, anında): '2. Al-Baqarah', 286 ayet, Madani, bekleme satırı yok, indirme yok", els.surahInfoTitle.textContent === "2. Al-Baqarah" && same(env.stats(), [["286", "Verses"], ["Madani", "Place of Revelation"], ["1", "Juz"]]) && !els.surahInfoBody.querySelector(".word-meal-loading") && env.titles().length > 0 && same(env.fetched, [FILE]));
    check("İngilizce, 13. sure: başlık '13. Ar-Ra'd' (kesme işaretli ad kaçışlanıyor)", (env.api.openSurahInfo(13), els.surahInfoTitle.textContent === "13. Ar-Ra'd"));
  }

  // 7b) Türkçe, 1. sure (eski çıktıyla aynı metinler).
  {
    const env = await makeEnv("tr");
    env.api.openSurahInfo(1);
    const { els } = env;
    check("Türkçe, 1. sure, veri gelmeden: başlık '1. Fâtiha', şerit '7 Ayet, Mekkî Nüzul Yeri, 1 Cüz', altında 'Yükleniyor…', yalnızca Türkçe dosya isteniyor", els.surahInfoTitle.textContent === "1. Fâtiha" && same(env.stats(), [["7", "Ayet"], ["Mekkî", "Nüzul Yeri"], ["1", "Cüz"]]) && els.surahInfoBody.querySelector(".word-meal-loading")?.textContent === "Yükleniyor…" && same(env.fetched, [FILE_TR]), `${els.surahInfoTitle.textContent} ${JSON.stringify(env.stats())} ${env.fetched.join()}`);
    await env.settle();
    check("Türkçe, 1. sure: bölüm başlıkları Türkçe dosyadaki başlıklar ('İsim' ilk), Arapça ad, bekleme satırı gitti", same(env.titles(), headingsOf(dataTr["1"].text).map(plainTitle)) && env.titles()[0] === "İsim" && els.surahInfoBody.querySelector(".info-name-arabic")?.textContent === "الفاتحة" && !els.surahInfoBody.querySelector(".word-meal-loading"), env.titles().join(" | "));
    env.api.openSurahInfo(2);
    check("Türkçe, 2. sure: '2. Bakara', 286 Ayet, Medenî", els.surahInfoTitle.textContent === "2. Bakara" && same(env.stats(), [["286", "Ayet"], ["Medenî", "Nüzul Yeri"], ["1", "Cüz"]]));
    env.api.openSurahInfo(113);
    check("Türkçe, 113. sure: başlıktan önceki giriş metni (.info-intro) Türkçe dosyadan", /Lütfen dikkat ediniz/.test(els.surahInfoBody.querySelector(".info-intro")?.textContent ?? ""));
  }
  {
    const env = await makeEnv("en");
    env.api.openSurahInfo(113);
    await env.settle();
    check("İngilizce, 113. sure: başlıktan önceki giriş metni (.info-intro) İngilizce dosyadan; 1. sure başlıktan önce giriş yazmıyor", /Please note that the following introduction is for both/.test(env.els.surahInfoBody.querySelector(".info-intro")?.textContent ?? "") && (env.api.openSurahInfo(1), !env.els.surahInfoBody.querySelector(".info-intro")));
  }

  // 7c) Dil pencere açıkken değişirse: önbellek karışmıyor, bekleme satırı yeni dilde.
  {
    const env = await makeEnv("en");
    env.api.openSurahInfo(2);
    await env.settle();
    useLang("tr");
    env.api.openSurahInfo(2);
    check("dil Türkçeye geçti: başlık '2. Bakara', Türkçe dosya inene kadar 'Yükleniyor…' (İngilizce önbellek Türkçe pencereye sızmıyor)", env.els.surahInfoTitle.textContent === "2. Bakara" && env.els.surahInfoBody.querySelector(".word-meal-loading")?.textContent === "Yükleniyor…" && env.titles().length === 0 && same(env.stats(), [["286", "Ayet"], ["Medenî", "Nüzul Yeri"], ["1", "Cüz"]]), env.els.surahInfoBody.textContent.slice(0, 80));
    await env.settle();
    check("Türkçe dosya gelince Türkçe bölümler ('İsim'), iki dosya birer kez indi", env.titles()[0] === "İsim" && same(env.fetched, [FILE, FILE_TR]), env.fetched.join());
    useLang("en");
    env.api.openSurahInfo(2);
    check("İngilizceye dönünce önbellekten anında: İngilizce başlık ve bölümler, bekleme satırı yok, yeni indirme yok", env.els.surahInfoTitle.textContent === "2. Al-Baqarah" && env.titles()[0] === "Name" && !env.els.surahInfoBody.querySelector(".word-meal-loading") && env.fetched.length === 2);
  }

  // 7d) Bulunamadı, yüklenemedi, bilinmeyen sure, yeniden deneme.
  for (const lang of ["en", "tr"]) {
    const X = L[lang];
    {
      const env = await makeEnv(lang, { info: "empty" });
      env.api.openSurahInfo(5);
      await env.settle();
      check(`${lang}: dosyada bu sure yoksa '${X.notfound}' (istatistik şeridi yerinde)`, env.els.surahInfoBody.querySelector(".word-meal-loading")?.textContent === X.notfound && same(env.stats(), wantStats(X, "5")), env.els.surahInfoBody.textContent.slice(0, 120));
    }
    {
      const env = await makeEnv(lang, { info: "fail" });
      env.api.openSurahInfo(5);
      await env.settle();
      check(`${lang}: dosya inemezse '${X.failed}' (istatistik şeridi yerinde)`, env.els.surahInfoBody.querySelector(".word-meal-loading")?.textContent === X.failed && same(env.stats(), wantStats(X, "5")), env.els.surahInfoBody.textContent.slice(0, 120));
      env.modes.info = "real";
      env.api.openSurahInfo(5);
      await env.settle();
      check(`${lang}: sunucu düzelince aynı pencere yeniden denemede içeriği gösteriyor`, env.titles().length > 0 && !env.els.surahInfoBody.querySelector(".word-meal-loading") && env.fetched.length === 2);
    }
    {
      const env = await makeEnv(lang);
      env.api.openSurahInfo(999);
      await env.settle();
      check(`${lang}: bilinmeyen sure (999): başlık '${X.title}', şerit "—" değerleriyle, '${X.notfound}'`, env.els.surahInfoTitle.textContent === X.title && same(env.stats(), [["—", X.verses], ["—", X.place], ["—", X.juz]]) && env.els.surahInfoBody.querySelector(".word-meal-loading")?.textContent === X.notfound, `${env.els.surahInfoTitle.textContent} ${JSON.stringify(env.stats())}`);
    }
  }

  // 7e) Ayet bağlantısı: meal henüz inmemişken 'yükleniyor', sonra kartlar; meal inemezse 'yüklenemedi'.
  for (const lang of ["en", "tr"]) {
    const X = L[lang];
    {
      const env = await makeEnv(lang);
      env.api.openSurahInfo(2);
      await env.settle();
      const link = env.ayahLinks()[0];
      const before = env.fetched.length;
      link.click();
      check(`${lang}: ayet bağlantısına tıklanınca meal henüz inmemişken ayrıntı açık ve '${X.loading}' yazıyor; yalnızca o dilin meal dosyası isteniyor`, !env.els.surahInfoDetail.hidden && env.els.surahInfoBody.hidden && env.els.surahInfoDetailBody.textContent === X.loading && same(env.fetched.slice(before), [MEAL_FILES[lang]]), env.fetched.slice(before).join());
      await env.settle();
      const cards = env.els.surahInfoDetailBody.querySelectorAll(".info-detail-ayah");
      check(`${lang}: meal gelince ayet kartları çiziliyor, '${X.loading}' gitti`, cards.length > 0 && !env.els.surahInfoDetailBody.querySelector(".word-meal-loading") && !env.els.surahInfoDetailBody.querySelector(".wm-meal-empty"));
    }
    {
      const env = await makeEnv(lang, { meal: "fail" });
      env.api.openSurahInfo(2);
      await env.settle();
      env.ayahLinks()[0].click();
      await env.settle();
      check(`${lang}: meal inemezse ayrıntı '${X.failed}' yazıyor (geri dönülebilir: ayrıntı hâlâ açık)`, env.els.surahInfoDetailBody.textContent === X.failed && !env.els.surahInfoDetail.hidden);
    }
  }

  // 7f) Tam tarama: 114 surenin ana görünümü ve 446 bağlantının hepsi, iki dilde.
  for (const lang of ["en", "tr"]) {
    const X = L[lang];
    const env = await makeEnv(lang);
    await env.loadMeal();
    const { els } = env;
    const mealData = mealOf(lang);
    const bad = [];
    const stat = { surahs: 0, links: 0, surahLinks: 0, ayahLinks: 0, cards: 0, clamped: [], buttons: 0 };
    for (const k of NUMS) {
      const meta = surahs[k];
      env.api.openSurahInfo(Number(k));
      await env.settle();
      stat.surahs++;
      const body = els.surahInfoBody;
      const titles = [...body.querySelectorAll(".info-section-toggle span")].map((s) => s.textContent);
      const wantTitles = headingsOf(X.info[k].text).map(plainTitle);
      const arabic = body.querySelector(".info-name-arabic");
      const anchors = [...body.querySelectorAll("a[href]")];
      if (els.surahInfoTitle.textContent !== `${k}. ${X.name(meta)}`) bad.push(`${k}: başlık ${els.surahInfoTitle.textContent}`);
      if (!same(env.stats(), wantStats(X, k))) bad.push(`${k}: şerit ${JSON.stringify(env.stats())}`);
      if (!arabic || arabic.textContent !== meta.nameArabic || arabic.getAttribute("lang") !== "ar") bad.push(`${k}: Arapça ad`);
      if (!same(titles, wantTitles)) bad.push(`${k}: bölüm başlıkları ${titles.join("|")}`);
      if (!same([...body.querySelectorAll(".info-section-toggle")].map((b) => b.getAttribute("aria-expanded")), titles.map((_, i) => (i === 0 ? "true" : "false")))) bad.push(`${k}: açık/kapalı`);
      if (!!body.querySelector(".info-intro") !== (k === "113" || k === "114")) bad.push(`${k}: giriş metni`);
      if (body.querySelector(".word-meal-loading")) bad.push(`${k}: bekleme satırı kaldı`);
      // Kaynaktaki dört dipnot adresi "&amp;" taşıyor; DOM'daki öznitelik değeri "&" olarak çözülmüş.
      if (!same(anchors.map((a) => a.getAttribute("href")), hrefsOf(X.info[k].text).map((h) => h.replace(/&amp;/g, "&")))) bad.push(`${k}: bağlantı adresleri`);

      for (const a of anchors) {
        const href = a.getAttribute("href");
        const target = parseInfoLink(href);
        const where = `${k} ${href}`;
        stat.links++;
        a.click();
        const detail = els.surahInfoDetailBody;
        if (els.surahInfoDetail.hidden || !els.surahInfoBody.hidden) bad.push(`${where}: ayrıntı açılmadı`);
        const tm = surahs[String(target.surah)];
        if (target.type === "surah") {
          stat.surahLinks++;
          const label = detail.querySelector(".info-detail-surah-label");
          const btn = detail.querySelector(".info-detail-goto-btn");
          if (!label || label.textContent !== X.surahLabel(target.surah, tm)) bad.push(`${where}: sure etiketi ${label?.textContent}`);
          if (!btn || btn.textContent !== X.goSurah || btn.dataset.gotoSurah !== String(target.surah) || btn.hasAttribute("data-goto-ayah")) bad.push(`${where}: sure düğmesi`);
        } else {
          stat.ayahLinks++;
          const last = Math.min(target.ayahEnd, tm.versesCount);
          if (last < target.ayahEnd) stat.clamped.push(where);
          const cards = [...detail.querySelectorAll(".info-detail-ayah")];
          stat.cards += cards.length;
          if (cards.length !== last - target.ayahStart + 1) {
            bad.push(`${where}: ${cards.length} kart, beklenen ${last - target.ayahStart + 1}`);
          } else {
            cards.forEach((card, j) => {
              const ayah = target.ayahStart + j;
              const ar = card.querySelector(".ayah-arabic-text");
              const btn = card.querySelector(".info-detail-goto-btn");
              const want = mealParts(env.parse(renderMealHTML(getMealText(mealData, target.surah, ayah), getMealNotes(mealData, target.surah, ayah), lang)));
              const got = mealParts(card);
              if (card.querySelector(".info-detail-ayah-ref")?.textContent !== `${X.name(tm)} ${ayah}`) bad.push(`${where}: ${ayah}. ayet başlığı ${card.querySelector(".info-detail-ayah-ref")?.textContent}`);
              if (!ar || ar.textContent !== `AR ${target.surah}:${ayah}` || ar.getAttribute("lang") !== "ar") bad.push(`${where}: ${ayah}. ayet Arapça metin`);
              if (got.empty || got.text === null || !got.source || !same(got, want)) bad.push(`${where}: ${ayah}. ayet meali (${lang}) ${JSON.stringify(got).slice(0, 120)}`);
              if (!btn || btn.textContent !== X.goVerse || btn.dataset.gotoSurah !== String(target.surah) || btn.dataset.gotoAyah !== String(ayah)) bad.push(`${where}: ${ayah}. ayet düğmesi`);
              stat.buttons++;
            });
            if (last < target.ayahEnd && detail.querySelector(`[data-goto-ayah="${last + 1}"]`)) bad.push(`${where}: sure sonundan sonraki ayet için kart var`);
          }
        }
        els.surahInfoDetailBack.click();
        if (els.surahInfoDetail.hidden !== true || els.surahInfoBody.hidden) bad.push(`${where}: Geri ana görünümü getirmedi`);
      }
    }
    check(`${lang}: 114 surenin ana görünümü (başlık, şerit, Arapça ad, bölüm başlıkları, açılış durumu, giriş metni, bağlantı adresleri) ve 446 bağlantının hepsinin ayrıntı görünümü doğru: bozuk ${bad.length}`, bad.length === 0, list(bad, 6));
    check(`${lang}: tarama gerçekten çalıştı: 114 sure, 446 bağlantı (5 sure, 441 ayet), ${stat.cards} ayet kartı, tek kesme 13. surenin /13/34-48'i`, stat.surahs === 114 && stat.links === 446 && stat.surahLinks === 5 && stat.ayahLinks === 441 && stat.cards === stat.buttons && stat.clamped.join() === "13 /13/34-48", JSON.stringify(stat).slice(0, 300));
    {
      // 13. surenin /13/34-48 bağlantısı: 48. ayete kadar değil, surenin son ayetinde (43) kesiliyor.
      env.api.openSurahInfo(13);
      const link = [...els.surahInfoBody.querySelectorAll("a[href]")].find((a) => a.getAttribute("href") === "/13/34-48");
      link.click();
      const refs = [...els.surahInfoDetailBody.querySelectorAll(".info-detail-ayah-ref")].map((n) => n.textContent);
      check(`${lang}: /13/34-48 yalnızca 34-43. ayetleri listeliyor (10 kart, ilk '${X.name(surahs["13"])} 34', son '${X.name(surahs["13"])} 43'); olmayan 44-48 için kart ya da düğme yok`, refs.length === 10 && refs[0] === `${X.name(surahs["13"])} 34` && refs[9] === `${X.name(surahs["13"])} 43` && !els.surahInfoDetailBody.querySelector('[data-goto-ayah="44"]'), refs.join(" | "));
    }
    {
      // "Mushaf'a Sureye Git" ve "Mushaf'ta Ayete Git" düğmeleri: gerçek goToSurah / goToAyah çağrısı ve modalın kapanışı (odak davranışı test/sure_bilgisi_odak_test.mjs'te).
      env.calls.length = 0;
      env.closed.length = 0;
      els.surahInfoDetailBody.querySelector('[data-goto-ayah="40"]').click();
      env.api.openSurahInfo(3); // çıplak sure bağlantıları (beş tane, hepsi "/2") yalnızca 3. surede
      const sureLink = [...els.surahInfoBody.querySelectorAll("a[href]")].find((a) => parseInfoLink(a.getAttribute("href"))?.type === "surah");
      check(`${lang}: '${X.goVerse}' goToAyah(13, 40) çağırıp modalı kapatıyor`, same(env.calls, ["goToAyah:13:40"]) && env.closed.length === 1 && env.closed[0] === els.surahInfoModal, env.calls.join());
      if (sureLink) {
        const hit = parseInfoLink(sureLink.getAttribute("href"));
        sureLink.click();
        els.surahInfoDetailBody.querySelector(".info-detail-goto-btn").click();
        check(`${lang}: '${X.goSurah}' goToSurah(${hit.surah}) çağırıp modalı kapatıyor`, env.calls.at(-1) === `goToSurah:${hit.surah}` && env.closed.length === 2, env.calls.join());
      } else {
        check(`${lang}: 3. surede çıplak sure bağlantısı bulunamadı (düzenek)`, false);
      }
      // Kayıtta olmayan bir sureye bağlantı ("/999": parseInfoLink sure numarasını yalnızca sıfır ya da sayı değil diye eler): ayrıntıda ad yok, yalnızca numara.
      els.surahInfoBody.insertAdjacentHTML("beforeend", '<a href="/999" id="bilinmeyen-sure">x</a>');
      els.surahInfoBody.querySelector("#bilinmeyen-sure").click();
      const unknownLabel = els.surahInfoDetailBody.querySelector(".info-detail-surah-label")?.textContent;
      check(`${lang}: kayıtta olmayan sureye bağlantı (/999): ayrıntıda etiket '${X.unknownLabel(999)}' (ad yok), '${X.goSurah}' düğmesi var`, unknownLabel === X.unknownLabel(999) && els.surahInfoDetailBody.querySelector('[data-goto-surah="999"]')?.textContent === X.goSurah, unknownLabel);
    }
  }
} finally {
  globalThis.fetch = realFetch;
  useLang("tr");
}

// ---- (8) Kaynak bağlantıları ------------------------------------------------------------------------------------------------------

{
  const source = moduleSource("surahinfo-modal.js");
  // Kod: satır başı ve satır sonu yorumları atılmış (bu modülde dizgelerde "//" yok).
  const code = source.split("\n").map((line) => line.replace(/^\s*\/\/.*$/, "").replace(/\s\/\/\s.*$/, "")).join("\n");
  const turkish = [...new Set(code.match(/[ÇĞİÖŞÜçğıöşüÂÎÛâîû]/g) || [])];
  check("surahinfo-modal.js: kodda (yorumlar hariç) Türkçe harf yok, yani sabit Türkçe metin kalmadı (metinler js/strings-tr.js ve js/strings-en.js'te)", turkish.length === 0, turkish.join(" "));
  check("surahinfo-modal.js: sure adı doğrudan nameTurkish / nameSimple ile okunmuyor (surahName kullanılıyor)", !/nameTurkish|nameSimple/.test(code) && /surahName\(meta\)/.test(code));
  const keys = [...new Set([...code.matchAll(/\bt\("([A-Za-z0-9_.]+)"/g)].map((m) => m[1]))].sort();
  check("surahinfo-modal.js: kullandığı her t() anahtarı iki metin tablosunda da var", keys.length >= 10 && keys.every((key) => typeof STRINGS_TR[key] === "string" && typeof STRINGS_EN[key] === "string"), keys.filter((key) => !STRINGS_TR[key] || !STRINGS_EN[key]).join(", ") || keys.join(", "));
  check("surahinfo-modal.js: bekleme satırı loadingHTML() işleviyle yazılıyor (pencere ve ayet ayrıntısı); eski WORD_MEAL_LOADING_HTML sabiti hiçbir modülde yok", (code.match(/loadingHTML\(\)/g) || []).length >= 2 && !/WORD_MEAL_LOADING_HTML/.test(appSource));
}

// ---- (9) Belgeler -----------------------------------------------------------------------------------------------------------------

{
  const must = (label, doc, phrases) => {
    const missing = phrases.filter((p) => !doc.includes(p));
    check(`${label}: ${phrases.length} ifade`, missing.length === 0, list(missing.map((m) => JSON.stringify(m)), 4));
  };
  const veri = read("VERI_KAYNAKLARI.md");
  const a7 = veri.indexOf("## 7. Sure Bilgisi");
  const b7 = veri.indexOf("## 8. Ses");
  const sec7 = a7 >= 0 && b7 > a7 ? norm(veri.slice(a7, b7)) : "";
  const iEn = sec7.indexOf("**İngilizce dosya (`data/surah-info-en.json`)**");
  const en7 = iEn >= 0 ? sec7.slice(iEn) : "";
  check("VERI_KAYNAKLARI.md: bölüm 7'de Türkçe ve İngilizce dosya altbölümleri var", sec7.includes("**Türkçe dosya (`data/surah-info-tr.json`)**") && iEn > 0);
  must("VERI_KAYNAKLARI.md bölüm 7, İngilizce dosya: kaynak sayfası ve okuma tarihi", en7, [
    "https://qul.tarteel.ai/resources/surah-info/3; sayfa 2026-12-14'te okundu",
    '"Not yet confirmed."',
    "Quranic Universal Library, by Tarteel and contributors",
    "301.035 bayt, MD5 `67d6ecdecae7e09f586d96018b86a89e`",
    "950.035 bayt",
    "elimizdeki dosyanın sayfadaki güncel dosya olduğu doğrulanamadı",
  ]);
  must("VERI_KAYNAKLARI.md bölüm 7, İngilizce dosya: haklar (yazar, yayıncı ve lisans yok; Mevdûdî örtüşmesi; proje sahibinin kararı; atıf satırı yok)", en7, [
    "QUL metnin yazarını, yayıncısını ve lisansını vermiyor; hak sahibi ve izin durumu doğrulanamadı",
    `"Name" ${hCount.Name} surede, "Period of Revelation" ${hCount["Period of Revelation"]}, "Theme and Subject Matter" ${hCount["Theme and Subject Matter"]}, "Historical Background" ${hCount["Historical Background"]}`,
    "Mevdûdî'nin Tefhîmü'l-Kur'ân sure girişlerininkine benziyor",
    "İngilizce dosya Mevdûdî'nin yayımlanmış İngilizce metniyle ayrıca karşılaştırılmadı",
    'Proje sahibi, bu örtüşmeyi bilerek, dosyanın "Doğrulanamadı" kaydıyla eklenmesine karar verdi (2026-12-02)',
    "eser sahibine açıkça atıf yapılmalı ve yeniden yayım için hak sahibinin izni gerekebilir",
    "Sure Bilgisi penceresinde şimdilik atıf satırı yok",
    "(açık iş 1)",
  ]);
  must("VERI_KAYNAKLARI.md bölüm 7, İngilizce dosya: üretim, iki düzeltme, sayımlar ve özetler", en7, [
    "`tools/build_surah_info_en.py`",
    '22. surenin ilk başlığı "xName"',
    '101. surenin ilk başlığı "<em>U+FEFF</em>Name"',
    "Çıktı kaynaktan 13 bayt kısadır",
    "114 sure, 396 başlık, 1345 paragraf, 446 bağlantı",
    "114 sure, 396 `<h2>` başlığı, 1345 paragraf, 446 bağlantı",
    `SHA-256'sı \`${SHA_SOURCE}\``,
    `SHA-256'sı \`${SHA_FILE}\``,
    "`test/surahinfo_en_test.mjs`",
  ]);
  must("VERI_KAYNAKLARI.md bölüm 7, İngilizce dosya: bilinen kaynak hatası ve sınırlar", en7, [
    '"/13/34-48"',
    "surenin son ayetinde keser (34-43)",
    "İngilizce metin bir insan tarafından gözden geçirilmedi",
    "Durum: Doğrulanamadı",
  ]);
  const row = veri.split("\n").find((line) => line.startsWith("| `data/surah-info-en.json` |")) || "";
  check('VERI_KAYNAKLARI.md özet tablo: data/surah-info-en.json satırı var, durumu "Doğrulanamadı", lisans alanı "Not yet confirmed.", Mevdûdî örtüşmesini söylüyor, denetleyen betiği (tools/build_surah_info_en.py) anıyor', /Doğrulanamadı/.test(row) && /Not yet confirmed\./.test(row) && /Mevdûdî/.test(row) && /`tools\/build_surah_info_en\.py`/.test(row) && !/\| Doğrulandı/.test(row), row.slice(0, 200));
  const sec10 = norm(veri.slice(veri.indexOf("## 10. Atıf yükümlülükleri"), veri.indexOf("## 11. Açık işler")));
  check("VERI_KAYNAKLARI.md bölüm 10: Sure Bilgisi satırı iki dosyayı da anıyor, 'Yükümlülük doğrulanamadı', atıf satırı yok", /Sure Bilgisi \(`data\/surah-info-en.json` ve Türkçesi\)/.test(sec10) && /Yükümlülük doğrulanamadı\. Uygulamada atıf satırı yok/.test(sec10));
  const sec11 = norm(veri.slice(veri.indexOf("## 11. Açık işler"), veri.indexOf("## 12. Hak sahibiyseniz")));
  check("VERI_KAYNAKLARI.md açık iş 1: iki Sure Bilgisi dosyası, İngilizce metni Mevdûdî'nin metniyle 114 sure üzerinde karşılaştırma, atıf satırı", /1\. `data\/surah-info-tr.json` ve `data\/surah-info-en.json`/.test(sec11) && /114 sure üzerinde karşılaştırmak/.test(sec11) && /Sure Bilgisi penceresine atıf/.test(sec11));

  const readme = norm(read("README.md"));
  must("README.md: İngilizce Sure Bilgisi dosyası, kaynağı ve doğrulanamayan hakları", readme, [
    "The English Surah Info file (`data/surah-info-en.json`) is QUL's own English text (resource 3), which our Turkish file translates",
    "QUL names no author, source or license for it",
    "resembles the chapter introductions of Mawdudi's Tafhim al-Qur'an",
    "we could not verify who holds the rights or whether reusing it is allowed (`VERI_KAYNAKLARI.md`, section 7)",
  ]);
  const readmeTr = norm(read("README.tr.md"));
  must("README.tr.md: İngilizce Sure Bilgisi dosyası, kaynağı ve doğrulanamayan hakları", readmeTr, [
    "İngilizce Sure Bilgisi dosyası (`data/surah-info-en.json`) QUL'un kendi İngilizce metnidir (kaynak 3); Türkçe dosyamız onun çevirisidir",
    "QUL bu metin için yazar, kaynak ya da lisans vermiyor",
    "Mevdûdî'nin Tefhîmü'l-Kur'ân sure girişlerine benziyor",
    "hak sahibini ve yeniden kullanıma izin verilip verilmediğini doğrulayamadık (`VERI_KAYNAKLARI.md`, bölüm 7)",
  ]);
  const dev = read("GELISTIRICI.md");
  const devN = norm(dev);
  must("GELISTIRICI.md: İngilizce Sure Bilgisi paragrafı (dosya, yükleyici, t() anahtarları, surahName, denetim betiği, iki düzeltme, 13/34-48 kesmesi, durum)", devN, [
    "**İngilizce Sure Bilgisi (`data/surah-info-en.json`).**",
    "`loadSurahInfoData(lang)`, `isSurahInfoDataReady(lang)`, `getCachedSurahInfoData(lang)`",
    "dosya servis workerın `PRECACHE_URLS`'inde değil",
    "başlık \"1. Al-Fatihah\" (Türkçede \"1. Fâtiha\")",
    "`tools/build_surah_info_en.py` denetler",
    '(22. surede "xName"',
    '"/13/34-48" bağlantısı surenin sonunu (43. ayet) aşıyor',
    "surenin son ayetinde keser (34-43)",
    "Türkçe pencerede de görünen tek davranış değişikliğidir",
    "Kaynağı ve izni doğrulanamadı: `VERI_KAYNAKLARI.md`, bölüm 7.",
  ]);
  must("GELISTIRICI.md: dosya ağacı yeni dosyaları listeliyor", dev, [
    "js/surah-names.js ",
    "data/surah-info-en.json ",
    "tools/build_surah_info_en.py ",
    "test/surahinfo_en_test.mjs ",
  ]);
  const arch = read("ARCHITECTURE.md");
  check("ARCHITECTURE.md: veri tablosunda data/surah-info-en.json satırı, yükleyicisi js/surahinfo.js, üreten betik tools/build_surah_info_en.py", /\| `data\/surah-info-en\.json` \|[^\n]*`js\/surahinfo\.js`[^\n]*`tools\/build_surah_info_en\.py`/.test(arch));
}

if (failures) {
  console.error(`\n${failures} / ${checks} check(s) failed.`);
  process.exit(1);
} else {
  console.log(
    `All checks passed (${checks} checks: biçim ve özetler (QUL dosyası artı iki düzeltme), Türkçe dosyayla aynı yapı ve bağlantılar, iki başlık düzeltmesi ve görünmez karakterler, 446 bağlantının çözülmesi, dile göre yükleme, surahName ve metin tabloları, Sure Bilgisi penceresi iki dilde (114 sure, 446 bağlantı, 13. surenin 34-43 kesmesi), kaynak bağlantıları, belgeler).`
  );
}
