// İngilizce meal: data/meal-en.json (QuranEnc.com "english_saheeh", sürüm 1.1.2; tools/build_meal_en.py ile üretildi), js/meal.js'in
// dile göre yüklemesi ve dipnot / atıf çizimi. Regresyon kontrolü.
//
// Neden var: js/meal.js artık arayüz diline göre ayrı bir dosya yüklüyor (data/meal.json ya da data/meal-en.json) ve İngilizce metni
// QuranEnc'in şartlarına göre gösteriyor: metne dokunulmaz, dipnotlar metnin altında, yayıncı + kaynak + sürüm her metnin altında.
// İngilizce dosya Türkçe dosyayla aynı biçimde okunuyor, iki eklemeyle (bir ayette `f` dipnotları, dosyanın başında `_info`); ayet paneli,
// Konu Fihristi ve Sure Bilgisi aynı render işlevini kullanıyor ve arama dosyayı henüz İngilizce okumuyor. Veri başka bir CSV'den yeniden
// üretilirse, ya da biri atıf satırını / dipnotları / sürümü bozarsa burada kırılır.
//
// Burada kontrol edilenler:
//   (1) Biçim: dosya `JSON.stringify(veri)` ile bayt bayt aynı; ilk anahtar "_info", sonra data/ayahs.json'daki sırayla 6236 "sure:ayet"
//       anahtarı; her kaydın yalnızca `t` (ve varsa `f`) anahtarı; `_info` QuranEnc'in bilgi bloğu, karakter karakter;
//   (2) Bütünlük: metindeki her "[n]" işaretinin dipnotu ve her dipnotun işareti var, numaralar kitap boyunca artıyor (2'den 2017'ye,
//       1904 dipnot, 1613 dipnotlu ayet); kenar boşluğu yok; ASCII dışı karakterler TAM OLARAK bilinen on altı karakter (ﷺ U+FDFA ve
//       çeviri işaretleri dahil); tek denetim karakteri QuranEnc'in 4:12 dipnotundaki satır sonu; bilinen örnekler (1:1, 1:2, 3:32, 112:1)
//       QuranEnc'in yazdığı gibi duruyor (3:32 "you": QUL'un "they"i değil; bilerek değiştirilmedi, bkz. VERI_KAYNAKLARI.md);
//   (3) Özetler: veri dosyasının ve kaynak CSV'nin SHA-256'sı hem burada, hem betikte, hem VERI_KAYNAKLARI.md'de aynı; sürüm ve tarih
//       betikte, atıfta ve bilgi bloğunda aynı;
//   (4) js/meal.js çizimi: 1:1 baytı baytına beklenen HTML; atıf satırı QuranEnc'in 2026-12-14'te istediği ve proje sahibinin
//       2026-12-19'da onayladığı sözcüklerle ("English Translation - Noor International Center · Source: QuranEnc.com · Version 1.1.2";
//       "Source: " bağlantının dışında; eski "Saheeh International" ve "via" yok); her ayette işaret / dipnot / atıf sayıları;
//       bilinmeyen "[7]" ve "[All]" yerinde kalıyor; kaçış (metin ve dipnot); boş metin iletisi iki dilde; getMealNotes / getMealText /
//       mealCredit sözleşmesi; TÜRKÇE ÇIKTI DEĞİŞMEDİ (6236 ayetin hepsi eski biçimle aynı, dipnotsuz ve bağlantısız);
//   (5) Dile göre yükleme (sahte fetch): her dosya bir kez iniyor, diller karışmıyor, açık dil argümanı arayüz dilini eziyor;
//   (6) Kaynak bağlantıları: js/meal.js createLangData ile bağlı; ayet paneli, konu penceresi ve Sure Bilgisi dipnotları okuyup
//       çiziyor; arama şimdilik Türkçe meal dosyasını istiyor (js/app.js) ve mealEntries İngilizce dosyaya hazır; metin tabloları,
//       CSS kuralları;
//   (6b) Konu penceresi, meal dosyası henüz yüklenmemişken (aramadan açılış, İngilizce arayüz): gerçek <topics-modal> bloğu, gerçek
//       konu verisi ve gerçek meal çizimi, denetimli sahte fetch ile: yükleniyor satırı, dosya gelince ayetler (gövde baştan
//       kurulmadan), indirme hatası (HTTP ve ağ) ve yeniden deneme, konu değiştirme ve pencere kapanması sırasında yükleme,
//       sure/ayet sırası, Türkçede aynı yol;
//   (7) Betik ve belgeler: tools/build_meal_en.py'nin sabitleri; VERI_KAYNAKLARI.md (özet tablo "Kısmen doğrulandı", bölüm 3, bölüm 10
//       satırı, açık iş 13, bölüm 13), iki README, GELISTIRICI.md ve ARCHITECTURE.md'nin bu dosya ve veriyle tutarlılığı. Belgeler
//       "doğrulandı" demeye başlarsa ya da dürüstlük cümlelerini ("V1.1.3" etiketi, çevirmen adı, QuranEnc'in yanıtı, atıf satırının o yanıta göre yazıldığı)
//       silerse test kırılır; durumu değiştirmek bilinçli bir karar olmalı.
//
// NOT: bunlar biçim, bütünlük ve kablo denetimleridir; İngilizce metnin DOĞRULUĞUNU (anlam, yazım) denetlemez. QuranEnc'in sürüm
// etiketi (listesinde V1.1.3, indirilen dosya ve geliştirici bölümündeki en son dosya 1.1.2) bu testle ÇÖZÜLMEZ, yalnızca belgede
// açık tutulur.
//
//   node meal_en_test.mjs

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { escapeHtml } from "../js/html.js";
import { setLang, t } from "../js/i18n.js";
import { createLangData } from "../js/lang-data.js";
import { getCachedMealData, getMealNotes, getMealText, isMealDataReady, loadMealData, mealCredit, renderMealHTML } from "../js/meal.js";
import { mealEntries } from "../js/search.js";
import { STRINGS_EN } from "../js/strings-en.js";
import { STRINGS_TR } from "../js/strings-tr.js";
import { surahName } from "../js/surah-names.js";
import {
  getTopicsIndex,
  loadTopicsData,
  markArabicSpans,
  markTopicLinks,
  parseAyahsField,
  parseRelatedTopicsField,
  topicCategoryKeys,
  topicCategoryLabel,
} from "../js/topics.js";
import { realLoadingHTML } from "./uygulama_kaynagi.mjs";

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
const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");
// Bir js/ dosyasının kodu: yorum satırları atılmış (belge yorumları "wm-fn-ref" gibi adları anabilir).
const code = (file) => read("js", file).split("\n").filter((line) => !/^\s*\/\//.test(line)).join("\n");
const list = (items, max = 12) => items.slice(0, max).join(", ") + (items.length > max ? ` … (+${items.length - max})` : "");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Belgelerdeki cümleler satır sonlarında kırılıyor: boşluk dizileri tek boşluk sayılır.
const flat = (value) => value.replace(/\s+/g, " ");
// Her dil testi başında/sonunda Türkçeye döner: bu modülün durumu (dil, önbellek) sonraki bölümlere sızmasın.
const useLang = (lang) => setLang(lang, { doc: null, persist: false });
// js/html.js'in escapeHtml'inin bağımsız yazımı: beklenen HTML'i kod yolundan değil buradan kuruyoruz.
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sectionOf = (md, num) => md.split(/^(?=## )/m).find((p) => p.startsWith(`## ${num}. `)) || "";

const FILE = "data/meal-en.json";
const FILE_TR = "data/meal.json";
const DATA_SHA256 = "7127613d5fe6511cb6175648660973ef16b7bf1a01d2eecebe86e839fa224365";
const CSV_SHA256 = "6029cb17db0365e93856f2fec15561db64f3609dba90e28c72358ce71cacbc5e";
const CREDIT = { name: "English Translation - Noor International Center", source: "QuranEnc.com", url: "https://quranenc.com/en/browse/english_saheeh", version: "1.1.2" };
// QuranEnc'in 2026-12-14 tarihli yanıtının istediği, proje sahibinin 2026-12-19'da onayladığı satır. Sözcükler bir kez de düz metin olarak
// yazılı: CREDIT_LINE koddaki şablonla aynı yolla kurulduğundan şablonun kendisini tek başına doğrulamaz.
const CREDIT_APPROVED = "English Translation - Noor International Center · Source: QuranEnc.com · Version 1.1.2";
const CREDIT_LINE = `${CREDIT.name} · Source: ${CREDIT.source} · Version ${CREDIT.version}`;
const TURKISH_SOURCE = "Elmalılı Muhammed Hamdi Yazır";
const INFO = [
  "Translation Info:",
  "#---------------------------",
  "# Translation of the meanings of the Noble Qur'an",
  "# Language: English",
  "# Translation ID: english_saheeh",
  "# Source: https://quranenc.com",
  "# URL: https://quranenc.com/en/browse/english_saheeh",
  "# Last update: 2025-06-24 16:37:27 (v1.1.2-csv.1)",
  "# Check for updates: https://quranenc.com/check/english_saheeh/v1.1.2-csv.1",
  "# PLEASE DON'T REMOVE THIS IMPORTANT INFORMATION!",
  "#---------------------------",
].join("\r\n");

const raw = read("data", "meal-en.json");
const data = JSON.parse(raw);
const dataTr = JSON.parse(read("data", "meal.json"));
const ayahCounts = JSON.parse(read("data", "ayahs.json"));
const expectedKeys = [];
for (const surah of Object.keys(ayahCounts).map(Number).sort((a, b) => a - b)) {
  for (let ayah = 1; ayah <= ayahCounts[surah].length; ayah++) expectedKeys.push(`${surah}:${ayah}`);
}
const keys = Object.keys(data);
const entries = keys.slice(1).map((k) => [k, data[k]]);
const markers = (text) => [...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
const noteNumbers = (entry) => (entry.f ? Object.keys(entry.f).map(Number) : []);
const [surahOf, ayahOf] = [(k) => Number(k.split(":")[0]), (k) => Number(k.split(":")[1])];

// ---- (1) Biçim ------------------------------------------------------------------------------------------------------------------

check(`${FILE}: JSON.stringify(veri) ile bayt bayt aynı (sıkı yazım, sonda satır sonu yok; tools/build_meal_en.py'nin yazımı)`, JSON.stringify(data) === raw);
check(`data/ayahs.json: ${expectedKeys.length} ayet (karşılaştırma anlamlı)`, expectedKeys.length === 6236);
check(`${FILE}: ilk anahtar "_info", sonra data/ayahs.json'daki sırayla ${expectedKeys.length} "sure:ayet" anahtarı (eksik ya da fazla ayet yok)`, keys[0] === "_info" && same(keys.slice(1), expectedKeys), `${keys.length} anahtar; ilk fark: ${keys.slice(1).find((k, i) => k !== expectedKeys[i])}`);
check(`${FILE_TR}: anahtarlar aynı ${expectedKeys.length} ayet, aynı sıra, "_info" yok (iki dosya aynı kodla okunuyor)`, same(Object.keys(dataTr), expectedKeys));

{
  const bad = entries.filter(([, v]) => {
    const ks = Object.keys(v);
    const keysOk = (ks.length === 1 && ks[0] === "t") || (ks.length === 2 && ks[0] === "t" && ks[1] === "f");
    const notesOk = v.f === undefined || (v.f !== null && typeof v.f === "object" && !Array.isArray(v.f) && Object.keys(v.f).length > 0 && Object.entries(v.f).every(([n, x]) => /^\d+$/.test(n) && typeof x === "string" && x.length > 0));
    return !(keysOk && typeof v.t === "string" && v.t.length > 0 && notesOk);
  }).map(([k]) => k);
  check(`her kaydın yalnızca "t" (dolu metin) ve varsa "f" ({ numara: dolu metin }) anahtarı var: bozuk ${bad.length}`, bad.length === 0, list(bad));
  const trBad = Object.entries(dataTr).filter(([, v]) => !(Object.keys(v).length === 1 && typeof v.t === "string" && v.t.length > 0)).map(([k]) => k);
  check(`${FILE_TR}: her kaydın yalnızca "t" anahtarı var (Türkçe dosyada dipnot ve "_info" yok): bozuk ${trBad.length}`, trBad.length === 0, list(trBad));
}
check(`_info: QuranEnc'in bilgi bloğu karakter karakter (şart: çeviri bilgisi belgede korunacak; satır sonları \\r\\n)`, data._info === INFO, JSON.stringify(data._info));

// ---- (2) Bütünlük ---------------------------------------------------------------------------------------------------------------

{
  const mismatch = entries.filter(([, v]) => !same(markers(v.t), noteNumbers(v))).map(([k]) => k);
  check(`metindeki "[n]" işaretleri ayetin dipnot numaralarıyla birebir aynı (sırası da): bozuk ${mismatch.length}`, mismatch.length === 0, list(mismatch));
  const all = entries.flatMap(([, v]) => noteNumbers(v));
  const rising = all.every((n, i) => i === 0 || n > all[i - 1]);
  check(`dipnot numaraları kitap boyunca artıyor (sure ya da ayet başına yeniden başlamıyor): ${all.length} dipnot, ilk ${all[0]}, son ${all[all.length - 1]}`, rising && all.length === 1904 && all[0] === 2 && all[all.length - 1] === 2017);
  const present = new Set(all);
  const skipped = [];
  for (let n = 2; n <= 2017; n++) if (!present.has(n)) skipped.push(n);
  const gaps = skipped.filter((n, i) => i === 0 || n !== skipped[i - 1] + 1).length;
  check(`2'den 2017'ye atlanan numaralar: ${skipped.length} numara, ${gaps} yerde (numara dipnotun kimliği, sıra numarası değil)`, skipped.length === 112 && gaps === 111);
  check("1613 ayette dipnot var", entries.filter(([, v]) => v.f).length === 1613);
  check("dipnotlu ilk ayet 1:1 (2, 3), son dipnotlu ayet 112:1 (2011)", same(noteNumbers(data["1:1"]), [2, 3]) && same(noteNumbers(data["112:1"]), [2011]));

  const edge = [];
  for (const [k, v] of entries) {
    if (v.t !== v.t.trim()) edge.push(`${k}:t`);
    for (const [n, x] of Object.entries(v.f || {})) if (x !== x.trim()) edge.push(`${k}:f${n}`);
  }
  check(`metinlerde ve dipnotlarda baştaki / sondaki boşluk yok: ${edge.length}`, edge.length === 0, list(edge));

  const control = [];
  for (const [k, v] of entries) {
    if (/[\u0000-\u001f\u007f]/.test(v.t)) control.push(`${k}:t`);
    for (const [n, x] of Object.entries(v.f || {})) if (/[\u0000-\u001f\u007f]/.test(x)) control.push(`${k}:f${n}:${JSON.stringify(x.match(/[\u0000-\u001f\u007f]/)[0])}`);
  }
  check('tek denetim karakteri: QuranEnc\'in 4:12 dipnotunun (167) ortasındaki satır sonu ("\\n"); metinler ve öbür dipnotlar temiz', same(control, ['4:12:f167:"\\n"']), control.join(", "));

  const hex = (c) => c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
  const setOf = (strings) => [...new Set(strings.flatMap((s) => [...s].filter((c) => c.charCodeAt(0) > 127)))].map(hex).sort();
  const texts = entries.map(([, v]) => v.t);
  const notes = entries.flatMap(([, v]) => Object.values(v.f || {}));
  const KNOWN = ["0100", "0101", "012B", "016B", "02BF", "1E0D", "1E24", "1E25", "1E62", "1E63", "1E6C", "1E6D", "1E93", "2013", "2019", "FDFA"];
  check(`metinlerde ASCII dışı karakterler TAM OLARAK bilinen on altı (Ā ā ī ū ʿ ḍ Ḥ ḥ Ṣ ṣ Ṭ ṭ ẓ – ’ ﷺ): ${setOf(texts).join(" ")}`, same(setOf(texts), KNOWN));
  check(`dipnotlarda ASCII dışı karakterler bilinen on altıdan "–" (U+2013) hariç on beşi`, same(setOf(notes), KNOWN.filter((h) => h !== "2013")));
  const salawat = [...texts, ...notes].join("").split("ﷺ").length - 1;
  check(`"ﷺ" (U+FDFA) 145 yerde (36 metinde, 109 dipnotta): ${salawat}; görünümü cihazın yazı tipine bağlı (GELISTIRICI.md, "Bilinen sınırlar")`, salawat === 145);
  const lengths = [texts.join("").length, notes.join("").length];
  check(`toplam uzunluk: metin ${lengths[0]}, dipnot ${lengths[1]} (UTF-16 birimi; QuranEnc CSV'sinin karakter sayısıyla aynı)`, lengths[0] === 881726 && lengths[1] === 131176);
}

// Bilinen örnekler QuranEnc'in yazdığı gibi (hiçbir şey düzeltilmedi, eklenmedi, silinmedi).
check("1:1 QuranEnc'in yazdığı gibi", data["1:1"].t === "In the name of Allāh,[2] the Entirely Merciful, the Especially Merciful.[3]" && data["1:1"].f["2"].startsWith("Allāh is a proper name belonging only to the one Almighty God") && data["1:1"].f["3"].startsWith("Ar-Raḥmān and ar-Raḥeem are two names of Allāh"));
check('1:2 çevirmenin köşeli parantezli eklemeleri ("[All]", "[due]") ve tek dipnot (4) duruyor', data["1:2"].t === "[All] praise is [due] to Allāh, Lord[4] of the worlds -" && same(noteNumbers(data["1:2"]), [4]));
check('3:32 QuranEnc\'in yazdığı gibi: "you turn away" (QUL\'daki üç kopya "they turn away" diyor; şart gereği DEĞİŞTİRİLMEDİ, QuranEnc\'e 2026-12-13\'te bildirildi: VERI_KAYNAKLARI.md, açık iş 13)', data["3:32"].t === 'Say, "Obey Allāh and the Messenger. But if you turn away - then indeed, Allāh does not like the disbelievers."' && data["3:32"].f === undefined);
check('112:1 numara 2011 (numara dipnotun kimliği: "[2011]" ayet 112:1\'in tek dipnotu)', data["112:1"].t === 'Say, "He is Allāh, [who is] One,[2011]' && data["112:1"].f["2011"].startsWith("Alone, without another, indivisible"));
check("4:12 ve 7:143 dipnotlu ayetler (QuranEnc ile QUL'un ayrıştığı iki yer) veride var", noteNumbers(data["4:12"]).length > 0 && noteNumbers(data["7:143"]).length > 0);

// ---- (3) Özetler ----------------------------------------------------------------------------------------------------------------

const tool = read("tools", "build_meal_en.py");
const toolSha = /^SOURCE_SHA256 = "([0-9a-f]{64})"/m.exec(tool);
const toolVersion = /^EXPECTED_VERSION = "([^"]+)"/m.exec(tool);
const toolUpdate = /^EXPECTED_LAST_UPDATE = "([^"]+)"/m.exec(tool);
const veri = read("VERI_KAYNAKLARI.md");
const sec3 = flat(sectionOf(veri, 3));
check(`${FILE}: SHA-256 ${DATA_SHA256.slice(0, 12)}… (değişirse VERI_KAYNAKLARI.md bölüm 3 de gözden geçirilmeli)`, sha256(fs.readFileSync(path.join(ROOT, FILE))) === DATA_SHA256);
check("tools/build_meal_en.py: SOURCE_SHA256 (CSV'nin özeti) bu testteki ve belgedeki değerle aynı", !!toolSha && toolSha[1] === CSV_SHA256 && sec3.includes(CSV_SHA256));
check(`VERI_KAYNAKLARI.md bölüm 3: ${FILE}'ın SHA-256'sı bu testteki değerle aynı`, sec3.includes(DATA_SHA256));
check("betikteki sürüm ve tarih (EXPECTED_VERSION, EXPECTED_LAST_UPDATE), atıftaki sürüm ve bilgi bloğundaki satır aynı", !!toolVersion && !!toolUpdate && toolVersion[1] === CREDIT.version && data._info.includes(`# Last update: ${toolUpdate[1]} (v${toolVersion[1]}-csv.`), `${toolVersion && toolVersion[1]} / ${toolUpdate && toolUpdate[1]}`);

