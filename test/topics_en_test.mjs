// İngilizce konu verisi: data/topics-en.json (QUL ayah-topics/45'ten tools/build_topics_en.py ile üretildi), dile göre yükleme ve konu
// penceresinin İngilizce çizimi. Regresyon kontrolü.
//
// Neden var: js/topics.js artık arayüz diline göre ayrı bir dosya yüklüyor (data/topics-tr.json ya da data/topics-en.json) ve konu
// penceresinin başlıkları t() ile yazılıyor. İngilizce dosya QUL'un kendi İngilizce ihracatı; Türkçe dosya aynı ihracatın çevirisi. Uygulama
// ikisini aynı biçimde okuyor, bu yüzden aşağıdakilerin hepsi bugün doğru ve sınanmış olmalı: biçim ve yapı Türkçe dosyayla aynı (kimlikler,
// ana konular, bayraklar, ayetler, ilişkili konular), her başvuru çözülüyor, açıklamalar innerHTML'e güvenle konabilecek kadar kısıtlı
// (yalnızca <b>, <span class="ar">, <topic data-id> ve <topic>), kategori etiketleri ve konu penceresi her iki dilde de doğru metni
// yazıyor ve Türkçe arayüz değişmedi. Veri başka bir QUL ihracatından yeniden üretilirse bozulan her şey burada kırılır.
//
// Burada kontrol edilenler:
//   (1) Biçim: dosya `JSON.stringify(veri, null, 1)` ile bayt bayt aynı (Türkçe dosyayla aynı yazım: girinti 1, sonda satır sonu yok);
//       2512 kayıt, her kaydın TAM OLARAK on iki anahtarı ve doğru türleri, Türkçe dosyayla aynı anahtar sırası;
//   (2) Yapı Türkçe dosyayla aynı: aynı kimlikler aynı sırada; ana konular, bayraklar, ayetler, ilişkili konular ve Arapça adlar her kayıtta
//       aynı; metin alanları (ad, açıklama) gerçekten İngilizce (Türkçe dosyanın kopyası değil, Türkçe harf yok);
//   (3) Bütünlük taraması (İngilizce veri): ana konu alanları var olan başka bir konuya gidiyor ve zincir döngüye girmiyor; ilişkili konular,
//       ayet başvuruları (sure:ayet geçerli) ve açıklamalardaki <topic data-id> çözülüyor; childrenOf her ana konu alanının tersi; etiket
//       envanteri Türkçe dosyayla aynı ve kapanışlar sıralı; markArabicSpans / markTopicLinks her parçayı işaretliyor;
//   (4) Adlar: boş değil, kenar boşluksuz, çift boşluksuz, satır sonu ve sekme yok, <, > ve & yok; ayet panelinin ve aramanın ada göre
//       tekilleştirdiği adlar (bilinen üç yinelenen ad) tam olarak bu üçü; QUL'un yazım hataları bilerek düzeltilmedi; ASCII dışı
//       karakterler tam olarak bilinen on iki (ﷺ U+FDFA ve Ⱬ U+2C6B dahil: görünümleri cihazın yazı tipine bağlı);
//   (5) Örnekler: Allah, Kıyamet Günü, Kalp, Arınma ve üç alt konusu, Sabır / Namaz / Dua / Tevbe / Zekât / Cennet çiplerinin adları;
//   (6) Kategori etiketleri ve metin tabloları: Türkçe etiketler değişmedi, İngilizceleri doğru, anahtarlar dilden bağımsız;
//   (7) Dile göre yükleme (sahte fetch): her dosya bir kez iner, diller karışmaz, açık dil argümanı arayüz dilini ezer (arayüz İngilizceyken
//       Türkçe istenince Türkçe iner), dizin dosya başına bir kez kurulur;
//   (8) Konu penceresi: GERÇEK <topics-modal> bloğu jsdom'da, her iki dilde başlıklar, rozetler, düğme ve boş durum iletileri; Türkçe çıktı
//       eskisiyle aynı metinler;
//   (9) Kaynak bağlantıları: topics-modal.js'te sabit Türkçe metin kalmadı, ayet paneli etiketi ve sıralaması dile göre, arama çipleri
//       iki dilde aynı konulara gidiyor, İngilizce dizinde arama çalışıyor;
//  (10) Betik ve belgeler: tools/build_topics_en.py'nin kaynak özeti ve sütunları; VERI_KAYNAKLARI.md'nin (dosya özetleri, QUL'un lisans
//       cümlesi ve iki tarihli okuması, Clear Quran uyarısı, sütunlar, sayılar, yazım hataları, özel karakterler, özet tablodaki durum
//       "Kısmen doğrulandı", açık iş 12), iki README'nin ve GELISTIRICI.md'nin bu dosya ve veriyle tutarlılığı. Belgeler "doğrulandı" demeye
//       başlarsa ya da dürüstlük cümlelerini silerse test kırılır; durumu değiştirmek bilinçli bir karar olmalı.
//
// NOT: bunlar biçim, yapı ve kablo denetimleridir; İngilizce metnin DOĞRULUĞUNU (yazım, anlam) denetlemez. QUL'un İngilizce metninde yazım
// hataları var ("Issac", "Muhammd") ve bilerek düzeltilmedi; bkz. VERI_KAYNAKLARI.md, bölüm 6.
//
//   node topics_en_test.mjs

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { POPULAR_TOPICS, POPULAR_TOPICS_EN, popularTopics } from "../js/arama.js";
import { escapeHtml } from "../js/html.js";
import { setLang, t } from "../js/i18n.js";
import { buildTopicsSearchIndex, findTopicByName, searchTopics, tokenize } from "../js/search.js";
import { STRINGS_EN } from "../js/strings-en.js";
import { STRINGS_TR } from "../js/strings-tr.js";
import { surahName } from "../js/surah-names.js";
import {
  buildTopicsIndex,
  getCachedTopicsData,
  getTopicsIndex,
  isTopicsDataReady,
  loadTopicsData,
  markArabicSpans,
  markTopicLinks,
  parseAyahsField,
  parseRelatedTopicsField,
  topicCategoryKeys,
  topicCategoryLabel,
  topicCategoryLabels,
} from "../js/topics.js";
import { appSource, realLoadingHTML } from "./uygulama_kaynagi.mjs";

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
// Bir js/ dosyasının kodu: yorum satırları atılmış (belge yorumları "wiki_link", "Konu bulunamadı" gibi sözcükleri anabilir).
const code = (file) => read("js", file).split("\n").filter((line) => !/^\s*\/\//.test(line)).join("\n");
const list = (items, max = 12) => items.slice(0, max).join(", ") + (items.length > max ? ` … (+${items.length - max})` : "");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Her dil testi başında/sonunda Türkçeye döner: bu modülün durumu (dil, önbellek) sonraki bölümlere sızmasın.
const useLang = (lang) => setLang(lang, { doc: null, persist: false });

const FILE = "data/topics-en.json";
const FILE_TR = "data/topics-tr.json";
const text = read("data", "topics-en.json");
const textTr = read("data", "topics-tr.json");
const data = JSON.parse(text);
const dataTr = JSON.parse(textTr);
const COLUMNS = ["topic_id", "name", "arabic_name", "parent_id", "thematic_parent_id", "ontology_parent_id", "description", "wiki_link", "thematic", "ontology", "ayahs", "related_topics"];
const PARENT_FIELDS = ["parent_id", "thematic_parent_id", "ontology_parent_id"];
const byId = new Map(data.map((r) => [r.topic_id, r]));
const byIdTr = new Map(dataTr.map((r) => [r.topic_id, r]));
const surahs = JSON.parse(read("data", "surahs.json"));
const versesOf = Object.fromEntries(Object.entries(surahs).map(([k, v]) => [Number(k), v.versesCount]));

// ---- (1) Biçim ------------------------------------------------------------------------------------------------------------------

check(`${FILE}: JSON.stringify(veri, null, 1) ile bayt bayt aynı (girinti 1, sonda satır sonu yok; Türkçe dosyayla aynı yazım)`, JSON.stringify(data, null, 1) === text);
check(`${FILE_TR}: aynı yazım (iki dosya aynı biçimde okunuyor)`, JSON.stringify(dataTr, null, 1) === textTr);
check(`${FILE}: 2512 kayıt (QUL ihracatındaki satır sayısı; kontrol vakumlu değil)`, Array.isArray(data) && data.length === 2512, data.length);

const badKeys = data.filter((r) => !same(Object.keys(r), COLUMNS)).map((r) => r.topic_id);
check(`her kaydın tam olarak on iki anahtarı var, sırası Türkçe dosyayla aynı: bozuk ${badKeys.length}`, badKeys.length === 0, list(badKeys));
check(`${FILE_TR}: aynı on iki anahtar, aynı sıra (karşılaştırma anlamlı)`, dataTr.every((r) => same(Object.keys(r), COLUMNS)));

{
  const bad = [];
  const isInt = (v) => Number.isInteger(v);
  const strOrNull = (v) => v === null || typeof v === "string";
  for (const r of data) {
    const ok =
      isInt(r.topic_id) && r.topic_id > 0 &&
      typeof r.name === "string" && r.name.length > 0 &&
      strOrNull(r.arabic_name) && strOrNull(r.description) && strOrNull(r.wiki_link) &&
      PARENT_FIELDS.every((f) => r[f] === null || isInt(r[f])) &&
      (r.thematic === 0 || r.thematic === 1) && (r.ontology === 0 || r.ontology === 1) &&
      typeof r.ayahs === "string" && typeof r.related_topics === "string";
    if (!ok) bad.push(r.topic_id);
  }
  check(`alan türleri: kimlik/ana konu tam sayı ya da null, bayraklar 0/1, ad dolu metin, ayahs ve related_topics metin: bozuk ${bad.length}`, bad.length === 0, list(bad));
}
{
  const ids = data.map((r) => r.topic_id);
  check("topic_id değerleri benzersiz ve artan sırada", ids.every((id, i) => i === 0 || id > ids[i - 1]));
}
{
  // wiki_link QUL'un değeriyle durur (null ya da şemasız "en.wikipedia.org//wiki/X"); arayüz kullanmıyor
  const kinds = { nul: 0, schemeless: 0, other: [] };
  for (const r of data) {
    if (r.wiki_link === null) kinds.nul++;
    else if (/^en\.wikipedia\.org\/\/wiki\/\S+$/.test(r.wiki_link)) kinds.schemeless++;
    else kinds.other.push(`${r.topic_id}: ${r.wiki_link}`);
  }
  check(`wiki_link QUL'un değeriyle duruyor: ${kinds.nul} null + ${kinds.schemeless} şemasız bağlantı (başka biçim: ${kinds.other.length}); arayüz kullanmıyor`, kinds.nul === 2238 && kinds.schemeless === 274 && kinds.other.length === 0, list(kinds.other));
  const used = ["topics.js", "topics-modal.js", "ayah-panel.js", "arama.js", "search.js"].filter((f) => /wiki_link/.test(code(f)));
  check("wiki_link js/ kodunda kullanılmıyor (şemasız bağlantılar bu yüzden zararsız; kullanılacaksa önce bağlantılar düzeltilmeli)", used.length === 0, used.join(", "));
}

// ---- (2) Yapı Türkçe dosyayla aynı ----------------------------------------------------------------------------------------------

check("kimlikler aynı sırada Türkçe dosyayla aynı", same(data.map((r) => r.topic_id), dataTr.map((r) => r.topic_id)));
{
  const structural = COLUMNS.filter((f) => !["name", "arabic_name", "description", "wiki_link"].includes(f));
  const diff = [];
  for (const r of data) {
    const tr = byIdTr.get(r.topic_id);
    for (const f of structural) if (r[f] !== tr[f]) diff.push(`${r.topic_id}.${f}`);
  }
  check(`ana konular, bayraklar, ayetler ve ilişkili konular her kayıtta Türkçe dosyayla aynı: ${structural.join(", ")} (fark ${diff.length})`, diff.length === 0, list(diff));
  const arabic = data.filter((r) => r.arabic_name !== byIdTr.get(r.topic_id).arabic_name).map((r) => r.topic_id);
  check(`Arapça ad her kayıtta Türkçe dosyayla aynı (iki dosyada da QUL'un değeri): fark ${arabic.length}`, arabic.length === 0, list(arabic));
  const noDesc = data.filter((r) => (r.description === null) !== (byIdTr.get(r.topic_id).description === null)).map((r) => r.topic_id);
  check(`açıklaması olan konular aynı (287): fark ${noDesc.length}`, noDesc.length === 0 && data.filter((r) => r.description).length === 287, list(noDesc));
}
{
  const TURKISH_LETTERS = /[çğıöşüÇĞİÖŞÜ]/;
  const withTurkish = data.filter((r) => TURKISH_LETTERS.test(r.name) || TURKISH_LETTERS.test(r.description || "")).map((r) => r.topic_id);
  check(`İngilizce adlarda ve açıklamalarda Türkçe harf yok (ç ğ ı ö ş ü İ): ${withTurkish.length}`, withTurkish.length === 0, list(withTurkish));
  const sameName = data.filter((r) => r.name === byIdTr.get(r.topic_id).name).length;
  const sameDesc = data.filter((r) => r.description && r.description === byIdTr.get(r.topic_id).description).length;
  check(`İngilizce dosya Türkçe dosyanın kopyası değil: ortak adlı konu ${sameName} / ${data.length} (< %5; özel adlar: Allah, Hud, Salih ...), ortak açıklama ${sameDesc} / 287 (< %5)`, sameName < data.length * 0.05 && sameDesc < 287 * 0.05, `${sameName}, ${sameDesc}`);
}

// ---- (3) Bütünlük taraması (İngilizce veri) -------------------------------------------------------------------------------------

const index = buildTopicsIndex(data);
check("buildTopicsIndex İngilizce veriyle: byId kayıt sayısı kadar", index.byId.size === data.length);
{
  const bad = [];
  for (const r of data) {
    for (const f of PARENT_FIELDS) {
      const v = r[f];
      if (v === null) continue;
      if (v === r.topic_id || !byId.has(v)) bad.push(`${r.topic_id}.${f}=${v}`);
    }
  }
  check(`her ana konu alanı var olan, kendisinden farklı bir konuya gidiyor: bozuk ${bad.length}`, bad.length === 0, list(bad));
  const loops = [];
  for (const r of data) {
    for (const f of PARENT_FIELDS) {
      const seen = new Set([r.topic_id]);
      let next = r[f];
      while (next !== null && next !== undefined) {
        if (seen.has(next)) {
          loops.push(`${r.topic_id}.${f}`);
          break;
        }
        seen.add(next);
        next = byId.get(next)[f];
      }
    }
  }
  check(`ana konu zincirleri döngüye girmiyor (her alan kendi zincirini izliyor): ${loops.length}`, loops.length === 0, list(loops));
}
{
  const badRelated = [];
  for (const r of data) for (const id of parseRelatedTopicsField(r.related_topics)) if (!byId.has(id)) badRelated.push(`${r.topic_id}->${id}`);
  const rawPieces = data.reduce((n, r) => n + r.related_topics.split(",").filter((s) => s.trim()).length, 0);
  const parsedPieces = data.reduce((n, r) => n + parseRelatedTopicsField(r.related_topics).length, 0);
  check(`ilişkili konular çözülüyor ve ayrıştırıcı hiçbir parçayı düşürmüyor (${parsedPieces} / ${rawPieces}): bozuk ${badRelated.length}`, badRelated.length === 0 && rawPieces === parsedPieces && parsedPieces > 0, list(badRelated));

  const badAyah = [];
  let refs = 0;
  let rawRefs = 0;
  for (const r of data) {
    rawRefs += r.ayahs.split(",").filter((s) => s.trim()).length;
    for (const { surah, ayah } of parseAyahsField(r.ayahs)) {
      refs++;
      const max = versesOf[surah];
      if (!max || ayah < 1 || ayah > max) badAyah.push(`${r.topic_id}:${surah}:${ayah}`);
    }
  }
  check(`ayet başvuruları geçerli sure:ayet ve ayrıştırıcı hiçbirini düşürmüyor (${refs} / ${rawRefs}; Türkçe dosyayla aynı sayı): bozuk ${badAyah.length}`, badAyah.length === 0 && refs === rawRefs && refs === 30687, list(badAyah));
}
{
  let descRefs = 0;
  const bad = [];
  for (const r of data) {
    for (const m of (r.description || "").matchAll(/<topic data-id="(\d+)">/g)) {
      descRefs++;
      if (!byId.has(Number(m[1]))) bad.push(`${r.topic_id}->${m[1]}`);
    }
  }
  check(`açıklamalardaki <topic data-id> başvuruları çözülüyor (${descRefs} adet): bozuk ${bad.length}`, descRefs === 461 && bad.length === 0, list(bad));

  const missingReverse = [];
  for (const r of data) {
    for (const f of PARENT_FIELDS) {
      if (r[f] !== null && !(index.childrenOf.get(r[f]) || []).includes(r.topic_id)) missingReverse.push(`${r.topic_id}.${f}`);
    }
  }
  check(`childrenOf her ana konu alanının tersi: eksik ${missingReverse.length}`, missingReverse.length === 0, list(missingReverse));
}
{
  // Açıklamalar innerHTML ile basılıyor (topics-modal.js): yalnızca dört etiket, sıralı kapanışlı, etiket dışında < > & yok.
  const TAG = /<[^<>]*>/g;
  const OPEN = /^<(b|span class="ar"|topic data-id="\d+"|topic)>$/;
  const CLOSE = /^<\/(b|span|topic)>$/;
  const counts = { b: 0, ar: 0, link: 0, bare: 0 };
  const bad = [];
  for (const r of data) {
    const d = r.description || "";
    const stack = [];
    let ok = true;
    for (const tag of d.match(TAG) || []) {
      const open = OPEN.exec(tag);
      const close = CLOSE.exec(tag);
      if (open) {
        stack.push(open[1].split(" ")[0]);
        if (open[1] === "b") counts.b++;
        else if (open[1] === 'span class="ar"') counts.ar++;
        else if (open[1] === "topic") counts.bare++;
        else counts.link++;
      } else if (!close || stack.pop() !== close[1]) ok = false;
    }
    if (!ok || stack.length || /[<>&]/.test(d.replace(TAG, ""))) bad.push(r.topic_id);
  }
  check(`açıklamalarda yalnızca <b>, <span class="ar">, <topic data-id> ve <topic>; kapanışlar sıralı; etiket dışında < > & yok: bozuk ${bad.length}`, bad.length === 0, list(bad));
  check(`etiket envanteri Türkçe dosyayla aynı: <b> ${counts.b}, <span class="ar"> ${counts.ar}, <topic data-id> ${counts.link}, <topic> ${counts.bare}`, counts.b === 284 && counts.ar === 246 && counts.link === 461 && counts.bare === 48, JSON.stringify(counts));

  const ARABIC_LETTER = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
  let stray = 0;
  let unmarked = 0;
  let marked = 0;
  let linkUnmarked = 0;
  for (const r of data) {
    const d = r.description || "";
    if (ARABIC_LETTER.test(d.replace(/<span class="ar">[\s\S]*?<\/span>/g, "").replace(/۩/g, ""))) stray++;
    const a = markArabicSpans(d);
    if (/<span class="ar">/.test(a)) unmarked++;
    marked += (a.match(/<span class="ar" lang="ar">/g) || []).length;
    if (/<topic data-id="\d+">/.test(markTopicLinks(d))) linkUnmarked++;
  }
  check(`.ar span'larının DIŞINDA Arapça harf yok, markArabicSpans ${marked} parçanın hepsini işaretliyor, markTopicLinks hiçbir bağlantıyı bırakmıyor (dışarıda ${stray}, işaretsiz ${unmarked}/${linkUnmarked})`, stray === 0 && unmarked === 0 && marked === 246 && linkUnmarked === 0);
}

// ---- (4) Adlar ------------------------------------------------------------------------------------------------------------------

{
  const bad = data.filter((r) => r.name !== r.name.trim() || /\s{2,}|[\n\r\t]|[<>&]|[\u0000-\u001f]/.test(r.name)).map((r) => `${r.topic_id}: ${JSON.stringify(r.name)}`);
  check(`adlar kenar boşluksuz, çift boşluksuz; satır sonu, sekme, kontrol karakteri, < > & yok (QUL'da 68 adda satır sonu/sekme, 2 adda kenar boşluğu vardı; üretici betik temizliyor): bozuk ${bad.length}`, bad.length === 0, list(bad));

  const count = new Map();
  for (const r of data) count.set(r.name, [...(count.get(r.name) || []), r.topic_id]);
  const dups = [...count].filter(([, ids]) => ids.length > 1).map(([name, ids]) => `${name}: ${ids.join("/")}`).sort();
  check(
    "ada göre yinelenen tam olarak üç ad var (ayet paneli ve arama ada göre tekilleştiriyor; Türkçe dosyada 182 fazla kayıt var): " + dups.join(" | "),
    same(dups, ["Joseph: 826/2264", "punishment for: 752/910", "righteous will be rewarded: 495/1141"].sort())
  );

  const cleaned = [2314, 1141, 316, 2228, 2264].map((id) => `${id}:${JSON.stringify(byId.get(id).name)}`);
  check(
    "temizlenen adlar örneği: satır sonu + sekmeler tek boşluğa (1141, 316), sekme boşluğa (2314), kenar boşluğu atıldı (2228, 2264)",
    same(cleaned, [
      '2314:"Job the Baptist (ﷺ)"',
      '1141:"righteous will be rewarded"',
      '316:"cause human beings to disappear and bring forth other beings"',
      '2228:"Anti-terrorism law"',
      '2264:"Joseph"',
    ]),
    cleaned.join(" ")
  );
  check("QUL'un yazım hataları bilerek düzeltilmedi: 'Issac' (2307), 'Muhammd' (2350), 'Job the Baptist (ﷺ)' (2314; Türkçe dosyada Eyyub); düzeltilirse VERI_KAYNAKLARI.md bölüm 6 da güncellenmeli", byId.get(2307).name === "Issac" && byId.get(2350).name === "Muhammd" && byId.get(2314).name === "Job the Baptist (ﷺ)" && byIdTr.get(2314).name === "Eyyub (aleyhisselam)");

  // Adlardaki ASCII dışı karakterler tam olarak bu on iki: QUL'un transliterasyonu (â î û, ḍ ḥ Ḥ ṣ ẓ, Ⱬ, kıvrık tırnaklar) ve ﷺ. Son ikisinin (U+2C6B ve
  // U+FDFA) görünümü cihazın yazı tipine bağlı (kutu çıkabilir); yeniden üretimde yeni bir karakter çıkarsa gözden geçirilmeli.
  const nonAscii = new Set();
  for (const r of data) for (const ch of r.name) if (ch.codePointAt(0) > 127) nonAscii.add(ch.codePointAt(0).toString(16));
  const KNOWN_NON_ASCII = ["e2", "ee", "fb", "1e0d", "1e24", "1e25", "1e63", "1e93", "2018", "2019", "2c6b", "fdfa"];
  check(`adlardaki ASCII dışı karakterler tam olarak bilinen on iki (U+${[...nonAscii].sort().join(" U+")})`, same([...nonAscii].sort(), [...KNOWN_NON_ASCII].sort()));
  const withSalla = data.filter((r) => r.name.includes("\ufdfa")).length;
  const withZ = data.filter((r) => r.name.includes("\u2c6b")).map((r) => `${r.topic_id}:${r.name}`);
  check(`U+FDFA (ﷺ) ${withSalla} adda, U+2C6B yalnız 2379'un adında ("Ⱬul-Qarnain"); belgeler bu sayıları yazıyor (bölüm 10)`, withSalla === 19 && same(withZ, ["2379:Ⱬul-Qarnain"]));
}

// ---- (5) Örnekler ---------------------------------------------------------------------------------------------------------------

{
  const names = (ids) => ids.map((id) => byId.get(id).name);
  check('1 "Allah", 2 "Day of Resurrection", 3 "Heart"', same(names([1, 2, 3]), ["Allah", "Day of Resurrection", "Heart"]));
  const allah = byId.get(1);
  check(
    "Allah (1): açıklama <b>Allah</b> + Arapça parça + <topic data-id> bağlantıları Quran (61) ve Islam (47); ontoloji ve tematik; 1:1 etiketli",
    allah.description.startsWith('<b>Allah</b> (<span class="ar">الله</span>) is the name in the <topic data-id="61">Quran</topic>') &&
      byId.get(61).name === "Quran" && byId.get(47).name === "Islam" &&
      allah.ontology === 1 && allah.thematic === 1 && (index.byAyah.get("1:1") || []).includes(1)
  );
  const children = (index.childrenOf.get(1678) || []).map((id) => byId.get(id).name).sort();
  check(
    'Purification (1678) ve üç alt konusu: ablution (wuḍû\'), full bath (ghusl), dry ablution (tayammum) (uygulamanın özgün örneği; Türkçe: Tezkiye (Arınma))',
    byId.get(1678).name === "Purification" && same(children, ["ablution (wuḍû')", "dry ablution (tayammum)", "full bath (ghusl)"]) && byIdTr.get(1678).name === "Tezkiye (Arınma)"
  );
  check("5:6 (abdest ayeti) hem 'Ablution' (287, genel) hem 'ablution (wuḍû\')' (2065, tematik) ile etiketli: İngilizce adlar farklı olduğu için ayet panelinde ikisi de görünür", (() => {
    const tagged = index.byAyah.get("5:6") || [];
    return tagged.includes(287) && tagged.includes(2065) && byId.get(287).name !== byId.get(2065).name;
  })());
  const chips = { 1651: "Patience", 1038: "Prayer", 1412: "Dua", 1701: "Repentance", 1881: "Zakat", 15: "Paradise" };
  check("popüler konu çiplerinin kimlikleri İngilizce adlarla: 1651 Patience, 1038 Prayer, 1412 Dua, 1701 Repentance, 1881 Zakat, 15 Paradise", Object.entries(chips).every(([id, name]) => byId.get(Number(id)).name === name));
  const none = data.filter((r) => r.ayahs === "").length;
  check(`ayeti olmayan konu sayısı Türkçe dosyayla aynı (182) ve ayet paneli bunlar için etiket çizmiyor: ${none}`, none === 182 && none === dataTr.filter((r) => r.ayahs === "").length);
}

// ---- (6) Kategori etiketleri ve metin tabloları ---------------------------------------------------------------------------------

const flags = (thematic, ontology) => ({ thematic, ontology });
{
  useLang("tr");
  const tr = [flags(1, 0), flags(0, 1), flags(1, 1), flags(0, 0)].map(topicCategoryLabels);
  check('Türkçe etiketler değişmedi: ["Tematik"], ["Ontoloji"], ["Ontoloji","Tematik"], ["Genel"]', same(tr, [["Tematik"], ["Ontoloji"], ["Ontoloji", "Tematik"], ["Genel"]]), JSON.stringify(tr));
  useLang("en");
  const en = [flags(1, 0), flags(0, 1), flags(1, 1), flags(0, 0)].map(topicCategoryLabels);
  check('İngilizce etiketler: ["Thematic"], ["Ontology"], ["Ontology","Thematic"], ["General"] (aynı sıra)', same(en, [["Thematic"], ["Ontology"], ["Ontology", "Thematic"], ["General"]]), JSON.stringify(en));
  const keysEn = [flags(1, 0), flags(0, 1), flags(1, 1), flags(0, 0)].map(topicCategoryKeys);
  useLang("tr");
  const keysTr = [flags(1, 0), flags(0, 1), flags(1, 1), flags(0, 0)].map(topicCategoryKeys);
  check('kategori anahtarları dilden bağımsız (rozet sınıfları bunlardan): [["thematic"],["ontology"],["ontology","thematic"],["general"]]', same(keysEn, keysTr) && same(keysTr, [["thematic"], ["ontology"], ["ontology", "thematic"], ["general"]]), JSON.stringify([keysTr, keysEn]));
  check("topicCategoryLabel: bilinen üç anahtar; tanımsız anahtar 'general' sayılır (anahtarlar yalnız topicCategoryKeys'ten geliyor)", topicCategoryLabel("ontology") === "Ontoloji" && topicCategoryLabel("thematic") === "Tematik" && topicCategoryLabel("general") === "Genel" && topicCategoryLabel("?") === "Genel");
}
{
  const TR = { "common.gotoverse": "Mushaf'ta Ayete Git", "topics.label": "Konular", "topics.title": "Konu", "topics.missing": "Konu bulunamadı.", "topics.ontology": "Ontoloji", "topics.thematic": "Tematik", "topics.general": "Genel", "topics.description": "Açıklama", "topics.parent": "Ana Konu", "topics.related": "İlişkili Konular", "topics.children": "Alt Konular", "topics.verses": "Ayetler", "topics.noverses": "Bu konuya bağlı ayet bulunamadı." };
  const EN = { "common.gotoverse": "Go to Verse in the Mushaf", "topics.label": "Topics", "topics.title": "Topic", "topics.missing": "Topic not found.", "topics.ontology": "Ontology", "topics.thematic": "Thematic", "topics.general": "General", "topics.description": "Description", "topics.parent": "Parent Topic", "topics.related": "Related Topics", "topics.children": "Child Topics", "topics.verses": "Verses", "topics.noverses": "No verses are linked to this topic." };
  const wrongTr = Object.keys(TR).filter((k) => STRINGS_TR[k] !== TR[k]);
  const wrongEn = Object.keys(EN).filter((k) => STRINGS_EN[k] !== EN[k]);
  check(`metin tablosu: Türkçe değerler konu penceresinin eski sabit metinleriyle birebir aynı (Türkçe arayüz değişmedi): yanlış ${wrongTr.length}`, wrongTr.length === 0, list(wrongTr));
  check(`metin tablosu: İngilizce değerler (13 anahtar): yanlış ${wrongEn.length}`, wrongEn.length === 0, list(wrongEn));
}

// ---- (7) Dile göre yükleme (sahte fetch) ----------------------------------------------------------------------------------------

{
  const fetched = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    fetched.push(url);
    return { ok: true, json: async () => JSON.parse(read(...String(url).split("/"))) };
  };
  try {
    // Önce AÇIK dil argümanı, arayüz dilinden FARKLI bir dille: arayüz İngilizceyken Türkçe istenince Türkçe dosya inmeli (arayüz dilinin
    // dosyası değil). Argümanı yutan bir loadTopicsData / isTopicsDataReady / getCachedTopicsData / getTopicsIndex ancak böyle yakalanır.
    useLang("en");
    check("başlangıç: hiçbir dosya yüklü değil (modül yüklenirken fetch yok)", !isTopicsDataReady("tr") && !isTopicsDataReady("en") && getCachedTopicsData() === null && getTopicsIndex() === null && fetched.length === 0);
    const first = await loadTopicsData("tr");
    check("İngilizce arayüzde açık dil: loadTopicsData('tr') Türkçe dosyayı indiriyor, arayüz dilinin dosyasını değil (Allah kaydı Türkçe: Kıyamet Günü)", same(fetched, [FILE_TR]) && first.length === 2512 && first[1].name === "Kıyamet Günü", fetched.join(", "));
    check("açık dille sorgular: 'tr' yüklü (önbellek ve dizin Türkçe kayıtlar), 'en' yüklü değil; argümansız çağrılar arayüz dilini (İngilizce) sorduğundan hazır değil", isTopicsDataReady("tr") && getCachedTopicsData("tr") === first && getTopicsIndex("tr")?.byId.get(3).name === "Kalp" && !isTopicsDataReady("en") && getCachedTopicsData("en") === null && getTopicsIndex("en") === null && !isTopicsDataReady() && getCachedTopicsData() === null && getTopicsIndex() === null);

    useLang("tr");
    check("Türkçe arayüz: argümansız çağrılar Türkçe önbelleği veriyor, indirme yok; İngilizcesi hâlâ yüklü değil", isTopicsDataReady() && getCachedTopicsData() === first && (await loadTopicsData()) === first && fetched.length === 1 && !isTopicsDataReady("en") && getCachedTopicsData("en") === null && getTopicsIndex("en") === null, fetched.join(", "));

    useLang("en");
    check("dil değişince argümansız çağrılar İngilizce dosyayı bekler (henüz inmedi): yüklü değil, önbellek boş, dizin yok", !isTopicsDataReady() && getCachedTopicsData() === null && getTopicsIndex() === null);
    const second = await loadTopicsData();
    check("İngilizce arayüz: argümansız loadTopicsData İngilizce dosyayı indiriyor (ikinci kayıt: Day of Resurrection), Türkçe önbellek bozulmuyor", same(fetched, [FILE_TR, FILE]) && second[1].name === "Day of Resurrection" && getCachedTopicsData("tr")[1].name === "Kıyamet Günü");
    await Promise.all([loadTopicsData(), loadTopicsData("en"), loadTopicsData("tr")]);
    check("her dosya bir kez iniyor: yinelenen çağrılar (aynı anda ve sonra) yeniden indirmiyor", same(fetched, [FILE_TR, FILE]), fetched.join(", "));

    const enIndex = getTopicsIndex();
    const trIndex = getTopicsIndex("tr");
    check("getTopicsIndex: dile göre ayrı dizin, her biri bir kez kuruluyor (aynı nesne), kendi dilinin kayıtlarını taşıyor", enIndex !== trIndex && enIndex === getTopicsIndex("en") && trIndex === getTopicsIndex("tr") && enIndex.byId.get(3).name === "Heart" && trIndex.byId.get(3).name === "Kalp");
    check("getTopicsIndex iki dilde de aynı yapıyı veriyor: byAyah, childrenOf ve byId boyutları aynı", enIndex.byId.size === trIndex.byId.size && enIndex.byAyah.size === trIndex.byAyah.size && enIndex.childrenOf.size === trIndex.childrenOf.size && same([...enIndex.byAyah], [...trIndex.byAyah]) && same([...enIndex.childrenOf], [...trIndex.childrenOf]));
    useLang("tr");
    check("dil Türkçeye dönünce argümansız çağrılar Türkçe önbelleği veriyor (indirme yok)", getCachedTopicsData()[2].name === "Kalp" && getTopicsIndex() === trIndex && fetched.length === 2);

    // Türkçe arayüzün varsayılan yolu (argümansız loadTopicsData Türkçe dosyayı indirir) taze bir modül örneğinde: yukarıdaki örnek Türkçeyi
    // açık dille yükledi. Sorgu dizili içe aktarma ayrı bir örnek verir (önbellek ayrı; dil ve yükleyici fabrikası ortak).
    const fresh = await import("../js/topics.js?taze-turkce");
    const mark = fetched.length;
    check("taze modül örneği kendi (boş) önbelleğiyle başlıyor: yüklenirken indirme yok", !fresh.isTopicsDataReady() && !fresh.isTopicsDataReady("tr") && fresh.getCachedTopicsData() === null && fetched.length === mark);
    const viaFresh = await fresh.loadTopicsData();
    check("Türkçe arayüz: argümansız loadTopicsData Türkçe dosyayı indiriyor, İngilizceyi değil (Allah kaydı Türkçe: Kıyamet Günü)", same(fetched.slice(mark), [FILE_TR]) && viaFresh.length === 2512 && viaFresh[1].name === "Kıyamet Günü" && fresh.isTopicsDataReady() && !fresh.isTopicsDataReady("en"), fetched.slice(mark).join(", "));

    // Başarısız indirme hatırlanmıyor: dil dosyası bulunamazsa sonraki çağrı yeniden dener (createLangData sözleşmesi; burada gerçek topics.js'te)
    const failing = await import("../js/lang-data.js").then(({ createLangData }) => createLangData({ tr: "data/yok-tr.json", en: "data/yok-en.json" }));
    let attempts = 0;
    globalThis.fetch = async () => {
      attempts++;
      return { ok: false, status: 404, json: async () => ({}) };
    };
    await failing.load("en").then(() => {}, () => {});
    await failing.load("en").then(() => {}, () => {});
    check("(createLangData) başarısız indirme hatırlanmıyor: iki çağrı iki deneme (topics.js aynı yükleyiciyi kullanıyor)", attempts === 2 && !failing.isReady("en"));
  } finally {
    globalThis.fetch = realFetch;
    useLang("tr");
  }
}

