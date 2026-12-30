// i18n.js -- interface language (Turkish / English): which language is active, the lookup function t(), and the code that
// applies the texts that are written in index.html.
//
// A standalone library module (test/uygulama_kaynagi.mjs LIBRARY_MODULES): it does not import state.js and touches the DOM only
// through the document it is given, so test/i18n_test.mjs imports it in Node and drives it with jsdom. See ARCHITECTURE.md
// ("Interface language") for the short version and GELISTIRICI.md ("Arayüz dili") for the long one.
//
// HOW IT WORKS
//   - index.html keeps its Turkish text. An element marked data-i18n="key" has its text replaced, and an element marked
//     data-i18n-aria-label / -title / -placeholder / -content="key" has that attribute replaced, from the table of the active
//     language (applyStaticTexts). Turkish is the default and needs no work; English is applied on top, and applying Turkish
//     again restores the file's own text exactly (test/i18n_test.mjs checks the round trip).
//   - Text that JavaScript writes at run time uses t("key", { name: value }) instead of a literal. A language change dispatches
//     LANG_CHANGE_EVENT on the document so that views which are already on screen can render again.
//   - Lookup order for one key: active language -> Turkish -> the key itself. A missing English text therefore shows Turkish and
//     a missing key shows the key; test/i18n_test.mjs keeps both from reaching a release.
//   - The language is chosen once at start-up (initLanguage): ?lang=xx in the address (this visit only; it is not stored) > the
//     choice stored by the language switch > the browser's language, only while AUTO_DETECT is true > Turkish.
//   - The language switch (setupLangSwitch) is the only thing that stores a choice. index.html has no switch buttons and none are
//     planned: the app will follow the browser's language once AUTO_DETECT is turned on; until then ?lang=en is how to try
//     English. setupLangSwitch is kept (and tested) in case that changes.
//
// ADDING A LANGUAGE: copy js/strings-en.js to js/strings-xx.js, translate the values (same keys, same order), then add "xx" to
// SUPPORTED_LANGS and the table to TABLES.

import { STRINGS_EN } from "./strings-en.js";
import { STRINGS_TR } from "./strings-tr.js";

export const SUPPORTED_LANGS = ["tr", "en"];
export const DEFAULT_LANG = "tr";

// Browser-language detection is OFF while the English interface is unfinished: search still reads the Turkish translation and
// the tafsir is Turkish only, so turning it on would show a half-English app to every visitor whose browser asks for English.
// Flip it in the patch that completes English, together with the "Turkish only" notes in README.md, README.tr.md and
// CONTRIBUTING.md (their tests say which). The rule decided for then (detectLang does not do this yet): Turkish if the
// browser lists Turkish anywhere, English otherwise; ?lang= still wins for that visit.
export const AUTO_DETECT = false;

export const LANG_STORAGE_KEY = "mushaf:lang";
export const LANG_CHANGE_EVENT = "mushaf:langchange";

const TABLES = { tr: STRINGS_TR, en: STRINGS_EN };
const ATTRIBUTES = ["aria-label", "title", "placeholder", "content"];
const SWITCH_BUTTONS = ".lang-switch-btn[data-lang]";

let currentLang = DEFAULT_LANG;
const boundButtons = new WeakSet(); // language switch buttons that already have their click listener

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

// "en", "EN", "en-GB", "en_US" -> "en"; anything that is not a supported language -> null.
export function normalizeLang(value) {
  if (typeof value !== "string") return null;
  const primary = value.trim().toLowerCase().split(/[-_]/)[0];
  return SUPPORTED_LANGS.includes(primary) ? primary : null;
}

// Pure decision, no globals: { search: location.search, stored: the stored value, languages: navigator.languages }.
// Returns { lang, source } where source is "query" | "stored" | "browser" | "default".
export function detectLang({ search = "", stored = null, languages = [], autoDetect = AUTO_DETECT } = {}) {
  let fromQuery = null;
  try {
    fromQuery = normalizeLang(new URLSearchParams(String(search || "")).get("lang"));
  } catch {
    fromQuery = null;
  }
  if (fromQuery) return { lang: fromQuery, source: "query" };
  const fromStore = normalizeLang(stored);
  if (fromStore) return { lang: fromStore, source: "stored" };
  if (autoDetect) {
    for (const code of languages || []) {
      const fromBrowser = normalizeLang(code);
      if (fromBrowser) return { lang: fromBrowser, source: "browser" };
    }
  }
  return { lang: DEFAULT_LANG, source: "default" };
}

function textFor(key, lang) {
  const table = hasOwn(TABLES, lang) ? TABLES[lang] : STRINGS_TR;
  if (hasOwn(table, key)) return table[key];
  if (hasOwn(STRINGS_TR, key)) return STRINGS_TR[key];
  return String(key);
}

// The text for `key` in the active language. `params` fills {name} marks; a mark without a parameter is left as it is.
export function t(key, params) {
  const text = textFor(key, currentLang);
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (mark, name) => (hasOwn(params, name) ? String(params[name]) : mark));
}

export function getLang() {
  return currentLang;
}

