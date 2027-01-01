// Ayet paneli: bir veri dosyası indirilemeyince panel bunu söylüyor mu? Regresyon kontrolü.
//
// Neden var: Ayet paneli, meal ya da tefsir dosyası indirilemeyince (çevrimdışı, sunucu hatası) "Bu ayet için meal bulunamadı." /
// "Bu ayet için tefsir bulunamadı." diyordu: metin yok değil, dosya gelmemiş. Aynı panelde Kelime Meali çevirisiz Arapça kelimeler
// gösteriyor ama nedenini söylemiyordu; Konular bölümü de hiç görünmüyordu (ayetin konusu yokmuş gibi). Düzeltme
// (js/ayah-panel.js): indirilemeyen her bölüm Sure Bilgisi penceresindeki "Yüklenemedi, lütfen tekrar deneyin." (common.loadfailed)
// satırını yazıyor; dosya geldiyse ama ayetin girdisi yoksa "bulunamadı" aynen duruyor. Yeniden denemek için panel (tefsirde sekme)
// kapatılıp açılıyor: başarısız indirme hatırlanmıyor (lang-data.js, tafsir.js).
//
// Nasıl sınanıyor: ayah-panel.js'ten çıkarılan GERÇEK işlevler (openWordMeal, openWordMealStructure, ayahPanelBodyHTML,
// ayahTopicsRowHTML, tefsir sekmesi işlevleri, closeWordMeal) x GERÇEK meal.js / wordmeal.js / topics.js / tafsir.js x GERÇEK veri
// dosyaları x SAHTE fetch (dosya başına: bağlantı hatası ya da HTTP 404). Modüllerin önbelleği senaryolar arasında paylaşılmasın diye
// her senaryo onları yeniden yüklüyor (?s=N). Sayfanın kendisi (SVG, kesim) sahte: burada yalnızca panelin içeriğine bakılıyor.
//
// SINIRLAR: jsdom'da düzen ve erişilebilirlik ağacı yok; gerçek tarayıcıda ayrıca denendi (GELISTIRICI.md). Gerçek ekran okuyucu
// çalıştırılmadı.
//
//   node ayet_paneli_indirme_test.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { JSDOM, VirtualConsole } from "jsdom";
import { getLang, setLang, t } from "../js/i18n.js";
import { appSource } from "./uygulama_kaynagi.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..");

let failures = 0;
let checks = 0;
function check(name, cond, detail) {
  checks++;
  if (!cond) {
    failures++;
    console.error(`FAIL: ${name}`);
    if (detail !== undefined) console.error(`      ${String(detail).replace(/\s+/g, " ").slice(0, 300)}`);
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(cond, label, timeout = 6000) {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeout) {
      check(`${label}: zaman aşımı olmadan tamamlandı`, false);
      return;
    }
    await sleep(10);
  }
}

// Bir işlevin kaynağı (süslü parantezleri sayarak; şablon dizgelerindeki ${...} dengeli).
function fnSource(name) {
  const m = new RegExp(`(?:async )?function ${name}\\(`).exec(appSource);
  if (!m) return null;
  const open = appSource.indexOf("{", appSource.indexOf(")", m.index));
  let depth = 0;
  for (let i = open; i < appSource.length; i++) {
    if (appSource[i] === "{") depth++;
    else if (appSource[i] === "}" && --depth === 0) return appSource.slice(m.index, i + 1);
  }
  return null;
}
const NAMES = [
  "escapeHtml", "loadingHTML", "ayahTopicsRowHTML", "ayahPanelBodyHTML", "tafsirContentHTML", "updateTafsirTabsUI",
  "animateTafsirClosed", "clearTafsirContent", "showTafsirContent", "onTafsirTabClick", "openWordMealStructure",
  "openWordMeal", "closeWordMeal", "wordMealRefLabel",
];
// Düzeltmeyle gelen işlev: olmayan kaynakta (eski kod) test çökmesin, aşağıdaki denetimler başarısız olsun.
const OPTIONAL = ["loadFailedHTML"];
const SRCS = Object.fromEntries([...NAMES, ...OPTIONAL].map((n) => [n, fnSource(n)]));
const missing = NAMES.filter((n) => !SRCS[n]);
check(`ayah-panel.js: gerekli işlevlerin hepsi bulundu (eksik: ${missing.join(", ") || "yok"})`, missing.length === 0);
if (missing.length) {
  console.error(`${failures} check(s) failed.`);
  process.exit(1);
}
const PRESENT = [...NAMES, ...OPTIONAL].filter((n) => SRCS[n]);
const DEP_NAMES = [
  "state", "els", "document", "console", "setTimeout", "requestAnimationFrame", "t", "getLang", "surahName",
  "announce", "layoutPageContainer", "mountClosedPage", "syncAyahNav", "openTopicsModal", "topicChipHTML", "getTopicsIndex",
  "ayahRawWords", "buildWordMealCards", "renderWordMealCardsHTML", "getCachedWordMealData", "isWordMealDataReady", "loadWordMealData",
  "getCachedMealData", "getMealText", "getMealNotes", "renderMealHTML", "isMealDataReady", "loadMealData",
  "isTopicsDataReady", "loadTopicsData",
  "tafsirSourceIds", "tafsirSourceLabel", "isTafsirSourceAvailable", "isTafsirDataReady", "getCachedTafsirData", "loadTafsirData",
  "resolveTafsirText", "tafsirCreditHTML", "tafsirTextHTML",
];
const factory = new Function(...DEP_NAMES, `${PRESENT.map((n) => SRCS[n]).join("\n")}\nreturn { ${PRESENT.join(", ")} };`);