// ---- (8) Konu penceresi her iki dilde (GERÇEK <topics-modal> bloğu, jsdom) ---------------------------------------------------------

{
  const BLOCK = /\/\/ <topics-modal>([\s\S]*?)\/\/ <\/topics-modal>/.exec(appSource);
  check("topics-modal.js: <topics-modal> ... </topics-modal> bloğu bulundu", !!BLOCK);
  if (BLOCK) {
    const harness = () => {
      const dom = new JSDOM('<div id="modal"></div><h2 id="title"></h2><button id="back" hidden></button><div id="body"></div>');
      const D = dom.window.document;
      const els = { topicsModal: D.getElementById("modal"), topicsModalTitle: D.getElementById("title"), topicsModalBack: D.getElementById("back"), topicsModalBody: D.getElementById("body") };
      const state = { topicsModal: { stack: [] }, surahs };
      const opened = [];
      const api = new Function(
        "els", "state", "escapeHtml", "t", "parseAyahsField", "parseRelatedTopicsField", "topicCategoryKeys", "topicCategoryLabel", "markArabicSpans", "markTopicLinks", "getTopicsIndex",
        "getCachedMealData", "ayahArabicText", "renderMealHTML", "getMealText", "getMealNotes", "isMealDataReady", "loadMealData", "loadingHTML", "surahName", "goToAyah", "openModal", "closeModal", "modalFocus",
        `${BLOCK[1]}\nreturn { openTopicsModal, pushTopicsModalTopic, popTopicsModalTopic };`
      )(
        els, state, escapeHtml, t, parseAyahsField, parseRelatedTopicsField, topicCategoryKeys, topicCategoryLabel, markArabicSpans, markTopicLinks, getTopicsIndex,
        () => null, () => "", () => "", () => null, () => [], () => true, () => Promise.resolve(null), realLoadingHTML(t, escapeHtml), surahName, () => {}, (el) => opened.push(el), () => {}, { enter() {} }
      );
      const labels = () => [...els.topicsModalBody.querySelectorAll(".wm-section-label")].map((n) => n.textContent);
      return { api, els, opened, labels, body: els.topicsModalBody };
    };

    // jsdom bu dosyada fetch kullanmıyor: iki dilin verisi doğrudan sahte fetch ile yüklenir.
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url) => ({ ok: true, json: async () => JSON.parse(read(...String(url).split("/"))) });
    try {
      await Promise.all([loadTopicsData("tr"), loadTopicsData("en")]);
    } finally {
      globalThis.fetch = realFetch;
    }

    const withRelated = data.find((r) => r.related_topics && parseRelatedTopicsField(r.related_topics).length);
    const noAyah = data.find((r) => r.ayahs === "" && r.description);
    const general = byId.get(1613);

    useLang("en");
    {
      const h = harness();
      h.api.openTopicsModal(1);
      const labels = h.labels();
      check(
        "İngilizce, Allah (1): başlık adı, bölüm başlıkları İngilizce ve sırada: Description, Parent Topic, Child Topics, Verses (N)",
        h.els.topicsModalTitle.textContent === "Allah" && labels[0] === "Description" && labels[1] === "Parent Topic" && labels[2] === "Child Topics" && /^Verses \(\d+\)$/.test(labels[3]) && labels.length === 4,
        labels.join(" | ")
      );
      const badges = [...h.body.querySelectorAll(".topic-badge")].map((n) => `${n.className}:${n.textContent}`);
      check("İngilizce, Allah (1): rozetler 'Ontology' ve 'Thematic', sınıflar dilden bağımsız (topic-badge--ontology / --thematic)", same(badges, ["topic-badge topic-badge--ontology:Ontology", "topic-badge topic-badge--thematic:Thematic"]), badges.join(" | "));
      check("İngilizce, Allah (1): ayet listesinin düğmesi 'Go to Verse in the Mushaf', ayet başlığı İngilizce sure adıyla ('Al-Fatihah 1', Yama 37'ye kadar 'Fâtiha 1') ve veri-sure/ayet öznitelikleri duruyor", (() => {
        const btn = h.body.querySelector(".info-detail-goto-btn");
        return !!btn && btn.textContent === "Go to Verse in the Mushaf" && btn.dataset.gotoSurah === "1" && btn.dataset.gotoAyah === "1" && h.body.querySelector(".info-detail-ayah-ref").textContent === "Al-Fatihah 1";
      })());
      check("İngilizce, Allah (1): açıklama İngilizce veriden, bağlantılar role=link tabindex=0, Arapça parça lang=ar", (() => {
        const d = h.body.querySelector(".topic-description");
        return !!d && d.textContent.startsWith("Allah (الله) is the name in the Quran") && d.querySelectorAll('topic[data-id][role="link"][tabindex="0"]').length === 2 && d.querySelector('span.ar[lang="ar"]').textContent === "الله";
      })());
      const parentChip = h.body.querySelector(".topic-chip").textContent;
      check(`İngilizce, Allah (1): ana konu çipi İngilizce adla ve ayet sayısıyla (${JSON.stringify(parentChip)})`, parentChip === `${byId.get(1837).name} (${parseAyahsField(byId.get(1837).ayahs).length})`);

      h.api.openTopicsModal(withRelated.topic_id);
      check("İngilizce, ilişkili konusu olan kayıt: 'Related Topics' bölümü var, çipler İngilizce adlarla", h.labels().includes("Related Topics") && !h.labels().includes("İlişkili Konular") && [...h.body.querySelectorAll(".wm-section")].find((s) => s.querySelector(".wm-section-label").textContent === "Related Topics").querySelectorAll(".topic-chip").length === parseRelatedTopicsField(withRelated.related_topics).length, h.labels().join(" | "));

      h.api.openTopicsModal(noAyah.topic_id);
      check("İngilizce, ayeti olmayan kayıt: 'Verses' başlığında sayı yok ve 'No verses are linked to this topic.' iletisi", (() => {
        const verses = [...h.body.querySelectorAll(".wm-section")].find((s) => s.querySelector(".wm-section-label").textContent === "Verses");
        return !!verses && !!verses.querySelector(".word-meal-empty") && verses.querySelector(".word-meal-empty").textContent === "No verses are linked to this topic.";
      })());

      h.api.openTopicsModal(general.topic_id);
      check("İngilizce, genel kayıt (1613 'Namaz', bayraklar 0/0): tek rozet 'General', sınıf topic-badge--general", same([...h.body.querySelectorAll(".topic-badge")].map((n) => `${n.className}:${n.textContent}`), ["topic-badge topic-badge--general:General"]));

      h.api.openTopicsModal(2065);
      check("İngilizce, 2065: başlık 'ablution (wuḍû\')', 'Parent Topic' bölümünde 'Purification' çipi", h.els.topicsModalTitle.textContent === "ablution (wuḍû')" && [...h.body.querySelectorAll(".topic-chip")].some((c) => c.textContent.startsWith("Purification (")));

      h.api.openTopicsModal(999999);
      check("İngilizce, bulunamayan kimlik: başlık 'Topic', gövde 'Topic not found.'", h.els.topicsModalTitle.textContent === "Topic" && h.body.textContent === "Topic not found.");
      check("modal açılıyor: openModal modal öğesiyle çağrıldı", h.opened.length >= 1 && h.opened.every((el) => el === h.els.topicsModal));
    }

    useLang("tr");
    {
      const h = harness();
      h.api.openTopicsModal(1);
      const labels = h.labels();
      check(
        "Türkçe, Allah (1): başlık 'Allah', bölüm başlıkları eskisiyle aynı: Açıklama, Ana Konu, Alt Konular, Ayetler (N)",
        h.els.topicsModalTitle.textContent === "Allah" && labels[0] === "Açıklama" && labels[1] === "Ana Konu" && labels[2] === "Alt Konular" && /^Ayetler \(\d+\)$/.test(labels[3]) && labels.length === 4,
        labels.join(" | ")
      );
      check("Türkçe, Allah (1): rozetler 'Ontoloji' ve 'Tematik' (sınıflar aynı), düğme 'Mushaf'ta Ayete Git', ayet başlığı 'Fâtiha 1'", (() => {
        const badges = [...h.body.querySelectorAll(".topic-badge")].map((n) => `${n.className}:${n.textContent}`);
        const btn = h.body.querySelector(".info-detail-goto-btn");
        return same(badges, ["topic-badge topic-badge--ontology:Ontoloji", "topic-badge topic-badge--thematic:Tematik"]) && btn.textContent === "Mushaf'ta Ayete Git" && h.body.querySelector(".info-detail-ayah-ref").textContent === "Fâtiha 1";
      })());
      h.api.openTopicsModal(withRelated.topic_id);
      check("Türkçe, ilişkili konusu olan kayıt: 'İlişkili Konular' bölümü", h.labels().includes("İlişkili Konular"), h.labels().join(" | "));
      h.api.openTopicsModal(noAyah.topic_id);
      check("Türkçe, ayeti olmayan kayıt: 'Bu konuya bağlı ayet bulunamadı.'", h.body.querySelector(".word-meal-empty").textContent === "Bu konuya bağlı ayet bulunamadı.");
      h.api.openTopicsModal(999999);
      check("Türkçe, bulunamayan kimlik: başlık 'Konu', gövde 'Konu bulunamadı.'", h.els.topicsModalTitle.textContent === "Konu" && h.body.textContent === "Konu bulunamadı.");
    }
  }
}

