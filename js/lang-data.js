// lang-data.js -- content that has one JSON file per interface language
//
// Some content exists in more than one language, each language in its own file
// (data/word-meal.json and data/word-meal-en.json, for example). A module that
// owns such content makes a loader with createLangData({ tr: "...", en: "..." })
// and exports thin wrappers around it, so the rest of the app keeps calling
// loadXData(), getCachedXData() and isXDataReady() without arguments and gets
// the language the interface is in (see i18n.js's getLang).
//
// The cache is kept per FILE, not per call: asking for the other language never
// returns text of the first one, each file is fetched once however often it is
// asked for, and a language that has no file of its own gets the Turkish one
// (the same fallback i18n.js's t() has for a missing text). A failed fetch is not
// remembered: the next call tries again.
//
// The files are fetched when first needed and are not in sw.js's PRECACHE_URLS, so
// the service worker keeps each one after its first use (see sw.js).

import { DEFAULT_LANG, getLang } from "./i18n.js";

// `files`: { tr: "data/x.json", en: "data/x-en.json", ... }. It has to have the
// default language (the fallback).
export function createLangData(files) {
  if (!Object.hasOwn(files, DEFAULT_LANG)) {
    throw new Error(`createLangData: no file for the default language "${DEFAULT_LANG}"`);
  }
  const cache = new Map(); // file -> parsed JSON
  const pending = new Map(); // file -> promise of the fetch in flight

  function pick(lang) {
    return Object.hasOwn(files, lang) ? files[lang] : files[DEFAULT_LANG];
  }

  // Every method takes an optional language and reads the interface language's when it is left out.
  return {
    // The file the language reads (the default language's when it has none).
    fileFor(lang = getLang()) {
      return pick(lang);
    },
    isReady(lang = getLang()) {
      return cache.has(pick(lang));
    },
    // The parsed data, or null while it has not finished loading.
    get(lang = getLang()) {
      const file = pick(lang);
      return cache.has(file) ? cache.get(file) : null;
    },
    // Fetches the language's file (once) and resolves with its data.
    load(lang = getLang()) {
      const file = pick(lang);
      if (cache.has(file)) return Promise.resolve(cache.get(file));
      if (!pending.has(file)) {
        pending.set(
          file,
          fetch(file)
            .then((res) => {
              if (!res.ok) throw new Error(`Failed to load ${file}: ${res.status}`);
              return res.json();
            })
            .then((data) => {
              cache.set(file, data);
              pending.delete(file);
              return data;
            })
            .catch((err) => {
              pending.delete(file);
              throw err;
            })
        );
      }
      return pending.get(file);
    },
  };
}