// ---- (4) js/meal.js çizimi ------------------------------------------------------------------------------------------------------

{
  useLang("en");
  const note = (k, n) => data[k].f[n];
  const EXPECT_1_1 =
    `<p class="wm-meal-text">In the name of Allāh,<sup class="wm-fn-ref">2</sup> the Entirely Merciful, the Especially Merciful.<sup class="wm-fn-ref">3</sup></p>` +
    `<ol class="wm-meal-notes" aria-label="Footnotes"><li value="2">${esc(note("1:1", "2"))}</li><li value="3">${esc(note("1:1", "3"))}</li></ol>` +
    `<p class="wm-meal-source">${CREDIT.name} · Source: <a href="${CREDIT.url}" target="_blank" rel="noopener noreferrer">${CREDIT.source}</a> · Version ${CREDIT.version}</p>`;
  const text11 = getMealText(data, 1, 1);
  const notes11 = getMealNotes(data, 1, 1);
  check("getMealText: metin işaretleriyle geliyor ('[2]' ve '[3]' duruyor), getMealNotes: [{ n, text }] numara sırasıyla", text11 === data["1:1"].t && same(notes11, [{ n: 2, text: note("1:1", "2") }, { n: 3, text: note("1:1", "3") }]));
  check("getMealNotes: dipnotsuz ayette, bilinmeyen ayette ve veri yokken boş dizi", same(getMealNotes(data, 3, 32), []) && same(getMealNotes(data, 999, 1), []) && same(getMealNotes(null, 1, 1), []) && same(getMealNotes(dataTr, 1, 1), []) && same(getMealNotes({ "1:1": { t: "x" } }, 1, 1), []));
  check("getMealText: bilinmeyen ayet ve veri yokken boş metin", getMealText(data, 999, 1) === "" && getMealText(null, 1, 1) === "");
  check("renderMealHTML (İngilizce arayüz, dil verilmeden): 1:1 baytı baytına beklenen HTML (işaretler üst simge, dipnotlar numaralı liste, atıf satırı bağlantılı)", renderMealHTML(text11, notes11) === EXPECT_1_1, renderMealHTML(text11, notes11));
  check("renderMealHTML dil açıkça 'en' verilince aynı çıktı", renderMealHTML(text11, notes11, "en") === EXPECT_1_1);

  const { document } = new JSDOM(`<body>${EXPECT_1_1}</body>`).window;
  const sups = [...document.querySelectorAll(".wm-meal-text sup.wm-fn-ref")].map((el) => el.textContent);
  const items = [...document.querySelectorAll("ol.wm-meal-notes > li")].map((el) => el.getAttribute("value"));
  const link = document.querySelector(".wm-meal-source a");
  check("DOM: iki üst simge (2, 3), iki dipnot maddesi value 2 ve 3, metinde köşeli parantezli numara kalmadı", same(sups, ["2", "3"]) && same(items, ["2", "3"]) && !/\[\d+\]/.test(document.querySelector(".wm-meal-text").textContent));
  check("DOM: atıf bağlantısı QuranEnc.com, kaynağa gidiyor, yeni sekmede ve noopener noreferrer ile açılıyor; satırın metni belgedeki cümle", !!link && link.textContent === CREDIT.source && link.getAttribute("href") === CREDIT.url && link.getAttribute("target") === "_blank" && link.getAttribute("rel") === "noopener noreferrer" && document.querySelector(".wm-meal-source").textContent === CREDIT_LINE, document.querySelector(".wm-meal-source").textContent);
  const sourceEl = document.querySelector(".wm-meal-source");
  check(`atıf satırı onaylanan sözcüklerle, harfi harfine: "${CREDIT_APPROVED}" (şablondan kurulan CREDIT_LINE ve çizilen metin ikisi de bu)`, CREDIT_LINE === CREDIT_APPROVED && sourceEl.textContent === CREDIT_APPROVED, sourceEl.textContent);
  check("atıf satırı: 'Source: ' etiketi bağlantının hemen önünde ve bağlantının DIŞINDA; bağlantı yalnız 'QuranEnc.com'; sonrasında ' · Version 1.1.2'; iki orta nokta ayracı (U+00B7); satırda üç düğüm (metin, bağlantı, metin)", !!link && !!link.previousSibling && link.previousSibling.nodeType === 3 && link.previousSibling.textContent === `${CREDIT.name} · Source: ` && !!link.nextSibling && link.nextSibling.nodeType === 3 && link.nextSibling.textContent === ` · Version ${CREDIT.version}` && (sourceEl.textContent.match(/·/g) || []).length === 2 && sourceEl.childNodes.length === 3);
  check("atıf satırı: çeviri adı QuranEnc'in yayımladığı ad ve yayıncıyı (Noor International Center) içeriyor, 'Version 1.1.2' sonda; eski satırın sözcükleri ('Saheeh International', 'via', virgül, küçük harfli 'version') yok", sourceEl.textContent.startsWith("English Translation - Noor International Center") && sourceEl.textContent.includes("Noor International Center") && /Version 1\.1\.2$/.test(sourceEl.textContent) && !/Saheeh|\bvia\b|,|\bversion\b/.test(sourceEl.textContent));

  // Çeviri eklemeleri ve numarasız köşeli parantezler yerinde kalıyor; yalnızca dipnotu olan işaret üst simge oluyor.
  const html12 = renderMealHTML(getMealText(data, 1, 2), getMealNotes(data, 1, 2));
  check("1:2: '[All]' ve '[due]' (çevirmenin eklemeleri) olduğu gibi, yalnızca 'Lord[4]' üst simge", html12.startsWith('<p class="wm-meal-text">[All] praise is [due] to Allāh, Lord<sup class="wm-fn-ref">4</sup> of the worlds -</p>') && (html12.match(/<sup /g) || []).length === 1);
  const unknown = renderMealHTML("A[7] b[8]", [{ n: 8, text: "x" }], "en");
  check("dipnotu olmayan '[7]' yerinde kalıyor, '[8]' üst simge oluyor", unknown.startsWith('<p class="wm-meal-text">A[7] b<sup class="wm-fn-ref">8</sup></p><ol class="wm-meal-notes"') && unknown.includes('<li value="8">x</li>'));
  const bare = renderMealHTML("A[7]", [], "en");
  check("dipnotsuz ayette liste yok ama atıf var (atıf paragrafı 1:1'dekiyle aynı); '[7]' yerinde", !bare.includes("<ol") && bare.includes('<p class="wm-meal-text">A[7]</p>') && bare.endsWith(EXPECT_1_1.slice(EXPECT_1_1.indexOf('<p class="wm-meal-source">'))));

  // Kaçış: metin ve dipnot HTML olarak yorumlanmaz.
  const hostile = renderMealHTML('<b>x</b> & "y"[1]', [{ n: 1, text: "<img src=x onerror=alert(1)> & 'z'" }], "en");
  check("kaçış: metindeki ve dipnottaki <, >, &, tırnaklar kaçıyor (<b>, <img> oluşmuyor)", !hostile.includes("<b>") && !hostile.includes("<img") && hostile.includes("&lt;b&gt;x&lt;/b&gt; &amp; &quot;y&quot;") && hostile.includes("&lt;img src=x onerror=alert(1)&gt; &amp; &#39;z&#39;"), hostile);

  // Boş metin: iki dilde kendi iletisi.
  check("boş metin: İngilizce arayüzde 'No translation was found for this verse.'", renderMealHTML("", [], "en") === '<p class="wm-meal-empty">No translation was found for this verse.</p>' && renderMealHTML(undefined) === '<p class="wm-meal-empty">No translation was found for this verse.</p>');

  // Her ayet: üst simge, madde, atıf sayıları; kalan işaret yok.
  {
    let sup = 0;
    let li = 0;
    const bad = [];
    for (const [k, v] of entries) {
      const html = renderMealHTML(getMealText(data, surahOf(k), ayahOf(k)), getMealNotes(data, surahOf(k), ayahOf(k)));
      const supCount = (html.match(/<sup class="wm-fn-ref">/g) || []).length;
      const liCount = (html.match(/<li value="/g) || []).length;
      const noList = html.replace(/<ol[\s\S]*?<\/ol>/, "");
      const creditCount = (html.match(/<p class="wm-meal-source">/g) || []).length;
      const n = noteNumbers(v).length;
      sup += supCount;
      li += liCount;
      if (supCount !== n || liCount !== n || creditCount !== 1 || /\[\d+\]/.test(noList) || !html.includes(`>${CREDIT.source}</a> · Version ${CREDIT.version}</p>`) || html.includes("<ol") !== (n > 0)) bad.push(k);
    }
    check(`${entries.length} ayetin hepsi: üst simge sayısı = dipnot sayısı = madde sayısı, tek atıf satırı, işaret kalmadı, dipnotsuzda liste yok: bozuk ${bad.length}; toplam ${sup} üst simge, ${li} madde`, bad.length === 0 && sup === 1904 && li === 1904, list(bad));
  }

  // mealCredit
  const credit = mealCredit("en");
  check("mealCredit('en'): ad (QuranEnc'in yayımladığı ad), kaynak, adres ve sürüm bu testteki ve belgedeki değerler; ayrı bir yayıncı ya da çevirmen alanı yok", same(credit, CREDIT) && !("publisher" in credit) && !("translator" in credit), JSON.stringify(credit));
  let writable = true;
  try {
    credit.version = "9.9.9";
  } catch {
    writable = false;
  }
  check("mealCredit: her çağrı değiştirilebilir ayrı bir kopya veriyor (çağıran değiştirse de paylaşılan atıf bozulmuyor)", writable && credit !== mealCredit("en") && same(mealCredit("en"), CREDIT));
  check("mealCredit: Türkçe ve bilinmeyen dil için null (Türkçe metnin altında yalnızca çevirmenin adı var); dil verilmeyince arayüz dilini izliyor (şu an en)", mealCredit("tr") === null && mealCredit("xx") === null && same(mealCredit(), CREDIT));
  useLang("tr");
  check("mealCredit(): Türkçe arayüzde null", mealCredit() === null);

  // TÜRKÇE ÇIKTI DEĞİŞMEDİ: 6236 ayetin hepsi eski biçimle aynı.
  {
    const oldStyle = (text) => `<p class="wm-meal-text">${esc(text)}</p><p class="wm-meal-source">${TURKISH_SOURCE}</p>`;
    const bad = [];
    for (const k of expectedKeys) {
      const text = getMealText(dataTr, surahOf(k), ayahOf(k));
      if (renderMealHTML(text, getMealNotes(dataTr, surahOf(k), ayahOf(k))) !== oldStyle(text) || renderMealHTML(text, [], "tr") !== oldStyle(text)) bad.push(k);
    }
    check(`Türkçe çıktı değişmedi: ${expectedKeys.length} ayetin hepsi eski biçimle birebir aynı (yalnızca metin ve çevirmen adı; liste, üst simge, bağlantı yok): bozuk ${bad.length}`, bad.length === 0, list(bad));
    check("Türkçe boş metin iletisi", renderMealHTML("") === '<p class="wm-meal-empty">Bu ayet için meal bulunamadı.</p>' && renderMealHTML(null, [], "tr") === '<p class="wm-meal-empty">Bu ayet için meal bulunamadı.</p>');
    {
      const edge = expectedKeys.filter((k) => dataTr[k].t !== dataTr[k].t.trim());
      check(
        "getMealText kırpıyor: Türkçe dosyadaki sonunda boşluk (NBSP) kalan iki girdi (16:53, 87:14) kırpılı çıkıyor, tüm Türkçe ayetlerde sonuç `.t.trim()`; İngilizce dosyada kırpılacak bir şey yok (sonuç `.t`)",
        same(edge, ["16:53", "87:14"]) && expectedKeys.every((k) => getMealText(dataTr, surahOf(k), ayahOf(k)) === dataTr[k].t.trim()) && entries.every(([k, v]) => getMealText(data, surahOf(k), ayahOf(k)) === v.t),
        edge.join(", "),
      );
    }
    useLang("en");
    const sample = getMealText(dataTr, 1, 1);
    check("dil açıkça 'tr' verilince İngilizce arayüzde de Türkçe atıf (açık dil arayüz dilini eziyor)", renderMealHTML(sample, [], "tr") === oldStyle(sample));
    useLang("tr");
  }
}

// ---- (5) Dile göre yükleme (sahte fetch) ----------------------------------------------------------------------------------------

{
  const fetched = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    fetched.push(String(url));
    return { ok: true, json: async () => JSON.parse(read(...String(url).split("/"))) };
  };
  try {
    useLang("tr");
    check("başlangıç: hiçbir dosya yüklü değil (modül yüklenirken fetch yok)", !isMealDataReady("tr") && !isMealDataReady("en") && getCachedMealData() === null && fetched.length === 0);
    const tr = await loadMealData();
    check("Türkçe arayüz: argümansız loadMealData Türkçe dosyayı indiriyor (data/meal.json), İngilizceyi değil", same(fetched, [FILE_TR]) && Object.keys(tr).length === 6236 && tr._info === undefined && isMealDataReady() && getCachedMealData() === tr && !isMealDataReady("en"));

    useLang("en");
    check("dil değişince argümansız çağrılar İngilizce dosyayı bekler (henüz inmedi): yüklü değil, önbellek boş", !isMealDataReady() && getCachedMealData() === null && getCachedMealData("tr") === tr);
    const en = await loadMealData();
    check("İngilizce arayüz: argümansız loadMealData İngilizce dosyayı indiriyor (data/meal-en.json), Türkçe önbellek bozulmuyor", same(fetched, [FILE_TR, FILE]) && en._info === INFO && Object.keys(en).length === 6237 && getCachedMealData("tr") === tr && getCachedMealData() === en && getCachedMealData("en") === en);
    await Promise.all([loadMealData(), loadMealData("en"), loadMealData("tr")]);
    check("her dosya bir kez iniyor: yinelenen çağrılar (aynı anda ve sonra) yeniden indirmiyor", same(fetched, [FILE_TR, FILE]), fetched.join(", "));
    check("açık dil arayüz dilini eziyor: İngilizce arayüzde loadMealData('tr') Türkçe önbelleği veriyor", (await loadMealData("tr")) === tr && isMealDataReady("tr") && isMealDataReady("en") && isMealDataReady());
    check("diller karışmıyor: Türkçe 1:1 ile İngilizce 1:1 farklı metin, Türkçede dipnot ve '[n]' işareti yok", getMealText(tr, 1, 1) !== getMealText(en, 1, 1) && !/\[\d+\]/.test(getMealText(tr, 1, 1)) && getMealNotes(tr, 1, 1).length === 0 && getMealNotes(en, 1, 1).length === 2);
    useLang("tr");
    check("dil Türkçeye dönünce argümansız çağrılar Türkçe önbelleği veriyor (indirme yok)", getCachedMealData() === tr && fetched.length === 2);
  } finally {
    globalThis.fetch = realFetch;
    useLang("tr");
  }
}

// ---- (6) Kaynak bağlantıları ----------------------------------------------------------------------------------------------------

{
  const mealJs = code("meal.js");
  check("js/meal.js: iki dosya createLangData ile bağlı; doğrudan fetch ve üst düzey let yok", /const FILES = \{ tr: "data\/meal\.json", en: "data\/meal-en\.json" \};/.test(mealJs) && /createLangData\(FILES\)/.test(mealJs) && !/\bfetch\(/.test(mealJs) && !/^(let|var) /m.test(mealJs));
  check("js/meal.js: atıf bilgisi tek yerde (ENGLISH_CREDIT, dondurulmuş) ve bu testteki değerlerle aynı: ad, kaynak, adres, sürüm; yorumda 'henüz uymuyor' cümlesi kalmadı", /const ENGLISH_CREDIT = Object\.freeze\(\{/.test(mealJs) && Object.entries(CREDIT).every(([key, value]) => mealJs.includes(`${key}: "${value}"`)) && !read("js", "meal.js").includes("does not follow that wording yet") && !/^\s+publisher:/m.test(mealJs));
  check("js/meal.js: Türkçe çevirmen adı ve İngilizce arayüz metinleri t() ile (sabit 'Dipnotlar' / 'Footnotes' / 'bulunamadı' yok)", mealJs.includes(`const TURKISH_SOURCE_LABEL = "${TURKISH_SOURCE}";`) && /t\("meal\.notes"\)/.test(mealJs) && /t\("meal\.empty"\)/.test(mealJs) && !/Dipnotlar|Footnotes|bulunamadı|No translation/.test(mealJs));
  check("js/meal.js: dış bağlantı yeni sekmede noopener noreferrer ile", /target="_blank" rel="noopener noreferrer"/.test(mealJs));

  const panel = code("ayah-panel.js");
  check('js/ayah-panel.js: meal bölümü etiketi t("meal.label") ile, dipnotlar getMealNotes ile okunup renderMealHTML\'e veriliyor, sabit "Meal" etiketi kalmadı', /t\("meal\.label"\)/.test(panel) && /const mealNotes = getMealNotes\(mealData, ayah\.surah, ayah\.ayah\);/.test(panel) && /renderMealHTML\(mealText, mealNotes\)/.test(panel) && !/wm-section-label">Meal</.test(panel));
  check("js/topics-modal.js ve js/surahinfo-modal.js: ayet listelerinde meal dipnotlarıyla birlikte çiziliyor (getMealNotes -> renderMealHTML)", /renderMealHTML\(getMealText\(mealData, surah, ayah\), getMealNotes\(mealData, surah, ayah\)\)/.test(code("topics-modal.js")) && /renderMealHTML\(getMealText\(data, surah, a\), getMealNotes\(data, surah, a\)\)/.test(code("surahinfo-modal.js")));
  check("js/ayah-panel.js, js/topics-modal.js, js/surahinfo-modal.js: meal dosyasını dil argümanı vermeden (arayüz diliyle) istiyor", ["ayah-panel.js", "topics-modal.js", "surahinfo-modal.js"].every((f) => !/\b(?:getCachedMealData|loadMealData|isMealDataReady)\(\s*["'`]/.test(code(f))));
  check('js/app.js: arama şimdilik Türkçe meal dosyasını istiyor (loadMealData: () => loadMealData("tr")); İngilizce arama ayrı bir yama (atıf satırı gerekir)', /loadMealData: \(\) => loadMealData\("tr"\),/.test(code("app.js")));
}
{
  // mealEntries İngilizce dosyaya şimdiden hazır: "_info" bir ayet değil, işaretler dizinden çıkıyor; Türkçe dosyada hiçbir şey değişmedi.
  const out = mealEntries({ _info: "Translation Info:", "1:1": { t: "A[2] b", f: { 2: "n" } }, "1:2": { t: "[All] stays [7]" }, "1:3": { t: "" }, "2:5": { t: " x " } });
  check("mealEntries: '_info' atlanıyor; dipnotlu ayette '[n]' çıkıyor; dipnotsuzda metne dokunulmuyor; boş metin atlanıyor", same(out, [{ surah: 1, ayah: 1, text: "A b" }, { surah: 1, ayah: 2, text: "[All] stays [7]" }, { surah: 2, ayah: 5, text: "x" }]), JSON.stringify(out));
  const en = mealEntries(data);
  check(`mealEntries(${FILE}): ${en.length} ayet, "_info" yok, hiçbir metinde "[n]" işareti kalmadı; 1:1 ve 1:2 işaretsiz`, en.length === 6236 && en.every((e) => !/\[\d+\]/.test(e.text)) && en[0].text === "In the name of Allāh, the Entirely Merciful, the Especially Merciful." && en[1].text === "[All] praise is [due] to Allāh, Lord of the worlds -");
  const trEntries = mealEntries(dataTr);
  check(`mealEntries(${FILE_TR}): ${trEntries.length} ayet, metinler dosyadakiyle aynı (kırpılmış; hiçbir işaret silinmiyor)`, trEntries.length === 6236 && trEntries.every((e) => e.text === dataTr[`${e.surah}:${e.ayah}`].t.trim()));

  check('metin tabloları: meal.label "Meal" / "Translation", meal.empty ve meal.notes iki dilde', STRINGS_TR["meal.label"] === "Meal" && STRINGS_EN["meal.label"] === "Translation" && STRINGS_TR["meal.empty"] === "Bu ayet için meal bulunamadı." && STRINGS_EN["meal.empty"] === "No translation was found for this verse." && STRINGS_TR["meal.notes"] === "Dipnotlar" && STRINGS_EN["meal.notes"] === "Footnotes");
  const css = read("css", "style.css");
  const rule = (selector) => {
    const m = css.match(new RegExp("^" + selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " \\{([^}]*)\\}", "m"));
    return m ? m[1] : null;
  };
  const linkRule = rule(".wm-meal-source a");
  const focusRule = rule(".wm-meal-source a:focus-visible");
  check(
    "css/style.css: .wm-fn-ref, .wm-meal-notes (ve 'li + li') kuralları var; atıf bağlantısı altı çizili (renge bağlı kalmadan ayırt edilir, WCAG 1.4.1) ve klavye odağında halka çiziyor",
    rule(".wm-fn-ref") !== null && rule(".wm-meal-notes") !== null && /^\.wm-meal-notes li \+ li \{/m.test(css) && linkRule !== null && /text-decoration:\s*underline/.test(linkRule) && focusRule !== null && /outline:/.test(focusRule),
    `${linkRule} / ${focusRule}`,
  );
}

// ---- (6b) Konu penceresi, meal dosyası henüz yüklenmemişken ---------------------------------------------------------------------
//
// Arama yalnızca Türkçe meal dosyasını yüklüyor (js/app.js). İngilizce arayüzde aramadan açılan konu penceresi (konu sonucu ya da popüler
// konu çipi), İngilizce dosya henüz yokken ayetleri çiziyordu: gerçek tarayıcıda "Patience" konusunun 87 ayetinin hepsi "No translation
// was found for this verse." gösterdi (ayet panelinden açılan pencerede sorun yok: panel üç veriyi bekleyip açılıyor). Düzeltme: dosya yoksa
// ayet listesinin yerine bir "yükleniyor" satırı, dosya gelince ayetler, yükleme başarısız olursa mealsız ayetler. Burada GERÇEK
// <topics-modal> bloğu, gerçek konu verisi ve gerçek meal çizimi, dosyanın ne zaman geleceğine testin karar verdiği bir sahte fetch ile
// çalışıyor; her senaryonun kendi (boş) meal önbelleği var.

{
  const BLOCK = /\/\/ <topics-modal>([\s\S]*?)\/\/ <\/topics-modal>/.exec(read("js", "topics-modal.js"));
  // js/ayah-panel.js'in GERÇEK loadingHTML()'i: bekleme satırı .word-meal-loading sınıflı ve metni arayüz diline göre (Yama 37; önce Türkçe sabitti)
  const loadingHTML = realLoadingHTML(t, escapeHtml);
  useLang("en");
  const loadingEn = loadingHTML();
  useLang("tr");
  const loadingTr = loadingHTML();
  check(
    "js/topics-modal.js'te <topics-modal> bloğu bulundu; js/ayah-panel.js'in loadingHTML'i .word-meal-loading satırını Türkçede 'Yükleniyor…', İngilizcede 'Loading…' yazıyor",
    !!BLOCK && loadingTr === '<p class="word-meal-loading">Yükleniyor…</p>' && loadingEn === '<p class="word-meal-loading">Loading…</p>',
  );

  if (BLOCK) {
    const doc = new JSDOM("").window.document;
    // Aynı DOM serileştirmesinden geçirilmiş, etiketler arasındaki boşlukları atılmış HTML: kaynaktaki girintiler ve &#39; gibi yazım
    // farkları sayılmaz, öğe ve metin farkı sayılır.
    const squash = (html) => {
      const box = doc.createElement("div");
      box.innerHTML = html;
      return box.innerHTML.replace(/>\s+</g, "><");
    };
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
    const fileJson = (url) => JSON.parse(read(...String(url).split("/")));

    const topicRows = fileJson("data/topics-en.json");
    const sortedRefs = (id) => parseAyahsField(topicRows.find((r) => r.topic_id === id).ayahs).sort((a, b) => a.surah - b.surah || a.ayah - b.ayah).map((r) => `${r.surah}:${r.ayah}`);
    const A = 60; // "Ramadan": 2:185, 2:187
    const B = 56; // "Umra": 2:158, 2:196
    const refsA = sortedRefs(A);
    const refsB = sortedRefs(B);
    const C = 9; // "Finger": veride 3:119 8:12 71:7 75:4 2:19 sırasıyla; pencere sure/ayet sırasıyla göstermeli
    const dataOrderC = topicRows.find((r) => r.topic_id === C).ayahs.split(",").map((k) => k.trim());
    const refsC = sortedRefs(C);
    const noVerses = topicRows.find((r) => r.ayahs === "" && r.description);
    check(
      "deneme konuları: 60 'Ramadan' (2:185, 2:187) ve 56 'Umra' (2:158, 2:196); dört ayetin de İngilizce dosyada dipnotu var; ayeti olmayan bir konu da var",
      same(refsA, ["2:185", "2:187"]) && same(refsB, ["2:158", "2:196"]) && [...refsA, ...refsB].every((k) => getMealNotes(data, surahOf(k), ayahOf(k)).length > 0) && !!noVerses,
      `${refsA} | ${refsB}`,
    );
    check("deneme konusu 9 'Finger': veride beş ayet sırasız ([3:119, 8:12, 71:7, 75:4, 2:19] ve ilk kayıt 2:19 değil), sıralı hali 2:19, 3:119, 8:12, 71:7, 75:4",
      same(dataOrderC, ["3:119", "8:12", "71:7", "75:4", "2:19"]) && same(refsC, ["2:19", "3:119", "8:12", "71:7", "75:4"]), `${dataOrderC} | ${refsC}`);

    const realFetch = globalThis.fetch;
    const realError = console.error;
    try {
      globalThis.fetch = async (url) => ({ ok: true, json: async () => fileJson(url) });
      await Promise.all([loadTopicsData("tr"), loadTopicsData("en")]);

      // Her senaryo: kendi pencere kabuğu, kendi meal önbelleği (js/meal.js'in kullandığı createLangData'nın bağımsız bir örneği) ve
      // meal dosyasını ancak testin bıraktığı denetimli bir fetch. `gates[i]` i'inci indirmeyi bırakır (ok) ya da bozar (http, net).
      const scenario = (lang) => {
        useLang(lang);
        const dom = new JSDOM('<div id="modal"></div><h2 id="title"></h2><button id="back" hidden></button><div id="body"></div>');
        const D = dom.window.document;
        const els = { topicsModal: D.getElementById("modal"), topicsModalTitle: D.getElementById("title"), topicsModalBack: D.getElementById("back"), topicsModalBody: D.getElementById("body") };
        const state = { topicsModal: { stack: [], mealFailed: false }, surahs: {} };
        const mealData = createLangData({ tr: FILE_TR, en: FILE });
        const calls = [];
        const gates = [];
        globalThis.fetch = (url) => {
          calls.push(String(url));
          return new Promise((resolve, reject) => {
            gates.push({
              ok: () => resolve({ ok: true, json: async () => fileJson(url) }),
              http: () => resolve({ ok: false, status: 503 }),
              net: () => reject(new Error("offline")),
            });
          });
        };
        const opened = [];
        const api = new Function(
          "els", "state", "escapeHtml", "t", "parseAyahsField", "parseRelatedTopicsField", "topicCategoryKeys", "topicCategoryLabel", "markArabicSpans", "markTopicLinks", "getTopicsIndex",
          "getCachedMealData", "ayahArabicText", "renderMealHTML", "getMealText", "getMealNotes", "isMealDataReady", "loadMealData", "loadingHTML", "surahName", "goToAyah", "openModal", "closeModal", "modalFocus",
          `${BLOCK[1]}\nreturn { openTopicsModal, pushTopicsModalTopic, popTopicsModalTopic, resetTopicsModal };`
        )(
          els, state, escapeHtml, t, parseAyahsField, parseRelatedTopicsField, topicCategoryKeys, topicCategoryLabel, markArabicSpans, markTopicLinks, getTopicsIndex,
          () => mealData.get(), (s, a) => `AR${s}:${a}`, renderMealHTML, getMealText, getMealNotes, () => mealData.isReady(), () => mealData.load(), loadingHTML, surahName, () => {}, (el) => opened.push(el), () => {}, { enter() {} }
        );
        const body = els.topicsModalBody;
        return {
          api, els, state, mealData, calls, gates, opened, body,
          pending: () => body.querySelectorAll("[data-verses-pending]").length,
          loadingRows: () => body.querySelectorAll("[data-verses-pending] .word-meal-loading").length,
          verses: () => [...body.querySelectorAll(".info-detail-ayah")].map((el) => squash(el.outerHTML)),
          refs: () => [...body.querySelectorAll(".info-detail-ayah-ref")].map((el) => el.textContent),
          lastLabel: () => [...body.querySelectorAll(".wm-section-label")].pop(),
        };
      };
      // Bir ayet kutusunun beklenen HTML'i: konu penceresinin yazdığı kalıp, mealı gerçek çizim işlevlerinden (meal: veri ya da null).
      const verseHTML = (meal, key) => {
        const [surah, ayah] = [surahOf(key), ayahOf(key)];
        return squash(
          `<div class="info-detail-ayah"><div class="info-detail-ayah-ref">${key}</div><p class="ayah-arabic-text" lang="ar">AR${key}</p>` +
            `${renderMealHTML(getMealText(meal, surah, ayah), getMealNotes(meal, surah, ayah))}` +
            `<div class="info-detail-ayah-actions"><button type="button" class="info-detail-goto-btn" data-goto-surah="${surah}" data-goto-ayah="${ayah}">${esc(t("common.gotoverse"))}</button></div></div>`
        );
      };

      // Bekleyen ayet satırının metni (pencerenin kendi içe aktardığı loadingHTML'in çıktısı: arayüz dilinde).
      const pendingText = (s) => s.body.querySelector("[data-verses-pending] .word-meal-loading")?.textContent ?? null;

      // (a) İngilizce arayüz, aramadan gelen yol: meal henüz yok -> yükleniyor satırı -> dosya gelince ayetler
      {
        const s = scenario("en");
        s.api.openTopicsModal(A);
        check(
          "İngilizce, meal henüz yok: pencere hemen açılıyor; ayet satırının yerinde tek bir 'yükleniyor' satırı var; ayet kutusu ve 'No translation was found' iletisi YOK (düzeltilen hata)",
          s.opened.length === 1 && s.opened[0] === s.els.topicsModal && s.pending() === 1 && s.loadingRows() === 1 && s.verses().length === 0 && s.body.querySelectorAll(".wm-meal-empty").length === 0,
          `pending=${s.pending()} loading=${s.loadingRows()} verses=${s.verses().length}`,
        );
        check("... 'Verses (2)' başlığı yükleme sırasında da görünüyor; İngilizce dosya isteniyor (Türkçesi değil), tek istek", s.lastLabel().textContent === "Verses (2)" && same(s.calls, [FILE]), `${s.lastLabel().textContent} | ${s.calls}`);
        check("... bekleyen satırın metni 'Loading…' (arayüz dilinde; modülde sabit bir Türkçe ya da İngilizce metin değil)", pendingText(s) === "Loading…", pendingText(s));
        const labelBefore = s.lastLabel();
        s.gates[0].ok();
        await flush();
        check(
          "İngilizce, dosya gelince: bekleyen satır gitti, iki ayet kutusu geldi (2:185, 2:187); her biri çizim işlevlerinin ürettiğiyle aynı (Arapça, meal, dipnotlar, atıf, 'Go to Verse in the Mushaf')",
          s.pending() === 0 && same(s.refs(), refsA) && same(s.verses(), refsA.map((k) => verseHTML(data, k))),
          s.verses().join("\n").slice(0, 600),
        );
        check(
          "... her ayette üst simge dipnot numaraları, 'Footnotes' listesi ve atıf satırı (English Translation - Noor International Center · Source: QuranEnc.com · Version 1.1.2) var",
          [...s.body.querySelectorAll(".info-detail-ayah")].every(
            (el) => el.querySelector("sup.wm-fn-ref") && el.querySelector('ol.wm-meal-notes[aria-label="Footnotes"] li[value]') && el.querySelector(".wm-meal-source").textContent === CREDIT_LINE
          ),
        );
        check("... gövde baştan kurulmadı (bölüm başlığı öğesi aynı öğe: kaydırma ve odak yerinde kalır); tek indirme; hata bayrağı kapalı", s.lastLabel() === labelBefore && s.calls.length === 1 && s.state.topicsModal.mealFailed === false);
      }

      // (b) İngilizce arayüz, yükleme başarısız (HTTP hatası ve ağ hatası): mealsız ayetler, hata konsolda, yeniden açılış yeniden dener
      for (const [how, label, message] of [["http", "HTTP 503", `Failed to load ${FILE}: 503`], ["net", "ağ hatası", "offline"]]) {
        const s = scenario("en");
        s.api.openTopicsModal(A);
        const errors = [];
        console.error = (...args) => errors.push(args);
        try {
          s.gates[0][how]();
          await flush();
        } finally {
          console.error = realError;
        }
        check(
          `İngilizce, yükleme başarısız (${label}): bekleyen satır kalmıyor, iki ayet kutusu mealsız ('No translation was found for this verse.'), hata konsola yazılıyor`,
          s.pending() === 0 && same(s.refs(), refsA) && same(s.verses(), refsA.map((k) => verseHTML(null, k))) && s.body.querySelectorAll(".wm-meal-empty").length === 2 && s.state.topicsModal.mealFailed === true && errors.length === 1 && errors[0][0] instanceof Error && errors[0][0].message === message,
          `pending=${s.pending()} failed=${s.state.topicsModal.mealFailed} errors=${errors.map((e) => e[0] && e[0].message)}`,
        );
        s.api.pushTopicsModalTopic(B);
        check(`... başarısızlıktan sonra aynı pencerede başka konuya gidince de bekleyen satır yok, ayetler mealsız basılıyor (${label})`, s.pending() === 0 && same(s.refs(), refsB) && same(s.verses(), refsB.map((k) => verseHTML(null, k))));
        s.api.popTopicsModalTopic();
        s.api.openTopicsModal(A);
        check(
          `... pencere yeniden açılınca hata bayrağı sıfırlanıyor, indirme yeniden deneniyor (ikinci istek) ve yükleniyor satırı dönüyor (${label})`,
          s.state.topicsModal.mealFailed === false && s.calls.length === 2 && s.pending() === 1 && s.verses().length === 0,
        );
        s.gates[1].ok();
        await flush();
        check(`... ikinci deneme başarılı olunca ayetler mealla geliyor (${label})`, s.pending() === 0 && same(s.verses(), refsA.map((k) => verseHTML(data, k))));
      }

      // (c) Yükleme sürerken başka bir konuya gidilirse: dosya gelince yığının TEPESİNDEKİ konu doluyor
      {
        const s = scenario("en");
        s.api.openTopicsModal(A);
        s.api.pushTopicsModalTopic(B);
        check(
          "İngilizce, yükleme sürerken başka konuya gidince: yığın [60, 56], geri düğmesi görünür, o konunun ayet satırı da bekliyor, ikinci bir indirme başlamıyor",
          same(s.state.topicsModal.stack, [A, B]) && !s.els.topicsModalBack.hidden && s.pending() === 1 && s.calls.length === 1 && s.lastLabel().textContent === "Verses (2)",
        );
        s.gates[0].ok();
        await flush();
        check("... dosya gelince yığının tepesindeki konunun (56) ayetleri doluyor; ilk konunun ayetleri (2:185, 2:187) değil", s.pending() === 0 && same(s.refs(), refsB) && same(s.verses(), refsB.map((k) => verseHTML(data, k))), s.refs().join(","));
        s.api.popTopicsModalTopic();
        check("... geri gidilince ilk konu (60) mealla, beklemeden basılıyor (dosya artık yüklü; yeni indirme yok)", s.pending() === 0 && same(s.refs(), refsA) && same(s.verses(), refsA.map((k) => verseHTML(data, k))) && s.calls.length === 1);
      }

      // (d) Yükleme sürerken pencere kapanırsa
      {
        const s = scenario("en");
        s.api.openTopicsModal(A);
        s.api.resetTopicsModal(); // modals.js closeModal'ın konu penceresi için yaptığı: yığın boşalır
        s.gates[0].ok();
        await flush();
        check("İngilizce, yükleme sürerken pencere kapanırsa (yığın boş): dosya gelince hiçbir şey çizilmiyor, hata atılmıyor; dosya yine de önbelleğe giriyor", s.verses().length === 0 && s.state.topicsModal.stack.length === 0 && s.mealData.isReady());
        s.api.openTopicsModal(A);
        check("... sonraki açılış dosya yüklü olduğundan ayetleri hemen mealla basıyor (yeni indirme yok)", s.pending() === 0 && same(s.verses(), refsA.map((k) => verseHTML(data, k))) && s.calls.length === 1);
      }

      // (e) Meal zaten yüklü (ayet panelinden açılış hep böyle): eski davranış, yükleniyor satırı ve indirme yok
      {
        const s = scenario("en");
        const loaded = s.mealData.load();
        s.gates[0].ok();
        await loaded;
        s.calls.length = 0;
        s.api.openTopicsModal(A);
        check("İngilizce, meal zaten yüklüyken: ayetler hemen mealla basılıyor, yükleniyor satırı yok, yeni indirme yok", s.pending() === 0 && same(s.verses(), refsA.map((k) => verseHTML(data, k))) && s.calls.length === 0);
      }

      // (h) Ayet sırası: konu verisindeki sıra değil, sure/ayet sırası; hem beklenip doldurulan hem hemen basılan listede
      {
        const s = scenario("en");
        s.api.openTopicsModal(C);
        check("İngilizce, sırasız konu (9), meal yokken: başlık 'Verses (5)', yükleniyor satırı", s.pending() === 1 && s.lastLabel().textContent === "Verses (5)");
        s.gates[0].ok();
        await flush();
        check("... dosya gelince ayetler sure/ayet sırasıyla doluyor (2:19, 3:119, 8:12, 71:7, 75:4)", s.pending() === 0 && same(s.refs(), refsC) && same(s.verses(), refsC.map((k) => verseHTML(data, k))), s.refs().join(","));
        s.api.openTopicsModal(C);
        check("... meal yüklüyken aynı konu hemen, aynı sırayla basılıyor", s.pending() === 0 && same(s.refs(), refsC));
      }

      // (f) Ayeti olmayan konu hiç beklemiyor
      {
        const s = scenario("en");
        s.api.openTopicsModal(noVerses.topic_id);
        const message = s.body.querySelector(".word-meal-empty");
        check("İngilizce, ayeti olmayan konu: yükleniyor satırı yok, 'No verses are linked to this topic.' iletisi", s.pending() === 0 && !!message && message.textContent === "No verses are linked to this topic.");
        s.gates.forEach((gate) => gate.ok());
        await flush();
        check("... meal dosyası gelse de bu konuda ayet kutusu çizilmiyor, ileti yerinde", s.verses().length === 0 && s.body.querySelector(".word-meal-empty") === message);
      }

      // (g) Türkçe arayüz: aynı yol (arama Türkçe mealı ısıtıyor, ama kullanıcı çabuksa dosya henüz gelmemiş olabilir) ve olağan yol
      {
        const s = scenario("tr");
        s.api.openTopicsModal(A);
        check("Türkçe, meal henüz yok: bekleyen satırın metni 'Yükleniyor…' (arayüz dilinde)", pendingText(s) === "Yükleniyor…", pendingText(s));
        check("Türkçe, meal henüz yok: aynı yükleniyor satırı, Türkçe dosya isteniyor (İngilizcesi değil), başlık 'Ayetler (2)'", s.pending() === 1 && s.verses().length === 0 && same(s.calls, [FILE_TR]) && s.lastLabel().textContent === "Ayetler (2)", `${s.calls} ${s.lastLabel().textContent}`);
        s.gates[0].ok();
        await flush();
        check(
          "Türkçe, dosya gelince: ayetler Elmalılı mealıyla, çizim işlevlerinin ürettiğiyle aynı; dipnot, üst simge ve bağlantı yok; atıf satırı yalnızca çevirmen adı",
          s.pending() === 0 &&
            same(s.verses(), refsA.map((k) => verseHTML(dataTr, k))) &&
            [...s.body.querySelectorAll(".wm-meal-source")].length === 2 &&
            [...s.body.querySelectorAll(".wm-meal-source")].every((el) => el.textContent === TURKISH_SOURCE && !el.querySelector("a")) &&
            s.body.querySelectorAll("sup, .wm-meal-notes").length === 0,
        );
      }
      {
        const s = scenario("tr");
        const loaded = s.mealData.load();
        s.gates[0].ok();
        await loaded;
        s.calls.length = 0;
        s.api.openTopicsModal(A);
        check("Türkçe, meal yüklüyken (olağan yol): ayetler hemen basılıyor, yükleniyor satırı yok, yeni indirme yok", s.pending() === 0 && same(s.verses(), refsA.map((k) => verseHTML(dataTr, k))) && s.calls.length === 0);
      }
    } finally {
      globalThis.fetch = realFetch;
      console.error = realError;
      useLang("tr");
    }

    const modalJs = code("topics-modal.js");
    // Yukarıdaki senaryolar GERÇEK blok metnini çalıştırıyor ama bloğun kullandığı üç dış adı kendileri veriyor; gerçek içe aktarmalar burada.
    check(
      "js/topics-modal.js: isMealDataReady ve loadMealData meal.js'ten, loadingHTML ayah-panel.js'ten, surahName surah-names.js'ten içe aktarılıyor (senaryolar bu dört adı bloğa dışarıdan veriyor)",
      /import \{[^}]*\bisMealDataReady\b[^}]*\bloadMealData\b[^}]*\} from "\.\/meal\.js";/.test(modalJs) &&
        /import \{[^}]*\bloadingHTML\b[^}]*\} from "\.\/ayah-panel\.js";/.test(modalJs) &&
        /import \{ surahName \} from "\.\/surah-names\.js";/.test(modalJs),
    );
    check("js/state.js: state.topicsModal.mealFailed varsayılan olarak false", /topicsModal: \{[^}]*mealFailed: false,/.test(code("state.js")));
  }
}

// ---- (7) Betik ve belgeler ------------------------------------------------------------------------------------------------------

{
  check("tools/build_meal_en.py: başındaki açıklama QuranEnc'in english_saheeh CSV'sini, 6236 ayeti ve kayıpsız bölmeyi anıyor; Türkçe dosyanın adını anmıyor (rehberde Türkçe dosyanın betiği yok; test/mimari_rehber_test.mjs bunu denetliyor)", tool.includes("english_saheeh") && flat(tool).includes("6236") && /lossless/i.test(tool) && !tool.includes("data/meal.json") && tool.includes("--compare-sqlite"));

  const table = veri.split("\n").find((l) => l.startsWith("| `data/meal-en.json` |"));
  const cells = (table || "").split("|").map((c) => c.trim());
  check('VERI_KAYNAKLARI.md özet tablosu: data/meal-en.json satırı var, dört hücreli, durum "Kısmen doğrulandı" ("Doğrulandı" DEĞİL; "V1.1.3" etiketi ve çevirmen adı açık; atıf satırı QuranEnc\'in istediği biçimde)', !!table && cells.length === 6 && /^Kısmen doğrulandı \(/.test(cells[4]) && /V1\.1\.3/.test(cells[4]) && /açık iş 13/.test(cells[4]) && cells[4].includes("geliştirici bölümündeki en son dosya bizimkiyle aynı sürüm") && cells[4].includes("atıf satırı QuranEnc'in 2026-12-14'te istediği biçimde") && !cells[4].includes("henüz uygulanmadı") && cells[3].includes("english_saheeh") && cells[3].includes("build_meal_en.py"), table);

  check('VERI_KAYNAKLARI.md bölüm 3: "İngilizce dosya (`data/meal-en.json`)" alt başlığı ve atıf cümlesi (uygulamadaki satırla aynı), kaynak adresi, şartların okunduğu sayfa ve tarih', sec3.includes("**İngilizce dosya (`data/meal-en.json`)**") && sec3.includes(`şu satır çıkıyor: "${CREDIT_LINE}". ("QuranEnc.com" kısmı`) && sec3.includes('"Source: " etiketi bağlantının dışındadır') && !flat(veri).includes("via QuranEnc.com") && sec3.includes(CREDIT.url) && sec3.includes("https://quranenc.com/en/home/about, 2026-12-08'de okundu)"));
  check('VERI_KAYNAKLARI.md bölüm 3: sürüm çelişkisi açıkça yazılı (bilgi bloğu "v1.1.2-csv.1", denetim sayfası 1.1.2 güncel diyor, liste "04/11/2026 - V1.1.3" yazıyor; "çelişiyor"; QuranEnc\'in yanıtına göre en son dosya geliştirici bölümünde ve proje sahibi onun elimizdekiyle aynı olduğunu bildirdi, etiket "açıklanmadı")', sec3.includes("(v1.1.2-csv.1)") && sec3.includes("https://quranenc.com/check/english_saheeh/v1.1.2-csv.1") && sec3.includes('"04/11/2026 - V1.1.3"') && sec3.includes("çelişiyor") && sec3.includes("https://quranenc.com/en/home#devs_api") && sec3.includes("daha önce indirdiğimiz sürümle aynı olduğunu bildirdi (2026-12-14)") && sec3.includes('"V1.1.3" etiketinin neyi gösterdiği açıklanmadı'));
  check('VERI_KAYNAKLARI.md bölüm 3: çevirmen adı "doğrulanamadı", farklar (3:32, 4:12, 7:143) QuranEnc\'e 2026-12-13\'te bildirildi ve ulaştı ("henüz bildirilmedi" artık yok), durum "Kısmen doğrulandı", metne dokunulmadığı ve karşılaştırma sonuçları yazılı', sec3.includes("doğrulanamadı (açık iş 13)") && ["3:32", "4:12", "7:143"].every((s) => sec3.includes(s)) && !sec3.includes("henüz bildirilmedi") && sec3.includes("proje sahibi tarafından 2026-12-13'te QuranEnc'in iletişim sayfasından") && sec3.includes("üç notun da doğrudan kendisine ulaştığını yazdı") && sec3.includes("Durum: Kısmen doğrulandı") && sec3.includes("1904 dipnot") && sec3.includes("1613 ayette dipnot") && sec3.includes("metne dokunulmadı"));
  check("VERI_KAYNAKLARI.md bölüm 3: QuranEnc'in yedi şartı tek tek karşılanıyor (değişiklik, atıf, sürüm numarası, çeviri bilgisi, notların bildirilmesi, güncelleme, reklam)", ["Değişiklik:", "Atıf:", "Sürüm numarası:", "Çeviri bilgisi (künye):", "Notların bildirilmesi:", "Güncelleme:", "Reklam:"].every((s) => sec3.includes(s)));
  check("VERI_KAYNAKLARI.md bölüm 3: QuranEnc'in yanıtı (2026-12-14) özetlenmiş (üç madde: notlar ulaştı, geliştirici bölümü, atıf biçimi), yanıtın lisans belgesi olmadığı söyleniyor, uygulamadaki satırın yanıttaki istekle aynı sözcüklerle yazıldığı söyleniyor ('henüz uygulanmadı' ve 'hizalama açık iş 13' artık yok)", sec3.includes("QuranEnc'in yanıtı (2026-12-14):") && sec3.includes("Abdullah Radman") && sec3.includes("https://quranenc.com/en/home#devs_api") && sec3.includes('"her zaman en son yayımlanan dosyaları"') && sec3.includes('"Source: QuranEnc.com"') && sec3.includes("Yanıt bir lisans belgesi değildir") && sec3.includes(`Uygulamadaki satır ("${CREDIT_LINE}") bu istekle aynı sözcüklerle yazıldı`) && sec3.includes("yayıncı (Noor International Center) başlığın içinde anılıyor") && !sec3.includes("henüz uygulanmadı") && !sec3.includes("hizalama açık iş 13") && !sec3.includes("bu yamada değiştirilmedi"));
  check("VERI_KAYNAKLARI.md bölüm 3: atıf satırının sözcüklerinin QuranEnc'in istediği biçim olduğu ve proje sahibinin 2026-12-19'da onayladığı yazılı; çevirmen satırı 'Saheeh International' adının uygulamada gösterilmediğini ve doğrulanmadığını söylüyor", sec3.includes("Satırın sözcükleri QuranEnc'in 2026-12-14'te istediği biçimdir") && sec3.includes("Proje sahibi bu sözcükleri 2026-12-19'da onayladı.") && sec3.includes('"English Translation - Noor International Center"dır ve uygulamadaki atıf satırı bu adı gösteriyor: "Saheeh International" adı uygulamada gösterilmiyor.') && sec3.includes("Çevirmen: okunan QuranEnc sayfaları"));
  const sec10 = flat(sectionOf(veri, 10));
  check("VERI_KAYNAKLARI.md bölüm 10: İngilizce meal satırı (QuranEnc.com): atıf yerleri, arama sınırı, sürüm 1.1.2, \"V1.1.3\" etiketi ve QuranEnc'in istediği atıf biçimi", sec10.includes("QuranEnc.com (İngilizce meal)") && sec10.includes("Konu Fihristi ve Sure Bilgisi pencerelerinin ayet listeleri") && sec10.includes("1.1.2 gösteriliyor") && sec10.includes('"V1.1.3" etiketi açıklanmadı') && sec10.includes(`Atıf satırı QuranEnc'in 2026-12-14'te istediği biçimde ("${CREDIT_LINE}")`) && !sec10.includes("henüz uygulanmadı"));
  const sec11 = flat(sectionOf(veri, 11));
  check("VERI_KAYNAKLARI.md açık işler: 13. madde data/meal-en.json'ı, \"V1.1.3\" etiketini, çevirmen adını ve bildirilen farkları anıyor; atıf satırının hizalandığını söylüyor (yapılacak iş olarak artık yazılı değil)", /13\. `data\/meal-en\.json`:/.test(sec11) && sec11.includes("Atıf satırı QuranEnc'in 2026-12-14 tarihli yanıtına göre hizalandı") && !sec11.includes("atıf satırını QuranEnc'in 2026-12-14 tarihli yanıtına göre hizalamak") && sec11.includes("çevirmenin adının (QuranEnc'in sayfaları yalnızca yayıncıyı anıyor)") && sec11.includes("V1.1.3") && sec11.includes("3:32") && sec11.includes("https://quranenc.com/en/home/contact_us") && sec11.includes("https://quranenc.com/en/home#devs_api") && sec11.includes("QuranEnc ekibine ulaştı"));
  check("VERI_KAYNAKLARI.md: veri eklerken bölüm, ENGLISH_CREDIT'i ve bu testi anıyor", flat(veri).includes("İngilizce meal atfı (ad, kaynak, adres, sürüm) `js/meal.js`'teki `ENGLISH_CREDIT`'te durur") && flat(veri).includes("`test/meal_en_test.mjs` ikisinin uyumunu denetler"));

  for (const [file, word] of [["README.md", "version"], ["README.tr.md", "sürüm"]]) {
    const readme = flat(read(file));
    check(`${file}: İngilizce meali (data/meal-en.json) QuranEnc.com'a atfediyor: adres, "${CREDIT_LINE}" satırı, V1.1.3 notu, VERI_KAYNAKLARI.md bölüm 3`, readme.includes("`data/meal-en.json`") && readme.includes(CREDIT.url) && readme.includes(`"${CREDIT_LINE}"`) && readme.includes("V1.1.3") && /VERI_KAYNAKLARI\.md`, (?:section 3|bölüm 3)/.test(readme) && readme.includes(`${word} 1.1.2`) && !readme.includes("via QuranEnc.com") && !readme.includes("henüz uymuyor") && !readme.includes("does not follow that wording yet"));
  }
  const dev = flat(read("GELISTIRICI.md"));
  check("GELISTIRICI.md: ağaçta data/meal-en.json, tools/build_meal_en.py ve test/meal_en_test.mjs; 'Veriyi güncellemek' üretici betiğin komutunu ve üç güncelleme yerini veriyor", dev.includes("data/meal-en.json Meal (İngilizce, QuranEnc english_saheeh") && dev.includes("tools/build_meal_en.py QuranEnc'in english_saheeh CSV'sinden") && dev.includes("test/meal_en_test.mjs İngilizce meal:") && dev.includes("python3 -I tools/build_meal_en.py /yol/english_saheeh_v1.1.2-csv.1.csv") && dev.includes("üç yer birlikte güncellenir"));
  check("GELISTIRICI.md: 'Meal verisi' İngilizce dosyanın biçimini, dipnot çizimini, aramanın Türkçe kaldığını (loadMealData(\"tr\")) anlatıyor; 'Bilinen sınırlar' 10. madde \"V1.1.3\" etiketini ve U+FDFA'yı, lisans açık işleri 13. maddeyi anıyor; belgedeki metin sayısı ('toplam N') gerçek sayıyla aynı", dev.includes("**İngilizce meal** (`data/meal-en.json`, ~1,1MB;") && dev.includes('`loadMealData: () => loadMealData("tr")`') && dev.includes('(10) İngilizce meal (`data/meal-en.json`): QuranEnc\'in listesindeki "V1.1.3" etiketi açıklanmadı') && /13\. İngilizce meal \(`data\/meal-en\.json`\): listedeki "V1\.1\.3" etiketinin ne olduğunu ve çevirmenin adının/.test(dev) && dev.includes("Atıf satırı QuranEnc'in 2026-12-14 tarihli yanıtına göre hizalandı") && dev.includes(`(toplam ${Object.keys(STRINGS_TR).length})`));
  check("GELISTIRICI.md: atıf satırı iki yerde (Hızlı bakış ve 'Meal verisi') yeni sözcüklerle yazılı, 'Source: ' bağlantının dışında; eski satır, 'henüz getirilmedi' ve 'Sırada ilk iş: meal atıf satırını' cümleleri yok", dev.includes(`QuranEnc atfı ("${CREDIT_LINE}") durur`) && dev.includes('(`<p class="wm-meal-source">`: "' + CREDIT_LINE + '"; "QuranEnc.com" kaynağa yeni sekmede açılan bir bağlantıdır, "Source: " etiketi bağlantının dışındadır)') && !dev.includes("via QuranEnc.com") && !dev.includes("QuranEnc'in 2026-12-14'te istediği biçime henüz getirilmedi") && !dev.includes("Sırada ilk iş: meal atıf satırını"));
  const arch = flat(read("ARCHITECTURE.md"));
  check("ARCHITECTURE.md: Data tablosunda data/meal-en.json satırı (QuranEnc, tools/build_meal_en.py) ve atıf notu", arch.includes("| `data/meal-en.json` | The translation, English, with footnotes | `js/meal.js` | QuranEnc download, built by `tools/build_meal_en.py` |") && arch.includes("`js/meal.js` therefore draws the footnotes below the text and a credit line under it") && arch.includes("`test/meal_en_test.mjs` (the English translation)"));
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (${FILE}: ${entries.length} ayet, 1904 dipnot; biçim, bütünlük, özetler, dipnot ve atıf çizimi, Türkçe çıktı değişmedi, dile göre yükleme, kablolar, konu penceresi yüklenirken, betik ve belgeler; ${checks} kontrol).`);
}
