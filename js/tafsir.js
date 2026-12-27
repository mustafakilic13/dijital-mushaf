// tafsir.js
//
// Generic loader + ayah-group resolver for tafsir (commentary) sources.
// Each source's data file uses the same shape: a flat
// { "surah:ayah": {"text": "<html>..."} } map for a GROUP's anchor ayah
// (the ayah the commentary is actually attached to), plus
// { "surah:ayah": "anchor-surah:ayah" } -- a plain string naming the
// anchor -- for every OTHER ayah in that group. resolveTafsirText follows
// that one hop so every ayah in a shared-commentary group renders the same
// text, per the anchor. Verified against the full corpus: every redirect
// points straight at a real anchor entry (no broken refs, no multi-hop
// chains) -- but resolveTafsirText still only takes what it's given, so a
// source that DID chain two hops deep would just come back empty rather
// than crash.
//
// data/tafsir-saadi.json already comes in this shape from QUL.
//
// The .text HTML (paragraph breaks, plus colour/typeface spans marking
// Qur'an quotations, key terms, editorial notes, etc.) is passed through
// as-is -- see ayah-panel.js's tafsirContentHTML, which deliberately does NOT
// escape it. The one change resolveTafsirText makes is the language
// marking of markTafsirLanguages below (lang="ar" on the Arabic quotations,
// the data's wrong lang labels on Turkish phrases corrected).
//
// A second source (Diyanet's Kur'an Yolu Tefsiri) was removed along with
// its data file after Diyanet's permissions office explicitly declined a
// request to use it this way (their content is offered through their own
// site/apps only, not for redistribution in third-party projects) -- see
// GELISTIRICI.md's "Ayet detay paneli" section and VERI_KAYNAKLARI.md. `sources` below is intentionally left
// as an object (not hardcoded to one entry) since adding a future,
// properly-licensed source back is still just one entry here plus a data
// file, per the original design.

import { escapeHtml } from "./html.js";
import { getLang, t } from "./i18n.js";

const sources = {
  saadi: {
    // Sekme düğmesindeki ad arayüz dilinde; getter, yani modül yüklenirken değil gösterildiği anda okunur (kârî adları gibi).
    get label() {
      return t("tafsir.saadi");
    },
    lang: "tr", // metnin dili: arayüz dili farklıysa metin lang özniteliğiyle işaretlenir (tafsirTextHTML)
    file: "data/tafsir-saadi.json",
    // Türkçe metnin kaynağı: QuranEnc.com. QuranEnc şartları: içeriği DEĞİŞTİRMEDEN, yayıncıya ve kaynağa AÇIKÇA atıfla ve
    // yeniden yayımda SÜRÜM numarasını belirterek göstermek (VERI_KAYNAKLARI.md, bölüm 5). QuranEnc'in 2026-12-14 tarihli
    // yanıtı (İngilizce meal için, bölüm 3) atıf biçimini somutlaştırdı: çevirinin adı QuranEnc'te yayımlandığı gibi, kaynak
    // olarak "QuranEnc.com" ve sürüm numarası, metnin yanında. İngilizce meal satırı (js/meal.js ENGLISH_CREDIT) bu kalıpta;
    // Sa'dî satırının da aynı kalıba getirilmesini proje sahibi 2026-12-21'de istedi. Etiketler arayüz dilinde (t()): Türkçede
    // "Kaynak" ve "Sürüm", İngilizcede QuranEnc'in sayfalarındaki gibi "Source" ve "Version".
    //  - `name`: QuranEnc'in bu çeviri için yayımladığı ad (çeviri sayfasının başlığı ve ana başlığı, 2026-12-21'de okundu):
    //    Arapça, "الترجمة التركية - تفسير السعدي" ("Türkçe çeviri - Sa'dî tefsiri"). `nameLang` bu adın dili: satırda lang
    //    özniteliği olur (ekran okuyucu adı Arapça okusun). QuranEnc bu çeviri için bir yayıncı ya da çevirmen adı vermiyor,
    //    bu yüzden satırda da yok (VERI_KAYNAKLARI.md, bölüm 5).
    //  - `version`: QuranEnc'in çeviri sayfasında bu çeviri için yazan sürüm ("Version V1.0.0 Last update 27/07/2026",
    //    2026-12-21'de okundu). Elimizdeki kopya QUL'dan geldi; tam olarak bu sürüm olduğu bağımsız doğrulanmadı (aynı
    //    belge, bölüm 5). Atıf satırını tafsirCreditHTML üretiyor.
    credit: {
      name: "الترجمة التركية - تفسير السعدي",
      nameLang: "ar",
      source: "QuranEnc.com",
      url: "https://quranenc.com/tr/browse/turkish_saadi",
      version: "V1.0.0",
    },
  },
};

