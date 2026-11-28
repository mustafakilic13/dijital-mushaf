// İngilizce kullanıcı belgesinin (README.md) ile Türkçesinin (README.tr.md) birbirinin ÇEVİRİSİ olarak TUTARLI kalmasını
// denetler. Çeviri kalitesini sınamaz (bunu bir insan okur); iki belgenin yapısının, sayılarının, adreslerinin ve uygulamaya
// yaptığı atıfların ayrışmasını yakalar.
//
// Neden: README.md İngilizce yazıldı (GitHub'ın ilk gösterdiği, dışarıdan katkı verecek kişilerin okuduğu belge),
// README.tr.md Türkçesi olarak kaldı. İki belge sessizce ayrışır: biri güncellenir ötekisi unutulur ("8 MB" bir yerde
// "9 MB" olur, bir madde yalnız birinde kalır, bir adres yalnız birinde düzelir); uygulama şimdilik Türkçe olduğu için
// İngilizce belge düğme adlarını Türkçe olarak anar ve bu adlar koddan ayrışabilir ya da yanlış çevrilebilir; arama
// örnekleri gerçek ayrıştırıcının kabul etmediği yazılışlara dönüşebilir; İngilizce metne Türkçe cümleler karışabilir.
// Test dokuz şeyi sınar:
//   1. Dil anahtarı: her belgenin başlığından hemen sonra ötekine bağlanan satır var, kendi dili kalın.
//   2. Yapı: aynı sayıda ve sırada "## " bölümü; her bölümde aynı sayıda alt bölüm ("### "), paragraf, madde ve tablo satırı.
//   3. Her bölümde aynı SAYILAR (rakam dizileri) ve aynı simgeler (← → ↑ ↓ 💡 © −); tablonun her satırında aynı ok tuşları.
//   4. Her bölümde aynı dış adresler, aynı göreli dosya bağlantıları ve aynı kod aralıkları (arama örnekleri hariç).
//   5. Arayüz etiketleri (uygulama şimdilik Türkçe): iki belgede de aynen geçiyor ve uygulamada (index.html, js/) gerçekten var.
//   6. Arama örnekleri: iki belgedeki "Git" örneklerinin hepsini gerçek ayrıştırıcı (js/search.js) bir hedefe çözüyor ve
//      örnekler ayet, sure, cüz ve sayfa hedeflerinin dördünü de kapsıyor.
//   7. İngilizce metin İngilizce: kod aralıkları, tırnaklı metinler, arayüz etiketleri ve özel adlar atılınca Türkçe harf
//      (ğ ı İ ş) ve Türkçe işlev sözcüğü kalmıyor.
//   8. GitHub'da yanlış görünecek şeyler yok: satır başında sayı + nokta (iç içe numaralı liste yapar), eşsiz tırnak.
//   9. Dürüstlük: uygulama arayüzü Türkçe olduğu sürece (index.html lang="tr") iki belge de bunu söylüyor; İngilizce arayüz
//      eklendiğinde bu notlar ve bu denetim bilerek güncellenmeli.
// Başarısız olursa ileti, hangi bölümde iki belgenin ayrıştığını ve hangisine ne eklenmesi gerektiğini söyler.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSurahMatcher, parseSearchQuery } from "../js/search.js";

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

const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const read = (rel) => (exists(rel) ? fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/^﻿/, "").replace(/\r\n?/g, "\n") : "");
const listDir = (dir, re) => (exists(dir) ? fs.readdirSync(path.join(ROOT, dir)).filter((n) => re.test(n)).sort().map((n) => `${dir}/${n}`) : []);

const EN = "README.md";
const TR = "README.tr.md";
const en = read(EN);
const tr = read(TR);
check(`${EN} ve ${TR} kökte var`, en.length > 0 && tr.length > 0);