const FILES = {
  tr: { wordMeal: "data/word-meal.json", meal: "data/meal.json", topics: "data/topics-tr.json", tafsir: "data/tafsir-saadi.json" },
  en: { wordMeal: "data/word-meal-en.json", meal: "data/meal-en.json", topics: "data/topics-en.json", tafsir: "data/tafsir-saadi.json" },
};
const AYAH = { surah: 2, ayah: 255 };
const RAW_WORDS = [{ i: 1, t: "ٱللَّهُ" }, { i: 2, t: "لَآ" }, { i: 3, t: "إِلَـٰهَ" }, { i: 4, t: "\u06dd٢٥٥" }];
const WORDS = 3; // sondaki ayet sonu işareti kart olmaz

const textCache = new Map();
const readData = (file) => {
  if (!textCache.has(file)) textCache.set(file, fs.readFileSync(path.join(ROOT, file), "utf-8"));
  return JSON.parse(textCache.get(file));
};
// fetch'in sahtesi: `net.failing` dosya -> "http" (404) ya da "net" (bağlantı yok); `net.data` dosyanın yerine verilecek içerik.
const net = { failing: new Map(), data: new Map(), log: [] };
globalThis.fetch = async (file) => {
  net.log.push(String(file));
  const mode = net.failing.get(String(file));
  await sleep(5);
  if (mode === "net") throw new TypeError("Failed to fetch");
  if (mode === "http") return { ok: false, status: 404, json: async () => ({}) };
  const data = net.data.has(String(file)) ? net.data.get(String(file)) : readData(String(file));
  return { ok: true, status: 200, json: async () => data };
};

