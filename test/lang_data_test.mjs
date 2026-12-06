// Dile göre veri yükleme: js/lang-data.js (createLangData) ve onu kullanan js/wordmeal.js. Regresyon kontrolü.
//
// Neden var: bazı içerik arayüz diline göre AYRI bir JSON dosyasında duruyor (şimdilik kelime meali: data/word-meal.json ve
// data/word-meal-en.json; meal, konu fihristi ve sure bilgisi sıradaki yamalarda aynı yükleyiciyi kullanacak). Uygulamanın geri
// kalanı yükleyicileri argümansız çağırıyor (loadWordMealData(), getCachedWordMealData(), isWordMealDataReady()) ve o anki arayüz
// dilinin dosyasını bekliyor. Sessizce bozulabilecek yerler:
//   - önbellek dil başına değil de tek olursa: ilk yüklenen dilin metni öbür dilde de görünür (İngilizce arayüzde Türkçe karşılıklar
//     ya da tersi) ve hiçbir hata çıkmaz;
//   - aynı dosya her çağrıda yeniden indirilir (kelime meali 1,8 MB), ya da aynı anda gelen iki çağrı iki indirme yapar;
//   - başarısız bir indirme önbelleğe girer: ağ düzelse de o dil oturum boyunca veri göstermez;
//   - dosyası olmayan bir dil ya da "constructor" gibi bir ad çöker ya da boş döner (Türkçe dosya yedek olmalı);
//   - argümansız çağrı dili i18n.js'ten almazsa çağıranlar yanlış dilin verisini alır.
//
// Burada kontrol edilenler:
//   (1) createLangData, SAHTE fetch ile: kurulum hataları; fileFor (yedek dil, prototip adları); yüklenmeden önce isReady/get ve bunların
//       indirme başlatmaması; bir dili yükleme (tek indirme, öbür dil hazır DEĞİL); eşzamanlı çağrılar (tek indirme, aynı söz); iki dil
//       ters sırayla gelince karışmama; dosyası olmayan dilin yedek dosyayı paylaşması; başarısız indirme (HTTP hatası ve ağ hatası:
//       önbelleğe girmiyor, sonraki çağrı yeniden deniyor, eşzamanlı çağıranlar aynı hatayı görüyor); argümansız çağrının arayüz dilini
//       izlemesi; yükleyicilerin birbirinden bağımsızlığı;
//   (2) js/wordmeal.js, GERÇEK iki veri dosyası ve sahte fetch ile: arayüz dili en iken data/word-meal-en.json, tr iken
//       data/word-meal.json isteniyor; sarmalayıcılar argümansız ve argümanlı; kartlar arayüz dilinin verisiyle kuruluyor; boş kart
//       iletisi arayüz dilinde; çizilen kartta gloss'un lang'ı yok (belge dilini izliyor);
//   (3) Kablolar: wordmeal.js'in yükleyiciyi iki dosyayla kurması, eski tek önbellek değişkenlerinin kalmaması, lang-data.js'te modül
//       düzeyinde değişken durum olmaması; Türkçe etiketin ve boş kart iletisinin değerlerinin değişmemesi ("Türkçe arayüz değişmedi":
//       bu iki metin tabloya taşınmadan önce düz Türkçe dizgiydi) ve ayet panelinin bölüm etiketini t("wordmeal.label") ile yazması.
//
// NOT: gerçek ağ ve gerçek tarayıcı yok; yükleyicinin mantığı sahte bir fetch ile sınanıyor. Gerçek tarayıcıda ?lang=en ile ayet
// panelinin İngilizce kartları göstermesi ayrıca elle/Chromium'da denendi (GELISTIRICI.md, "Arayüz dili").
//
//   node lang_data_test.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { escapeHtml } from "../js/html.js";
import { DEFAULT_LANG, getLang, setLang } from "../js/i18n.js";
import { createLangData } from "../js/lang-data.js";
import { STRINGS_EN } from "../js/strings-en.js";
import { STRINGS_TR } from "../js/strings-tr.js";
import { MARKER, buildWordMealCards, getCachedWordMealData, isWordMealDataReady, loadWordMealData, renderWordMealCardsHTML } from "../js/wordmeal.js";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TEST_DIR, "..");