// ---- Markdown yardımcıları (belge_baglantilari_test.mjs ile aynı kurallar) -----------------------------------
function stripFences(text) {
  let inFence = false;
  return text
    .split("\n")
    .map((l) => {
      if (l.startsWith("```")) {
        inFence = !inFence;
        return "";
      }
      return inFence ? "" : l;
    })
    .join("\n");
}
const flat = (t) => t.replace(/\s+/g, " ").trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const uniq = (a) => [...new Set(a)];
const sameSet = (a, b) => JSON.stringify(uniq(a).sort()) === JSON.stringify(uniq(b).sort());
const spansOf = (t) => [...t.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
const urlsOf = (t) => uniq([...t.matchAll(/https?:\/\/[A-Za-z0-9._~:/?#@!$&'*+,;=%-]+/g)].map((m) => m[0].replace(/[.,;:]+$/, "")));
// [metin](hedef): satır içi kod dışında; hedefler göreli (dosya + isteğe bağlı #bağlantı) ya da http(s).
function linkTargets(t) {
  const masked = t.replace(/`[^`\n]*`/g, "``");
  return [...masked.matchAll(/\[([^\]\n]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => m[2]);
}

// Belgeyi "## " bölümlerine ayırır; ilk eleman başlıksız giriş (H1 + dil anahtarı + tanıtım). Kod blokları boşaltılır.
function split(text) {
  const out = [{ title: "(giriş)", lines: [] }];
  for (const l of stripFences(text).split("\n")) {
    const m = /^## +(.+?)\s*$/.exec(l);
    if (m) out.push({ title: m[1], lines: [] });
    else out[out.length - 1].lines.push(l);
  }
  return out.map((s) => ({ title: s.title, body: s.lines.join("\n") }));
}
// Boş satırlarla ayrılmış bloklar: paragraf, liste, tablo, alıntı, başlık.
function blocks(body) {
  const out = [];
  let cur = [];
  const flush = () => {
    if (cur.length) out.push(cur);
    cur = [];
  };
  for (const l of body.split("\n")) {
    if (!l.trim()) flush();
    else cur.push(l);
  }
  flush();
  return out.map((b) => {
    const first = b[0];
    let kind = "paragraph";
    if (/^#{1,6} /.test(first)) kind = "heading";
    else if (/^\s*(?:[-*+]|\d+[.)]) /.test(first)) kind = "list";
    else if (first.startsWith("|")) kind = "table";
    else if (first.startsWith(">")) kind = "quote";
    return { kind, lines: b };
  });
}

// "Git" maddesi (arama sonuçlarının ilk bölümü): "- **Git" ile başlar, sonraki maddeye ya da boş satıra kadar sürer.
// Bu maddedeki kod aralıkları arama örnekleridir: dile göre farklıdır (Bakara 255 / al-baqarah 255 ...).
function gotoBullet(text) {
  const lines = stripFences(text).split("\n");
  const at = lines.findIndex((l) => /^- \*\*Git\b/.test(l));
  if (at < 0) return "";
  let end = lines.length;
  for (let i = at + 1; i < lines.length; i++) {
    if (!lines[i].trim() || /^- /.test(lines[i])) {
      end = i;
      break;
    }
  }
  return lines.slice(at, end).join("\n");
}
const gotoExamples = (text) => spansOf(gotoBullet(text));

const DOCS = { [EN]: en, [TR]: tr };

// ---- 1. Dil anahtarı ---------------------------------------------------------------------------------------
{
  const SWITCH = { [EN]: "**English** | [Türkçe](README.tr.md)", [TR]: "[English](README.md) | **Türkçe**" };
  for (const f of [EN, TR]) {
    const lines = DOCS[f].split("\n");
    const h1 = lines.findIndex((l) => /^# \S/.test(l));
    const next = lines.slice(h1 + 1).find((l) => l.trim() !== "");
    check(`${f}: ilk satır "# " başlığı ve hemen ardından dil anahtarı satırı var`, h1 === 0 && next === SWITCH[f], `başlıktan sonraki satır: ${next}`);
  }
}

// ---- 2-4. Bölüm bölüm yapı, sayılar, adresler -----------------------------------------------------------------
const secEn = split(en);
const secTr = split(tr);
function stats(sec) {
  const lines = sec.body.split("\n");
  const bl = blocks(sec.body);
  const tableRows = lines.filter((l) => l.startsWith("|"));
  const goto = gotoBullet(sec.body);
  const body = goto ? sec.body.replace(goto, "") : sec.body; // arama örnekleri dile göre farklı: kod aralığı karşılaştırmasından çıkar
  const fileLinks = linkTargets(sec.body).filter((t) => !/^https?:/.test(t) && !t.startsWith("#"));
  return {
    h3: lines.filter((l) => /^### /.test(l)).length,
    paragraphs: bl.filter((b) => b.kind === "paragraph").length,
    items: lines.filter((l) => /^[-*+] /.test(l)).length,
    tableRows: tableRows.length,
    numbers: uniq(sec.body.match(/\d+/g) || []).sort((a, b) => Number(a) - Number(b)),
    symbols: uniq(sec.body.match(/[←→↑↓💡©−]/gu) || []).sort(),
    urls: urlsOf(sec.body).sort(),
    fileLinks: fileLinks.sort(),
    selfLinks: linkTargets(sec.body).filter((t) => t.startsWith("#")).length,
    spans: uniq(spansOf(body)).sort(),
  };
}
const sameList = (a, b) => JSON.stringify(a) === JSON.stringify(b);
{
  const namesEn = secEn.slice(1).map((s) => s.title);
  const namesTr = secTr.slice(1).map((s) => s.title);
  check(
    `yapı: iki belgede de aynı sayıda "## " bölümü var (${namesTr.length}); sıra: ${namesTr.join(" | ")}`,
    namesEn.length === namesTr.length && namesTr.length >= 8,
    `README.md: ${namesEn.join(" | ")} -- README.tr.md: ${namesTr.join(" | ")}`,
  );
  if (namesEn.length === namesTr.length) {
    for (let i = 0; i < secTr.length; i++) {
      const a = stats(secEn[i]);
      const b = stats(secTr[i]);
      const label = i === 0 ? "giriş" : `"${secEn[i].title}" / "${secTr[i].title}"`;
      const fix = "iki belge birbirinin çevirisi olarak kalmalı: eksik olanı ötekine de ekleyin ya da yanlışı düzeltin";
      // Giriş bölümü (H1, dil anahtarı, tanıtım, İngilizce belgede dil notu) yalnız sayı, adres ve simge bakımından karşılaştırılır.
      if (i > 0) {
        check(`yapı ${label}: alt bölüm, paragraf, madde ve tablo satırı sayıları aynı`, a.h3 === b.h3 && a.paragraphs === b.paragraphs && a.items === b.items && a.tableRows === b.tableRows, `README.md: ### ${a.h3}, paragraf ${a.paragraphs}, madde ${a.items}, tablo satırı ${a.tableRows} -- README.tr.md: ### ${b.h3}, paragraf ${b.paragraphs}, madde ${b.items}, tablo satırı ${b.tableRows} (${fix})`);
        check(`bağlantılar ${label}: aynı göreli dosya bağlantıları (#bağlantı dahil) ve aynı sayıda bölüm içi bağlantı`, sameList(a.fileLinks, b.fileLinks) && a.selfLinks === b.selfLinks, `README.md: ${a.fileLinks.join(", ")} +${a.selfLinks} -- README.tr.md: ${b.fileLinks.join(", ")} +${b.selfLinks}`);
        check(`kod aralıkları ${label}: aynı (arama örnekleri hariç)`, sameList(a.spans, b.spans), `README.md: ${a.spans.join(" | ")} -- README.tr.md: ${b.spans.join(" | ")}`);
      }
      check(`sayılar ${label}: aynı sayılar (${b.numbers.join(", ")})`, sameList(a.numbers, b.numbers), `README.md: ${a.numbers.join(", ")} -- README.tr.md: ${b.numbers.join(", ")} (${fix})`);
      check(`simgeler ${label}: aynı simgeler (${b.symbols.join(" ") || "yok"})`, sameList(a.symbols, b.symbols), `README.md: ${a.symbols.join(" ")} -- README.tr.md: ${b.symbols.join(" ")}`);
      check(`adresler ${label}: aynı dış adresler (${b.urls.length})`, sameList(a.urls, b.urls), `README.md: ${a.urls.join(", ")} -- README.tr.md: ${b.urls.join(", ")}`);
    }
  }
  // Tuş tablosu: her satırın ilk hücresindeki ok tuşları (← → ↑ ↓) aynı sırada (yön yanlışı en tehlikeli çeviri hatası).
  const rowsOf = (t) => t.split("\n").filter((l) => l.startsWith("|")).slice(2).map((l) => l.split("|")[1] || "");
  const keysEn = rowsOf(en).map((c) => (c.match(/[←→↑↓]/gu) || []).join(""));
  const keysTr = rowsOf(tr).map((c) => (c.match(/[←→↑↓]/gu) || []).join(""));
  check(`tuş tablosu: ${keysTr.length} satırın ok tuşları iki belgede aynı sırada`, keysTr.length >= 5 && sameList(keysEn, keysTr), `README.md: ${keysEn.join(" , ")} -- README.tr.md: ${keysTr.join(" , ")}`);
}

// ---- 5. Arayüz etiketleri ----------------------------------------------------------------------------------
// Uygulama şimdilik Türkçe; İngilizce belge düğme/pencere adlarını olduğu gibi (Türkçe) anar ve yanına İngilizce karşılığını yazar.
// Bu etiketler uygulamada gerçekten var olmalı (ad değişirse belge bayat kalmasın) ve iki belgede de aynen geçmeli.
const UI_LABELS = [
  "Cüz", "Sayfa", "Sure", "Menzil", "Kapat", "Geri", "Git", "Oku", "Yaz", "Dinle", "Bitir",
  "Arama", "Oynat", "Duraklat", "Ezber", "Sureler", "Konular", "Ayetler", "Kelime meali", "Arapça metin", "Tefsir (Sa'dî)",
  "Konu Fihristi", "Sure Bilgisi", "Mushaf'ta Ayete Git", "Tefsîr-i Sa'dî", "Sa'dî tefsirinde de ara",
  "Ayet Tekrar Sayısı", "Aynısını Tekrar Sayısı", "Sıradaki kelimeyi aç", "Kaynak Kod", "Kaynaklar ve lisanslar",
  "Husarî (Mücevved)", "Abdülbâsıt Abdüssamed (Mücevved)",
];
const asWord = (label, flags = "u") => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(label)}(?![\\p{L}\\p{N}])`, flags);
{
  const appFiles = ["index.html", ...listDir("js", /\.js$/)].filter(exists);
  const appText = appFiles.map(read).join("\n");
  check(`arayüz etiketleri: uygulama kaynağı okundu (${appFiles.length} dosya >= 15; tarama vakumlu değil)`, appFiles.length >= 15);
  const enFlat = flat(stripFences(en));
  const trFlat = flat(stripFences(tr));
  const notInApp = UI_LABELS.filter((l) => !asWord(l).test(appText));
  const notInEn = UI_LABELS.filter((l) => !asWord(l).test(enFlat));
  const notInTr = UI_LABELS.filter((l) => !asWord(l).test(trFlat));
  check(`arayüz etiketleri: ${UI_LABELS.length} etiketin hepsi uygulamada var (index.html, js/)`, notInApp.length === 0, `uygulamada olmayan: ${notInApp.join(" | ")} -- etiket uygulamada değiştiyse iki README'yi ve bu listeyi güncelleyin`);
  check(`arayüz etiketleri: ${UI_LABELS.length} etiketin hepsi README.md'de (İngilizce) aynen geçiyor`, notInEn.length === 0, `README.md'de olmayan: ${notInEn.join(" | ")} -- düğme adları çevrilmez, aynen yazılır; yanına İngilizce karşılığı eklenir`);
  check(`arayüz etiketleri: ${UI_LABELS.length} etiketin hepsi README.tr.md'de aynen geçiyor`, notInTr.length === 0, `README.tr.md'de olmayan: ${notInTr.join(" | ")}`);
}