// The Turkish ablative suffix of a number, for "2:26'dan başlar" (starts at 2:26). It follows the last number word read aloud: the units
// digit when it is not 0 (bir'den, iki'den, üç'ten, dört'ten, beş'ten, altı'dan, yedi'den, sekiz'den, dokuz'dan), else the tens (on'dan,
// yirmi'den, otuz'dan, kırk'tan, elli'den, altmış'tan, yetmiş'ten, seksen'den, doksan'dan), else yüz'den. `n` is a positive integer.
// Only Turkish has a suffix: in another language `text` is returned as it is.
const ABLATIVE_UNITS = ["", "den", "den", "ten", "ten", "ten", "dan", "den", "den", "dan"];
const ABLATIVE_TENS = ["", "dan", "den", "dan", "tan", "den", "tan", "ten", "den", "dan"];

export function withAblative(text, n, lang = getLang()) {
  if (lang !== "tr") return String(text);
  const suffix = n % 10 ? ABLATIVE_UNITS[n % 10] : n % 100 ? ABLATIVE_TENS[(n % 100) / 10] : "den";
  return `${text}'${suffix}`;
}

// Writes the texts of index.html (or any subtree) for `lang`. Returns how many texts and attributes it wrote.
//   - data-i18n elements must hold plain text only; the whitespace around the text that the markup already has is kept.
//   - An element that carries lang="tr" or lang="en" (the Arabic letter names read out by screen readers) follows the language.
export function applyStaticTexts(root, lang = currentLang) {
  if (!root || typeof root.querySelectorAll !== "function") return 0;
  let written = 0;
  for (const el of root.querySelectorAll("[data-i18n]")) {
    const current = el.textContent;
    const lead = /^\s*/.exec(current)[0];
    const trail = current.length > lead.length ? /\s*$/.exec(current)[0] : "";
    el.textContent = lead + textFor(el.getAttribute("data-i18n"), lang) + trail;
    if (SUPPORTED_LANGS.includes(el.getAttribute("lang"))) el.setAttribute("lang", lang);
    written++;
  }
  for (const attribute of ATTRIBUTES) {
    for (const el of root.querySelectorAll(`[data-i18n-${attribute}]`)) {
      el.setAttribute(attribute, textFor(el.getAttribute(`data-i18n-${attribute}`), lang));
      written++;
    }
  }
  return written;
}

// Storage can be missing or can throw (private windows, blocked site data): the language then simply is not remembered.
function storageOf(storage) {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function readStoredLang(storage) {
  try {
    const store = storageOf(storage);
    return store ? store.getItem(LANG_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

function storeLang(lang, storage) {
  try {
    const store = storageOf(storage);
    if (store) store.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // not remembered; nothing else depends on it
  }
}

function markSwitch(doc, lang) {
  for (const button of doc.querySelectorAll(SWITCH_BUTTONS)) {
    button.setAttribute("aria-pressed", String(button.getAttribute("data-lang") === lang));
  }
}

// Makes `lang` the active language: <html lang>, every marked text, the language switch, LANG_CHANGE_EVENT, and (unless
// persist is false) the stored choice. An unsupported language changes nothing. Returns the active language.
export function setLang(lang, { doc = globalThis.document, storage, persist = true } = {}) {
  const next = normalizeLang(lang);
  if (!next) return currentLang;
  currentLang = next;
  if (doc && doc.documentElement) {
    doc.documentElement.setAttribute("lang", next);
    applyStaticTexts(doc, next);
    markSwitch(doc, next);
    const win = doc.defaultView;
    if (win && typeof win.CustomEvent === "function") doc.dispatchEvent(new win.CustomEvent(LANG_CHANGE_EVENT, { detail: { lang: next } }));
  }
  if (persist) storeLang(next, storage);
  return next;
}

// Connects the language switch buttons (.lang-switch-btn[data-lang]); safe to call twice. Returns how many it connected.
export function setupLangSwitch(doc = globalThis.document, { storage } = {}) {
  if (!doc || typeof doc.querySelectorAll !== "function") return 0;
  let connected = 0;
  for (const button of doc.querySelectorAll(SWITCH_BUTTONS)) {
    if (boundButtons.has(button)) continue;
    boundButtons.add(button);
    button.addEventListener("click", () => setLang(button.getAttribute("data-lang"), { doc, storage }));
    connected++;
  }
  markSwitch(doc, currentLang);
  return connected;
}

// Start-up: chooses the language (see the header), applies it and connects the switch. It never throws -- the interface
// language must not be able to stop the Qur'an from opening. `env` lets tests pass { doc, search, storage, languages, autoDetect }.
export function initLanguage(env = {}) {
  try {
    const doc = env.doc || globalThis.document;
    const search = env.search !== undefined ? env.search : globalThis.location ? globalThis.location.search : "";
    const languages = env.languages !== undefined ? env.languages : globalThis.navigator ? globalThis.navigator.languages : [];
    const { lang } = detectLang({ search, stored: readStoredLang(env.storage), languages, autoDetect: env.autoDetect });
    setLang(lang, { doc, storage: env.storage, persist: false }); // a start-up choice is never stored, only the switch stores
    setupLangSwitch(doc, { storage: env.storage });
  } catch (err) {
    console.warn("Interface language could not be set up; staying with the current language", err);
  }
  return currentLang;
}
