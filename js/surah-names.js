// surah-names.js -- the name of a surah in the interface language
//
// data/surahs.json has several names for every surah: nameTurkish ("Fâtiha"), nameSimple ("Al-Fatihah", plain letters),
// name ("Al-Fātiĥah", with transliteration marks) and nameArabic. The interface shows the Turkish name in Turkish and the
// simple transliteration in English; the `surah_name` field of every entry of the English surah information
// (data/surah-info-en.json) is that same spelling. The text under it names some surahs in its own way (QUL's text, left as
// it is), so a title and the sentences below it do not always match letter for letter.
//
// A standalone library module (test/uygulama_kaynagi.mjs LIBRARY_MODULES): it reads only the record it is given and the
// language i18n.js keeps, so test/surahinfo_en_test.mjs imports it in Node. Modules that still write
// `info.nameTurkish` themselves (the search, the announcements, the ayah navigator, the ayah panel) move to this one
// with their own texts, as the interface language is rolled out module by module (GELISTIRICI.md "Arayüz dili").

import { getLang } from "./i18n.js";

// `info`: one record of data/surahs.json (state.surahs[String(n)]), or undefined for an unknown surah (the name is then "").
// `lang` defaults to the interface language. A language that has no names of its own (only English has) gets the Turkish
// ones, the same fallback t() has for a missing text; a record without the wanted name gets the other one.
export function surahName(info, lang = getLang()) {
  if (!info) return "";
  const wanted = lang === "en" ? info.nameSimple : info.nameTurkish;
  return wanted || info.nameTurkish || info.nameSimple || "";
}