// ---- 6. Arama örnekleri gerçek ayrıştırıcıyla ------------------------------------------------------------------
{
  const surahs = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "surahs.json"), "utf8"));
  const matcher = createSurahMatcher(surahs);
  for (const f of [EN, TR]) {
    const examples = gotoExamples(DOCS[f]);
    check(`arama örnekleri (${f}): "Git" maddesinde en az 5 örnek var (${examples.length})`, examples.length >= 5, gotoBullet(DOCS[f]).slice(0, 200));
    const types = new Set();
    const bad = [];
    for (const q of examples) {
      const r = parseSearchQuery(q, matcher);
      if (r.jumps.length === 0) bad.push(q);
      for (const j of r.jumps) types.add(j.type);
    }
    check(`arama örnekleri (${f}): ${examples.length} örneğin hepsi gerçek ayrıştırıcıda bir hedefe gidiyor`, bad.length === 0, `hedefe dönüşmeyen örnekler: ${bad.join(" | ")} -- js/search.js parseSearchQuery'nin kabul ettiği yazılışlar kullanılmalı`);
    check(`arama örnekleri (${f}): örnekler ayet, sure, cüz ve sayfa hedeflerinin dördünü de kapsıyor`, ["ayah", "surah", "juz", "page"].every((t) => types.has(t)), `kapsanan hedefler: ${[...types].join(", ")}`);
  }
}

