// wordmeal.js
//
// "Kelime meal" -- word-by-word translation, shown in a panel that opens
// beneath the tapped ayah's last line (see ayah-panel.js's openWordMeal). There
// is one file per interface language (see lang-data.js): data/word-meal.json
// (Turkish) and data/word-meal-en.json (English). The loader below hands out
// the file of the language the interface is in; both files follow the contract
// described next.
//
// data/word-meal.json is a flat { "surah:ayah:position": "turkish text" }
// map (QUL's word-by-word translation export, ~70k entries). `position` is
// 1-based and counts only the ayah's REAL words -- the end-of-ayah marker
// glyph (mushaf.json's trailing "\u06ddN" token) is never counted and never
// has an entry of its own.
//
// Not every real word gets its own entry either: when a position is
// missing, that word's Arabic text is folded into the PREVIOUS existing
// position's card instead. Turkish often has no separate gloss for a bare
// Arabic preposition -- its meaning is absorbed into the following word's
// translation. Example (10:2): word 6 "إِلَىٰ" (to) and word 7 "رَجُلٍ" (a
// man) together are glossed as one card, "bir adama" (to a man), stored
// under key "10:2:6"; "10:2:7" simply has no entry, so word 7's Arabic
// gets appended to word 6's card instead of starting a new one.
// Verified against every one of the 6236 ayahs: every ayah has an entry at
// position 1 (so there's always a card to fold into) and every used
// position is within that ayah's real word count.
//
// data/word-meal-en.json has the same shape and the same contract (checked by
// tools/build_word_meal_en.py and test/word_meal_en_test.mjs), but English
// glosses are given for almost every word, so folding happens in only three
// places (2:181:4, 8:6:5, 13:37:9: "ma" after "ba'da", glossed together as
// "after what"). English glosses mark the words they add in parentheses, e.g.
// "(of) Allah".

import { escapeHtml } from "./html.js";
import { t } from "./i18n.js";
import { createLangData } from "./lang-data.js";

// U+06DD ARABIC END OF AYAH, prefixes the ayah-ending glyph's text. Also
// used by ayah-panel.js's ayahArabicText (Konu Fihristi's plain-text ayah
// rendering) to strip the same marker outside this module's own cards.
export const MARKER = "\u06dd";

const wordMeal = createLangData({ tr: "data/word-meal.json", en: "data/word-meal-en.json" });

// `lang` defaults to the interface language; none of the callers passes one.
export function isWordMealDataReady(lang) {
  return wordMeal.isReady(lang);
}

// The resolved translation map, or null if it hasn't finished loading yet.
export function getCachedWordMealData(lang) {
  return wordMeal.get(lang);
}

// Fetches (once per language) and caches the language's file for the rest of
// the session -- repeat calls resolve immediately from the cache.
export function loadWordMealData(lang) {
  return wordMeal.load(lang);
}

// `rawWords`: mushaf.json word objects ({i,t}) for one ayah, in reading
// order, INCLUDING the trailing end-of-ayah marker -- exactly what you get
// by filtering mushaf.json's line.w entries down to an ayah's
// [firstWordId, lastWordId] range (see ayah-panel.js's ayahRawWords). Returns an
// ordered array of { arabic, translation } cards, first word of the ayah
// first, ready to render right-to-left.
export function buildWordMealCards(rawWords, translations, surah, ayah) {
  const words = rawWords.filter((w) => !w.t.startsWith(MARKER));
  const cards = [];
  let current = null;

  words.forEach((w, idx) => {
    if (!translations) {
      // No translation data at all (load failed) -- show the bare Arabic
      // words rather than guessing how they'd have merged.
      cards.push({ arabicParts: [w.t], translation: "" });
      current = null;
      return;
    }
    const key = `${surah}:${ayah}:${idx + 1}`;
    const tr = translations[key];
    if (tr !== undefined || !current) {
      current = { arabicParts: [w.t], translation: tr || "" };
      cards.push(current);
    } else {
      current.arabicParts.push(w.t);
    }
  });

  return cards.map((c) => ({ arabic: c.arabicParts.join(" "), translation: c.translation }));
}

// Cards -> the word-meal body's inner HTML: a right-to-left, wrapping row
// of Arabic-word/gloss cards. The gloss has no lang attribute of its own: it
// is in the interface language, which <html lang> already says.
export function renderWordMealCardsHTML(cards) {
  if (!cards.length) {
    return `<p class="word-meal-empty">${escapeHtml(t("wordmeal.empty"))}</p>`;
  }
  const items = cards
    .map(
      (c) => `<span class="wbw-word">
        <span class="wbw-ar" lang="ar">${escapeHtml(c.arabic)}</span>${
          c.translation ? `<span class="wbw-tr">${escapeHtml(c.translation)}</span>` : ""
        }
      </span>`
    )
    .join("");
  return `<div class="wbw-container">${items}</div>`;
}
