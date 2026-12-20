// meal.js
//
// "Meal" -- the full-ayah translation, shown as its own section in the ayah panel right after "kelime meal" (see
// ayah-panel.js's openWordMeal / ayahPanelBodyHTML) and under every ayah of the topic window and of the surah-info
// window's verse view. There is one file per interface language (see lang-data.js), and the loader below hands out the
// file of the language the interface is in:
//
//   data/meal.json     Turkish. Elmalılı Muhammed Hamdi Yazır's (sadeleştirilmiş/simplified-language) translation,
//                      QUL's translation export.
//   data/meal-en.json  English. QuranEnc.com's "English Translation - Noor International Center" (translation id
//                      english_saheeh; the Saheeh International translation, going by that id and QUL's copies of the same
//                      text), with its footnotes; built by tools/build_meal_en.py.
//
// Both are flat { "surah:ayah": {"t": "..."} } maps with one entry per ayah (6236 total, full coverage). The English
// file has two additions and the Turkish one has none: an ayah that has footnotes also has `f`, { "2": "footnote text",
// ... }, keyed by the number the footnote has in the text ("In the name of Allāh,[2] the Entirely Merciful"; the numbers
// run through the whole book, they do not restart in every ayah); and the file starts with a key "_info", QuranEnc's
// information block, kept in the file because QuranEnc's terms ask for that. No code reads "_info" as an ayah.
//
// QuranEnc's terms (seven of them; VERI_KAYNAKLARI.md section 5 lists them and section 3 says how each is met) also ask for
// the text to be shown unchanged, with its footnotes, and with the publisher, the source and the version number named.
// renderMealHTML does all three wherever it shows the English text: the markers become superscript numbers, the footnotes
// follow the text as a numbered list, and the line under it is the credit (ENGLISH_CREDIT).

import { escapeHtml } from "./html.js";
import { t } from "./i18n.js";
import { createLangData } from "./lang-data.js";

const FILES = { tr: "data/meal.json", en: "data/meal-en.json" };
const meal = createLangData(FILES);

const TURKISH_SOURCE_LABEL = "Elmalılı Muhammed Hamdi Yazır";

// The line under the English text, in the wording QuranEnc's reply of 2026-12-14 asks for -- the translation's name as
// QuranEnc publishes it, its publisher, "Source: QuranEnc.com" and the version number, next to the text -- which the project
// owner approved on 2026-12-19:
//
//   English Translation - Noor International Center · Source: QuranEnc.com · Version 1.1.2
//
// `name` is the title of QuranEnc's translation page; it already names the publisher (Noor International Center), so there
// is no separate publisher field. The translator's name ("Saheeh International", which the translation's id, `english_saheeh`,
// and QUL's copies of the same text carry) is not on the line: QuranEnc does not name a translator, and whether it or the
// publisher uses that name for this translation is not verified (VERI_KAYNAKLARI.md section 3). `source` is the other name
// QuranEnc's terms want ("clearly referring to the publisher and the source") and `url` is where it links; `version` is the
// translation's version as the file's own information block gives it ("Last update: 2025-06-24 16:37:27 (v1.1.2-csv.1)").
// QuranEnc's translation list shows this translation as V1.1.3 (04/11/2026) while the download and its update check say
// 1.1.2 is current, and the project owner confirmed on 2026-12-14 that the latest file in QuranEnc's developers section is
// the same one we ship; the line names that copy. See VERI_KAYNAKLARI.md section 3 (open item 13), and update `version`
// together with data/meal-en.json (tools/build_meal_en.py) and that section.
const ENGLISH_CREDIT = Object.freeze({
  name: "English Translation - Noor International Center",
  source: "QuranEnc.com",
  url: "https://quranenc.com/en/browse/english_saheeh",
  version: "1.1.2",
});

// `lang` defaults to the interface language; none of the callers passes one.
export function isMealDataReady(lang) {
  return meal.isReady(lang);
}

// The resolved translation map, or null if it hasn't finished loading yet.
export function getCachedMealData(lang) {
  return meal.get(lang);
}

// Fetches (once per language) and caches the language's file for the rest of the session -- repeat calls resolve
// immediately from the cache.
export function loadMealData(lang) {
  return meal.load(lang);
}

// The credit of the language's text as an object (a copy of what renderMealHTML writes), or null when the language's text
// is the Turkish one, which has only the translator's name under it.
export function mealCredit(lang) {
  return meal.fileFor(lang) === FILES.en ? { ...ENGLISH_CREDIT } : null;
}

// A couple of entries in the source data have a trailing NBSP -- trim()
// already strips those along with ordinary whitespace.
export function getMealText(data, surah, ayah) {
  const entry = data && data[`${surah}:${ayah}`];
  return entry && entry.t ? entry.t.trim() : "";
}

// The ayah's footnotes, [{ n: 2, text: "..." }, ...] in the order of their markers in the text; [] when it has none (every
// ayah of the Turkish file).
export function getMealNotes(data, surah, ayah) {
  const entry = data && data[`${surah}:${ayah}`];
  const notes = entry && entry.f;
  return notes ? Object.keys(notes).map((n) => ({ n: Number(n), text: notes[n] })) : [];
}

// Escaped text -> the same with every marker that has a footnote turned into a superscript number. A "[5]" without a
// footnote stays as written.
function markNotes(html, notes) {
  if (!notes.length) return html;
  const known = new Set(notes.map((note) => note.n));
  return html.replace(/\[(\d+)\]/g, (marker, n) => (known.has(Number(n)) ? `<sup class="wm-fn-ref">${n}</sup>` : marker));
}

// The footnotes as a numbered list that keeps each footnote's own number (<li value>), or "".
function notesHTML(notes) {
  if (!notes.length) return "";
  const items = notes.map(({ n, text }) => `<li value="${n}">${escapeHtml(text)}</li>`).join("");
  return `<ol class="wm-meal-notes" aria-label="${escapeHtml(t("meal.notes"))}">${items}</ol>`;
}

function creditHTML(credit) {
  return (
    `${escapeHtml(credit.name)} · Source: ` +
    `<a href="${escapeHtml(credit.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(credit.source)}</a> · ` +
    `Version ${escapeHtml(credit.version)}`
  );
}

// `text` (and `notes`, from getMealNotes) -> the meal section's inner HTML: the translation itself, its footnotes when it
// has any, and the source citation in the bottom-right corner (see .wm-meal-source in style.css). `lang` picks the
// citation (the English text's credit or the Turkish translator's name) and defaults to the interface language, like the
// loader above.
export function renderMealHTML(text, notes = [], lang) {
  if (!text) {
    return `<p class="wm-meal-empty">${escapeHtml(t("meal.empty"))}</p>`;
  }
  const credit = mealCredit(lang);
  const source = credit ? creditHTML(credit) : escapeHtml(TURKISH_SOURCE_LABEL);
  return `<p class="wm-meal-text">${markNotes(escapeHtml(text), notes)}</p>${notesHTML(notes)}<p class="wm-meal-source">${source}</p>`;
}