// ---- 7. İngilizce metin İngilizce --------------------------------------------------------------------------------
{
  const NAMES = ["Mustafa Kılıç", "Elmalılı Muhammed Hamdi Yazır"];
  const STOP = ["ve", "bir", "için", "ile", "değil", "olan", "gibi", "veya", "ise", "bu", "şu", "kadar", "çok", "daha", "ama", "fakat", "ancak", "hem", "mı", "mi", "mu", "mü", "sonra", "önce", "yani", "olarak", "ayrıca", "yalnızca", "henüz", "hiç", "vardır", "yoktur", "ayet", "ayeti", "tefsir", "kelime", "konu", "sayfa", "cüz", "kullanıcı", "kullanıcılar", "belge", "uygulama"];
  let t = stripFences(en).replace(/`[^`\n]*`/g, " ").replace(/\]\([^)\s]*\)/g, "] ").replace(/https?:\/\/\S+/g, " ");
  t = flat(t);
  const unevenQuotes = (t.match(/"/g) || []).length % 2 !== 0;
  check("İngilizce metin: çift tırnaklar eşli (tırnaklı Türkçe metin ayıklanabiliyor)", !unevenQuotes);
  t = t.replace(/"[^"]*"/g, " ").replace(/“[^”]*”/g, " ");
  for (const name of NAMES) t = t.split(name).join(" ");
  for (const label of [...UI_LABELS].sort((a, b) => b.length - a.length)) t = t.replace(asWord(label, "gu"), " ");
  const letters = uniq(t.match(/[ğĞıİşŞ]/g) || []);
  const words = (t.toLowerCase().match(/[a-zçğıöşüâîû']+/g) || []).filter((w) => STOP.includes(w));
  check("README.md: İngilizce metinde Türkçe harf (ğ ı İ ş) yok (kod aralığı, tırnaklı metin, arayüz etiketi ve özel adlar hariç)", letters.length === 0, `Türkçe harfler: ${letters.join(" ")} -- çevrilmemiş bir cümle olabilir; arayüz metniyse tırnak içine ya da UI_LABELS'a alın`);
  check("README.md: İngilizce metinde Türkçe işlev sözcüğü yok (çevrilmemiş cümle)", words.length === 0, `bulunan sözcükler: ${uniq(words).join(", ")}`);
  // Sınamanın kendisi: Türkçe belgeye uygulanınca çok sayıda Türkçe sözcük bulmalı (süzgeç gerçekten çalışıyor).
  let u = stripFences(tr).replace(/`[^`\n]*`/g, " ").replace(/\]\([^)\s]*\)/g, "] ").replace(/https?:\/\/\S+/g, " ");
  u = flat(u).replace(/"[^"]*"/g, " ");
  const trHits = (u.toLowerCase().match(/[a-zçğıöşüâîû']+/g) || []).filter((w) => STOP.includes(w));
  check(`İngilizce metin denetimi vakumlu değil: aynı süzgeç Türkçe belgede ${trHits.length} Türkçe sözcük buluyor (>= 50)`, trHits.length >= 50);
}

// ---- 8. GitHub'da yanlış görünecek şeyler --------------------------------------------------------------------------
for (const f of [EN, TR]) {
  const bad = stripFences(DOCS[f])
    .split("\n")
    .map((l, i) => ({ l, n: i + 1 }))
    .filter(({ l }) => /^\s*\d+[.)]\s/.test(l) || /^\s*\d/.test(l));
  check(`${f}: hiçbir satır sayıyla başlamıyor (satır kırılırken "3. ayet" gibi bir devam satırı numaralı liste açar)`, bad.length === 0, bad.map(({ n, l }) => `satır ${n}: ${l.trim().slice(0, 50)}`).join(" | "));
}

// ---- 9. Dürüstlük: arayüz Türkçe ------------------------------------------------------------------------------------
{
  const html = read("index.html");
  const turkishUi = /<html[^>]*\blang="tr"/.test(html);
  check('index.html: arayüz dili Türkçe (<html lang="tr">); belgelerdeki "yalnızca Türkçe" notu bununla tutuyor', turkishUi);
  if (turkishUi) {
    const introEn = secEn[0].body;
    const limEn = secEn.find((s) => s.title === "Known limitations");
    const limTr = secTr.find((s) => s.title === "Bilinen sınırlar");
    check("README.md: giriş bölümündeki dil notu uygulamanın şimdilik yalnızca Türkçe olduğunu söylüyor ve Known limitations'a bağlanıyor", /\*\*Turkish only\*\*/.test(flat(introEn)) && /\]\(#known-limitations\)/.test(introEn));
    check("README.md: Known limitations arayüz ve içeriğin Türkçe olduğunu söylüyor", !!limEn && /Turkish only/.test(flat(limEn.body)));
    check("README.tr.md: Bilinen sınırlar arayüz ve içeriğin Türkçe olduğunu söylüyor", !!limTr && /yalnızca Türkçe/.test(flat(limTr.body)));
  }
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (README.md <-> README.tr.md: ${secEn.length - 1} bölüm, ${UI_LABELS.length} arayüz etiketi, ${gotoExamples(en).length + gotoExamples(tr).length} arama örneği; ${checks} kontrol).`);
}