let moduleRun = 0;
async function makeEnv() {
  moduleRun++;
  const load = (name) => import(`${pathToFileURL(path.join(ROOT, "js", name)).href}?s=${moduleRun}`);
  const [meal, wordmeal, topics, tafsir] = await Promise.all([load("meal.js"), load("wordmeal.js"), load("topics.js"), load("tafsir.js")]);
  const dom = new JSDOM(`<!DOCTYPE html><html lang="${getLang()}"><body><main id="page"></main></body></html>`, { virtualConsole: new VirtualConsole() });
  const d = dom.window.document;
  const svg = d.createElementNS("http://www.w3.org/2000/svg", "svg");
  const state = {
    currentPage: 42,
    currentPageSegments: [{ surah: 2, ayah: 255, baselineY: 5000 }],
    currentPageSurahHeaderTopYs: [],
    pageCache: new Map([[42, { svg }]]),
    surahs: { 2: { name: "Bakara" } },
    wordMeal: { open: false, ayah: null, tafsirActive: null, tafsirRequestId: 0 },
  };
  const errors = [];
  const deps = {
    state,
    els: { pageContainer: d.getElementById("page") },
    document: d,
    console: { error: (...a) => errors.push(a.map(String).join(" ")) },
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    requestAnimationFrame: (fn) => setTimeout(fn, 0),
    t,
    getLang,
    surahName: (info) => info.name,
    announce: () => {},
    layoutPageContainer: () => {},
    mountClosedPage: () => {},
    syncAyahNav: () => {},
    openTopicsModal: () => {},
    topicChipHTML: (topic) => `<button type="button" class="topic-chip" data-id="${topic.topic_id}">x</button>`,
    getTopicsIndex: topics.getTopicsIndex,
    ayahRawWords: () => RAW_WORDS,
    buildWordMealCards: wordmeal.buildWordMealCards,
    renderWordMealCardsHTML: wordmeal.renderWordMealCardsHTML,
    getCachedWordMealData: wordmeal.getCachedWordMealData,
    isWordMealDataReady: wordmeal.isWordMealDataReady,
    loadWordMealData: wordmeal.loadWordMealData,
    getCachedMealData: meal.getCachedMealData,
    getMealText: meal.getMealText,
    getMealNotes: meal.getMealNotes,
    renderMealHTML: meal.renderMealHTML,
    isMealDataReady: meal.isMealDataReady,
    loadMealData: meal.loadMealData,
    isTopicsDataReady: topics.isTopicsDataReady,
    loadTopicsData: topics.loadTopicsData,
    tafsirSourceIds: tafsir.tafsirSourceIds,
    tafsirSourceLabel: tafsir.tafsirSourceLabel,
    isTafsirSourceAvailable: tafsir.isTafsirSourceAvailable,
    isTafsirDataReady: tafsir.isTafsirDataReady,
    getCachedTafsirData: tafsir.getCachedTafsirData,
    loadTafsirData: tafsir.loadTafsirData,
    resolveTafsirText: tafsir.resolveTafsirText,
    tafsirCreditHTML: tafsir.tafsirCreditHTML,
    tafsirTextHTML: tafsir.tafsirTextHTML,
  };
  const api = factory(...DEP_NAMES.map((n) => deps[n]));
  const env = { state, api, errors, loadWordMeal: () => wordmeal.loadWordMealData() };
  env.body = () => state.wordMeal.bodyEl;
  // Panelin gövdesindeki bölümler, etiketine göre: { "Meal": element, ... }
  env.sections = () => Object.fromEntries([...env.body().querySelectorAll(":scope > .wm-section")].map((s) => [s.querySelector(".wm-section-label").textContent, s]));
  env.section = (key) => env.sections()[t(key)];
  env.tabContent = () => env.body().querySelector(".wm-tafsir-content");
  env.tab = () => env.body().querySelector(".wm-tafsir-tab");
  // openWordMeal'i bitene kadar bekler; dönen değer: beklerken gövdede "Yükleniyor…" görünmüş müydü.
  env.open = async (ayah = AYAH) => {
    const done = api.openWordMeal(ayah);
    const sawLoading = !!env.body() && env.body().textContent.trim() === t("common.loading");
    await done;
    return sawLoading;
  };
  env.close = async () => {
    api.closeWordMeal();
    await sleep(450); // jsdom'da transitionend yok: kapanış 400 ms yedek zamanlayıcıyla bitiyor
  };
  // Tefsir sekmesine basar ve içerik "Yükleniyor…" olmaktan çıkana kadar bekler.
  env.openTab = async () => {
    env.tab().click();
    const sawLoading = env.tabContent().textContent.trim() === t("common.loading");
    await waitFor(() => env.tabContent().textContent.trim() !== t("common.loading"), "tefsir sekmesi");
    await sleep(5);
    return sawLoading;
  };
  return env;
}

// Bölümün etiketi dışındaki metni.
const bodyText = (section) => {
  if (!section) return "(bölüm yok)";
  const clone = section.cloneNode(true);
  clone.querySelector(".wm-section-label")?.remove();
  return clone.textContent.replace(/\s+/g, " ").trim();
};
const failLines = (root) => (root ? [...root.querySelectorAll("p.word-meal-loading")].filter((p) => p.textContent.trim() === t("common.loadfailed")) : []);

