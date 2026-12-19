// surahinfo.js
//
// "Sure Bilgisi": loader for the surah information files, one per interface
// language (see lang-data.js): data/surah-info-tr.json (Turkish) and
// data/surah-info-en.json (English). Both hold 114 entries keyed "1".."114",
// each { surah_number, surah_name, text, short_text }, and the same
// fetch-once-and-cache shape as tafsir.js's loadTafsirData -- see that file's
// header comment for why (repeat calls resolve instantly from the cache; only
// the first caller per session and language actually pays for the fetch). The
// loader below hands out the file of the language the interface is in.
//
// Source: QUL (qul.tarteel.ai/resources) surah-info export, resource 3
// ("Surah Info - English"). The English file is that export as QUL wrote it
// (tools/build_surah_info_en.py checks it and mends two single-surah slips in a
// first heading); the Turkish one is the same export translated to Turkish
// (İslami terimlere uygun, HTML etiketleri korunarak), with the same headings,
// paragraphs, lists and links in the same order (test/surahinfo_en_test.mjs
// checks that). This is the feature's SECOND data source -- the first (Diyanet
// Kur'an Yolu, at the now-removed data/sura-info.json) was taken down after
// Diyanet's permissions office declined third-party redistribution; see
// GELISTIRICI.md's "Sure Bilgisi" note. Nothing else about the feature depended
// on that source's specific shape, so this one didn't need to match it.
//
// .text is a handful of <h2>Başlık</h2><p>...</p>... sections (İsim, İniş
// Dönemi, Tema ve Konu, ...; English: Name, Period of Revelation, Theme and
// Subject Matter, ...) -- the heading SET isn't fixed (some surahs
// have 3, others up to 11: a historical-background aside, a couple of
// named side-questions, etc.), so surahinfo-modal.js's accordion is built generically
// from whatever <h2> boundaries a given surah actually has, rather than
// assuming a fixed list of section names. splitInfoSections below is that
// split, shared here so it's tested/changed in one place. A tiny few
// entries (113, 114 -- Felak/Nas share one combined introduction) have a
// plain-<p> preamble before their first <h2>; that comes back as `intro`
// and surahinfo-modal.js renders it standalone, above the accordion.

import { createLangData } from "./lang-data.js";

const surahInfo = createLangData({ tr: "data/surah-info-tr.json", en: "data/surah-info-en.json" });

// `lang` defaults to the interface language; none of the callers passes one.
export function isSurahInfoDataReady(lang) {
  return surahInfo.isReady(lang);
}

// The resolved entries, or null if they haven't finished loading yet.
export function getCachedSurahInfoData(lang) {
  return surahInfo.get(lang);
}

// Fetches (once per language) and caches the language's file for the rest of
// the session -- repeat calls resolve immediately from the cache.
export function loadSurahInfoData(lang) {
  return surahInfo.load(lang);
}

// `data` -> that surah's { surah_name, text, short_text } entry, or null
// if there's no entry / the data hasn't loaded yet.
export function getSurahInfoEntry(data, surahNum) {
  if (!data) return null;
  return data[String(surahNum)] || null;
}

// A <h2> heading is supposed to be a short plain-text label (see
// splitInfoSections below) -- true for nearly every one of the 396 headings
// in each file. The exceptions: surah 22 had a stray leading "x" and surah 101
// a stray empty <em> wrapping a zero-width character (single-surah slips of the
// export, mended in both files), and two headings of each file (surahs 8 and 9)
// carry a real <em> around one word ("Jihad", "Bismillah"). surahinfo-modal.js
// escapes this text and drops it straight into an accordion button's
// label, so if a nested tag ever leaked through unstripped, escapeHtml
// would turn it into literal visible "<em>" text rather than an actual
// italic run. cleanTitle strips tags and invisible characters so a future
// instance of the same paste artifact degrades silently instead of
// showing up as garbage on screen (an <em> in a heading therefore shows as
// plain text).
const INVISIBLE_CHARS_RE = /[\u200b\u200c\u200d\ufeff\u2060]/g;

function cleanTitle(title) {
  return title.replace(/<[^>]*>/g, "").replace(INVISIBLE_CHARS_RE, "").trim();
}

// Splits one entry's .text into { intro, sections }: `intro` is whatever
// (rarely any) markup sits before the first <h2>, as raw HTML; `sections`
// is an ordered [{ title, bodyHTML }, ...] array, `title` as plain text
// (the <h2> tag's own inner text, run through cleanTitle above) ready to
// escape, `bodyHTML` as raw HTML ready to render as-is, same "trusted,
// pass through unescaped" treatment ayah-panel.js's tafsirContentHTML already
// gives tafsir-saadi.json's markup.
export function splitInfoSections(html) {
  if (!html) return { intro: "", sections: [] };
  const parts = html.split(/<h2>(.*?)<\/h2>/s);
  const intro = parts[0] || "";
  const sections = [];
  for (let i = 1; i < parts.length; i += 2) {
    sections.push({ title: cleanTitle(parts[i]), bodyHTML: parts[i + 1] || "" });
  }
  return { intro, sections };
}

// .text/.short_text's <a href="..."> targets are QUL's own site-internal
// links, preserved as-is by the translation (see this file's header
// comment) -- this app has no route for any of them, so following one as
// a normal link 404s (in a new tab when the source markup also carries
// target="_blank", in the SAME tab -- navigating away from the app
// entirely -- when it doesn't; both happen in the current data). surahinfo-modal.js
// intercepts every click in the info body instead and routes it through
// here.
//
// Three href shapes appear, all handled by one regex:
//   /{surah}                          bare surah reference (rare: 5 of
//                                      the 446 links currently in
//                                      each file)
//   /{surah}/{ayah}[-{ayahEnd}]       a single ayah, or a range
//   /{surah}:{ayah}[-{ayahEnd}]?...   a footnote reference -- QUL's deep
//                                      link into a specific OTHER
//                                      translation/tafsir's footnote
//                                      numbering (the ?font=&translations=
//                                      query selects which one). This app
//                                      doesn't have that source, so the
//                                      footnote's own number can't be
//                                      shown -- but the ayah(s) it's
//                                      attached to can, so this collapses
//                                      to the same "ayah" shape as the
//                                      line above once the query string is
//                                      dropped.
// Every href currently in the data matches one of these; anything that
// doesn't (or a surah/ayah number of 0) returns null and surahinfo-modal.js leaves
// the click as a no-op rather than guessing.
const LINK_RE = /^\/?(\d+)(?:[/:](\d+)(?:-(\d+))?)?/;

export function parseInfoLink(href) {
  if (!href) return null;
  const m = LINK_RE.exec(href);
  if (!m) return null;
  const surah = parseInt(m[1], 10);
  if (!surah) return null;
  if (!m[2]) return { type: "surah", surah };
  const ayahStart = parseInt(m[2], 10);
  const ayahEnd = m[3] ? parseInt(m[3], 10) : ayahStart;
  if (!ayahStart || ayahEnd < ayahStart) return null;
  return { type: "ayah", surah, ayahStart, ayahEnd };
}
