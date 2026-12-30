// Arayüz dili altyapısı: js/i18n.js, js/strings-tr.js, js/strings-en.js ve index.html'deki data-i18n* işaretleri. Regresyon kontrolü.
//
// Neden var: uygulama Türkçe doğdu; İngilizce arayüz (dışarıdan katkı ve test için) ikinci bir metin tablosuyla ve index.html'deki
// Türkçe metne DOKUNMADAN ekleniyor: öğeye data-i18n* işareti konur, metin yerinde kalır. Bu tasarımın sessizce bozulabilecek yerleri
// var ve hepsi burada bekleniyor:
//   - Türkçe tablo ile index.html'deki Türkçe metin ayrışabilir (biri düzeltilir, öteki unutulur): "Türkçe arayüz değişmedi" sözü
//     yalan olur;
//   - biri index.html'e işaretsiz yeni bir Türkçe metin ekler: İngilizce arayüzde sessizce Türkçe kalır, kimse fark etmez;
//   - İngilizce tablo eksik ya da fazla anahtar taşır, Türkçenin kopyası olur ya da {ad} imlerini bozar;
//   - dil seçimi (öncelik sırası, bozuk depolama) ya da uygulaması (tr -> en -> tr gidiş-dönüş) bozulur.
//
// Burada kontrol edilenler:
//   (1) Tablolar: iki dilde aynı anahtarlar aynı sırada, anahtar biçimi, tekrar eden anahtar yok, değerler (boş değil, baş/son boşluk
//       yok), {ad} imleri iki dilde aynı, İngilizcede Türkçe harf yok, İngilizce Türkçenin kopyası değil (bilinen ortak sözcükler
//       hariç), 29 harf adı birbirinden ayrılıyor (ekran okuyucu kullanıcısı benzer harfleri kulakla ayırabilsin);
//   (2) index.html: her işaretin anahtarı iki tabloda var, işaretli öğe yalnız metin taşıyor, Türkçe metin = Türkçe tablo, bilinmeyen
//       data-i18n* yok; işaretsiz Türkçe metin ya da öznitelik KALMADI (yalnız JS_MANAGED listesindeki, metni JS'in yazdığı öğeler;
//       listedeki her öğenin yazan satırı hâlâ kodda); tablodaki her anahtar kullanılıyor, js/'taki her t("anahtar") tabloda var;
//   (3) Saf mantık: withAblative (Türkçe ayrılma eki), normalizeLang, detectLang (öncelik: ?lang= > depolanan > tarayıcı dili yalnız AUTO_DETECT açıkken > Türkçe), t()
//       (yedek sıra, {ad} doldurma, prototip adları);
//   (4) DOM'a uygulama (index.html'in kendisi üzerinde): Türkçe uygulamak hiçbir şeyi değiştirmiyor, tr -> en -> tr bayt bayt aynı,
//       İngilizcede tüm işaretler İngilizce ve kalan Türkçe harf yok, JS yönetimli öğelere dokunulmuyor, harf adı lang'ı dili
//       izliyor; setLang (html lang, olay, depolama, bozuk depolama), initLanguage (öncelik, ?lang= kalıcı değil, bozuk/eksik
//       ortam), setupLangSwitch (bağlama, tek seferlik, aria-pressed);
//   (5) Bağlantılar: app.js (açılış hatası iletisi dahil: gerçek main(), jsdom, ayrı süreç), sw.js, test yardımcısı, kütüphane modülü
//       kuralları, belgeler;
//   (6) Yardımcıların kendi sınamaları (işaretsiz metin tarayıcısı, t() anahtarı çıkarıcısı): denetimler vakumlu değil.
// Başarısız olursa ileti, neyin düzeltileceğini söyler.
//
// NOT: bunlar mantık ve tutarlılık denetimleridir; İngilizce metnin kalitesini (anlam, ton, terim seçimi) ve gerçek ekran
// okuyucudaki okunuşu denetlemez: onlar için insan gözü gerekir (bkz. TEST_FOYU.md).

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { APP_MODULES, LIBRARY_MODULES } from "./uygulama_kaynagi.mjs";
import {
  AUTO_DETECT,
  DEFAULT_LANG,
  LANG_CHANGE_EVENT,
  LANG_STORAGE_KEY,
  SUPPORTED_LANGS,
  applyStaticTexts,
  detectLang,
  getLang,
  initLanguage,
  normalizeLang,
  setLang,
  setupLangSwitch,
  t,
  withAblative,
} from "../js/i18n.js";
import { STRINGS_EN } from "../js/strings-en.js";
import { STRINGS_TR } from "../js/strings-tr.js";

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
// Denetimler metnin KENDİSİNİ değil tablodaki karşılığını bekler: bir çevirmen İngilizce bir ifadeyi düzeltince bu test kırılmasın.
const TR = (key) => STRINGS_TR[key];
const EN = (key) => STRINGS_EN[key];
const json = (v) => JSON.stringify(v);
const flat = (s) => s.replace(/\s+/g, " ").trim();
const uniq = (a) => [...new Set(a)];
const missing = (want, got) => want.filter((x) => !got.includes(x));
const sameSet = (want, got) => missing(want, got).length === 0 && missing(got, want).length === 0;
const diffText = (want, got) => `eksik: ${missing(want, got).join(", ") || "-"}; fazla: ${missing(got, want).join(", ") || "-"}`;
function firstDiff(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return `ilk fark ${i}. karakterde: ...${a.slice(Math.max(0, i - 40), i + 60)}... <-> ...${b.slice(Math.max(0, i - 40), i + 60)}...`;
}

// ---- Ortak yardımcılar ---------------------------------------------------------------------------------------------------------

const html = read("index.html");
const freshDoc = () => new JSDOM(html).window.document;

const LETTER = /\p{L}/u;
const TURKISH_ONLY = /[çğıöşüÇĞİÖŞÜâîûÂÎÛ]/;
const TEXT_ATTRS = ["aria-label", "title", "placeholder", "alt"]; // işaretsiz kalırsa kullanıcıya görünen/okunan öznitelikler
const I18N_ATTRS = ["aria-label", "title", "placeholder", "content"]; // i18n.js'in çevirebildiği öznitelikler
const KNOWN_MARKS = ["data-i18n", ...I18N_ATTRS.map((a) => `data-i18n-${a}`)];

// Metni JS'in yazdığı öğeler: index.html'de işaretsiz (data-i18n yok) ve Türkçe dururlar, modül arayüz dilinde yazar (t()/surahName). Her satır
// [kimlik, yazan modül, yazma satırını tanıyan desen]; desen kodda bulunmazsa (taşındı/silindi) listeden de çıkarılmalı.
const JS_MANAGED = [
  ["ezber-btn", "ezber-study.js", /els\.ezberBtn\.textContent = active \? t\("ezber\.button\.finish"\) : t\("ezber\.button"\);/], // "Ezber" <-> "Bitir" (setEzberButton)
  ["play-btn-action", "playback.js", /els\.playBtnAction\.textContent = active \? t\("play\.pause"\) : t\("play\.play"\);/],
  ["surah-info-modal-title", "surahinfo-modal.js", /els\.surahInfoTitle\.textContent = .*t\("info\.title"\);/],
  ["topics-modal-title", "topics-modal.js", /els\.topicsModalTitle\.textContent = .*t\("topics\.title"\);/],
  ["ezber-dinle-surah-btn-text", "ezber-modal.js", /getElementById\(`ezber-\$\{target\}-surah-btn-text`\)\.textContent = /],
  ["ezber-oku-surah-btn-text", "ezber-modal.js", /getElementById\(`ezber-\$\{target\}-surah-btn-text`\)\.textContent = /],
  ["ezber-yaz-surah-btn-text", "ezber-modal.js", /getElementById\(`ezber-\$\{target\}-surah-btn-text`\)\.textContent = /],
  ["ezber-dinle-reciter-btn-text", "ezber-modal.js", /getElementById\(`ezber-\$\{target\}-reciter-btn-text`\)\.textContent = /],
];
const MANAGED_IDS = new Set(JS_MANAGED.map(([id]) => id));

