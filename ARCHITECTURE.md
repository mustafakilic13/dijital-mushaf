# Architecture of Mushaf

This is a map of the code for people who want to change it: what runs in the
browser, where the data comes from, how the modules depend on each other, how
offline support and accessibility are organized, and how the tests are laid
out. It is short on purpose. The detailed developer documentation is
[GELISTIRICI.md](GELISTIRICI.md) (currently in Turkish); the section names in
quotes below, such as "Modül haritası", point into it. To run the app, run the
tests or send a change, see [CONTRIBUTING.md](CONTRIBUTING.md).

## At a glance

- **A static site.** There is no server code, no build step and no bundler.
  `index.html` loads plain ES modules from `js/`, and GitHub Pages serves the
  repository as it is.
- **Pages are drawn by the app, not by the browser's text engine.** A mushaf
  line is stretched to the full column width with calligraphic elongation
  (kashida), which CSS cannot do. The app shapes every line with HarfBuzz
  (WebAssembly), decides the stretching itself and draws the glyph outlines
  as SVG (see "How a page is drawn").
- **The content is static JSON in `data/`.** It comes from QUL exports and is
  fetched at run time: a core set at start-up, everything else the first time
  it is needed (see "Data").
- **The recitation audio is not in the repository.** Apart from two short local
  clips (`audio/`), it is streamed from `audio-cdn.tarteel.ai`, and the service
  worker keeps what was played so that it also works offline (see "Offline
  support").
- **Everything runs in the browser.** There are no accounts, no analytics and
  no server of our own.
- **The interface is Turkish, with an English one in progress.** Turkish texts
  stay where they are written; English texts come from a table, so far for the
  page shell, the word-by-word translation, the topic index and the translation
  (see "Interface language").

## Repository map

| Path | What it holds |
| --- | --- |
| `index.html` | The page shell: every modal and panel is static markup with an id. |
| `css/style.css` | The only stylesheet. |
| `js/` | The application, as small ES modules (see "Modules"). |
| `data/` | The JSON data; `data/surah-headers/` has one file per surah. |
| `vendor/` | HarfBuzz (WebAssembly) and a WOFF2 decoder, with their licenses. |
| `fonts/` | `fonts/DigitalKhattV2.woff2`, the only font the app loads. |
| `audio/` | Two short local clips, one per reciter: the isti'adha that is played before Al-Fatiha. |
| `sw.js` | The service worker (see "Offline support"). |
| `manifest.json`, `icons/` | The PWA manifest and its icons. |
| `tools/` | Python scripts that build `data/` from raw QUL exports. |
| `test/` | The automated tests (see "Tests"). |
| `.github/` | The CI workflow, issue forms and pull request template. |

The Markdown files in the root are documentation: [README.md](README.md) for
users (the Turkish version is [README.tr.md](README.tr.md)),
[CONTRIBUTING.md](CONTRIBUTING.md), this guide,
[GELISTIRICI.md](GELISTIRICI.md) (for developers, in Turkish),
[TEST_FOYU.md](TEST_FOYU.md) (the manual test sheet),
[VERI_KAYNAKLARI.md](VERI_KAYNAKLARI.md) (the source and license of every
data, audio and font file) and
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## How a page is drawn

The mushaf has 604 pages, and every page is a list of lines of words in
`data/mushaf.json`. A line is not set as browser text; it goes through this
pipeline:

1. **Shaping.** HarfBuzz, compiled to WebAssembly (`vendor/hb.wasm`), shapes
   the line with the DigitalKhattV2 font. `js/data-load.js` loads both.
2. **Justification.** `js/justify.js` finds which letters may be stretched and
   fits the line to the column width by switching the font's OpenType features
   on and off letter by letter. It is adapted from the DigitalKhatt project
   (MIT; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
3. **Drawing.** `LineRenderer` in `js/render.js` takes the outline of every
   glyph from HarfBuzz and places it by hand as an SVG path. The browser's own
   text shaping is never involved, which is what makes the special font
   features reliable.
4. **Text layer.** An invisible layer of real text, one span per word, is laid
   exactly over every line (the idea behind the text layer of PDF.js). That is
   why selecting, copying and screen readers work although the visible letters
   are paths.
5. **Surah headers.** The ornamental surah title boxes come from a colour font
   that the browser never loads: `tools/build_data.py` converted them once into
   SVG path data (`data/surah-headers/`), which the app draws with the same
   technique.

Pages are drawn on demand and kept in a cache (`pageCache` in the shared
state). Tapping a verse highlights it and opens the verse panel
(`js/ayah-panel.js`), which splits the page after the verse's last line and
inserts the word-by-word translation, the translation, the topics and the
tafsir.

## Start-up

`index.html` loads three classic scripts (HarfBuzz and the WOFF2 decoder, all
from `vendor/`) and then `js/app.js` as a module. `main()` in `js/app.js`:

1. chooses the interface language with `initLanguage` (see "Interface
   language") and applies it to the texts in `index.html`;
2. loads HarfBuzz with the font, and the core data files (the "start-up" rows
   in "Data"), all in parallel;
3. stores the data in `state`, builds the lookup tables and creates the
   `LineRenderer`;
4. calls the `setup*` functions (`setupModals`, `setupNav`, `setupPlayback`
   and so on), which attach the event handlers of each part of the interface;
5. shows the first page with `showPage` and hides the loading message.

Apart from `registerServiceWorker()`, `js/app.js` contains nothing else.

## Modules

The application is a set of small ES modules in `js/`, one concern per module.
[GELISTIRICI.md](GELISTIRICI.md) ("Modül haritası") has the long version.

- **Entry and shared parts:** `js/app.js` (start-up only), `js/state.js` (the
  shared `state` object and `els`, the table of DOM elements found by id),
  `js/html.js` (`escapeHtml`, the only copy), `js/data-load.js` (loads the JSON
  files and the font, builds the lookup tables), `js/lookup.js` (read-only
  queries such as which juz or surah a verse belongs to; never touches the
  DOM).
- **Page and navigation:** `js/page.js` (shows a page: top bar, highlights,
  `showPage`, the `goTo*` functions, address bar, last position),
  `js/page-layout.js` (sizes the page container), `js/page-nav.js` (arrow
  buttons, tapping the page, arrow keys, swipes), `js/announce.js` (screen
  reader announcements), `js/ayah-nav.js` (connects the verse navigator, see
  "Accessibility"), `js/wake-lock.js` (keeps the screen awake while the app is
  open).
- **Panels and modals:** `js/modals.js` (opening, closing and wiring of every
  modal), `js/modal-lists.js` (the surah list and the juz, hizb, rub' and
  manzil lists), `js/ayah-panel.js` (the verse panel), `js/surahinfo-modal.js`
  (the "Sure Bilgisi" surah information modal), `js/topics-modal.js` (the
  "Konu Fihristi" topic index modal).
- **Audio and memorization:** `js/playback.js` (recitation playback, word
  highlighting, the Play button), `js/ezber-modal.js` (the "Ezber" memorization
  modal: tabs and settings), `js/ezber-play.js` (Listen: cumulative repeat
  playback), `js/ezber-study.js` (Read and Write: covers, word and letter
  units, keyboards).
- **Standalone library modules:** `js/justify.js` and `js/render.js` (page
  drawing), `js/wordmeal.js`, `js/meal.js`, `js/tafsir.js`, `js/surahinfo.js`
  and `js/topics.js` (each loads and shapes one kind of content), `js/search.js`
  (search logic: normalization, query parsing, index), `js/arama.js` (the
  search modal's interface), `js/i18n.js` with its two text tables
  `js/strings-tr.js` and `js/strings-en.js` (the interface language, see
  "Interface language"), `js/lang-data.js` (loads content that has one file
  per language), `js/surah-names.js` (a surah's name in the interface
  language) and the accessibility helpers `js/modal-odak.js`,
  `js/sekme-gezintisi.js`, `js/liste-gezintisi.js`, `js/izgara-gezintisi.js`
  and `js/ayet-gezgini.js` (see "Accessibility").

### Dependency rules

`test/modul_siniri_test.mjs` checks all of these.

- `js/state.js` and `js/html.js` import nothing, so every module can rely on
  them.
- A library module never imports an application module, except `js/html.js`
  (importing another library module is fine). It receives what it needs from
  the application as arguments or callbacks, and `js/app.js` wires it up:
  `setupArama` is handed the navigation functions, for example. That also lets
  the library modules be tested on their own.
- No module imports `js/app.js`: loading it starts the app.
- The application modules are not layered; some import each other in both
  directions. The modules in that import cycle are `js/ayah-nav.js`,
  `js/ayah-panel.js`, `js/ezber-modal.js`, `js/ezber-play.js`,
  `js/ezber-study.js`, `js/modals.js`, `js/page.js`, `js/playback.js`,
  `js/surahinfo-modal.js` and `js/topics-modal.js`. A cycle is safe here
  because of one rule: **never read a name imported from another application
  module while a module is loading** (at the top level of a file). Use such
  names only inside functions, which run later. Reading from `js/state.js` and
  `js/html.js` is always safe.
- Imports have one form, `import { a, b } from "./x.js";`. Exports are named:
  each name is exported either with `export` in front of its declaration or in
  a single `export { a, b };` at the end of the file. Default and star exports
  are not supported (the tests cannot read them).

### Shared state and rendering

- `state` is one plain object: the data tables, the current page and selection,
  the caches and the playback session. `els` holds the DOM elements. There is
  no framework, store or event bus; modules call each other's exported
  functions.
- Pages are SVG built from glyph outlines. Panels and modals are HTML strings
  assigned to `innerHTML`, and every piece of text in them goes through
  `escapeHtml`.
- Every page change goes through `showPage` in `js/page.js`; the `goTo*`
  functions call it.
- Asynchronous work checks that it is still current. A session carries a
  counter (for example `requestId` in `state.playback`) that is bumped on every
  start, stop or advance, and each asynchronous step compares it before it
  touches the state or the DOM, so a stale continuation does nothing.

### Interface language

The interface has two languages, Turkish (the default) and English. The
choice and the lookup live in `js/i18n.js`; the texts are two flat tables,
`js/strings-tr.js` and `js/strings-en.js`, with the same keys in the same
order.

- Text written in `index.html` stays Turkish in the file. An element with a
  `data-i18n` attribute (or `data-i18n-aria-label`, `data-i18n-title`,
  `data-i18n-placeholder` or `data-i18n-content`) names a key, and
  `applyStaticTexts` replaces its text, or that attribute, from the table of
  the chosen language. Applying Turkish again restores the file exactly.
- Text that JavaScript writes at run time calls `t("key", { name: value })`
  instead of using a literal. A language change fires a `mushaf:langchange`
  event on the document, so views that are on screen can draw again.
- A missing English text falls back to Turkish, and a missing key shows the
  key. `initLanguage` picks `?lang=en` from the address (for that visit
  only), then a stored choice (only a language switch would store one), then
  the browser language (only while `AUTO_DETECT` is on) and finally Turkish.
- Content that has one file per language is loaded through `js/lang-data.js`:
  `createLangData({ tr: "...", en: "..." })` gives `load`, `get` and `isReady`,
  which use the interface language when none is passed, keep one cache entry
  per file and fall back to the Turkish file for a language without its own.
  So far the word-by-word translation, the topic index, the translation and the
  surah information have an English file; the tafsir is Turkish only.
- The English translation (`data/meal-en.json`) has footnotes, and its source
  (QuranEnc) asks that the publisher, the source and the version are named
  where the text is shown. `js/meal.js` therefore draws the footnotes below
  the text and a credit line under it, and search still reads the Turkish file
  (see section 3 of [VERI_KAYNAKLARI.md](VERI_KAYNAKLARI.md)).
- To add a language, copy `js/strings-en.js`, translate the values and
  register the table in `js/i18n.js`.

`test/i18n_test.mjs` compares the tables with each other and with
`index.html`, and fails when a Turkish text in `index.html` has no key;
`test/lang_data_test.mjs` tests the per-language loader.

The app has no language switch and none is planned: once search reads the
English translation and an English tafsir is in, `AUTO_DETECT` will be turned
on and the app will follow the browser (Turkish if the browser lists Turkish
anywhere, English otherwise; `detectLang` will be changed to that rule then).
Until then `?lang=en` is the way to try English.

### Adding a module

1. Create `js/<name>.js` and start it with a header comment,
   `// <name>.js -- what it does`.
2. Add it to `PRECACHE_URLS` in `sw.js` (alphabetical order), so that the app
   still starts offline.
3. List it in `APP_MODULES` or `LIBRARY_MODULES` in
   `test/uygulama_kaynagi.mjs`.
4. Describe it in this guide and in the "Proje yapısı" tree and the "Modül
   haritası" section of [GELISTIRICI.md](GELISTIRICI.md).

The tests (`test/sw_test.mjs`, `test/modul_siniri_test.mjs`,
`test/readme_test.mjs` and `test/mimari_rehber_test.mjs`) say what is missing.

## Data

All data are static JSON files fetched at run time. The source and license of
every file are recorded in [VERI_KAYNAKLARI.md](VERI_KAYNAKLARI.md), and
`test/lisans_test.mjs` fails for a file that has no entry. The "Loaded" column
says when a file is fetched: at start-up by `js/app.js`, or the first time it
is needed by the module named.

| Data | Content | Loaded | Made by |
| --- | --- | --- | --- |
| `data/mushaf.json` | The 604 pages as lines of words | start-up | `tools/build_data.py` |
| `data/ayahs.json` | The page and word range of every verse | start-up | `tools/build_data.py` |
| `data/page-first-ayah.json` | The first verse of every page | start-up | `tools/build_data.py` |
| `data/surahs.json` | Surah names and metadata | start-up | `tools/build_data.py` |
| `data/surah-pages.json` | The start page of every surah | start-up | `tools/build_data.py` |
| `data/juz.json`, `data/hizb.json`, `data/rub.json`, `data/manzil.json` | Where every navigation unit starts | start-up | `tools/build_data.py` |
| `data/ruku.json` | Ruku boundaries (they colour the verse numbers) | start-up | QUL resource, no script |
| `data/meal.json` | The translation, Turkish | `js/meal.js` | QUL resource |
| `data/meal-en.json` | The translation, English, with footnotes | `js/meal.js` | QuranEnc download, built by `tools/build_meal_en.py` |
| `data/word-meal.json` | The word-by-word translation, Turkish | `js/wordmeal.js` | QUL resource, fixed by `tools/patch_word_meal.py` |
| `data/word-meal-en.json` | The word-by-word translation, English | `js/wordmeal.js` | QUL resource, cleaned by `tools/build_word_meal_en.py` |
| `data/tafsir-saadi.json` | The tafsir of as-Sa'di | `js/tafsir.js` | QUL resource |
| `data/topics-tr.json` | The topic index, Turkish | `js/topics.js` | QUL resource, translated in this project |
| `data/topics-en.json` | The topic index, English | `js/topics.js` | QUL resource, cleaned by `tools/build_topics_en.py` |
| `data/surah-info-tr.json` | The surah information texts, Turkish | `js/surahinfo.js` | QUL resource, translated in this project |
| `data/surah-info-en.json` | The surah information texts, English | `js/surahinfo.js` | QUL resource, checked by `tools/build_surah_info_en.py` |
| `data/recitation-husary-mujawwad.json`, `data/recitation-abdulsamad-mujawwad.json` | Word timings for the highlighting, one file per reciter | `js/playback.js` | `tools/build_recitation.py` |
| `data/surah-headers/` | One SVG path file per surah header | `js/page.js` | `tools/build_data.py` |

`tools/build_data.py` needs raw QUL exports, and `tools/raw-data/` holds only
some of them; "Veriyi güncellemek" in [GELISTIRICI.md](GELISTIRICI.md)
describes how to rebuild. `tools/build_hizb_rub_manzil.py` can rebuild the
hizb, rub' and manzil files on their own. A new data, audio or font file needs
an entry in [VERI_KAYNAKLARI.md](VERI_KAYNAKLARI.md).

## Offline support

`sw.js` is a service worker with three caches, each with its own strategy. The
caches are named `dijital-mushaf-audio-v1`, `dijital-mushaf-shell-v1` and
`dijital-mushaf-data-v1`.

- **Audio** (`AUDIO_CACHE`): the recitation files from `audio-cdn.tarteel.ai`
  are cached as they are played and served cache first. There is no size limit,
  but when the browser's storage quota runs low the oldest recordings are
  deleted first. Never change this cache's name: the clean-up of old caches
  must not reach it.
- **App shell** (`SHELL_CACHE`): `index.html`, the CSS, the JavaScript, the
  vendor files and the font are downloaded at install (`PRECACHE_URLS`) and
  served network first, so online visitors always get the newest version and
  offline visitors the cached one.
- **Data** (`DATA_CACHE`): the core reading data is downloaded at install, the
  surah header files are warmed up in the background after activation, and
  every other file is cached the first time it is used. All of it is served
  cache first and never refreshed, because published data is assumed not to
  change in place. If you must change a data file that is already published,
  say so in your pull request: browsers that cached the old copy keep it until
  the name of the data cache changes.

A new file that the app needs in order to start, a module for instance, has to
be added to `PRECACHE_URLS`; `test/sw_test.mjs` runs the worker against a fake
`self` and fake `caches` and fails if it is missing.
"PWA ve çevrimdışı önbellekleme" in [GELISTIRICI.md](GELISTIRICI.md) has the
details, including the `Range` handling of audio requests.

## Accessibility

The visible page is made of SVG paths, so accessibility is part of the
architecture and not an extra layer:

- The invisible text layer (see "How a page is drawn") gives screen readers and
  text selection real text, word by word.
- `js/announce.js` owns the one live region, `#nav-announcer`, through which
  every announcement is made.
- `js/ayet-gezgini.js` and `js/ayah-nav.js` provide a visually hidden
  navigation, `#ayah-nav`, that lets keyboard and screen reader users reach
  every verse and surah header of the displayed page.
- `js/modal-odak.js` implements the WAI-ARIA dialog focus pattern for all
  modals: focus moves in, Tab stays inside, focus returns to the opener.
- `js/sekme-gezintisi.js`, `js/liste-gezintisi.js` and
  `js/izgara-gezintisi.js` give tab lists, lists and the verse button grid
  arrow-key navigation with a single Tab stop (roving tabindex).

A new interactive element needs an accessible name, a visible focus indicator
and keyboard operation (see [CONTRIBUTING.md](CONTRIBUTING.md)).
"Erişilebilirlik" in [GELISTIRICI.md](GELISTIRICI.md) documents the patterns
and the measurements; [TEST_FOYU.md](TEST_FOYU.md) is for trying them on real
devices and screen readers.

## Tests

`npm test` (in `test/`) runs every `test/*_test.mjs` file in its own Node
process through `test/run_all.mjs`. `.github/workflows/test.yml` runs it on
every pull request and on every push to `main`. The tests fall into a few
kinds:

- **Pure logic in Node**, such as `test/search_test.mjs`,
  `test/topics_test.mjs`, `test/recitation_playback_test.mjs`,
  `test/lang_data_test.mjs` and `test/sw_test.mjs`.
- **Interface behaviour in jsdom**, with the real `index.html` and the real
  modules, for example `test/arama_ui_test.mjs` (search),
  `test/erisilebilirlik_test.mjs` (accessibility, with axe-core),
  `test/ezber_klavye_test.mjs` (the memorization keyboard) and
  `test/i18n_test.mjs` (the interface language).
- **Whole-data scans:** `test/full_corpus_test.mjs` renders all 604 pages in
  Node and checks the layout, and several other tests walk through every entry
  of a data file, for example `test/word_meal_en_test.mjs` (the English
  word-by-word translation), `test/topics_en_test.mjs` (the English topic
  index) and `test/meal_en_test.mjs` (the English translation).
- **Structure:** `test/modul_siniri_test.mjs` enforces the dependency rules
  above.
- **Documentation:** `test/readme_test.mjs`, `test/belge_baglantilari_test.mjs`,
  `test/readme_en_test.mjs`, `test/katki_belgeleri_test.mjs`,
  `test/lisans_test.mjs`, `test/foy_test.mjs` and `test/mimari_rehber_test.mjs`
  (this guide) keep the documents consistent with the code and with each other.

Many tests cut a function out of a module's source, or a block between marker
comments such as `// <ezber-picker>` and `// </ezber-picker>`, and run it in
Node; `test/uygulama_kaynagi.mjs` gives them the combined source of the
application modules. That is why imports and exports have to keep the forms
described above.

jsdom is not a real browser, and none of this replaces trying a change in one:
[TEST_FOYU.md](TEST_FOYU.md) lists what only a real device, browser or screen
reader can show.

## Where to look

| I want to change... | Start here |
| --- | --- |
| how a page is drawn or stretched | `js/render.js`, `js/justify.js` |
| navigation by page, surah, juz or verse | `js/page.js`, `js/page-nav.js`, `js/lookup.js` |
| the verse panel (translation, tafsir, topics) | `js/ayah-panel.js` |
| search | `js/search.js` (logic), `js/arama.js` (the modal) |
| recitation playback and word highlighting | `js/playback.js` |
| memorization | `js/ezber-modal.js`, `js/ezber-play.js`, `js/ezber-study.js` |
| offline behaviour | `sw.js`, with `test/sw_test.mjs` |
| the look | `css/style.css` |
| an interface text or the page shell | `index.html` and the module that fills it in |
| the English (or Turkish) wording of an interface text | `js/strings-en.js`, `js/strings-tr.js`, `js/i18n.js` |
| content that exists in two languages | `js/lang-data.js` and the module that owns the content |
| the data | `tools/`, `data/` and [VERI_KAYNAKLARI.md](VERI_KAYNAKLARI.md) |

Most functions are plain declarations, so `grep -n "function name(" js/*.js`
usually finds a definition.
