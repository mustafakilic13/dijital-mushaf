// strings-en.js -- English interface strings. Keep the keys, their order and the {name} marks identical to js/strings-tr.js
// (test/i18n_test.mjs compares them). To add another language, copy this file to js/strings-xx.js, translate the values and
// register the table in js/i18n.js (SUPPORTED_LANGS and TABLES); see ARCHITECTURE.md "Interface language".
//
// Style: Title Case for buttons and window titles, sentence case for hints; "verse" for ayah, "Surah" and "Juz" as in README.md.
// The Arabic letter names follow the Unicode character names (ARABIC LETTER BEH -> "beh") so that look-alike pairs
// (hah/heh, teh/tah, zain/zah) stay distinguishable by ear for screen reader users.

export const STRINGS_EN = {
  // Document and start-up
  "doc.title": "Mushaf — Digital Qur'an",
  "doc.description": "A Qur'an reader that shows the mushaf page for page, typeset with Digital Khatt V2.",
  "loading.text": "Loading the Mushaf…",
  "loading.error": "Loading error: {message}",

  // Units: top bar and Juz tabs
  "unit.juz": "Juz",
  "unit.hizb": "Hizb",
  "unit.rub": "Rub",
  "unit.manzil": "Manzil",
  "unit.page": "Page",
  "unit.surah": "Surah",

  // Page arrows and the verse navigator
  "nav.next": "Next page",
  "nav.next.title": "Next page (←)",
  "nav.prev": "Previous page",
  "nav.prev.title": "Previous page (→)",
  "ayahnav.label": "Page navigator",
  "ayahnav.surahs": "Surah headings",
  "ayahnav.ayahs": "Verses on this page",
  "ayahnav.hint": "Use the up and down arrow keys to move between verses and the Enter key to open or close the details.",
  "ayahnav.hint.short": "↑ ↓ select verse · Enter details · Esc close",

  // Bottom bar
  "ezber.reveal": "Reveal the next word",
  "search.button": "Search",

  // Memorization > Write: Arabic letter keyboard (letter names follow the Unicode character names)
  "yaz.keyboard": "Arabic letter keyboard",
  "yaz.letter.alef": "alef",
  "yaz.letter.beh": "beh",
  "yaz.letter.teh": "teh",
  "yaz.letter.theh": "theh",
  "yaz.letter.jeem": "jeem",
  "yaz.letter.hah": "hah",
  "yaz.letter.khah": "khah",
  "yaz.letter.dal": "dal",
  "yaz.letter.thal": "thal",
  "yaz.letter.reh": "reh",
  "yaz.letter.zain": "zain",
  "yaz.letter.seen": "seen",
  "yaz.letter.sheen": "sheen",
  "yaz.letter.sad": "sad",
  "yaz.letter.dad": "dad",
  "yaz.letter.tah": "tah",
  "yaz.letter.zah": "zah",
  "yaz.letter.ain": "ain",
  "yaz.letter.ghain": "ghain",
  "yaz.letter.feh": "feh",
  "yaz.letter.qaf": "qaf",
  "yaz.letter.kaf": "kaf",
  "yaz.letter.lam": "lam",
  "yaz.letter.meem": "meem",
  "yaz.letter.noon": "noon",
  "yaz.letter.heh": "heh",
  "yaz.letter.waw": "waw",
  "yaz.letter.yeh": "yeh",
  "yaz.letter.hamza": "hamza",
  "yaz.hint.label": "Hint: the word's meaning",

  // Shared
  "common.close": "Close",
  "common.back": "Go back",
  "common.gotoverse": "Go to Verse in the Mushaf",
  "common.gotosurah": "Go to Surah in the Mushaf",
  "common.loading": "Loading…",
  "common.loadfailed": "Could not load. Please try again.",
  "common.versecount": "{n} verses",
  "common.ayahname": "Surah {name}, verse {n}",

  // Picker windows
  "pick.surah": "Select Surah",
  "pick.juz": "Select Juz",
  "pick.page": "Go to Page",
  "pick.reciter": "Select Reciter",

  // Rows and button names that a module writes in the Surah and Juz windows (js/modal-lists.js)
  "list.surah.expand": "List the verses of {name}",
  "list.surah.grid": "Verses of Surah {name}",
  // {from}: the verse address (Turkish writes it with a suffix, see strings-tr.js)
  "list.unit.start": "Starts at {from} · page {page}",

  // Go to Page
  "page.dec": "Decrease page number",
  "page.input": "Page number",
  "page.inc": "Increase page number",
  "page.go": "Go",
  "page.slider": "Page slider",

  // Memorization window
  "ezber.title": "Memorization",
  "ezber.tab.dinle": "Listen",
  "ezber.tab.oku": "Read",
  "ezber.tab.yaz": "Write",
  "ezber.reciter": "Reciter",
  "ezber.surah": "Surah",
  "ezber.range": "Start / End Verse",
  "ezber.from": "Start verse",
  "ezber.to": "End verse",
  "ezber.repeat": "Verse Repeat Count",
  "ezber.repeat.hint": "(how many times each verse is played)",
  "ezber.repeatall": "Range Repeat Count",
  "ezber.repeatall.hint": "(how many times the whole range is played again from the start)",
  "ezber.apply.dinle": "Apply and Start Listening",
  "ezber.apply.oku": "Apply and Start Reading",
  "ezber.apply.yaz": "Apply and Start Writing",
  "ezber.oku.hint": "Verses are blurred; every tap on the page reveals one more word. When the last word of a verse is revealed, the verse is recited and the next one begins.",
  "ezber.yaz.hint": "Verses are blurred; type them letter by letter on the Arabic keyboard below. A correct letter reveals that part of the text; the 💡 hint shows the meaning of that word.",

  // Memorization and Play: the texts that modules write at run time (buttons, picker line, validation, screen reader announcements)
  "ezber.button": "Memorize",
  "ezber.button.finish": "Finish",
  "ezber.range.order": "The end verse cannot be before the start verse.",
  "ezber.range.count": "This surah has {n} verses.",
  "ezber.say.words": "Words in this verse: {n}",
  "ezber.say.letters": "Letters in this verse: {n}",
  "ezber.say.word": "Word {n}",
  "ezber.say.versedone": "Verse complete",
  "ezber.say.right": "Correct",
  "ezber.say.right.word": "Correct. Word complete",
  "ezber.say.right.verse": "Correct. Verse complete",
  "ezber.say.wrong": "Not that letter",
  "ezber.say.start.oku": "Reading practice started",
  "ezber.say.start.yaz": "Writing practice started",
  "ezber.say.end": "Memorization practice ended",
  "ezber.say.hint": "Hint: {meaning}",
  "ezber.say.hintclosed": "Hint hidden",
  "ezber.say.nomeaning": "no meaning found",
  "ezber.hint.none": "(no meaning found)",
  "play.play": "Play",
  "play.pause": "Pause",
  "reciter.husary": "Al-Husary (Mujawwad)",
  "reciter.abdulsamad": "Abdul Basit Abdus-Samad (Mujawwad)",

  // Window footer links
  "footer.source": "Source Code — GitHub",
  "footer.licenses": "Sources and Licenses",

  // Surah Info
  "info.link": "Link",
  "info.title": "Surah Information",
  "info.verses": "Verses",
  "info.place": "Place of Revelation",
  "info.place.makkah": "Makki",
  "info.place.madinah": "Madani",
  "info.notfound": "No information was found for this surah.",
  "info.surahlabel": "Surah {n}: {name}",
  "info.surahlabel.unknown": "Surah {n}",

  // Search
  "search.title": "Search",
  "search.placeholder": "Search for a surah, verse or word…",
  "search.input": "Search",
  "search.clear": "Clear search",
  // Search window: the texts that js/arama.js writes (surah names come from surahName, topic categories from topics.*)
  // First screen: recent searches, popular topics, hint (the examples in the hint are spellings that the query parser knows)
  "search.recent.title": "Recent Searches",
  "search.recent.clear": "Clear",
  "search.recent.remove": "Remove search: {query}",
  "search.popular": "Popular Topics",
  "search.hint": "Type “2:255”, “Al-Baqarah 255”, “juz 30” or “page 50” to jump straight there.",
  // Rows of the "Go To" section
  "search.jump.ayah": "Surah {name}, verse {n}",
  "search.jump.ayah.sub": "Go to verse",
  "search.jump.surah": "Surah {name}",
  "search.jump.surah.sub": "{n} verses · Go to surah",
  "search.jump.outofrange": "Surah {name} has {n} verses",
  "search.jump.juz": "Juz {n}",
  "search.jump.juz.sub": "Go to juz",
  "search.jump.page": "Page {n}",
  "search.jump.page.sub": "Go to page",
  // Section titles, their counts and buttons. The translation and the tafsir that the search reads are Turkish.
  "search.section.go": "Go To",
  "search.section.surahs": "Surahs",
  "search.section.topics": "Topics",
  "search.section.ayahs": "Verses (Turkish)",
  "search.section.words": "Word by Word",
  "search.section.arabic": "Arabic Text",
  "search.section.tafsir": "Tafsir al-Sa'di (Turkish)",
  // One and other: English writes 1 differently, the two Turkish lines are the same
  "search.count.one": "{n} result",
  "search.count.other": "{n} results",
  "search.verses.one": "{n} verse",
  "search.verses.other": "{n} verses",
  "search.collapse": "Show Less",
  "search.seeall": "See All ({n})",
  "search.more": "Show More ({n})",
  "search.truncated": "Showing the first {n} results — add words to narrow the search.",
  // Tafsir button, loading and error notes
  "search.tafsir.button": "Also Search Tafsir al-Sa'di (Turkish)",
  "search.tafsir.size": "(≈8 MB download)",
  "search.tafsir.loading": "Loading the tafsir… (the first time can take a few seconds)",
  "search.tafsir.failed": "Could not load the tafsir. Check your connection and try again.",
  "search.meal.loading": "Loading the translation…",
  "search.meal.failed": "Could not load the translation. Check your connection and try again.",
  "search.partial.ayahs": "No verse contains all the words; showing verses that contain some of them.",
  "search.partial.tafsir": "No commentary contains all the words; showing entries that contain some of them.",
  // When there is nothing to show
  "search.empty.invalid": "Type a valid surah name, a verse number (2:255) or a word of at least two letters.",
  "search.empty.title": "No results for “{query}”.",
  "search.empty.hint": "Try a surah name, a verse number (2:255) or a Turkish word from the translation.",
  // The status line that screen readers announce (.arama-status)
  "search.status.loading.meal": "Loading the translation",
  "search.status.loading.tafsir": "Loading the tafsir",
  "search.status.jumps": "Shortcuts: {n}",
  "search.status.surahs": "Surahs: {n}",
  "search.status.topics": "Topics: {n}",
  "search.status.ayahs": "Verses: {n}",
  "search.status.words": "Word-by-word matches: {n}",
  "search.status.arabic": "Arabic text matches: {n}",
  "search.status.tafsir": "Tafsir matches: {n}",
  "search.status.found": "Results — {parts}",
  "search.status.none": "No results found",

  // Places that write a verse name: the verse panel title and its announcements (js/ayah-panel.js), the page navigator
  // (js/ayet-gezgini.js; its verse buttons share common.ayahname) and the location announcement (js/announce.js).
  // {ref}: the surah name and the verse number, e.g. "Al-Baqarah 255"
  "ayahnav.surah": "Information about Surah {name}",
  "nav.location": "Page {page}, Surah {name}, verse {n}",
  "panel.label": "{ref} details",
  "panel.opened": "{ref} details opened",
  "panel.closed": "Verse details closed",

  // Verse panel: word by word
  "wordmeal.label": "Word by Word",
  "wordmeal.empty": "No word-by-word translation was found for this verse.",

  // Verse panel: translation (and the footnotes under it; the Turkish translation has none, the English one does)
  "meal.label": "Translation",
  "meal.empty": "No translation was found for this verse.",
  "meal.notes": "Footnotes",

  // Verse panel: tafsir (js/ayah-panel.js); the source's name on its button and the credit line's labels (js/tafsir.js; the
  // credit line also shows in the search results). The as-Sa'di text is Turkish, so the English name says so.
  "tafsir.label": "Tafsir",
  "tafsir.saadi": "Tafsir al-Sa'di (Turkish)",
  "tafsir.soon": "{name} will be added soon.",
  "tafsir.empty": "No tafsir was found for this verse.",
  "tafsir.credit.source": "Source:",
  "tafsir.credit.version": "Version {version}",

  // Topic Index: verse panel row and topic window
  "topics.label": "Topics",
  "topics.title": "Topic",
  "topics.missing": "Topic not found.",
  "topics.ontology": "Ontology",
  "topics.thematic": "Thematic",
  "topics.general": "General",
  "topics.description": "Description",
  "topics.parent": "Parent Topic",
  "topics.related": "Related Topics",
  "topics.children": "Child Topics",
  "topics.verses": "Verses",
  "topics.noverses": "No verses are linked to this topic.",
};
