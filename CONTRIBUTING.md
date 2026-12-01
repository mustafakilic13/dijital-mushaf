# Contributing to Mushaf

Thank you for your interest in Mushaf, a Qur'an reader for the browser that
shows the 604 pages of the printed mushaf, with a word-by-word translation, a
translation and a tafsir (commentary) for every verse, search, audio
recitation with word highlighting and memorization tools. It is plain HTML, CSS
and JavaScript with no build step, and it runs directly on GitHub Pages.

This guide is for people who want to report a problem, test the app, improve
the texts or change the code. To use the app, see [README.md](README.md).

> **Language.** This guide, the architecture guide
> ([ARCHITECTURE.md](ARCHITECTURE.md)), the issue forms and the pull request
> template are in English, and you can write your issues and pull requests in
> English or in Turkish. The app itself is currently **Turkish only**
> (interface and content); an English interface and English translations are
> planned. The detailed developer documentation
> ([GELISTIRICI.md](GELISTIRICI.md)) and the manual test sheet
> ([TEST_FOYU.md](TEST_FOYU.md)) are still in Turkish, and the code comments
> are a mix of English and Turkish. The English documentation is new:
> corrections to its wording are welcome.

## Ways to help

- **Test on real devices and browsers.** The automated tests run in jsdom (a
  simulated browser in Node.js), so they cannot show what happens in Safari, on
  a real phone, with a real screen reader or against the real audio server.
  [TEST_FOYU.md](TEST_FOYU.md) has step-by-step cards for exactly that, and its
  "Durum" (status) paragraph says which cards have been run so far. Reports
  from Safari (macOS, iPhone and iPad), from desktop Firefox and with screen
  readers (NVDA, JAWS, VoiceOver, TalkBack) are the most needed. The cards are
  in Turkish, but their codes (A1, B4 and so on) and the result codes are not;
  use a browser translation if you need one, and tell us where it was unclear.
  Send your results with the "Device or browser test report" issue form.
- **Report a bug** with the "Bug report" issue form. For a problem with the
  Qur'anic text, a translation or a tafsir, include the surah and verse (for
  example 2:255).
- **Proofread or translate.** Corrections to the English documentation are
  welcome as pull requests. An English interface and English translations are
  planned; before you start on a translation, or on code for a second
  interface language, open an issue with the "Translation or language
  contribution" form, so that work is not duplicated and the source and
  license of the texts can be checked first (see "Ground rules" below).
- **Fix code or documentation.** [ARCHITECTURE.md](ARCHITECTURE.md) is a short
  map of the code, in English. The "Yapılacaklar" (to do) section of
  [GELISTIRICI.md](GELISTIRICI.md) lists open work. For anything larger than a
  small fix, please open an issue first and describe what you plan to do.

## Run the app

Any static web server will do; there is nothing to build:

```bash
git clone https://github.com/mustafakilic13/dijital-mushaf.git
cd dijital-mushaf
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly (`file://`) does not work: the app uses ES
modules and `fetch`, and the service worker only registers on `https:` or
`localhost`. If your server does not send `.wasm` files as `application/wasm`,
the app still works but logs a warning (details in "Çalıştırma" in
[GELISTIRICI.md](GELISTIRICI.md)).

## Run the tests

You need Node.js 22 (the version CI uses). No browser is needed:

```bash
cd test
npm ci
npm test
```

`npm test` runs every `test/*_test.mjs` file in its own Node process and prints
a summary; the whole run takes about three minutes on a small machine. The
slowest test checks all 604 pages, and `npm run test:fast` skips it (about two
minutes). Other useful variants:

```bash
npm test -- --only sw,topics   # only test/sw_test.mjs and test/topics_test.mjs
npm test -- --list             # lists the tests without running them
```

A test passes when it exits with code 0 and prints no line that starts with
`FAIL`. To add one, create `test/<name>_test.mjs`: the runner finds it by its
name, and any existing test file is a model. A test for a bug fix should fail
without the fix; check that before you open the pull request.

The tests run in a simulated browser, so they do not replace trying your
change in a real one: say in the pull request which browsers you tried.

## Make a change

- Fork the repository, create a branch from `main` and keep the change
  focused; a pull request with one concern is reviewed faster.
- Write commit messages with a short summary line, then a few lines on what
  changed and why. English or Turkish is fine.
- Add or update tests together with the change. New source, test, data and
  `.github` files must be listed in the "Proje yapısı" (project structure)
  tree in [GELISTIRICI.md](GELISTIRICI.md); `test/readme_test.mjs` fails and
  tells you what is missing. A new module in `js/` has a few more steps,
  listed under "Adding a module" in [ARCHITECTURE.md](ARCHITECTURE.md).
- [README.md](README.md) and its Turkish translation
  [README.tr.md](README.tr.md) say the same things (same sections, numbers and
  addresses), and `test/readme_en_test.mjs` checks that. If you can only write
  the English version, say so in the pull request and the maintainer will
  update the Turkish one.
- Open the pull request against `main`. The "Testler" workflow
  (`.github/workflows/test.yml`) runs the same tests on every pull request and
  must pass.

## Ground rules

These follow from what the project is.

- **The Qur'anic text and the translations are data, not code.** Do not change
  the Arabic text, the page layout or a translation in `data/` without
  discussing it in an issue first, with the surah and verse and evidence from
  the source. Some data files are generated by the scripts in `tools/` from
  the raw QUL exports (see "Veriyi güncellemek" in
  [GELISTIRICI.md](GELISTIRICI.md)); if a script generates the file, change
  the script and regenerate, so that the fix survives the next update.
- **Every data, audio or font file needs a documented source and license.**
  Record it in [VERI_KAYNAKLARI.md](VERI_KAYNAKLARI.md) (`test/lisans_test.mjs`
  fails for a file that has no entry), and do not add material whose license
  you cannot verify. Third-party code needs an entry in
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- **No tracking.** The app has no accounts, ads or analytics, and the only
  server it contacts at run time is the audio server (`audio-cdn.tarteel.ai`;
  see "Privacy" in [README.md](README.md)). A change that adds another host,
  analytics or any kind of tracking needs a discussion first.
- **No build step and no new runtime dependencies.** The browser loads plain
  ES modules; there is no bundler or transpiler. The few vendored libraries
  live in `vendor/` with their licenses: do not edit them, and ask before
  adding another.
- **Accessibility is a requirement, not an extra.** Interactive elements need
  an accessible name, a visible focus indicator and keyboard operation, and
  the page has to stay usable with a screen reader. The tests include axe-core
  scans, and "Erişilebilirlik" in [GELISTIRICI.md](GELISTIRICI.md) documents
  the patterns in use.

## License of contributions

The project is released under the GNU General Public License, version 3 or (at
your option) any later version (`GPL-3.0-or-later`); the text is in
[LICENSE](LICENSE), and [README.md](README.md) explains what the license
covers and what it does not. By sending a contribution you agree that it is
released under the same license, and you confirm that you wrote it or have the
right to submit it under that license. Data, audio and font files have their
own terms (see [VERI_KAYNAKLARI.md](VERI_KAYNAKLARI.md)).

## Conduct and questions

The project deals with a religious text that many people hold dear. Please be
respectful and constructive, and keep discussions about wording, translations
and interpretation factual, with sources. If something is unclear, open an
issue; a plain issue is fine for a question. This is a small volunteer
project, so replies may take a few days.