const cache = new Map(); // sourceId -> resolved data
const promises = new Map(); // sourceId -> in-flight fetch promise

// Ordered list of every configured source's id -- drives the tab buttons
// in ayah-panel.js's ayahPanelBodyHTML, so adding a new source only means adding
// an entry to `sources` above.
export function tafsirSourceIds() {
  return Object.keys(sources);
}

export function tafsirSourceLabel(id) {
  return sources[id] ? sources[id].label : id;
}

// The text of source `id` as HTML for display. Its language is the source's (Turkish for as-Sa'di) whatever the interface
// language is, so under another interface language the whole text is wrapped in lang="…" and a screen reader reads it with
// that language's voice (WCAG 3.1.2). The data's own lang attributes do not cover all of it: in one entry (26:123) some
// Turkish sentences sit outside every marked element. Under the source's own language the HTML comes back as it is. The text
// itself is not changed either way.
export function tafsirTextHTML(id, html) {
  const lang = sources[id] && sources[id].lang;
  return lang && lang !== getLang() ? `<div lang="${escapeHtml(lang)}">${html}</div>` : html;
}

// Kaynağın atıf bilgisi ({ name, nameLang, source, url, version }); atıfı olmayan/bilinmeyen kaynak için null. Kopya
// dönüyor: çağıran sabiti değiştiremez.
export function tafsirSourceCredit(id) {
  const credit = sources[id] && sources[id].credit;
  return credit ? { ...credit } : null;
}

// Tefsir metninin kaynağına atıf satırı (HTML; değerler kaçışlanıyor): ayet panelinde metnin hemen altında (js/ayah-panel.js
// tafsirContentHTML) ve arama sonuçlarındaki "Tefsir" bölümünün başında (js/arama.js) AYNI satır gösteriliyor. Metnin
// kendisine dokunmuyor: ayrı bir <p class="tafsir-kaynak">. Atıfı olmayan kaynak için "". Sa'dî için satır şu (ayırıcılar
// U+00B7 orta nokta):
//
//   الترجمة التركية - تفسير السعدي · Kaynak: QuranEnc.com · Sürüm V1.0.0
//
// (Türkçe arayüzde; etiketler arayüz dilinde, İngilizcede "Source:" ve "Version".)
//
// Ad kendi dilinde işaretli (<bdi lang="ar">: ekran okuyucu Arapça okur; bdi yönü kendi içeriğinden belirler, çevreleyen
// Türkçe satırın yönü değişmez). "QuranEnc.com" çevirinin QuranEnc sayfasına bağlanır; "Kaynak: " etiketi ve sürüm bağlantının
// dışında. Bağlantı yeni sekmede açılıyor (rel="noopener noreferrer"): kullanıcı okuduğu ayetin başından ayrılmasın.
export function tafsirCreditHTML(id) {
  const credit = tafsirSourceCredit(id);
  if (!credit) return "";
  return (
    `<p class="tafsir-kaynak"><bdi lang="${escapeHtml(credit.nameLang)}">${escapeHtml(credit.name)}</bdi> · ${escapeHtml(t("tafsir.credit.source"))} ` +
    `<a href="${escapeHtml(credit.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(credit.source)}</a> · ` +
    `${escapeHtml(t("tafsir.credit.version", { version: credit.version }))}</p>`
  );
}

// Whether `id` actually has a data file configured -- false for a source
// that's in the UI (a tab button) but hasn't been hooked up to real data
// yet, so callers can show an honest "yakında eklenecek" instead of
// treating it as a fetch failure.
export function isTafsirSourceAvailable(id) {
  return !!(sources[id] && sources[id].file);
}

export function isTafsirDataReady(id) {
  return cache.has(id);
}

export function getCachedTafsirData(id) {
  return cache.get(id) || null;
}

// Fetches (once) and caches a source's data file for the rest of the
// session -- repeat calls resolve immediately from the cache. Rejects
// (without ever caching anything) for a source with no file configured;
// check isTafsirSourceAvailable first if that should be handled
// differently from an actual load failure.
export function loadTafsirData(id) {
  if (cache.has(id)) return Promise.resolve(cache.get(id));
  const src = sources[id];
  if (!src || !src.file) {
    return Promise.reject(new Error(`No data file configured for tafsir source "${id}"`));
  }
  if (!promises.has(id)) {
    const p = fetch(src.file)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load ${src.file}: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        cache.set(id, data);
        promises.delete(id);
        return data;
      })
      .catch((err) => {
        promises.delete(id);
        throw err;
      });
    promises.set(id, p);
  }
  return promises.get(id);
}