// ---- (9) Kaynak bağlantıları ----------------------------------------------------------------------------------------------------

{
  const modal = code("topics-modal.js");
  const OLD_LITERALS = ["Konu bulunamadı", "Açıklama", "Ana Konu", "İlişkili Konular", "Alt Konular", "Ayetler", "Bu konuya bağlı ayet bulunamadı", "Mushaf'ta Ayete Git", 'textContent = topic ? topic.name : "Konu"'];
  const left = OLD_LITERALS.filter((s) => modal.includes(s));
  check(`js/topics-modal.js: sabit Türkçe metin kalmadı (yorumlar hariç): ${left.length ? left.join(" | ") : "yok"}`, left.length === 0);
  const KEYS = ["topics.title", "topics.missing", "topics.description", "topics.parent", "topics.related", "topics.children", "topics.verses", "topics.noverses", "common.gotoverse"];
  const unused = KEYS.filter((k) => !modal.includes(`t("${k}")`));
  check(`js/topics-modal.js: dokuz metin t() ile yazılıyor (kullanılmayan: ${unused.join(", ") || "yok"})`, unused.length === 0);
  check("js/topics-modal.js: rozet sınıfı dilden bağımsız anahtardan (topicCategoryKeys), metin topicCategoryLabel'dan; eski Türkçe-etiket eşlemesi (badgeClassFor) kalmadı", /topicCategoryKeys\(topic\)/.test(modal) && /topic-badge--\$\{key\}/.test(modal) && /topicCategoryLabel\(key\)/.test(modal) && !/badgeClassFor/.test(modal));

  const panel = read("js", "ayah-panel.js");
  const fn = /function ayahTopicsRowHTML\([\s\S]*?\n\}\n/.exec(panel);
  check("js/ayah-panel.js: ayahTopicsRowHTML etiketi t(\"topics.label\") ile, sıralama arayüz diliyle (getLang), sabit 'tr' ve 'Konular' yok", !!fn && /t\("topics\.label"\)/.test(fn[0]) && /localeCompare\(b\.name, lang\)/.test(fn[0]) && /getLang\(\)/.test(fn[0]) && !/"tr"/.test(fn[0]) && !/>Konular</.test(fn[0]));

  const topicsJs = code("topics.js");
  check("js/topics.js: iki dosya createLangData ile bağlı, doğrudan fetch ve üst düzey let yok", /createLangData\(\{ tr: "data\/topics-tr\.json", en: "data\/topics-en\.json" \}\)/.test(topicsJs) && !/\bfetch\(/.test(topicsJs) && !/^(let|var) /m.test(topicsJs));
  check("js/topics.js: kategori etiketleri t() ile (topics.ontology / thematic / general), Türkçe sabit metin kalmadı", ["topics.ontology", "topics.thematic", "topics.general"].every((k) => topicsJs.includes(`t("${k}")`)) && !/["']Ontoloji["']|["']Tematik["']|["']Genel["']/.test(topicsJs));

  // Arama ilk ekranındaki çipler arayüz diline göre kurulur: popularTopics() (dile göre liste) çipleri üretir, Türkçe sabit liste doğrudan değil.
  const aramaCode = code("arama.js");
  check("js/arama.js: ilk ekran konu çipleri popularTopics() ile kuruluyor (arayüz diline göre); Türkçe sabit listeyi doğrudan dolaşan kod yok (yorumlar hariç)", /\$\{popularTopics\(\)\.map\(/.test(aramaCode) && !/\bPOPULAR_TOPICS\s*\.\s*(map|forEach|filter|slice|some|every)\(|\bof\s+POPULAR_TOPICS\b|\bPOPULAR_TOPICS\[/.test(aramaCode));

  // Arama çipleri: iki dilde aynı altı konu
  useLang("tr");
  const idxTr = buildTopicsSearchIndex(dataTr);
  useLang("en");
  const idxEn = buildTopicsSearchIndex(data);
  const idsTr = POPULAR_TOPICS.map((name) => (findTopicByName(idxTr, name) || {}).id);
  const idsEn = POPULAR_TOPICS_EN.map((name) => (findTopicByName(idxEn, name) || {}).id);
  check(`arama çipleri: Türkçe ve İngilizce adlar aynı altı konu kimliğine gidiyor (${idsTr.join(",")}), her biri kendi dilinin dizininde bulunuyor`, same(idsTr, idsEn) && idsTr.every(Number.isInteger) && same(idsTr, [1651, 1038, 1412, 1701, 1881, 15]), `${idsTr} / ${idsEn}`);
  check("popularTopics: dile göre liste (varsayılan arayüz dili; dili olmayan Türkçe)", popularTopics("tr") === POPULAR_TOPICS && popularTopics("en") === POPULAR_TOPICS_EN && popularTopics("xx") === POPULAR_TOPICS && popularTopics() === POPULAR_TOPICS_EN);
  useLang("tr");
  check("popularTopics() argümansız: Türkçe arayüzde Türkçe liste", popularTopics() === POPULAR_TOPICS && POPULAR_TOPICS.length === POPULAR_TOPICS_EN.length);

  useLang("en");
  const found = searchTopics(idxEn, tokenize("patience")).items;
  check("İngilizce dizinde arama: 'patience' -> Patience (1651) en üstte, kategori etiketleri İngilizce", found.length > 0 && found[0].id === 1651 && same(found[0].categories, ["General"]), JSON.stringify(found[0]));
  const purification = searchTopics(idxEn, tokenize("purification")).items.find((r) => r.id === 1678);
  check("İngilizce dizinde arama: 'purification' -> 1678, tematik: ['Thematic']", !!purification && same(purification.categories, ["Thematic"]));
  // Dizin adları büyük/küçük harf ve noktalamadan arındırıp tekilleştiriyor, aynı adlıdan en çok ayetlisini (eşitse küçük kimlikliyi) tutuyor.
  const uniqueAyahs = (id) => new Set(byId.get(id).ayahs.match(/\d+:\d+/g) || []).size;
  const josephWinner = uniqueAyahs(2264) > uniqueAyahs(826) ? 2264 : 826;
  const distinctNames = new Set(data.map((r) => r.name)).size;
  check(`İngilizce dizin: Joseph (826 / 2264) tekilleştiriliyor, en çok ayetli kayıt (${josephWinner}) kalıyor; satır sayısı ${idxEn.rows.length} <= ${distinctNames} ayrı ad`, findTopicByName(idxEn, "Joseph").id === josephWinner && idxEn.rows.length <= distinctNames && idxEn.rows.length > 2300);
  useLang("tr");
}

// ---- (10) Betik ve belgeler -----------------------------------------------------------------------------------------------------

{
  const tool = read("tools", "build_topics_en.py");
  const sourceHash = /^SOURCE_SHA256 = "([0-9a-f]{64})"/m.exec(tool);
  check("tools/build_topics_en.py: SOURCE_SHA256 (topics.db'nin özeti) tanımlı", !!sourceHash);
  const columns = /^COLUMNS = \[([^\]]*)\]/m.exec(tool);
  const toolColumns = columns ? [...columns[1].matchAll(/"(\w+)"/g)].map((m) => m[1]) : [];
  check("tools/build_topics_en.py: COLUMNS listesi bu testteki on iki anahtarla aynı (iki yazım ayrışmasın)", same(toolColumns, COLUMNS), toolColumns.join(","));
  check("tools/build_topics_en.py: Türkçe dosyanın adını anmıyor (rehberde Türkçe dosyanın betiği yok; test/mimari_rehber_test.mjs bunu denetliyor)", !tool.includes("topics-tr.json"));

  const flat = (value) => value.replace(/\s+/g, " "); // belgelerdeki cümleler satır sonlarında kırılıyor: boşluk dizileri tek boşluk sayılır
  const toolFlat = flat(tool);
  check("tools/build_topics_en.py: başındaki açıklama 68 adda satır sonu / sekme, iki adda sondaki boşluk diyor (belge ve çıktı sayıları 70 ad ile aynı)", /68 names carry line breaks/.test(toolFlat) && /two \("Joseph " and "Anti-terrorism law "\) end in a space/.test(toolFlat));

  // Dürüstlük: kaynak ve izin durumu bu veride doğrulanmadı. Belge bunu söylemeyi bırakırsa (durum sessizce "Doğrulandı"ya çevrilirse, QUL'un lisans
  // cümlesi, Clear Quran uyarısı ya da yazım hataları silinirse, özetler eskirse) test kırılır; durumu değiştirmek bilinçli bir karar olmalı.
  const sources = read("VERI_KAYNAKLARI.md");
  const section = (n, title) => {
    const m = new RegExp(`^## ${n}\\. ${title}\\s*$([\\s\\S]*?)(?=^## \\d+\\. )`, "m").exec(sources);
    return m ? m[1] : "";
  };
  const sec6 = section(6, "Konu Fihristi");
  const sec6Flat = flat(sec6);
  check("VERI_KAYNAKLARI.md: '6. Konu Fihristi' bölümü ve 'İngilizce dosya' alt bölümü var", sec6 !== "" && sec6.includes("**İngilizce dosya (`data/topics-en.json`)**"));
  const outputHash = sha256(readBuf("data", "topics-en.json"));
  check(`VERI_KAYNAKLARI.md: bölüm 6 ${FILE}'ın bugünkü SHA-256 özetini taşıyor (dosya değişirse kaynak ve izin durumu yeniden gözden geçirilmeli); beklenen ${outputHash}`, sec6.includes(outputHash));
  check("VERI_KAYNAKLARI.md: bölüm 6 üretici betiğin kaynak özetini (topics.db'nin SHA-256'sı), topics.db.zip'in SHA-256'sını ve QUL'un MD5'ini taşıyor", !!sourceHash && sec6.includes(sourceHash[1]) && sec6.includes("836ad98b66736b576c2316e2c0a7a11b7a2f48f6b07ff0cdcf3fb15d574d2e11") && sec6.includes("ca782ce127b5e3d35d8096a67fd7fdc4") && tool.includes("ca782ce127b5e3d35d8096a67fd7fdc4"));
  const QUL_SENTENCE = "We have not confirmed the licence of this resource yet";
  check("VERI_KAYNAKLARI.md: bölüm 6, QUL sayfasını (ayah-topics/45), lisans alanını ('Not yet confirmed') ve QUL'un lisans cümlesinin iki tarihli okumasını (2026-12-06, 2026-11-14) taşıyor", sec6.includes("ayah-topics/45") && sec6.includes("Not yet confirmed") && sec6Flat.includes(QUL_SENTENCE) && sec6Flat.includes("We don't have copyright information for this resource.") && sec6.includes("2026-12-06") && sec6.includes("2026-11-14"));
  check("VERI_KAYNAKLARI.md: bölüm 6, Clear Quran uyarısını (tematik adlar ve açıklamalar Clear Quran'ın sözcükleri olabilir, yeniden kullanım lisansı bulunamadı) ve ontolojinin Corpus koşulunu anıyor", /Clear Quran/.test(sec6) && sec6Flat.includes("izin veren bir lisans bulunamadı") && /Quranic Arabic Corpus/.test(sec6) && /GNU GPL v3/.test(sec6));
  // Bölümün Türkçe dosya kısmı da aynı cümleyi içerdiğinden, İngilizce dosya alt bölümünün KENDİ hak cümlesi ayrıca sabitleniyor.
  const en6Flat = flat(sec6.slice(sec6.indexOf("**İngilizce dosya (`data/topics-en.json`)**")));
  check("VERI_KAYNAKLARI.md: bölüm 6, İngilizce dosya alt bölümünün 'Haklar' maddesi: dosya QUL'un metni (çeviri değil), ontoloji için Corpus koşulları; tematik adlar Clear Quran'ın sözcükleri olabilir ve yeniden kullanıma izin veren lisans bulunamadı (açık iş 3 ve 12), genel konuların kaynağı belirtilmemiş", en6Flat.includes("Bu dosya bir çeviri değil, QUL'un metninin kendisidir") && en6Flat.includes("Corpus'un koşulları (GNU GPL v3, atıf) geçerli sayıldı") && en6Flat.includes("Clear Quran'ın kendi sözcükleri olabilir ve yeniden kullanıma izin veren bir lisans bulunamadı (açık iş 3 ve 12)") && en6Flat.includes("Genel konuların kaynağı belirtilmemiş"));
  check("VERI_KAYNAKLARI.md: bölüm 6, indirilen veritabanının gerçek on iki sütununu yazıyor ve QUL sayfasının belgelediği sütunlarla uyuşmadığını söylüyor", sec6Flat.includes(COLUMNS.join(", ")) && sec6Flat.includes("uyuşmuyor"));
  const wikiNull = data.filter((r) => r.wiki_link === null).length;
  const wikiSet = data.length - wikiNull;
  check(`VERI_KAYNAKLARI.md: bölüm 6, wiki_link sayıları verideki gibi (${wikiNull} boş, ${wikiSet} şemasız bağlantı); bağlantıların hiçbiri şema taşımıyor`, sec6Flat.includes(`${wikiNull} boş, ${wikiSet} şemasız bağlantı`) && data.every((r) => r.wiki_link === null || !/^[a-z][a-z0-9+.-]*:/i.test(r.wiki_link)));
  check("VERI_KAYNAKLARI.md: bölüm 6, temizlenen ad sayısını yazıyor (68 adda satır sonu ve sekme, iki adda sondaki boşluk, toplam 70 ad)", sec6Flat.includes("68 adda") && sec6Flat.includes("70 ad;") && sec6Flat.includes('iki adda ("Joseph ", "Anti-terrorism law ")'));
  const named = new Map();
  for (const r of data) named.set(r.name, [...(named.get(r.name) || []), r.topic_id]);
  const dupText = [...named].filter(([, ids]) => ids.length > 1).map(([name, ids]) => `${name}: ${ids.join(" ve ")}`);
  check(`VERI_KAYNAKLARI.md: bölüm 6, ada göre yinelenen üç adı kimlikleriyle anıyor (${dupText.join("; ")})`, dupText.length === 3 && dupText.every((s) => sec6Flat.includes(s)), dupText.filter((s) => !sec6Flat.includes(s)).join(" | "));
  check("VERI_KAYNAKLARI.md: bölüm 6, QUL'un yazım hatalarını verideki kimlikleriyle anıyor (\"Issac\" 2307, \"Muhammd\" 2350, boşluksuz parantez 2284, 2314) ve bilerek düzeltilmediğini söylüyor", sec6Flat.includes('"Issac" (2307)') && sec6Flat.includes('"Muhammd" (2350)') && sec6Flat.includes("2284") && sec6Flat.includes('2314: ad "Job the Baptist (ﷺ)"') && byId.get(2284).name === "Prophets(25 mentioned by name)" && sec6Flat.includes("hiçbiri bilerek düzeltilmedi"));
  const salla = data.filter((r) => r.name.includes("\ufdfa")).length;
  check(`VERI_KAYNAKLARI.md: bölüm 6, özel karakterleri anıyor (${salla} adda ﷺ U+FDFA, 2379'da U+2C6B) ve görünümün cihazın yazı tipine bağlı olduğunu söylüyor`, sec6Flat.includes(`${salla} adda ﷺ işareti (U+FDFA)`) && sec6Flat.includes("2379'un adı") && sec6Flat.includes("U+2C6B") && sec6Flat.includes("cihazın yazı tipine bağlı"));

  const row = /^\| `data\/topics-en\.json` \|([^|\n]*)\|([^|\n]*)\|([^|\n]*)\|\s*$/m.exec(sources);
  check("VERI_KAYNAKLARI.md: özet tabloda data/topics-en.json satırı var (4 hücre)", !!row);
  const status = row ? row[3].trim() : "";
  check(`VERI_KAYNAKLARI.md: data/topics-en.json durumu "Kısmen doğrulandı" ile başlıyor (kaynak ve izin doğrulanamadığı sürece "Doğrulandı" olamaz): "${status.slice(0, 40)}"`, status.startsWith("Kısmen doğrulandı"));
  check("VERI_KAYNAKLARI.md: özet tablodaki durum, ontolojinin GPL v3 + atıf şartını, QUL'un lisans sayfasını ve tematik / genel için 'Doğrulanamadı' ile Clear Quran uyarısını anıyor", /GPL v3/.test(status) && /lisans/.test(status) && /Doğrulanamadı/.test(status) && /Clear Quran/.test(status));
  const sec11 = section(11, "Açık işler");
  check("VERI_KAYNAKLARI.md: bölüm 11, 12. açık iş data/topics-en.json'ı anıyor (haklar, ontoloji / Corpus, yazım hataları, açık düzeltme tablosu)", /^12\. `data\/topics-en\.json`/m.test(sec11) && flat(sec11).includes("düzeltme tablosu") && /Corpus/.test(sec11.slice(sec11.indexOf("12. `data/topics-en.json`"))));

  for (const name of ["README.md", "README.tr.md"]) {
    const readme = read(name);
    check(`${name}: data/topics-en.json'ı, Clear Quran uyarısını ve VERI_KAYNAKLARI.md'yi anıyor`, readme.includes("data/topics-en.json") && /Clear Quran/.test(readme) && readme.includes("VERI_KAYNAKLARI.md"));
  }

  const dev = flat(read("GELISTIRICI.md"));
  check("GELISTIRICI.md: lisans açık işlerinde 12. madde data/topics-en.json'ı anıyor; 'Bilinen sınırlar' gözden geçirilmediğini, yazım hatalarını ve U+FDFA / U+2C6B'yi söylüyor; 'Veriyi güncellemek' üretici betiğin komutunu veriyor", /12\. İngilizce Konu Fihristi \(`data\/topics-en\.json`\)/.test(dev) && dev.includes("bir insan tarafından gözden geçirilmedi") && dev.includes('("Issac", "Muhammd"') && dev.includes("U+FDFA") && dev.includes("U+2C6B") && dev.includes("python3 -I tools/build_topics_en.py /yol/topics.db"));
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (${FILE}: ${data.length} konu; biçim, Türkçe dosyayla yapı eşitliği, bütünlük, adlar, örnekler, etiketler, dile göre yükleme, konu penceresi iki dilde, kablolar, betik ve belgeler; ${checks} kontrol).`);
}