function* textNodes(node) {
  for (const child of node.childNodes) {
    if (child.nodeType === 3) yield child;
    else if (child.nodeType === 1 && !["SCRIPT", "STYLE"].includes(child.tagName)) yield* textNodes(child);
  }
}
const insideManaged = (el, managed) => {
  for (let e = el; e; e = e.parentElement) if (e.id && managed.has(e.id)) return true;
  return false;
};
const nearestLang = (el) => {
  const holder = el.closest("[lang]");
  return holder ? holder.getAttribute("lang") : null;
};

// Kullanıcıya görünen/okunan her metin ve öznitelik: { where, text, marked }. Arapça (en yakın lang="ar") ve JS yönetimli öğeler atlanır.
function visibleTexts(doc, managed = new Set()) {
  const out = [];
  for (const node of textNodes(doc.documentElement)) {
    const el = node.parentElement;
    if (!el || nearestLang(el) === "ar" || insideManaged(el, managed)) continue;
    out.push({ where: `metin: ${flat(node.nodeValue)}`, text: node.nodeValue, marked: !!el.closest("[data-i18n]") });
  }
  for (const el of doc.querySelectorAll("*")) {
    if (insideManaged(el, managed)) continue;
    for (const attr of TEXT_ATTRS) {
      const value = el.getAttribute(attr);
      if (value) out.push({ where: `${el.localName}${el.id ? `#${el.id}` : ""}[${attr}]: ${value}`, text: value, marked: el.hasAttribute(`data-i18n-${attr}`) });
    }
  }
  const meta = doc.querySelector('meta[name="description"]');
  if (meta) out.push({ where: `meta description: ${meta.getAttribute("content")}`, text: meta.getAttribute("content") || "", marked: meta.hasAttribute("data-i18n-content") });
  return out;
}
const strays = (doc, managed) => visibleTexts(doc, managed).filter((x) => !x.marked && LETTER.test(x.text)).map((x) => x.where);

// js/'taki t("anahtar") çağrılarının anahtarları (yorumlar atılır; ${} içeren dinamik anahtarlar sayılmaz).
function codeKeys(source) {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\w"'`])\/\/.*$/gm, "$1");
  return [...code.matchAll(/(?<![\w$.])t\(\s*(["'`])([^"'`$\\]+)\1/g)].map((m) => m[2]);
}

const memoryStorage = (initial = {}) => {
  const data = { ...initial };
  const calls = { get: 0, set: 0 };
  return {
    data,
    calls,
    getItem: (k) => {
      calls.get++;
      return Object.hasOwn(data, k) ? data[k] : null;
    },
    setItem: (k, v) => {
      calls.set++;
      data[k] = String(v);
    },
  };
};
const brokenStorage = {
  getItem() {
    throw new Error("SecurityError: depolama engelli");
  },
  setItem() {
    throw new Error("QuotaExceededError");
  },
};
function withTemporaryStrings(entries, fn) {
  try {
    for (const [key, tr, en] of entries) {
      STRINGS_TR[key] = tr;
      if (en !== undefined) STRINGS_EN[key] = en;
    }
    return fn();
  } finally {
    for (const [key] of entries) {
      delete STRINGS_TR[key];
      delete STRINGS_EN[key];
    }
  }
}
function quietly(fn) {
  const warnings = [];
  const real = console.warn;
  console.warn = (...a) => warnings.push(a.map(String).join(" "));
  try {
    return { value: fn(), warnings };
  } finally {
    console.warn = real;
  }
}

// ---- 1. Tablolar ---------------------------------------------------------------------------------------------------------------
const TR_KEYS = Object.keys(STRINGS_TR);
const EN_KEYS = Object.keys(STRINGS_EN);
const KEY_RE = /^[a-z][a-z0-9]*(\.[a-z0-9]+)+$/;
{
  check(`tablolar: iki dilde AYNI anahtarlar AYNI sırada (satır satır karşılaştırılabilsin; ${TR_KEYS.length} / ${EN_KEYS.length})`, TR_KEYS.length >= 80 && json(TR_KEYS) === json(EN_KEYS), diffText(TR_KEYS, EN_KEYS));
  const badKeys = TR_KEYS.filter((k) => !KEY_RE.test(k));
  check(`anahtarlar: noktalı küçük harf (alan.ad), örneğin "common.close" (sorunlu: ${badKeys.join(", ") || "yok"})`, badKeys.length === 0);
  const literalKeys = (file) => [...read("js", file).matchAll(/^\s*"([^"\n]+)":/gm)].map((m) => m[1]);
  for (const [file, keys] of [["strings-tr.js", TR_KEYS], ["strings-en.js", EN_KEYS]]) {
    const listed = literalKeys(file);
    const repeated = uniq(listed.filter((k, i) => listed.indexOf(k) !== i));
    check(`js/${file}: dosyadaki anahtar satırları = tablo (${listed.length}); tekrar eden anahtar yok (sonraki öncekini sessizce ezerdi)`, listed.length === keys.length && repeated.length === 0, `tekrar edenler: ${repeated.join(", ") || "-"}`);
  }
  const badValue = (table) => Object.entries(table).filter(([, v]) => typeof v !== "string" || v === "" || v !== v.trim() || /[\r\n\t]/.test(v)).map(([k]) => k);
  check(`değerler: boş olmayan metin, baş/son boşluk ve satır sonu yok (TR: ${badValue(STRINGS_TR).join(", ") || "temiz"}; EN: ${badValue(STRINGS_EN).join(", ") || "temiz"})`, badValue(STRINGS_TR).length === 0 && badValue(STRINGS_EN).length === 0);
  const marks = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join(",");
  const markDiff = TR_KEYS.filter((k) => marks(STRINGS_TR[k]) !== marks(STRINGS_EN[k]));
  check(`{ad} imleri iki dilde aynı (farklı olanlar: ${markDiff.join(", ") || "yok"})`, markDiff.length === 0);
  const enTurkish = EN_KEYS.filter((k) => TURKISH_ONLY.test(STRINGS_EN[k]));
  check(`İngilizce tabloda Türkçe harf yok (çevrilmemiş ya da yarım çevrilmiş metin: ${enTurkish.join(", ") || "yok"})`, enTurkish.length === 0);
  // Türkçe okunuşla İngilizce okunuşun rastlantıyla aynı olduğu harf adları ve her iki dilde de yazılışı aynı olan terimler.
  const SAME_IN_BOTH = ["unit.hizb", "unit.rub", "yaz.letter.dal", "yaz.letter.sad", "yaz.letter.dad", "yaz.letter.lam"];
  const same = TR_KEYS.filter((k) => STRINGS_TR[k] === STRINGS_EN[k]);
  check(`İngilizce Türkçenin kopyası değil: aynı olanlar yalnız bilinen ortak sözcükler (${diffText(SAME_IN_BOTH, same)})`, sameSet(SAME_IN_BOTH, same));
  const letterKeys = TR_KEYS.filter((k) => k.startsWith("yaz.letter."));
  check(`Yaz klavyesi: 29 harf adı, iki dilde de birbirinden ayrı (benzer harfler kulakla ayrılabilsin)`, letterKeys.length === 29 && uniq(letterKeys.map((k) => STRINGS_EN[k])).length === 29 && uniq(letterKeys.map((k) => STRINGS_TR[k])).length === 29);
}

// ---- 2. index.html -------------------------------------------------------------------------------------------------------------
const D = freshDoc();
const textMarked = [...D.querySelectorAll("[data-i18n]")];
{
  const keyOf = (el, mark = "data-i18n") => el.getAttribute(mark);
  const unknownMarks = uniq([...D.querySelectorAll("*")].flatMap((el) => [...el.attributes].map((a) => a.name).filter((n) => n.startsWith("data-i18n") && !KNOWN_MARKS.includes(n))));
  check(`index.html: bilinmeyen data-i18n* özniteliği yok (yazım hatası sessizce çevrilmemiş metin bırakırdı; bulunan: ${unknownMarks.join(", ") || "yok"})`, unknownMarks.length === 0);
  const badKey = textMarked.filter((el) => !Object.hasOwn(STRINGS_TR, keyOf(el)) || !Object.hasOwn(STRINGS_EN, keyOf(el))).map((el) => keyOf(el));
  check(`index.html: ${textMarked.length} data-i18n işaretinin hepsinin anahtarı iki tabloda var (eksik: ${badKey.join(", ") || "yok"})`, textMarked.length >= 60 && badKey.length === 0);
  check("index.html: data-i18n öğeleri yalnız metin taşıyor (alt öğe yok; i18n.js textContent yazıyor)", textMarked.every((el) => el.children.length === 0), textMarked.filter((el) => el.children.length).map((el) => keyOf(el)).join(", "));
  const drift = textMarked.filter((el) => el.textContent.trim() !== STRINGS_TR[keyOf(el)]);
  check(`index.html: her işaretli öğenin Türkçe metni Türkçe tabloyla AYNI (Türkçe arayüz değişmedi; ayrışanlar: ${drift.map((el) => keyOf(el)).join(", ") || "yok"})`, drift.length === 0);
  let attrMarks = 0;
  for (const attr of I18N_ATTRS) {
    const els = [...D.querySelectorAll(`[data-i18n-${attr}]`)];
    attrMarks += els.length;
    const bad = els.filter((el) => !Object.hasOwn(STRINGS_TR, keyOf(el, `data-i18n-${attr}`)) || !Object.hasOwn(STRINGS_EN, keyOf(el, `data-i18n-${attr}`)) || el.getAttribute(attr) !== STRINGS_TR[keyOf(el, `data-i18n-${attr}`)]);
    check(`index.html: ${els.length} data-i18n-${attr} işareti: anahtar iki tabloda var ve ${attr} değeri Türkçe tabloyla aynı (sorunlu: ${bad.map((el) => keyOf(el, `data-i18n-${attr}`)).join(", ") || "yok"})`, els.length > 0 && bad.length === 0);
  }
  const htmlKeys = uniq([...D.querySelectorAll("*")].flatMap((el) => KNOWN_MARKS.map((m) => el.getAttribute(m)).filter(Boolean)));
  const sources = fs.readdirSync(path.join(ROOT, "js")).filter((f) => f.endsWith(".js") && !["i18n.js", "strings-tr.js", "strings-en.js"].includes(f));
  const usedInCode = uniq(sources.flatMap((f) => codeKeys(read("js", f))));
  const unused = TR_KEYS.filter((k) => !htmlKeys.includes(k) && !usedInCode.includes(k));
  check(`tablolardaki her anahtar index.html'de ya da bir modülün t("anahtar") çağrısında kullanılıyor (ölü anahtar: ${unused.join(", ") || "yok"}; index.html ${htmlKeys.length}, js/ ${usedInCode.length})`, unused.length === 0);
  const unknownInCode = usedInCode.filter((k) => !Object.hasOwn(STRINGS_TR, k) || !Object.hasOwn(STRINGS_EN, k));
  check(`js/: her t("anahtar") çağrısının anahtarı iki tabloda var (bilinmeyen: ${unknownInCode.join(", ") || "yok"})`, unknownInCode.length === 0);

  const left = strays(D, MANAGED_IDS);
  check(`index.html: işaretsiz Türkçe metin/öznitelik YOK -- yeni metne data-i18n* işareti ve iki tabloya anahtar ekleyin (bulunan: ${left.slice(0, 6).join(" | ") || "yok"})`, left.length === 0, left.join("\n      "));
  for (const [id, file, re] of JS_MANAGED) {
    const el = D.getElementById(id);
    const marked = el && (KNOWN_MARKS.some((m) => el.hasAttribute(m)) || el.querySelector(KNOWN_MARKS.map((m) => `[${m}]`).join(",")));
    check(`JS_MANAGED #${id}: index.html'de var, işaretsiz (metnini JS yazıyor; işaretlersen dil değişince yanlış duruma dönerdi) ve js/${file} bu yazmayı hâlâ yapıyor (taşındıysa listeden çıkarın)`, !!el && !marked && re.test(read("js", file)));
  }
  check(`index.html: <html lang="tr"> (dosyadaki metin Türkçe; varsayılan dil ${DEFAULT_LANG})`, /<html lang="tr">/.test(html) && DEFAULT_LANG === "tr");
  console.log(`  index.html: ${textMarked.length} metin + ${attrMarks} öznitelik işareti, ${htmlKeys.length} anahtar, ${JS_MANAGED.length} JS yönetimli öğe`);
}

// ---- 3. Saf mantık -------------------------------------------------------------------------------------------------------------
{
  const NORMALIZE = [["en", "en"], ["EN", "en"], [" en-GB ", "en"], ["en_US", "en"], ["tr", "tr"], ["tr-TR", "tr"], ["TR", "tr"], ["de", null], ["", null], ["e", null], ["eng", null], ["english", null], [null, null], [undefined, null], [42, null], [["en"], null]];
  const badNorm = NORMALIZE.filter(([input, want]) => normalizeLang(input) !== want).map(([input, want]) => `${json(input)} -> ${json(normalizeLang(input))} (beklenen ${json(want)})`);
  check(`normalizeLang: ${NORMALIZE.length} girdi ("en-GB" -> en, büyük/küçük harf, geçersiz -> null; sorunlu: ${badNorm.join("; ") || "yok"})`, badNorm.length === 0);
  check(`SUPPORTED_LANGS = tr + en, ikisi de normalizeLang'ten geçiyor, tablolar ikisini de karşılıyor`, json(SUPPORTED_LANGS) === json(["tr", "en"]) && SUPPORTED_LANGS.every((l) => normalizeLang(l) === l));

  const DETECT = [
    [{ search: "?lang=en", stored: "tr", languages: ["tr"], autoDetect: true }, "en", "query", "adres, depolananı ve tarayıcıyı yener"],
    [{ search: "?lang=tr", stored: "en", languages: ["en"], autoDetect: true }, "tr", "query", "adres 'tr' de depolanan 'en'i yener"],
    [{ search: "lang=en" }, "en", "query", "başında ? olmayan sorgu dizesi de okunuyor"],
    [{ search: "?x=1&lang=EN-gb&y=2" }, "en", "query", "başka parametrelerle birlikte, büyük harf ve bölge eki"],
    [{ search: "?lang=xx", stored: "en" }, "en", "stored", "geçersiz adres değeri yok sayılıp depolanana düşüyor"],
    [{ search: "?lang=", stored: "en" }, "en", "stored", "boş adres değeri yok sayılıyor"],
    [{ search: "", stored: "en", languages: ["tr"], autoDetect: true }, "en", "stored", "depolanan, tarayıcı dilini yener"],
    [{ stored: "xx", languages: ["en"], autoDetect: true }, "en", "browser", "geçersiz depolanan yok sayılıyor"],
    [{ languages: ["en-US", "en"], autoDetect: true }, "en", "browser", "tarayıcı dili İngilizce (AUTO_DETECT açık)"],
    [{ languages: ["en-US", "en"], autoDetect: false }, "tr", "default", "AUTO_DETECT kapalıyken tarayıcı dili dikkate alınmıyor"],
    [{ languages: ["de", "en-GB"], autoDetect: true }, "en", "browser", "desteklenen ilk dil seçiliyor (de yok, en var)"],
    [{ languages: ["fr", "de"], autoDetect: true }, "tr", "default", "hiçbiri desteklenmiyorsa Türkçe"],
    [{ languages: ["tr-TR", "en"], autoDetect: true }, "tr", "browser", "tarayıcının ilk tercihi Türkçe"],
    [{}, "tr", "default", "hiçbir şey yoksa Türkçe"],
  ];
  const badDetect = DETECT.filter(([input, lang, source]) => {
    const got = detectLang(input);
    return got.lang !== lang || got.source !== source;
  }).map(([input, lang, source, why]) => `${why}: ${json(input)} -> ${json(detectLang(input))} (beklenen ${lang}/${source})`);
  check(`detectLang: ${DETECT.length} durum (öncelik adres > depolanan > tarayıcı (yalnız autoDetect) > Türkçe; sorunlu: ${badDetect.join(" | ") || "yok"})`, badDetect.length === 0);
  check("detectLang(): hiç argüman verilmeden de çalışıyor ve autoDetect varsayılanı AUTO_DETECT", json(detectLang()) === json({ lang: "tr", source: "default" }) && detectLang({ languages: ["en"] }).lang === (AUTO_DETECT ? "en" : "tr"));
  check("detectLang: fırlatan bir 'search' değeri (Symbol) Türkçeye düşüyor, hata yaymıyor", (() => { try { return detectLang({ search: Symbol("x") }).source === "default"; } catch { return false; } })());
  check(`AUTO_DETECT = false: İngilizce arayüz tamamlanana kadar tarayıcı dili dikkate alınmıyor (açarken README/CONTRIBUTING'deki "yalnız Türkçe" notları ve bu test birlikte güncellenir)`, AUTO_DETECT === false);

  setLang("tr", { doc: null, persist: false });
  check("t: Türkçede tablo değeri; getLang 'tr'", t("common.close") === TR("common.close") && t("unit.manzil") === TR("unit.manzil") && getLang() === "tr");
  setLang("en", { doc: null, persist: false });
  check("t: İngilizcede tablo değeri; getLang 'en'", t("common.close") === EN("common.close") && t("unit.manzil") === EN("unit.manzil") && getLang() === "en");
  check(`t: bilinmeyen anahtar anahtarın kendisini döndürüyor (eksik anahtar ekranda görünsün)`, t("no.such.key") === "no.such.key" && t("") === "");
  check(`t: prototip adları işlev döndürmüyor (constructor, __proto__, toString, hasOwnProperty)`, ["constructor", "__proto__", "toString", "hasOwnProperty"].every((k) => t(k) === k));
  withTemporaryStrings(
    [
      ["test.sayfa", "Sayfa {sayfa} / {toplam}", "Page {sayfa} of {toplam}"],
      ["test.yalniz", "Yalnız Türkçe"],
    ],
    () => {
      check("t: {ad} imleri parametreyle doldurulur (İngilizce)", t("test.sayfa", { sayfa: 5, toplam: 604 }) === "Page 5 of 604", t("test.sayfa", { sayfa: 5, toplam: 604 }));
      check("t: eksik parametre imi olduğu gibi bırakır; fazla parametre yok sayılır; 0 değeri '0' olur", t("test.sayfa", { sayfa: 5 }) === "Page 5 of {toplam}" && t("test.sayfa", {}) === "Page {sayfa} of {toplam}" && t("test.sayfa", { sayfa: 0, toplam: 1, fazla: 9 }) === "Page 0 of 1" && t("test.sayfa") === "Page {sayfa} of {toplam}");
      check("t: parametre değerindeki '$&' gibi diziler yorumlanmaz (değer olduğu gibi girer)", t("test.sayfa", { sayfa: "$&", toplam: "$1" }) === "Page $& of $1");
      check("t: İngilizcede eksik anahtar Türkçeye düşüyor", t("test.yalniz") === "Yalnız Türkçe");
      setLang("tr", { doc: null, persist: false });
      check("t: Türkçe imli metin", t("test.sayfa", { sayfa: 5, toplam: 604 }) === "Sayfa 5 / 604");
    },
  );
  check("t: geçici anahtarlar silindi, tablolar eski haline döndü", Object.keys(STRINGS_TR).length === TR_KEYS.length && Object.keys(STRINGS_EN).length === EN_KEYS.length);
}

// ---- 3b. Türkçe ayrılma eki ------------------------------------------------------------------------------------------------
{
  // i18n.js eki iki rakam tablosundan seçiyor; burada ayrı bir yoldan sınanıyor: sayının son okunan sözcüğü yazılıp ses kurallarından ek çıkarılıyor.
  const ONES = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
  const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
  const lastWord = (n) => ONES[n % 10] || TENS[Math.floor(n / 10) % 10] || "yüz";
  const suffixOf = (word) => {
    const vowel = [...word].reverse().find((c) => "aeıioöuü".includes(c));
    return `${"çfhkpsşt".includes(word.at(-1)) ? "t" : "d"}${"aıou".includes(vowel) ? "a" : "e"}n`;
  };
  const wrong = [];
  for (let n = 1; n <= 999; n++) if (withAblative(`s:${n}`, n, "tr") !== `s:${n}'${suffixOf(lastWord(n))}`) wrong.push(n);
  check(`withAblative: 1..999 sayılarının eki okunuşun ses kurallarıyla aynı (sapan: ${wrong.slice(0, 5).join(", ") || "yok"})`, wrong.length === 0);
  const samples = [[1, "1'den"], [3, "3'ten"], [6, "6'dan"], [26, "26'dan"], [40, "40'tan"], [60, "60'tan"], [70, "70'ten"], [100, "100'den"], [286, "286'dan"]];
  check("withAblative: örnekler ('den, 'dan, 'ten, 'tan)", samples.every(([n, want]) => withAblative(n, n, "tr") === want));
  setLang("en", { doc: null, persist: false });
  const enDefault = withAblative("2:26", 26);
  setLang("tr", { doc: null, persist: false });
  check("withAblative: öteki dillerde ek yok; dil verilmezse etkin dil kullanılır", withAblative("2:26", 26, "en") === "2:26" && withAblative("2:26", 26, "de") === "2:26" && enDefault === "2:26" && withAblative("2:26", 26) === "2:26'dan");
}

// ---- 4. DOM'a uygulama ---------------------------------------------------------------------------------------------------------
{
  const doc = freshDoc();
  const before = doc.documentElement.outerHTML;
  const markCount = doc.querySelectorAll("[data-i18n]").length + I18N_ATTRS.reduce((n, a) => n + doc.querySelectorAll(`[data-i18n-${a}]`).length, 0);
  const wroteTr = applyStaticTexts(doc, "tr");
  check(`Türkçe uygulamak index.html'i HİÇ değiştirmiyor (varsayılan kullanıcının DOM'u bayt bayt aynı; ${wroteTr} yazma)`, wroteTr === markCount && markCount >= 100 && doc.documentElement.outerHTML === before, firstDiff(before, doc.documentElement.outerHTML));
  const wroteEn = applyStaticTexts(doc, "en");
  const en = doc.documentElement.outerHTML;
  check(`applyStaticTexts: İngilizcede ${markCount} işaretin hepsini yazıyor ve işaretli HTML değişiyor (yazılan ${wroteEn})`, wroteEn === markCount && en !== before);
  applyStaticTexts(doc, "tr");
  check("tr -> en -> tr: işaretli HTML bayt bayt aynı (Türkçe görünüm tam geri geliyor)", doc.documentElement.outerHTML === before, firstDiff(before, doc.documentElement.outerHTML));
}
{
  const doc = freshDoc();
  applyStaticTexts(doc, "en");
  const wrongText = [...doc.querySelectorAll("[data-i18n]")].filter((el) => el.textContent.trim() !== STRINGS_EN[el.getAttribute("data-i18n")]);
  check(`İngilizce: her data-i18n öğesi İngilizce tablodaki metni gösteriyor (sorunlu: ${wrongText.map((el) => el.getAttribute("data-i18n")).join(", ") || "yok"})`, wrongText.length === 0);
  const wrongAttr = I18N_ATTRS.flatMap((a) => [...doc.querySelectorAll(`[data-i18n-${a}]`)].filter((el) => el.getAttribute(a) !== STRINGS_EN[el.getAttribute(`data-i18n-${a}`)]).map((el) => `${a}:${el.getAttribute(`data-i18n-${a}`)}`));
  check(`İngilizce: her data-i18n-* özniteliği İngilizce tablodaki değeri taşıyor (sorunlu: ${wrongAttr.join(", ") || "yok"})`, wrongAttr.length === 0);
  check("İngilizce: document.title ve meta açıklaması İngilizce", doc.title === STRINGS_EN["doc.title"] && doc.querySelector('meta[name="description"]').getAttribute("content") === STRINGS_EN["doc.description"]);
  const turkishLeft = visibleTexts(doc, MANAGED_IDS).filter((x) => TURKISH_ONLY.test(x.text)).map((x) => x.where);
  check(`İngilizce: görünen/okunan metinlerde Türkçe harf kalmadı (JS yönetimli ve Arapça hariç; kalan: ${turkishLeft.slice(0, 5).join(" | ") || "yok"})`, turkishLeft.length === 0);
  check(`İngilizce: JS yönetimli sekiz öğeye dokunulmadı (modüllerin yazdığı hâl bozulmasın; bozulan: ${[...MANAGED_IDS].filter((id) => doc.getElementById(id).textContent !== D.getElementById(id).textContent).join(", ") || "yok"})`, MANAGED_IDS.size === 8 && [...MANAGED_IDS].every((id) => doc.getElementById(id).textContent === D.getElementById(id).textContent));
  const letters = [...doc.querySelectorAll(".yaz-key[data-char] > .sr-only")];
  check(`İngilizce: 29 harf adı İngilizce, baştaki boşluk korunuyor (erişilebilir ad 'ا alef') ve lang="en" (ekran okuyucu doğru sesle okusun)`, letters.length === 29 && letters.every((s) => s.getAttribute("lang") === "en" && s.textContent.startsWith(" ") && !s.textContent.startsWith("  ")) && doc.querySelector('.yaz-key[data-char="ا"]').textContent === `ا ${EN("yaz.letter.alef")}`);
  applyStaticTexts(doc, "tr");
  check(`Türkçeye dönünce harf adları Türkçe ve lang="tr" (erişilebilir ad 'ا elif')`, [...doc.querySelectorAll(".yaz-key[data-char] > .sr-only")].every((s) => s.getAttribute("lang") === "tr") && doc.querySelector('.yaz-key[data-char="ا"]').textContent === `ا ${TR("yaz.letter.alef")}`);
  const own = freshDoc();
  own.body.insertAdjacentHTML("beforeend", '<p id="x1" data-i18n="no.such.key"> old </p><p id="x2" data-i18n="common.close" lang="fr">x</p><p id="x3" data-i18n="common.close">x</p>');
  applyStaticTexts(own, "en");
  check("applyStaticTexts: bilinmeyen anahtar anahtarın kendisini yazıyor, çevresindeki boşluk korunuyor; tr/en dışı lang'a dokunmuyor; lang'sız öğeye lang eklemiyor", own.getElementById("x1").textContent === " no.such.key " && own.getElementById("x2").getAttribute("lang") === "fr" && !own.getElementById("x3").hasAttribute("lang"));
  check("applyStaticTexts: köksüz/yanlış kök sessizce 0 döndürüyor", applyStaticTexts(null) === 0 && applyStaticTexts({}) === 0 && applyStaticTexts(undefined, "en") === 0);
}
{
  // setLang
  const doc = freshDoc();
  const events = [];
  doc.addEventListener(LANG_CHANGE_EVENT, (e) => events.push(e.detail.lang));
  const store = memoryStorage();
  const result = setLang("en", { doc, storage: store });
  check("setLang('en'): 'en' döndürüyor; getLang 'en'; <html lang> 'en'; metinler İngilizce", result === "en" && getLang() === "en" && doc.documentElement.getAttribute("lang") === "en" && doc.getElementById("surah-modal-title").textContent === EN("pick.surah"));
  check(`setLang: seçim '${LANG_STORAGE_KEY}' anahtarıyla depolanıyor`, store.data[LANG_STORAGE_KEY] === "en" && LANG_STORAGE_KEY === "mushaf:lang");
  check(`setLang: ${LANG_CHANGE_EVENT} olayı bir kez, detail.lang = 'en'`, json(events) === json(["en"]) && LANG_CHANGE_EVENT === "mushaf:langchange");
  const sets = store.calls.set;
  check("setLang: desteklenmeyen dil hiçbir şeyi değiştirmiyor (olay yok, depolama yok, dil aynı)", setLang("xx", { doc, storage: store }) === "en" && setLang(null, { doc, storage: store }) === "en" && events.length === 1 && store.calls.set === sets && getLang() === "en");
  setLang("tr", { doc, storage: store, persist: false });
  check("setLang: persist:false depolamaya yazmıyor (depolanan 'en' kaldı), ama dil ve html lang değişti", store.data[LANG_STORAGE_KEY] === "en" && getLang() === "tr" && doc.documentElement.getAttribute("lang") === "tr" && events.length === 2);
  check("setLang: bozuk depolama (getItem/setItem fırlatıyor) ve depolama yok (null) işi bozmuyor", (() => { try { return setLang("en", { doc, storage: brokenStorage }) === "en" && setLang("tr", { doc, storage: null }) === "tr"; } catch { return false; } })());
  check("setLang: belge yok / belge benzeri boş nesne: yalnızca dil değişiyor, hata yok", (() => { try { return setLang("en", { doc: null, persist: false }) === "en" && setLang("tr", { doc: {}, persist: false }) === "tr"; } catch { return false; } })());
}
{
  // initLanguage
  const boot = (opts) => {
    const doc = freshDoc();
    const lang = initLanguage({ doc, languages: [], ...opts });
    return { doc, lang };
  };
  const base = freshDoc().documentElement.outerHTML;
  const store1 = memoryStorage();
  const a = boot({ search: "?lang=en", storage: store1 });
  check("initLanguage: ?lang=en -> İngilizce uygulanıyor (html lang, başlık, metin)", a.lang === "en" && getLang() === "en" && a.doc.documentElement.getAttribute("lang") === "en" && a.doc.title === STRINGS_EN["doc.title"] && a.doc.getElementById("surah-modal-title").textContent === EN("pick.surah"));
  check("initLanguage: ?lang= yalnız o ziyaret için: depolamaya YAZILMIYOR (dil düğmesi yok; kalıcı olsaydı kullanıcı o dile kilitlenirdi)", store1.calls.set === 0 && !Object.hasOwn(store1.data, LANG_STORAGE_KEY));
  const b = boot({ search: "", storage: memoryStorage({ [LANG_STORAGE_KEY]: "en" }) });
  check("initLanguage: adres yok, depolanan 'en' -> İngilizce", b.lang === "en" && b.doc.getElementById("page-modal-title").textContent === EN("pick.page"));
  const store3 = memoryStorage({ [LANG_STORAGE_KEY]: "en" });
  const c = boot({ search: "?lang=tr", storage: store3 });
  check("initLanguage: ?lang=tr depolanan 'en'i bu ziyaret için yeniyor ve depolananı değiştirmiyor", c.lang === "tr" && c.doc.documentElement.outerHTML === base && store3.data[LANG_STORAGE_KEY] === "en" && store3.calls.set === 0);
  const d = boot({ search: "", storage: memoryStorage() });
  check("initLanguage: hiçbir şey yokken Türkçe VE index.html'in DOM'u bayt bayt aynı (varsayılan kullanıcı için sıfır değişiklik)", d.lang === "tr" && d.doc.documentElement.outerHTML === base, firstDiff(base, d.doc.documentElement.outerHTML));
  const e = boot({ search: "", storage: memoryStorage(), languages: ["en-US", "en"] });
  check("initLanguage: tarayıcı dili İngilizce ama AUTO_DETECT kapalı -> Türkçe", e.lang === (AUTO_DETECT ? "en" : "tr"));
  const f = boot({ search: "", storage: memoryStorage(), languages: ["en-US"], autoDetect: true });
  check("initLanguage: autoDetect:true verilince tarayıcı dili uygulanıyor (mantık hazır, bayrak kapalı)", f.lang === "en");
  const g = boot({ search: "?lang=de", storage: memoryStorage({ [LANG_STORAGE_KEY]: "en" }) });
  check("initLanguage: geçersiz ?lang= yok sayılıp depolanan kullanılıyor", g.lang === "en");
  const h = quietly(() => boot({ search: "", storage: brokenStorage }));
  check("initLanguage: bozuk depolama -> Türkçe, hata ve uyarı yok (okunamayan depolama normal bir durum)", h.value.lang === "tr" && h.warnings.length === 0);
  const savedLs = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  try {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("SecurityError"); } });
    const i = quietly(() => boot({ search: "" }));
    check("initLanguage: localStorage'a ERİŞMEK fırlatınca (çerezleri engelleyen tarayıcılar) -> Türkçe, hata yok", i.value.lang === "tr" && i.warnings.length === 0);
    const live = memoryStorage();
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: live });
    const j = boot({ search: "" });
    setLang("en", { doc: j.doc });
    const k = boot({ search: "" });
    check("küresel localStorage varsayılan depolama: setLang yazıyor, sonraki initLanguage okuyor (gerçek uygulamanın yolu)", live.data[LANG_STORAGE_KEY] === "en" && k.lang === "en");
  } finally {
    if (savedLs) Object.defineProperty(globalThis, "localStorage", savedLs);
    else delete globalThis.localStorage;
  }
  const bare = quietly(() => initLanguage({ doc: {}, search: "", storage: memoryStorage(), languages: [] }));
  check("initLanguage: belge benzeri boş nesneyle çökmüyor, uyarı vermiyor", bare.value === "tr" && bare.warnings.length === 0);
  const broken = quietly(() => initLanguage({ doc: { documentElement: {}, querySelectorAll() { throw new Error("boom"); } }, search: "?lang=en", storage: memoryStorage(), languages: [] }));
  check("initLanguage: beklenmedik bir hata fırlatılmıyor (dil, Kur'an'ın açılmasını durduramaz), bir uyarı yazılıyor ve etkin dil döndürülüyor", broken.warnings.length === 1 && SUPPORTED_LANGS.includes(broken.value));
  const globals = quietly(() => initLanguage({ doc: freshDoc(), storage: memoryStorage() }));
  check("initLanguage: search/languages/belge verilmezse küresel konum/navigator yoksa da çalışıyor (Node'da location yok)", SUPPORTED_LANGS.includes(globals.value) && globals.warnings.length === 0);
  const withSwitch = freshDoc();
  withSwitch.body.insertAdjacentHTML("beforeend", '<button type="button" class="lang-switch-btn" data-lang="tr" aria-pressed="false">Türkçe</button><button type="button" class="lang-switch-btn" data-lang="en" aria-pressed="false">English</button>');
  const switchStore = memoryStorage();
  initLanguage({ doc: withSwitch, search: "", storage: switchStore, languages: [] });
  const switchButtons = [...withSwitch.querySelectorAll(".lang-switch-btn")];
  const pressedAtStart = switchButtons.map((b) => b.getAttribute("aria-pressed")).join(",");
  switchButtons[1].click();
  check("initLanguage: sayfadaki dil düğmelerini de bağlıyor (başlangıçta aria-pressed seçili dili gösteriyor; tıklayınca dil değişiyor ve saklanıyor)", pressedAtStart === "true,false" && getLang() === "en" && switchStore.data[LANG_STORAGE_KEY] === "en" && withSwitch.documentElement.getAttribute("lang") === "en", `${pressedAtStart} ${getLang()} ${json(switchStore.data)}`);
  setLang("tr", { doc: null, persist: false });
}
{
  // setupLangSwitch
  const doc = freshDoc();
  doc.body.insertAdjacentHTML(
    "beforeend",
    '<div class="lang-switch"><button type="button" class="lang-switch-btn" data-lang="tr" aria-pressed="false">Türkçe</button><button type="button" class="lang-switch-btn" data-lang="en" aria-pressed="false">English</button><button type="button" class="lang-switch-btn" data-lang="xx" aria-pressed="false">Xx</button></div>',
  );
  const store = memoryStorage();
  const events = [];
  setLang("tr", { doc, persist: false }); // başlangıç durumu; olayları bundan SONRA dinliyoruz
  doc.addEventListener(LANG_CHANGE_EVENT, (e) => events.push(e.detail.lang));
  const first = setupLangSwitch(doc, { storage: store });
  const second = setupLangSwitch(doc, { storage: store });
  const pressed = () => [...doc.querySelectorAll(".lang-switch-btn")].map((b) => b.getAttribute("aria-pressed")).join(",");
  const [btnTr, btnEn, btnXx] = doc.querySelectorAll(".lang-switch-btn");
  check(`setupLangSwitch: 3 düğmeyi bağlıyor, ikinci çağrı hiçbirini yeniden bağlamıyor (${first}/${second}); başlangıçta aria-pressed seçili dili gösteriyor (${pressed()})`, first === 3 && second === 0 && pressed() === "true,false,false");
  btnEn.click();
  check("İngilizce düğmesi: arayüz İngilizce, aria-pressed güncel, seçim depolandı, bir olay", getLang() === "en" && pressed() === "false,true,false" && store.data[LANG_STORAGE_KEY] === "en" && json(events) === json(["en"]) && doc.getElementById("page-modal-title").textContent === EN("pick.page"));
  btnXx.click();
  check("desteklenmeyen dil düğmesi (data-lang=xx): hiçbir şey değişmiyor", getLang() === "en" && pressed() === "false,true,false" && events.length === 1);
  btnTr.click();
  btnEn.click();
  btnEn.click();
  check(`tıklama başına tam bir olay (çift bağlanma yok; ${events.length} tıklamada ${events.length} olay: ${events.join(",")})`, json(events) === json(["en", "tr", "en", "en"]));
  btnTr.click();
  check("Türkçe düğmesi: Türkçeye dönüş, aria-pressed, depolanan 'tr'; DOM ilk haline döndü (düğme işaretlemesi hariç)", getLang() === "tr" && pressed() === "true,false,false" && store.data[LANG_STORAGE_KEY] === "tr" && doc.getElementById("page-modal-title").textContent === TR("pick.page"));
  check("setupLangSwitch: belge yok / yanlış nesne -> 0", setupLangSwitch(null) === 0 && setupLangSwitch({}) === 0);
  setLang("tr", { doc: null, persist: false });
}

// ---- 5. Bağlantılar ------------------------------------------------------------------------------------------------------------
// app.js içe aktarılınca main() çalışır; burada veri istekleri reddedilir (ağ yok) ve catch dalı #loading'e yazar. Her dil ayrı
// süreçte: modül durumu (seçili dil, önbelleğe alınan öğeler) temiz başlar.
const STARTUP_FAILURE_CHILD = `
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const { JSDOM } = await import("jsdom");
const [rootDir, query] = process.argv.slice(1);
const dom = new JSDOM(fs.readFileSync(path.join(rootDir, "index.html"), "utf8"), { url: "http://localhost/" + query, pretendToBeVisual: true });
const w = dom.window;
const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
def("window", w);
for (const k of ["document", "navigator", "location", "localStorage"]) def(k, w[k]);
def("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
w.createHarfBuzz = () => new Promise(() => {});
await import(pathToFileURL(path.join(rootDir, "js", "app.js")).href);
await new Promise((r) => setTimeout(r, 150)); // ekran okuyucu anonsu 50 ms gecikmeyle yazılıyor (announce.js)
const el = w.document.getElementById("loading");
const inner = el.querySelector(".loading-inner");
process.stdout.write(JSON.stringify({
  text: el.textContent.trim(),
  hidden: el.classList.contains("hidden"),
  inner: inner ? inner.textContent.trim() : null,
  spinner: !!el.querySelector(".loading-mark"),
  announced: w.document.getElementById("nav-announcer").textContent,
}));
process.exit(0);
`;
function startupFailure(query) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["--input-type=module", "-e", STARTUP_FAILURE_CHILD, ROOT, query], { cwd: TEST_DIR, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 60_000);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => {
      clearTimeout(timer);
      let got = null;
      try {
        got = JSON.parse(out);
      } catch {
        got = null;
      }
      resolve({ code, got, err: err.trim().split("\n").slice(0, 6).join(" ¶ ") });
    });
  });
}
{
  const NEW_FILES = ["i18n.js", "strings-en.js", "strings-tr.js"];
  const appJs = read("js", "app.js");
  check(`app.js: initLanguage içe aktarılıyor ve main()'in İLK işi (try'dan önce, yüklemeden önce) olarak çağrılıyor`, /^import \{[^}]*\binitLanguage\b[^}]*\} from "\.\/i18n\.js";$/m.test(appJs) && /async function main\(\) \{\s*initLanguage\(\);/.test(appJs));
  // Açılış başarısız olursa main()'in catch dalı yükleme ekranına iletiyi yazar: gerçek main() üzerinde, iki dilde.
  const [failTr, failEn] = await Promise.all([startupFailure(""), startupFailure("?lang=en")]);
  const errTr = "Yükleme hatası: Failed to fetch";
  const errEn = String(EN("loading.error")).replace("{message}", "Failed to fetch");
  check('app.js: açılış hatası Türkçe arayüzde değişmedi ("Yükleme hatası: …") ve yükleme ekranı görünür kalıyor', failTr.code === 0 && failTr.got?.text === errTr && failTr.got.hidden === false, `çıkış ${failTr.code}: ${json(failTr.got)} ${failTr.err}`);
  check("app.js: ?lang=en ile açılış hatası İngilizce (loading.error)", failEn.code === 0 && failEn.got?.text === errEn && failEn.got.hidden === false, `çıkış ${failEn.code}: ${json(failEn.got)} ${failEn.err}`);
  check("app.js: açılış hatasında dönen simge kalkıyor, ileti .loading-inner'a ve ekran okuyucu bölgesine (#nav-announcer) yazılıyor, iki dilde",
    [[failTr, errTr], [failEn, errEn]].every(([r, message]) => r.got?.spinner === false && r.got.inner === message && r.got.announced === message), `${json(failTr.got)} ${json(failEn.got)}`);
  const sw = read("sw.js");
  const swMissing = NEW_FILES.filter((f) => !sw.includes(`"js/${f}"`));
  check(`sw.js: PRECACHE_URLS'te ${NEW_FILES.map((f) => `js/${f}`).join(", ")} (çevrimdışı açılışta tablolar da gelsin; eksik: ${swMissing.join(", ") || "yok"})`, swMissing.length === 0);
  check("test/uygulama_kaynagi.mjs: üç dosya LIBRARY_MODULES'te, APP_MODULES'te değil", NEW_FILES.every((f) => LIBRARY_MODULES.includes(f) && !APP_MODULES.includes(f)), `${NEW_FILES.filter((f) => !LIBRARY_MODULES.includes(f)).join(", ")}`);
  const i18nSrc = read("js", "i18n.js");
  const imports = [...i18nSrc.matchAll(/^import\s*\{[^}]*\}\s*from\s*"\.\/([\w.-]+\.js)";/gm)].map((m) => m[1]);
  check(`i18n.js: yalnız iki metin tablosunu içe aktarıyor (kütüphane modülü: uygulama durumuna bağlanmıyor; bulunan: ${imports.join(", ")})`, sameSet(["strings-en.js", "strings-tr.js"], imports));
  check("strings-*.js: hiçbir şey içe aktarmıyor, yalnız tek bir `export const` (varsayılan dışa aktarma yok)", ["strings-tr.js", "strings-en.js"].every((f) => !/^import\b/m.test(read("js", f)) && (read("js", f).match(/^export\b/gm) || []).length === 1 && !/export default/.test(read("js", f))));
  check("i18n.js: dışa aktarılan adlar test edilenler (SUPPORTED_LANGS, DEFAULT_LANG, AUTO_DETECT, LANG_STORAGE_KEY, LANG_CHANGE_EVENT, normalizeLang, detectLang, t, getLang, withAblative, applyStaticTexts, setLang, setupLangSwitch, initLanguage)", sameSet(["SUPPORTED_LANGS", "DEFAULT_LANG", "AUTO_DETECT", "LANG_STORAGE_KEY", "LANG_CHANGE_EVENT", "normalizeLang", "detectLang", "t", "getLang", "withAblative", "applyStaticTexts", "setLang", "setupLangSwitch", "initLanguage"], [...i18nSrc.matchAll(/^export (?:const|function) ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1])));
  const arch = read("ARCHITECTURE.md");
  const dev = read("GELISTIRICI.md");
  // Bir belgenin bir bölümü: başlıktan, aynı ya da daha üst düzeydeki sonraki başlığa kadar ("## " bölümü "### " alt başlıklarını içerir).
  const sectionOf = (doc, heading) => {
    const lines = doc.split("\n");
    const level = /^#+/.exec(heading)[0].length;
    const start = lines.findIndex((l) => l.trim() === heading);
    if (start < 0) return "";
    const end = lines.findIndex((l, i) => i > start && /^#+ /.test(l) && /^#+/.exec(l)[0].length <= level);
    return lines.slice(start, end < 0 ? undefined : end).join("\n");
  };
  const archSection = sectionOf(arch, "### Interface language");
  const archWant = ["`js/i18n.js`", "`data-i18n`", "`initLanguage`", "`AUTO_DETECT`", "`?lang=en`", "`mushaf:langchange`", "`test/i18n_test.mjs`"];
  check(`ARCHITECTURE.md: "### Interface language" bölümü var ve ${archWant.join(", ")} anılıyor (eksik: ${archWant.filter((x) => !archSection.includes(x)).join(", ") || "yok"})`, archSection !== "" && archWant.every((x) => archSection.includes(x)));
  const devSection = sectionOf(dev, "## Arayüz dili");
  const devWant = ["js/i18n.js", "js/strings-tr.js", "js/strings-en.js", "test/i18n_test.mjs", "data-i18n", "initLanguage", "setupLangSwitch", "AUTO_DETECT", "?lang=en", "mushaf:langchange", "JS_MANAGED"];
  check(`GELISTIRICI.md: "## Arayüz dili" bölümü var ve ${devWant.join(", ")} anılıyor (eksik: ${devWant.filter((x) => !devSection.includes(x)).join(", ") || "yok"})`, devSection !== "" && devWant.every((x) => devSection.includes(x)));
  // Bölüm "t() kullanan modüller"i sayıyla ve adlarıyla söylüyor: koda bakılıp doğrulanır (yeni bir modül t() alınca belge de güncellensin).
  const tUsers = fs.readdirSync(path.join(ROOT, "js")).filter((f) => f.endsWith(".js") && f !== "i18n.js" && !/^strings-/.test(f) && /(?<![\w.$])t\(/.test(read("js", f).replace(/^\s*\/\/.*$/gm, ""))).sort();
  const TR_NUMBER = { 6: "altı", 7: "yedi", 8: "sekiz", 9: "dokuz", 10: "on", 11: "on bir", 12: "on iki", 13: "on üç", 14: "on dört", 15: "on beş", 16: "on altı" };
  const flatSection = devSection.replace(/\s+/g, " ");
  const tMissing = tUsers.filter((f) => !flatSection.includes(`js/${f}`));
  check(`GELISTIRICI.md "Arayüz dili": t() çağıran ${tUsers.length} modülün sayısı ("Şimdilik ${TR_NUMBER[tUsers.length]} modül \`t()\` kullanıyor") ve adları doğru (eksik ad: ${tMissing.join(", ") || "yok"})`, tMissing.length === 0 && flatSection.includes(`Şimdilik ${TR_NUMBER[tUsers.length]} modül \`t()\` kullanıyor`));
  const ids = JS_MANAGED.map(([id]) => `#${id.replace(/^ezber-(dinle|oku|yaz)-(surah|reciter)-btn-text$/, "ezber-{dinle,oku,yaz}-$2-btn-text")}`);
  const unnamed = uniq(JS_MANAGED.map(([id]) => id)).filter((id) => !devSection.includes(`#${id}`) && !(/^ezber-(dinle|oku|yaz)-surah-btn-text$/.test(id) && devSection.includes("#ezber-{dinle,oku,yaz}-surah-btn-text")) && !(id === "ezber-dinle-reciter-btn-text" && devSection.includes("#ezber-dinle-reciter-btn-text")));
  check(`GELISTIRICI.md "Arayüz dili": JS yönetimli sekiz öğenin hepsi anılıyor (anılmayan: ${unnamed.join(", ") || "yok"}; liste ${ids.length} satır)`, unnamed.length === 0 && JS_MANAGED.length === 8 && /[Ss]ekiz öğe/.test(devSection));
  const mapSection = sectionOf(dev, "## Modül haritası");
  const mapMissing = ["js/i18n.js", "js/strings-tr.js", "js/strings-en.js"].filter((x) => !mapSection.includes(x));
  check(`GELISTIRICI.md "Modül haritası": üç yeni modül anılıyor (eksik: ${mapMissing.join(", ") || "yok"})`, mapMissing.length === 0);
}

// ---- 6. Yardımcıların kendi sınamaları -----------------------------------------------------------------------------------------
{
  const synth = new JSDOM(
    '<!doctype html><html lang="tr"><head><title data-i18n="doc.title">T</title><meta name="description" content="Açıklama"></head><body>' +
      '<p>Merhaba</p><p data-i18n="common.close">Tamam</p><span lang="ar">بسم</span><span id="m">Yönetilen</span><button aria-label="Kapat">1</button>' +
      '<button aria-label="Kapat" data-i18n-aria-label="common.close">2</button><input placeholder="Ara"><a title="12">3</a><div id="w"><b>İç</b></div></body></html>',
  ).window.document;
  const found = strays(synth, new Set(["m", "w"]));
  check(`strays: işaretsiz metni, işaretsiz özniteliği ve işaretsiz meta açıklamasını buluyor; işaretliyi, Arapçayı, yönetimliyi (ve çocuklarını) ve harfsiz değeri atlıyor (bulunan: ${json(found)})`, json(found) === json(["metin: Merhaba", "button[aria-label]: Kapat", "input[placeholder]: Ara", "meta description: Açıklama"]));
  const sample = 'const a = t("x.y");\n// t("c.d")\n/* t("e.f") */\nconst b = getAttribute("g.h"); const c = format("i.j"); t("k.l", { n: 1 });\nconst u = "https://x.y/z"; t(`m.n`); t(`o.${p}`); t(q);';
  check(`codeKeys: t("...") anahtarlarını çıkarıyor; yorumları, getAttribute/format gibi başka çağrıları ve dinamik anahtarları atlıyor (bulunan: ${json(codeKeys(sample))})`, json(codeKeys(sample)) === json(["x.y", "k.l", "m.n"]));
  const diff = firstDiff("abcdef", "abcxef");
  check("firstDiff: ilk farkın yerini söylüyor", /3\. karakterde/.test(diff));
  check(`visibleTexts: gerçek index.html'de en az 100 metin/öznitelik buluyor ve JS yönetimli öğeleri atmadan bakınca işaretsiz Türkçe de görüyor (tarayıcı vakumlu değil)`, visibleTexts(D, MANAGED_IDS).length >= 100 && visibleTexts(D).filter((x) => !x.marked && LETTER.test(x.text)).length >= 8);
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (arayüz dili: ${TR_KEYS.length} anahtar x ${SUPPORTED_LANGS.length} dil, ${textMarked.length} metin işareti, ${JS_MANAGED.length} JS yönetimli öğe; tablolar, index.html, mantık, DOM uygulaması, bağlantılar; ${checks} kontrol).`);
}