async function scenarios(lang) {
  setLang(lang, { persist: false });
  const F = FILES[lang];
  const tag = lang === "tr" ? "" : " (İngilizce)";
  const loadFailed = t("common.loadfailed");
  if (lang === "tr") check("common.loadfailed Türkçe metni (elle yazılmış)", loadFailed === "Yüklenemedi, lütfen tekrar deneyin.", loadFailed);

  // -- A. dört dosya da indirilemiyor, sonra bağlantı geri geliyor ------------------------------------------------------
  {
    net.failing = new Map([[F.wordMeal, "net"], [F.meal, "net"], [F.topics, "http"], [F.tafsir, "http"]]);
    net.data = new Map();
    const env = await makeEnv();
    const sawLoading = await env.open();
    check(`hepsi başarısız${tag}: indirme sürerken gövdede "Yükleniyor…" görünüyor`, sawLoading);
    check(`hepsi başarısız${tag}: dört bölüm de duruyor`, ["topics.label", "wordmeal.label", "meal.label", "tafsir.label"].every((k) => !!env.section(k)), Object.keys(env.sections()).join(" | "));
    const topicsSec = env.section("topics.label");
    check(`hepsi başarısız${tag}: Konular bölümü "yüklenemedi" diyor, konu etiketi yok`, bodyText(topicsSec) === loadFailed && !topicsSec.querySelector(".topic-chip"), bodyText(topicsSec));
    const wordSec = env.section("wordmeal.label");
    check(`hepsi başarısız${tag}: Kelime Meali "yüklenemedi" diyor`, failLines(wordSec).length === 1, bodyText(wordSec));
    check(`hepsi başarısız${tag}: Kelime Meali Arapça kelimeleri yine gösteriyor (${WORDS} kart, çevirisiz)`, wordSec.querySelectorAll(".wbw-ar").length === WORDS && wordSec.querySelectorAll(".wbw-tr").length === 0);
    const mealSec = env.section("meal.label");
    check(`hepsi başarısız${tag}: Meal "yüklenemedi" diyor, "bulunamadı" demiyor`, bodyText(mealSec) === loadFailed && !mealSec.querySelector(".wm-meal-empty"), bodyText(mealSec));
    check(`hepsi başarısız${tag}: panelin hiçbir yerinde meal/tefsir "bulunamadı" iletisi yok`, !env.body().textContent.includes(t("meal.empty")) && !env.body().textContent.includes(t("tafsir.empty")));
    check(`hepsi başarısız${tag}: tefsir sekmesi açılmadan tefsir bölümünde ileti yok`, failLines(env.section("tafsir.label")).length === 0 && env.tabContent().textContent === "");
    check(`hepsi başarısız${tag}: üç dosyanın hatası konsola yazıldı`, env.errors.length === 3, env.errors.join(" ; "));

    const sawTabLoading = await env.openTab();
    check(`tefsir başarısız${tag}: indirme sürerken "Yükleniyor…" görünüyor`, sawTabLoading);
    const content = env.tabContent();
    check(`tefsir başarısız${tag}: içerik tam olarak "yüklenemedi" satırı ("bulunamadı" değil, atıf yok)`, content.textContent.trim() === loadFailed && content.querySelectorAll("p").length === 1 && !content.querySelector(".tafsir-kaynak"), content.textContent);
    check(`tefsir başarısız${tag}: sekme açık (aria-expanded="true") ve panel açık`, env.tab().getAttribute("aria-expanded") === "true" && env.body().querySelector(".wm-tafsir-panel").classList.contains("wm-open"));
    check(`tefsir başarısız${tag}: hata konsola yazıldı`, env.errors.length === 4, env.errors.join(" ; "));

    // Bağlantı geri geldi: sekmeyi kapatıp açmak yeniden indiriyor.
    net.failing = new Map();
    env.tab().click();
    await waitFor(() => env.tabContent().textContent === "", "tefsir sekmesi kapanışı");
    check(`yeniden deneme${tag}: sekme kapanınca "yüklenemedi" satırı DOM'dan kalkıyor`, env.tabContent().textContent === "" && env.tab().getAttribute("aria-expanded") === "false");
    const before = net.log.filter((f) => f === F.tafsir).length;
    await env.openTab();
    check(`yeniden deneme${tag}: sekme yeniden açılınca tefsir yeniden indiriliyor`, net.log.filter((f) => f === F.tafsir).length === before + 1);
    check(`yeniden deneme${tag}: tefsir metni ve atfı geliyor, "yüklenemedi" yok`, env.tabContent().textContent.length > 3000 && !!env.tabContent().querySelector(".tafsir-kaynak") && failLines(env.tabContent()).length === 0, env.tabContent().textContent);

    // Paneli kapatıp açmak meal, kelime meali ve konuları yeniden indiriyor.
    await env.close();
    const sawLoadingAgain = await env.open();
    check(`yeniden deneme${tag}: panel yeniden açılınca "Yükleniyor…" (dosyalar yeniden indiriliyor)`, sawLoadingAgain);
    check(`yeniden deneme${tag}: hiçbir bölümde "yüklenemedi" kalmıyor`, failLines(env.body()).length === 0, env.body().textContent);
    check(
      `yeniden deneme${tag}: meal metni, kelime çevirileri ve konu etiketleri geliyor`,
      !!env.section("meal.label").querySelector(".wm-meal-text") &&
        env.section("wordmeal.label").querySelectorAll(".wbw-tr").length === WORDS &&
        !!env.section("topics.label")?.querySelector(".topic-chip"),
      env.body().textContent
    );
  }

  // -- B. tek bir dosya indirilemiyor: yalnızca o bölüm bunu söylüyor ----------------------------------------------------
  for (const [name, key] of [["meal", "meal.label"], ["wordMeal", "wordmeal.label"], ["topics", "topics.label"]]) {
    net.failing = new Map([[F[name], "http"]]);
    net.data = new Map();
    const env = await makeEnv();
    await env.open();
    const failed = Object.entries(env.sections()).filter(([, sec]) => failLines(sec).length).map(([label]) => label);
    check(`yalnız ${name} başarısız${tag}: "yüklenemedi" yalnızca ${t(key)} bölümünde (bulunan: ${failed.join(", ") || "yok"})`, failed.length === 1 && failed[0] === t(key), env.body().textContent);
  }

  // -- C. dosya geldi ama ayetin girdisi yok: "bulunamadı" aynen, konu bölümü yok -------------------------------------------
  {
    net.failing = new Map();
    net.data = new Map([[F.meal, {}], [F.tafsir, {}], [F.topics, []]]);
    const env = await makeEnv();
    await env.open();
    check(`boş girdi${tag}: Meal "bulunamadı" diyor, "yüklenemedi" değil`, bodyText(env.section("meal.label")) === t("meal.empty"), bodyText(env.section("meal.label")));
    check(`boş girdi${tag}: konusu olmayan ayette Konular bölümü yok`, !env.section("topics.label"));
    await env.openTab();
    check(`boş girdi${tag}: tefsir "bulunamadı" diyor, "yüklenemedi" değil`, env.tabContent().textContent.trim() === t("tafsir.empty"), env.tabContent().textContent);
    check(`boş girdi${tag}: başarısız indirme yokken panelde "yüklenemedi" hiç yok`, failLines(env.body()).length === 0);
  }

  // -- C2. bir dosya zaten inmiş (ör. Ezber kelime mealini yükledi), ötekiler henüz inmemiş: "yüklenemedi" değil "Yükleniyor…" ------
  {
    net.failing = new Map([[F.meal, "net"]]);
    net.data = new Map();
    const env = await makeEnv();
    await env.loadWordMeal();
    const sawLoading = await env.open();
    check(`kısmen yüklü${tag}: meal henüz inerken gövdede "Yükleniyor…" (erken "yüklenemedi" yok)`, sawLoading);
    check(`kısmen yüklü${tag}: indirme bitince yalnız Meal "yüklenemedi" diyor`, failLines(env.section("meal.label")).length === 1 && failLines(env.body()).length === 1, env.body().textContent);
  }

  // -- D. indirme sürerken panel / sekme kapatılırsa sonradan hiçbir şey yazılmıyor ------------------------------------------
  {
    net.failing = new Map([[F.meal, "net"], [F.tafsir, "net"]]);
    net.data = new Map();
    const env = await makeEnv();
    const done = env.api.openWordMeal(AYAH);
    const bodyEl = env.body();
    env.api.closeWordMeal();
    await done;
    await sleep(450);
    check(`kapatılan panel${tag}: indirme bittikten sonra gövde yeniden yazılmıyor`, bodyEl.textContent.trim() === t("common.loading"), bodyEl.textContent);

    const env2 = await makeEnv();
    await env2.open();
    env2.tab().click();
    env2.tab().click(); // indirme sürerken sekmeyi kapat
    await sleep(500);
    check(`kapatılan sekme${tag}: başarısız indirme sonradan içeriğe yazmıyor`, env2.tabContent().textContent === "" && env2.tab().getAttribute("aria-expanded") === "false", env2.tabContent().textContent);
  }
}

await scenarios("tr");
await scenarios("en");
setLang("tr", { persist: false });

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (${checks} kontrol: ayet panelinde indirilemeyen meal / tefsir / kelime meali / konu dosyası "yüklenemedi" diyor, yeniden açınca yeniden indiriliyor; girdisi olmayan ayette "bulunamadı" aynen; iki arayüz dili).`);
}