// `data` -> one ayah's tafsir HTML (following a single group-redirect hop
// if needed), language-marked by markTafsirLanguages, or null if there's no
// entry / the data hasn't loaded yet.
export function resolveTafsirText(data, surah, ayah) {
  if (!data) return null;
  let entry = data[`${surah}:${ayah}`];
  if (typeof entry === "string") entry = data[entry];
  return entry && entry.text ? markTafsirLanguages(entry.text) : null;
}

// Sa'dî tefsirinin dil işaretleri (WCAG 3.1.2, Dil Parçaları). Belge dili `tr`; ekran okuyucu ve TTS sesi `lang`e
// göre seçiyor. Veri (QUL exportu, her parçaya otomatik dil tespiti uygulanmış) iki yönde yanlış:
//  1. Metin içi Arapça alıntılar ("إياك : Sana", ayet metinleri; 99 girdide 157 metin düğümü) çoğunlukla işaretsiz
//     -- yani Türkçe sesle okunuyor (127'si `tr`, 3'ü `da`/`eu`/`fa`); yalnızca 27'si `ar` etiketli.
//  2. Kısa Türkçe parçalar ("(takva sahiplerine)", "(evlerinden)", "Daha sonra Yüce Allah:"; 454 girdide 652 düğüm)
//     yanlışlıkla az/ku/de/hi-Latn/... etiketli. Tefsirin çevirisi Türkçe, yani `tr` ve `ar` dışındaki her etiket bir
//     tespit hatası; otomatik dil değiştiren ekran okuyucu bu parçaları başka bir dilin sesiyle okurdu.
// Çizim anında (veri dosyasına dokunmadan):
//  - `tr`/`ar` dışındaki lang değerleri `tr` yapılır;
//  - `lang="ar"` altında OLMAYAN her Arapça yazı bloğu (aralarında yalnızca boşluk olan Arapça sözcükler) kendi
//    <span lang="ar">'ı içine alınır. Görünüm değişmez: yeni span'ın sınıfı/stili yok, `dir` eklenmiyor (çift yönlü
//    sıralama olduğu gibi kalır), metin ve diğer etiketler aynı;
//  - zaten `lang="ar"` olan öğenin içi yeniden sarılmaz, yani iki kez uygulamak sonucu değiştirmez.
// Etiketler p/div/span ve yalnızca class/lang öznitelikleri (bkz. test/tafsir_dil_test.mjs, veri varsayımlarını da
// orada doğruluyor), bu yüzden tam bir HTML ayrıştırıcı yerine etiket/metin ayırıp açık etiketlerin dilini bir yığında
// izlemek yeterli ve güvenli. Arama sonuçlarındaki tefsir özeti de (düz metin + <mark>) aynı işlevden geçiyor.
const ARABIC_CHARS = "\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF";
const ARABIC_RUN_RE = new RegExp(`[${ARABIC_CHARS}]+(?:[\\s\u200C\u200D]+[${ARABIC_CHARS}]+)*`, "g");
const HTML_TOKEN_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^<>]*)>|[^<]+/g;
const VOID_TAGS = new Set(["br", "hr", "img", "wbr", "input"]);
const LANG_ATTR_RE = /(\slang=")([^"]*)(")/;

export function markTafsirLanguages(html) {
  if (!html) return "";
  let lang = "tr"; // şu an etkin dil (belge dili ile başlar)
  const outer = []; // açık her öğenin ÖNCEKİ dili: kapanışta geri yüklenir
  return String(html).replace(HTML_TOKEN_RE, (token, closing, name, attrs) => {
    if (name === undefined) {
      return lang === "ar" ? token : token.replace(ARABIC_RUN_RE, '<span lang="ar">$&</span>');
    }
    if (closing) {
      if (outer.length) lang = outer.pop();
      return token;
    }
    let tag = token;
    let own = null;
    const m = LANG_ATTR_RE.exec(attrs);
    if (m) {
      own = m[2] === "ar" ? "ar" : "tr";
      if (own !== m[2]) tag = token.replace(LANG_ATTR_RE, `$1${own}$3`);
    }
    // HTML'de "/>" yalnızca void etiketlerde anlamlı (<span/> tarayıcıda açık öğedir), bu yüzden yalnızca ada bakılıyor
    if (!VOID_TAGS.has(name.toLowerCase())) {
      outer.push(lang);
      if (own) lang = own;
    }
    return tag;
  });
}