let failures = 0;
let checks = 0;
function check(name, cond, detail) {
  checks++;
  if (!cond) {
    failures++;
    console.error(`FAIL: ${name}`);
    if (detail !== undefined) console.error(`      ${String(detail).slice(0, 600)}`);
  }
}

const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8");
const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const rejection = async (promise) => {
  try {
    await promise;
    return null;
  } catch (err) {
    return err;
  }
};

// Arayüz dilini sunucusuz/DOM'suz değiştirir (i18n.js'in kendi setLang'ı; depolamaya yazmaz).
const useLang = (lang) => setLang(lang, { doc: null, persist: false });

// ---- Sahte ağ ----------------------------------------------------------------------------------------------------------------
// `files`: { adres: JSON }. Her istek `log`a yazılır. hold(adres), o adrese gelen istekleri dönen release() çağrılana kadar bekletir
// (yanıtların sırasını elle belirlemek için); breakWith(adres, kod) HTTP hatası, dropNetwork(adres) ağ hatası verdirir; fix(adres)
// ikisini de kaldırır. Her yanıt veriyi YENİ bir kopya olarak verir: iki indirme iki ayrı nesne üretir, "aynı nesne" denetimi bu yüzden
// gerçek bir önbellek kanıtıdır.
function makeNet(files) {
  const log = [];
  const gates = new Map();
  const statuses = new Map();
  const down = new Set();
  return {
    log,
    hold(url) {
      let open;
      gates.set(url, new Promise((resolve) => (open = resolve)));
      return () => {
        gates.delete(url);
        open();
      };
    },
    breakWith(url, code) {
      statuses.set(url, code);
    },
    dropNetwork(url) {
      down.add(url);
    },
    fix(url) {
      statuses.delete(url);
      down.delete(url);
    },
    async fetch(url) {
      log.push(String(url));
      const gate = gates.get(url);
      if (gate) await gate;
      if (down.has(url)) throw new TypeError("sahte ağ hatası");
      const code = statuses.has(url) ? statuses.get(url) : Object.hasOwn(files, url) ? 200 : 404;
      if (code !== 200) {
        return {
          ok: false,
          status: code,
          json: async () => {
            throw new Error("gövde yok");
          },
        };
      }
      return { ok: true, status: 200, json: async () => structuredClone(files[url]) };
    },
  };
}
const realFetch = globalThis.fetch;
const useNet = (net) => {
  globalThis.fetch = (url) => net.fetch(url);
};

const DATA = { "a.json": { who: "tr" }, "b.json": { who: "en" } };
const makeLoader = () => createLangData({ tr: "a.json", en: "b.json" });

