# Mushaf — Digital Qur'an (Digital Khatt V2)

**English** | [Türkçe](README.tr.md)

A Qur'an reader for the browser that looks like the printed mushaf (604
pages): a word-by-word translation, a translation and a tafsir (commentary)
for every verse; a topic index; search; audio recitation with word
highlighting; and memorization tools. No installation or account is needed;
it opens on a phone or a computer and, if you like, can be added to the home
screen and used offline.

**Live:** https://mustafakilic13.github.io/dijital-mushaf/

> **Language note.** The interface and every text shown in the app (the
> translation, the word-by-word translation, topics, surah information and the
> tafsir) are currently **Turkish only**; an English interface and English
> translations are planned ([Known limitations](#known-limitations)). This
> document quotes button and window names as they appear in the app, with an
> English gloss in parentheses.

This document is for users. To contribute, see
[CONTRIBUTING.md](CONTRIBUTING.md); to read the code, run it locally or test
it, see [GELISTIRICI.md](GELISTIRICI.md) (currently in Turkish).

## Features

- **Mushaf pages:** 604 pages in the printed mushaf layout; lines are fitted to
  the column width by adding kashida (calligraphic elongation) between the
  letters (the Digital Khatt V2 technique). Text can be selected and copied.
- **Navigation:** by juz, hizb, rub, manzil, surah and page number; the app
  remembers where you left off.
- **Verse details:** tapping a verse opens, below it, a word-by-word Turkish
  translation, a translation (Elmalılı Muhammed Hamdi Yazır) and the Sa'dî
  tafsir.
- **Topic Index** (verses by topic) and **Surah Info** (an introduction to each
  surah).
- **Search:** go to a verse, surah, juz or page; search surahs, topics, the
  translation, the word-by-word translation, the Arabic text and (optionally)
  the tafsir.
- **Audio recitation:** two reciters; the word being recited is highlighted on
  the page.
- **Memorization:** listen, read, write.
- **Usable with a keyboard and a screen reader.**
- **An installable PWA that works offline.**

Details of each follow below.

## Usage

### Navigation

The top bar has three buttons: **Cüz** (Juz; on the left), **Sayfa** (Page; in
the middle) and **Sure** (Surah; on the right). Each shows where you are now;
tapping it opens the matching list or the page input.

- The **Cüz** button opens a list with Juz, Hizb, Rub and Menzil (Manzil) tabs;
  tapping a row takes you to the first verse of that unit.
- The **Sayfa** button offers a page-number field, − / + buttons and a slider.
- The **Sure** button lists the 114 surahs. Tapping a surah takes you to verse 1
  of that surah; the arrow icon beside a row opens the surah's verse numbers,
  and tapping a verse number takes you to that verse.

**Turning pages:** by swiping (swiping right goes forward), with the arrow
buttons at the screen edges, or with the ← / → keys on the keyboard. The arrow
buttons and keys follow the mushaf, where the next page lies to the left: the
left arrow (and the ← key) goes forward, the right arrow (and the → key) goes
back. After the last page it wraps around to the first page, and going back
from the first page takes you to the last.

**Verse selection:** one verse is always selected on the page (highlighted in
gold). You change the selection by tapping the text of another verse on the
page; this also opens the verse details (see below).

**Your position:** the last page and verse you viewed are stored in your
browser; when you reopen the app you continue where you left off. `#page=N` in
the address bar (e.g. `.../dijital-mushaf/#page=50`) is a link that opens that
page; you can share it or bookmark it. While the app is open it asks the
browser to keep the screen from turning off (if your browser supports it).

### Verse details

Tap the text of a verse on the page: the verse is selected and a panel opens
right after the verse's last line (the rest of the page moves down). The panel
contains, in order:

- **Topic tags** (if the verse has topics): tapping one opens the Topic Index.
- **Word-by-word translation:** each Arabic word of the verse with its Turkish
  equivalent.
- **Translation:** the simplified Turkish translation by Elmalılı Muhammed
  Hamdi Yazır.
- **Tafsir:** opens when you press the "Tefsîr-i Sa'dî" button and closes when
  you press it again; the source of the translation (QuranEnc.com) is shown
  below the text.

To close the panel, tap the same verse or another verse again, or press the
**Kapat** (Close) button or the **Esc** key.

### Topic Index and Surah Info

**Topic Index (Konu Fihristi).** The window that opens when you tap a topic tag
lists the topic's Arabic name and description, its main, related and sub-topics,
and all the verses linked to the topic (Arabic text and translation). You can
move between topics in the same window and go one step back with the **Geri**
(Back) button; the "Mushaf'ta Ayete Git" (Go to the verse in the Mushaf) button
opens the verse on its own page.

**Surah Info (Sure Bilgisi).** Tapping the surah header box on a page opens a
window introducing that surah: the number of verses, the place of revelation
and the juz, followed by titled sections such as the surah's names and the
period of revelation. Verse links in the text show the verse's Arabic and
translation in the same window; surah links offer to go to that surah.

### Search

The **Arama** (Search) button on the bottom bar opens the search window. When
the box is empty your recent searches and popular topics are shown; as you
type, the results are grouped into sections:

- **Git** (Go to): type a target such as `2:255`, `al-baqarah 255`, `36. sure`,
  `juz 30` or `page 50` to go straight there; **Enter** takes you to the first
  target. (*Sure* is Turkish for surah.)
- **Sureler** (Surahs): by their Turkish or English spelling or their Arabic
  name ("ihlas", "imran", "al baqarah").
- **Konular** (Topics): by topic name in the Topic Index.
- **Ayetler** (Verses): in the full text of the translation; verses that
  contain all the words you typed are shown (if none has all of them, those
  with at least one are shown, with a note).
- **Kelime meali** (Word-by-word translation): in the word equivalents.
- **Arapça metin** (Arabic text): if you type in Arabic letters, in the Arabic
  text of the verses (you can also type without vowel marks).
- **Tefsir (Sa'dî)** (Tafsir): off by default; press the button below the
  results, "Sa'dî tefsirinde de ara" (Search the Sa'dî tafsir too), to download
  the tafsir text (about 8 MB) and search it as well.

Case, Turkish characters and circumflexes do not matter ("sukur" and "şükür"
give the same result); searching "sabır" also finds inflected forms such as
"sabrı". Tapping a result takes you to the verse, surah or topic.

### Audio recitation

The **Oynat** (Play) button on the bottom bar plays continuously, starting from
the selected verse (from the first verse on the page if none is selected) up to
the end of the Qur'an (114:6). The word being recited is highlighted on the page
and the page turns by itself. While playing, the button becomes **Duraklat**
(Pause); pressing it again resumes from the verse where it stopped. Before
verse 1 of a surah, the isti'adha (a'udhu) is recited for al-Fatiha and the
basmala for every other surah except at-Tawba.

The reciter is **Husarî (Mücevved)** (Mahmoud Khalil al-Husary, mujawwad
style); **Abdülbâsıt Abdüssamed (Mücevved)** (Abdul Basit Abdus Samad, mujawwad
style) can be chosen only in Ezber > Dinle. The verse audio comes from the
internet ([Privacy](#privacy)); the verses you listen to are stored in the
browser and can later be played offline too
([Known limitations](#known-limitations)).

### Memorization

The **Ezber** (Memorization) button on the bottom bar opens a window with three
tabs. In all three you choose a surah and a start / end verse; your last
settings are remembered.

- **Dinle** (Listen): you choose the reciter, how many times each verse is
  recited (**Ayet Tekrar Sayısı**, verse repeat count) and how many times the
  whole range is restarted from the beginning (**Aynısını Tekrar Sayısı**,
  range repeat count) (1-99). Playback is cumulative: verse 1 is recited as
  many times as you chose, then every verse from the start of the range up to
  that verse is repeated once; then verse 2, then again from the start up to
  verse 2... So the chain grows longer with every verse.
- **Oku** (Read): the current verse and the ones after it are hidden by covers.
  Each time you tap the current verse the next word is revealed and its Turkish
  equivalent is shown briefly. When the last word is revealed the verse is
  recited and the next verse becomes the current one.
- **Yaz** (Write): the same hiding; this time you type the letters of the verse
  in order on the on-screen Arabic keyboard (or on a physical keyboard if your
  Arabic keyboard layout is active). The correct letter is revealed; nothing
  happens on a wrong key. The 💡 key shows the Turkish meaning of the next word.

While an Oku or Yaz session is running, the Ezber button turns into **Bitir**
(Finish); pressing it removes the covers and ends the session.

## Keyboard and screen readers

The app was written to be usable with a keyboard and a screen reader:

| Key | What it does |
|---|---|
| ← / → | Next / previous page (same direction as the on-screen arrow buttons; does not work while a window is open or on an element that uses the arrow keys itself) |
| ↑ / ↓, Home, End | Moves between the verses in the page navigator and selects the verse it moves to |
| Enter / Space | In the page navigator, opens or closes the verse details; on a surah header button, opens Surah Info |
| Esc | Closes the open window or the verse details |
| ← / →, Home, End | Moves between the tabs in windows (Cüz window, Ezber) |
| ↑ / ↓, Home, End, PageUp, PageDown | Moves between the rows of the lists in windows (surah, juz, Ezber pickers, verse numbers); ← / → also work on verse numbers. Each list is a single Tab stop |

**Page navigator:** in this invisible region that you reach with Tab, every
surah header and every verse on the page is a button (for example
"Fâtiha Suresi, 3. ayet", that is, surah al-Fatiha, verse 3). Verse details and
Surah Info are reached through it with the keyboard and with a screen reader.

Page, surah and verse changes are announced to the screen reader (for example
"Sayfa 2, Bakara Suresi, 1. ayet", that is, page 2, surah al-Baqarah, verse 1).
In Ezber > Oku there is a "Sıradaki kelimeyi aç" (Reveal the next word) button
for revealing a word, and in Ezber > Yaz an on-screen Arabic keyboard that you
move around with the arrow keys.

These were verified with automated tests and by measuring in a headless
Chromium; **no real-device testing was done with NVDA, JAWS, VoiceOver and
TalkBack** ([Known limitations](#known-limitations)).

## Offline use and installation

Mushaf is a PWA: you can install it like an app with your browser's "Add to
Home screen" or "Install app" option.

- **On the first visit** the app files and the essential data (Arabic text,
  translation, navigation tables) are downloaded; after that it opens without
  internet and shows the Arabic text and the Turkish translation.
- **On first use** the following are downloaded and stored: the word-by-word
  translation, the Topic Index, Surah Info, the Sa'dî tafsir and the word
  timings used by audio recitation (these need internet the first time). Surah
  headers are downloaded in the background within a few minutes after
  installation.
- **Audio:** the verses you listen to are stored. When the browser's storage
  quota is nearly full, the oldest entries are deleted automatically. The
  a'udhu clips played before al-Fatiha are files that come with the
  installation.
- **Updates:** while online, the app fetches its latest version every time it
  is opened; you do not have to do anything.

## Privacy

- There are no accounts, ads or tracking. The app's pages and data (mushaf
  text, translation, tafsir, topics...) come from the same site. The site is
  hosted on GitHub Pages; as the host, GitHub's own privacy terms apply.
- The only outside server is `audio-cdn.tarteel.ai`, where the verse audio
  comes from. No request is made to this server unless audio is played (Oynat,
  Ezber); when you play audio your browser connects to that server and your IP
  address is seen by that server.
- The following are stored in your browser: the last page and verse you viewed,
  your recent searches, your Ezber settings and the cache for offline use (app
  files, data, the audio you listened to). None of it is sent to a server; you
  can clear it by deleting your browser's site data.
- The GitHub links under the Ezber window ("Kaynak Kod" (Source Code),
  "Kaynaklar ve lisanslar" (Sources and licenses)) open only when you tap them.

## Known limitations

- **Real-device testing is limited.** The interface and accessibility were
  tried with automated tests and in a headless Chromium. On real devices only a
  few cards of the manual test sheet were run, all on an Android 16 phone with
  Firefox 160: a quick check of the basic functions (section A of the sheet:
  page, navigation, verse panel, topics, search, audio recitation, Ezber,
  screen orientation; also in Titanium, which is Chromium-based), readability
  (D3), verse audio and the offline a'udhu clip (G3, Firefox only) and
  installation and offline opening (G5). All of them worked. It was not tried
  with NVDA, JAWS, VoiceOver and TalkBack, in Safari, in desktop browsers or on
  tablets. What is left to try, step by step, and the current status are in
  [TEST_FOYU.md](TEST_FOYU.md) (in Turkish).
- **Audio needs internet.** The verse audio comes from Tarteel's server; the
  first listen needs internet and that server to be reachable. The offline
  audio cache was tested only with a fake audio server (in Chromium), not with
  the real server.
- **Only one tafsir: Sa'dî (Turkish).**
- **There may be data errors.** Most of the data was taken from QUL and errors
  in the source may have carried over into the app (a known shift in the
  word-by-word translation, at 2:267, has been fixed). If you see an error,
  please report it.
- **Rights status:** the rights holder and permission status of some sources
  could not be verified ([License and copyright](#license-and-copyright)).
- **The interface and content are Turkish.** The interface, the translation,
  the word-by-word translation, the Topic Index, Surah Info and the tafsir are
  currently Turkish only. An English interface and English translations are
  planned.

## For developers

There is no build step: it is plain HTML, CSS and JavaScript and runs directly
on GitHub Pages. The architecture, the details of every feature, accessibility
measurements, offline caching, tests and CI, data generation and open work are
described in [GELISTIRICI.md](GELISTIRICI.md) (currently in Turkish). A short
map of the code, in English, is in [ARCHITECTURE.md](ARCHITECTURE.md). Source
code: https://github.com/mustafakilic13/dijital-mushaf

**Contributing.** Bug reports, test reports from real devices and screen
readers, translations and code are welcome. [CONTRIBUTING.md](CONTRIBUTING.md)
(in English) explains how; to report something, open an issue:
https://github.com/mustafakilic13/dijital-mushaf/issues/new/choose

## License and copyright

**Project license.** The code, tests and documentation written for this project
are released under the GNU General Public License, version 3 or (at your
option) any later version (`GPL-3.0-or-later`); Copyright © 2026 Mustafa Kılıç
and contributors. The governing text is in the `LICENSE` file. In short: you
may use, study, modify and distribute the code; whoever distributes the project
or a derivative must offer it under the same license, together with the source
code. The program is distributed WITHOUT ANY WARRANTY.

**Not covered.** The following are NOT covered by the project's own license;
each is subject to its owner's terms:

- **Third-party code, fonts and logo:** DigitalKhatt (MIT), harfbuzzjs,
  HarfBuzz, wawoff2 and Brotli; the GitHub logo in the footer is GitHub's
  trademark. Their notices and license texts are in `THIRD_PARTY_NOTICES.md`,
  `vendor/LICENSE`, `vendor/LICENSE-Apache-2.0` and
  `vendor/woff2-decompress/LICENSE`.
- **Data, audio and font files** (`data/`, `audio/`, `fonts/`,
  `tools/raw-data/`): the Arabic text and page layout, translation,
  word-by-word translation, Sa'dî tafsir, Topic Index, Surah Info, audio
  addresses and timings, a'udhu clips, the surah header font. Their sources and
  license status, file by file, are in `VERI_KAYNAKLARI.md` (in Turkish). QUL,
  from which most of this data was downloaded, gives no license information
  for any of the sources we use (its license pages say "We have not confirmed
  the licence of this resource yet. Check the terms with its publisher before
  you use it in a product."; when we first read them, in November 2026, they
  said "We don't have copyright information for this resource."); so the
  rights holder and permission status of most of the sources could not be
  verified and are recorded as such. This is not legal advice.

**Attribution.** The ontology topics in the Topic Index are based on the
Quranic Arabic Corpus (Kais Dukes, University of Leeds; GNU GPL v3):
https://corpus.quran.com (condition of use: the source must be clearly named
and this address linked). The English word-by-word translation
(`data/word-meal-en.json`, QUL resource 92) is almost identical to the
Corpus's word-by-word translation in the three places we compared
(Al-Fatiha, 2:255, 10:2), so we treat it as based on the Corpus; QUL itself
says it has not confirmed that resource's license (`VERI_KAYNAKLARI.md`,
section 4). The English topic file (`data/topics-en.json`) is QUL's own English
text, not our translation; its thematic names and descriptions may be wording
of the Clear Quran translation, and we found no license that allows reusing it
(`VERI_KAYNAKLARI.md`, section 6). The English Surah Info file
(`data/surah-info-en.json`) is QUL's own English text (resource 3), which our
Turkish file translates; QUL names no author, source or license for it, and the
text resembles the chapter introductions of Mawdudi's Tafhim al-Qur'an, so we
could not verify who holds the rights or whether reusing it is allowed
(`VERI_KAYNAKLARI.md`, section 7). Most of the data comes from QUL (https://qul.tarteel.ai), and the
Arabic font and typesetting technique from DigitalKhatt
(https://github.com/DigitalKhatt/digitalkhatt-js). The source of the Turkish
translation of the Sa'dî tafsir is QuranEnc.com
(https://quranenc.com/tr/home); the translations may be republished subject to
credit to the publisher and the source, a version number and no modification
(details in `VERI_KAYNAKLARI.md`, section 5). The app shows this credit: below
the tafsir text in the verse panel, and at the top of the "Tefsir (Sa'dî)"
section in search results, it displays the line
"الترجمة التركية - تفسير السعدي · Kaynak: QuranEnc.com · Sürüm V1.0.0"
(the Arabic is the name QuranEnc publishes for this translation, "Turkish
Translation - Tafsir al-Sa'di", and QuranEnc names no translator or publisher
for it; "Kaynak" and "Sürüm" are Turkish for "Source" and "Version"; the
version is the one QuranEnc's page for the translation shows, but that the
copy is that version was not verified). The English translation
(`data/meal-en.json`) is QuranEnc.com's "English Translation - Noor
International Center" (the Saheeh International translation;
https://quranenc.com/en/browse/english_saheeh), version 1.1.2, republished
without any change under the same conditions (`VERI_KAYNAKLARI.md`,
section 3). Wherever it is shown (the verse panel and the verse lists of the
Topic Index and Surah Info windows) the app puts this line under it:
"English Translation - Noor International Center · Source: QuranEnc.com ·
Version 1.1.2"; search results still show the Turkish translation.
QuranEnc's list labels the translation V1.1.3, but the latest file in
QuranEnc's developers section is the same version as ours (1.1.2; checked
on 14 December 2026), and QuranEnc does not name a translator. QuranEnc
asked (on 14 December 2026) that the translation be credited under the
name it publishes, to its publisher, with "Source: QuranEnc.com" and the
version number next to the text; the line follows that wording (what is
still open is in open item 13 of `VERI_KAYNAKLARI.md`). The differences we
found between QuranEnc's text and QUL's copies of the same translation
(3:32, 4:12, 7:143) were reported to QuranEnc and reached its team.
In addition, next to the "Kaynak Kod — GitHub"
link under the Ezber window there is a "Kaynaklar ve lisanslar" link that goes
to `VERI_KAYNAKLARI.md` on GitHub; the Topic Index window and the English
word-by-word cards do not yet credit the Corpus directly
([open items](GELISTIRICI.md#lisans-ve-telif-açık-işler)).

**If you are a rights holder** and want the credit corrected or some content
removed, see the "Hak sahibiyseniz" ("If you are a rights holder") section of
`VERI_KAYNAKLARI.md`.