try {
  // ---- (1) createLangData ------------------------------------------------------------------------------------------------------

  // Kurulum
  {
    const failure = (files) => {
      try {
        createLangData(files);
        return null;
      } catch (err) {
        return err;
      }
    };
    const none = failure({});
    check(`createLangData({}): varsayılan dilin ("${DEFAULT_LANG}") dosyası yok diye kuruluşta hata veriyor`, none instanceof Error && none.message.includes(`"${DEFAULT_LANG}"`), none && none.message);
    check("createLangData({ en }): yalnız İngilizce dosyası olan tablo da reddediliyor (yedek dil olmadan eksik dil çökerdi)", failure({ en: "b.json" }) instanceof Error);
    check("createLangData: varsayılan dilin dosyası yalnızca prototipte ise (kendi anahtarı değilse) sayılmıyor", failure(Object.create({ tr: "a.json" })) instanceof Error);
    check("createLangData({ tr }): yalnız varsayılan dilin dosyası olan tablo kuruluyor", failure({ tr: "a.json" }) === null);
  }

  // fileFor
  {
    const ld = makeLoader();
    check("fileFor: tr -> a.json, en -> b.json", ld.fileFor("tr") === "a.json" && ld.fileFor("en") === "b.json");
    check("fileFor: dosyası olmayan dil (de, xx, boş) varsayılan dilin dosyasına düşüyor", ["de", "xx", ""].every((lang) => ld.fileFor(lang) === "a.json"));
    check(
      "fileFor: 'constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf' dil olarak sayılmıyor (yalnız tablonun kendi anahtarları): varsayılan dosya",
      ["constructor", "__proto__", "toString", "hasOwnProperty", "valueOf"].every((lang) => ld.fileFor(lang) === "a.json")
    );
    useLang("en");
    const followsEn = ld.fileFor() === "b.json";
    useLang("tr");
    const followsTr = ld.fileFor() === "a.json";
    useLang(DEFAULT_LANG);
    check("fileFor: argümansız çağrı arayüz dilinin dosyasını veriyor (en -> b.json, tr -> a.json)", followsEn && followsTr);
  }

  // Yüklenmeden önce
  {
    const net = makeNet(DATA);
    useNet(net);
    const ld = makeLoader();
    check("yüklenmeden: isReady false ve get null (iki dilde)", !ld.isReady("tr") && !ld.isReady("en") && ld.get("tr") === null && ld.get("en") === null);
    check("isReady/get sormak indirme BAŞLATMIYOR", net.log.length === 0, net.log.join(","));
  }

  // Bir dili yükleme
  {
    const net = makeNet(DATA);
    useNet(net);
    const ld = makeLoader();
    const en = await ld.load("en");
    check("load('en'): İngilizce dosyanın verisini döndürüyor", !!en && en.who === "en", JSON.stringify(en));
    check("load('en'): yalnızca b.json istendi", sameList(net.log, ["b.json"]), net.log.join(","));
    check("load('en') sonrası: en hazır ve get('en') load'ın döndürdüğü AYNI nesne (önbellek)", ld.isReady("en") && ld.get("en") === en);
    check("load('en') sonrası: tr hâlâ hazır DEĞİL ve get('tr') null (öbür dilin metni dönmüyor)", !ld.isReady("tr") && ld.get("tr") === null);
    const again = await ld.load("en");
    check("ikinci load('en'): yeniden indirmiyor ve aynı nesneyi veriyor", again === en && net.log.length === 1, net.log.join(","));
  }

  // Eşzamanlı çağrılar
  {
    const net = makeNet(DATA);
    useNet(net);
    const release = net.hold("b.json");
    const ld = makeLoader();
    const first = ld.load("en");
    const second = ld.load("en");
    check("eşzamanlı iki load('en'): TEK indirme ve aynı söz", net.log.length === 1 && first === second, net.log.join(","));
    check("indirme sürerken: hazır değil ve get null", !ld.isReady("en") && ld.get("en") === null);
    release();
    const [x, y] = await Promise.all([first, second]);
    check("indirme bitince iki çağıran da aynı veriyi alıyor ve önbellek dolu", x === y && x.who === "en" && ld.get("en") === x && ld.isReady("en"));
    check("... ve hâlâ tek indirme", net.log.length === 1, net.log.join(","));
  }

  // İki dil ters sırayla gelirken
  {
    const net = makeNet(DATA);
    useNet(net);
    const releaseTr = net.hold("a.json");
    const releaseEn = net.hold("b.json");
    const ld = makeLoader();
    const trPromise = ld.load("tr");
    const enPromise = ld.load("en");
    check("iki dil birlikte istenince iki AYRI indirme (her dosya bir kez)", sameList([...net.log].sort(), ["a.json", "b.json"]), net.log.join(","));
    releaseEn();
    const en = await enPromise;
    check("İngilizce önce geldi: en hazır, tr hazır değil ve get('tr') null", en.who === "en" && ld.isReady("en") && !ld.isReady("tr") && ld.get("tr") === null);
    releaseTr();
    const tr = await trPromise;
    check("Türkçe sonra geldi: her dil kendi verisini veriyor, karışmıyor", tr.who === "tr" && en.who === "en" && tr !== en && ld.get("tr") === tr && ld.get("en") === en);
  }

  // Dosyası olmayan dil
  {
    const net = makeNet(DATA);
    useNet(net);
    const ld = makeLoader();
    const tr = await ld.load("tr");
    const de = await ld.load("de");
    check("dosyası olmayan dil ('de') Türkçe dosyayı paylaşıyor: yeniden indirmiyor, aynı nesne, hazır", de === tr && net.log.length === 1 && ld.isReady("de") && ld.get("de") === tr, net.log.join(","));
    const net2 = makeNet(DATA);
    useNet(net2);
    const ld2 = makeLoader();
    const first = await ld2.load("xx");
    check("tersi: önce dosyası olmayan dil yüklenirse Türkçe de hazır oluyor (tek dosya, tek indirme)", first.who === "tr" && ld2.isReady("tr") && net2.log.length === 1, net2.log.join(","));
    const net3 = makeNet(DATA);
    useNet(net3);
    const onlyDefault = createLangData({ tr: "a.json" });
    const en = await onlyDefault.load("en");
    check("yalnız Türkçe dosyası olan yükleyicide 'en' istenince Türkçe veri geliyor (dil dosyası eklenene kadar yedek)", en.who === "tr" && sameList(net3.log, ["a.json"]), net3.log.join(","));
  }

  // Başarısız indirme: HTTP hatası ve ağ hatası, önbelleğe girmiyor
  {
    const net = makeNet(DATA);
    useNet(net);
    net.breakWith("b.json", 404);
    const ld = makeLoader();
    const err = await rejection(ld.load("en"));
    check("HTTP hatası: load reddediliyor ve ileti dosyayı ve durum kodunu söylüyor", err instanceof Error && /b\.json/.test(err.message) && /404/.test(err.message), err && err.message);
    check("HTTP hatasından sonra: hazır değil ve get null (hata önbelleğe girmedi)", !ld.isReady("en") && ld.get("en") === null);
    net.fix("b.json");
    const ok = await ld.load("en");
    check("ağ düzelince aynı yükleyici yeniden deniyor ve başarıyor (hata kalıcı değil)", !!ok && ok.who === "en" && net.log.length === 2 && ld.isReady("en"), net.log.join(","));
    net.dropNetwork("a.json");
    const netErr = await rejection(ld.load("tr"));
    check("ağ hatası: load, özgün hatayla reddediliyor", netErr instanceof TypeError, netErr && netErr.message);
    check("ağ hatasından sonra: Türkçe hazır değil ve get null; İngilizce etkilenmedi", !ld.isReady("tr") && ld.get("tr") === null && ld.isReady("en"));
    net.fix("a.json");
    const tr = await ld.load("tr");
    check("... ağ düzelince yeniden deniyor", tr.who === "tr" && net.log.filter((url) => url === "a.json").length === 2, net.log.join(","));
  }
  {
    const net = makeNet(DATA);
    useNet(net);
    net.breakWith("b.json", 500);
    const release = net.hold("b.json");
    const ld = makeLoader();
    const first = ld.load("en");
    const second = ld.load("en");
    release();
    const [e1, e2] = await Promise.all([rejection(first), rejection(second)]);
    check("eşzamanlı iki çağıran AYNI hatayı alıyor ve yalnız bir indirme denendi", e1 instanceof Error && e1 === e2 && net.log.length === 1, net.log.join(","));
    net.fix("b.json");
    const ok = await ld.load("en");
    check("... hatadan sonraki çağrı yeni bir indirme başlatıyor (reddedilmiş eski söze takılmıyor)", ok.who === "en" && net.log.length === 2, net.log.join(","));
  }

  // Argümansız çağrılar arayüz dilini izliyor
  {
    const net = makeNet(DATA);
    useNet(net);
    const ld = makeLoader();
    try {
      useLang("tr");
      const tr = await ld.load();
      check("arayüz tr: argümansız load() Türkçe dosyayı indirdi; isReady() ve get() argümansız onu veriyor", tr.who === "tr" && sameList(net.log, ["a.json"]) && ld.isReady() && ld.get() === tr, net.log.join(","));
      useLang("en");
      check("arayüz en: argümansız isReady() false ve get() null (Türkçe veri İngilizce arayüze sızmıyor)", !ld.isReady() && ld.get() === null);
      const en = await ld.load();
      check("arayüz en: argümansız load() İngilizce dosyayı indirdi; get() onu veriyor", en.who === "en" && sameList(net.log, ["a.json", "b.json"]) && ld.isReady() && ld.get() === en, net.log.join(","));
      useLang("tr");
      check("arayüz yeniden tr: get() Türkçe veriyi yeniden veriyor ve yeni indirme yok", ld.get() === tr && net.log.length === 2, net.log.join(","));
      check("açık dil argümanı arayüz dilini geçersiz kılıyor (arayüz tr iken get('en') İngilizce)", ld.get("en") === en && ld.isReady("en"));
    } finally {
      useLang(DEFAULT_LANG);
    }
  }

  // Yükleyiciler birbirinden bağımsız
  {
    const net = makeNet({ ...DATA, "c.json": { who: "c" }, "d.json": { who: "d" } });
    useNet(net);
    const one = makeLoader();
    const two = createLangData({ tr: "c.json", en: "d.json" });
    await one.load("tr");
    check("iki yükleyici bağımsız: birini yüklemek öbürünü hazır yapmıyor", one.isReady("tr") && !two.isReady("tr") && two.get("tr") === null);
    await two.load("tr");
    check("... her biri kendi dosyasının verisini veriyor", one.get("tr").who === "tr" && two.get("tr").who === "c" && sameList(net.log, ["a.json", "c.json"]), net.log.join(","));
  }

  // ---- (2) js/wordmeal.js: gerçek iki veri dosyası, sahte fetch ---------------------------------------------------------------
  {
    const TR_FILE = "data/word-meal.json";
    const EN_FILE = "data/word-meal-en.json";
    const real = { [TR_FILE]: JSON.parse(read(...TR_FILE.split("/"))), [EN_FILE]: JSON.parse(read(...EN_FILE.split("/"))) };
    const net = makeNet(real);
    useNet(net);
    try {
      check("kelime meali: başlangıçta hiçbir dil hazır değil (argümansız ve argümanlı)", !isWordMealDataReady() && !isWordMealDataReady("tr") && !isWordMealDataReady("en") && getCachedWordMealData() === null);

      useLang("en");
      const en = await loadWordMealData();
      check(`kelime meali: arayüz en iken loadWordMealData() ${EN_FILE}'u istiyor (yalnız onu)`, sameList(net.log, [EN_FILE]), net.log.join(","));
      check("kelime meali: gelen veri İngilizce dosyanın içeriği", en["1:1:1"] === real[EN_FILE]["1:1:1"] && en["114:6:3"] === real[EN_FILE]["114:6:3"] && Object.keys(en).length === Object.keys(real[EN_FILE]).length);
      check("kelime meali: arayüz en iken isReady() ve getCached() argümansız İngilizceyi veriyor; Türkçe hâlâ hazır değil", isWordMealDataReady() && getCachedWordMealData() === en && isWordMealDataReady("en") && !isWordMealDataReady("tr") && getCachedWordMealData("tr") === null);

      useLang("tr");
      check("kelime meali: arayüz tr'ye dönünce isReady() false, getCached() null (İngilizce veri Türkçe arayüze sızmıyor)", !isWordMealDataReady() && getCachedWordMealData() === null);
      const tr = await loadWordMealData();
      check(`kelime meali: arayüz tr iken ${TR_FILE} isteniyor, İngilizce yeniden indirilmiyor`, sameList(net.log, [EN_FILE, TR_FILE]), net.log.join(","));
      check("kelime meali: Türkçe veri Türkçe dosyanın içeriği ve İngilizceden farklı", tr["1:1:1"] === real[TR_FILE]["1:1:1"] && tr["1:1:1"] !== en["1:1:1"] && Object.keys(tr).length === Object.keys(real[TR_FILE]).length);
      check("kelime meali: açık dil argümanı arayüz dilini geçersiz kılıyor", (await loadWordMealData("en")) === en && getCachedWordMealData("en") === en && getCachedWordMealData("tr") === tr && net.log.length === 2, net.log.join(","));

      // Kartlar arayüz dilinin verisiyle kuruluyor (Arapça kelimeler yer tutucu: kartlar yalnız .t'ye ve işarete bakıyor)
      const words = ["w1", "w2", "w3", "w4"].map((t, i) => ({ i: i + 1, t })).concat([{ i: 5, t: `${MARKER}1` }]);
      const glosses = (data) => [1, 2, 3, 4].map((pos) => data[`1:1:${pos}`]);
      for (const [lang, data] of [
        ["tr", tr],
        ["en", en],
      ]) {
        useLang(lang);
        const cards = buildWordMealCards(words, getCachedWordMealData(), 1, 1);
        check(`kelime meali kartları (arayüz ${lang}): 4 kart ve karşılıklar ${lang} dosyasından`, sameList(cards.map((c) => c.translation), glosses(data)), JSON.stringify(cards.map((c) => c.translation)));
        const html = renderWordMealCardsHTML(cards);
        check(`kelime meali kartları (arayüz ${lang}): her karşılık .wbw-tr içinde ve gloss'un kendi lang özniteliği yok (yalnız Arapça kart lang="ar")`, glosses(data).every((g) => html.includes(`<span class="wbw-tr">${escapeHtml(g)}</span>`)) && (html.match(/\blang=/g) || []).length === 4 && !/wbw-tr"[^>]*lang=/.test(html), html.slice(0, 300));
        const empty = renderWordMealCardsHTML([]);
        const message = STRINGS_TR["wordmeal.empty"];
        check(
          `boş kart iletisi (arayüz ${lang}): arayüz dilindeki metin, <p class="word-meal-empty"> içinde`,
          empty.startsWith('<p class="word-meal-empty">') && empty.includes(lang === "tr" ? message : STRINGS_EN["wordmeal.empty"]) && (lang === "tr" || !empty.includes(message)),
          empty
        );
      }
    } finally {
      useLang(DEFAULT_LANG);
    }
  }

  // ---- (3) Kablolar ----------------------------------------------------------------------------------------------------------
  {
    const wordmeal = read("js", "wordmeal.js");
    check(
      'wordmeal.js: yükleyici iki dosyayla kuruluyor: createLangData({ tr: "data/word-meal.json", en: "data/word-meal-en.json" })',
      /createLangData\(\{ tr: "data\/word-meal\.json", en: "data\/word-meal-en\.json" \}\)/.test(wordmeal)
    );
    check("wordmeal.js: eski tek önbellek değişkenleri (cachedData, dataPromise) yok: dil karışmasının yolu", !/\b(?:let|var|const)\s+(?:cachedData|dataPromise)\b/.test(wordmeal));
    for (const file of ["data/word-meal.json", "data/word-meal-en.json"]) check(`${file} diskte var`, fs.existsSync(path.join(ROOT, ...file.split("/"))));
    const langData = read("js", "lang-data.js");
    check("lang-data.js: modül düzeyinde değişken durum yok (önbellek createLangData'nın içinde; yükleyiciler birbirine karışmasın)", !/^(?:let|var)\s/m.test(langData));
    check("lang-data.js: dili i18n.js'ten (getLang) alıyor", /import \{[^}]*\bgetLang\b[^}]*\} from "\.\/i18n\.js";/.test(langData));
    check("arayüz dili testin sonunda varsayılana döndü (testler birbirine dil bırakmıyor)", getLang() === DEFAULT_LANG);

    // Türkçe arayüz DEĞİŞMEDİ: bu iki metin tabloya taşınmadan önce ayah-panel.js ve wordmeal.js'te düz Türkçe dizgiydi. Tablodaki Türkçe değer
    // sessizce değişirse (ya da panel etiketi tekrar düz dizgiye dönerse) Türkçe kullanıcı ya da İngilizce kullanıcı farkı burada görür.
    check(
      'Türkçe arayüz değişmedi: "wordmeal.label" = "Kelime Meali", "wordmeal.empty" = "Bu ayet için kelime meali bulunamadı." (tabloya taşınmadan önceki dizgiler)',
      STRINGS_TR["wordmeal.label"] === "Kelime Meali" && STRINGS_TR["wordmeal.empty"] === "Bu ayet için kelime meali bulunamadı."
    );
    const panel = read("js", "ayah-panel.js");
    check(
      'ayah-panel.js: kelime meali bölüm etiketi t("wordmeal.label") ile yazılıyor (düz dizgi değil)',
      /<div class="wm-section-label">\$\{escapeHtml\(t\("wordmeal\.label"\)\)\}<\/div>/.test(panel) && !/<div class="wm-section-label">Kelime Meali<\/div>/.test(panel)
    );
  }
} finally {
  globalThis.fetch = realFetch;
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (dile göre veri yükleme: createLangData sahte ağla, wordmeal.js gerçek iki dosyayla, kablolar; ${checks} kontrol).`);
}
