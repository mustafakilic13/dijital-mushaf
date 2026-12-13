#!/usr/bin/env python3
"""
Builds data/meal-en.json, the English translation ("meal") of the Qur'an with its footnotes, from QuranEnc.com's CSV
download of the translation english_saheeh (QuranEnc's title: "English Translation - Noor International Center", the
Saheeh International translation; https://quranenc.com/en/browse/english_saheeh). The file the committed data was built
from is english_saheeh_v1.1.2-csv.1.csv.

QuranEnc asks seven things of anyone who republishes a translation (https://quranenc.com/en/home/about, read on
2026-12-08; VERI_KAYNAKLARI.md section 5 has the full list). The first is why this script changes so little: the content
must not be modified, added to or deleted from. The rest are met outside it: js/meal.js names the publisher, the source
and the version next to every translation text, the file's information block is kept in the output (see "_info" below),
and VERI_KAYNAKLARI.md records the version check and the notes for QuranEnc.

The CSV has three kinds of record:
  record 0     one quoted cell, the "Translation Info" block (translation id, title, source, last update and version,
               "PLEASE DON'T REMOVE THIS IMPORTANT INFORMATION!"), then four empty cells;
  record 1     the header: id,sura,aya,translation,footnotes;
  records 2..  one per ayah, 6236 in all, in Qur'an order. `translation` has the footnote markers in the text, "[2]",
               "[3]", ...; `footnotes` has one "[n] text" per footnote, separated by line breaks (one footnote, 4:12's
               [167], has a line break of its own in the middle of a sentence).
Footnote numbers do not restart in every surah or ayah: they run through the whole book (2 to 2017, 1904 footnotes, 111
places where a number is skipped), so a footnote number identifies the footnote.

The output is a flat map keyed by "surah:ayah", in the shape of the Turkish translation file, with one extra key and
one extra field:

  { "_info": "<record 0's first cell, character for character>",
    "1:1": { "t": "<translation, markers included>", "f": { "2": "<footnote 2>", "3": "<footnote 3>" } },
    "1:2": { "t": "..." }, ... }

`f` exists only for an ayah that has footnotes, and has one entry per marker in `t`. `t` and every footnote are the
CSV's own text, character for character: nothing is trimmed, re-spaced, renumbered or corrected. The one thing done to
the `footnotes` cell is splitting it at the lines that start with "[n] ", and the split is proven lossless: the cell is
rebuilt from the parts and has to equal the original. The `_info` key keeps QuranEnc's information block in the file
(term 4, "keeping the transcript information inside the document"); js/meal.js only ever reads "surah:ayah" keys.

The build stops (exit 1) when:
  - the CSV does not have the record layout above, or a record is not "id, sura, aya, translation, footnotes";
  - the ayahs are not exactly data/ayahs.json's 6236, in order, with ids 1..6236;
  - a translation is empty, has a line break or a control character, or an ayah's footnotes have a control character;
  - the markers in a translation are not exactly the numbers of its footnotes, in the same order, or the footnote
    numbers do not rise from the first ayah to the last;
  - the split footnotes do not rebuild the original cell;
  - the information block does not name english_saheeh or has no "Last update: ... (vX.Y.Z-csv.N)" line.
A different SHA-256, version or date only warns: QuranEnc may have published a newer file, and the report is the place to
see what changed (js/meal.js's credit version and VERI_KAYNAKLARI.md must then be updated by hand).

Optional: --compare-sqlite FILE reads QuranEnc's SQLite download of the same translation (english_saheeh.sqlite) and
reports where it differs from the CSV (informational, never an error). The SQLite file writes "(n) " in front of the text
and "[k]- " in front of each footnote; those two habits, and the amount of white space, are not counted as differences.

Usage: python3 build_meal_en.py <english_saheeh_v1.1.2-csv.1.csv> [output.json] [--compare-sqlite english_saheeh.sqlite]
The output defaults to ../data/meal-en.json next to this script.
"""
import csv
import hashlib
import io
import json
import os
import re
import sqlite3
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "data")

# SHA-256 of the CSV the committed data/meal-en.json was built from, and what its information block says (the file QuranEnc
# served on 2 December 2026). Anything else only warns; see the docstring.
SOURCE_SHA256 = "6029cb17db0365e93856f2fec15561db64f3609dba90e28c72358ce71cacbc5e"
EXPECTED_VERSION = "1.1.2"
EXPECTED_LAST_UPDATE = "2025-06-24 16:37:27"

HEADER = ["id", "sura", "aya", "translation", "footnotes"]
MARKER = re.compile(r"\[(\d+)\]")
FOOTNOTE_START = re.compile(r"(?m)^\[(\d+)\] ")
INFO_LAST_UPDATE = re.compile(r"Last update:\s*(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)\s*\(v(\d+\.\d+\.\d+)-csv\.(\d+)\)")
CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")  # every control character except the tab and the line feed


def fail(message):
    print("HATA:", message)
    sys.exit(1)


def expected_ayahs():
    """[(surah, ayah)] in Qur'an order, from data/ayahs.json."""
    with open(os.path.join(DATA, "ayahs.json"), encoding="utf-8") as f:
        ayahs = json.load(f)
    return [(surah, ayah) for surah in range(1, 115) for ayah in range(1, len(ayahs[str(surah)]) + 1)]


def read_csv(raw):
    """(information block, [data records]) of the CSV bytes; stops when the record layout is not the known one."""
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as err:
        fail(f"CSV UTF-8 degil: {err}")
    rows = list(csv.reader(io.StringIO(text, newline="")))
    if len(rows) < 3:
        fail(f"CSV'de {len(rows)} kayit var; bilgi blogu, baslik ve ayetler bekleniyordu")
    info_row, header, records = rows[0], rows[1], rows[2:]
    if len(info_row) != 5 or any(info_row[1:]) or not info_row[0].startswith("Translation Info:"):
        fail(f"0. kayit bilgi blogu degil (alan sayisi {len(info_row)}, baslangic {info_row[0][:40]!r})")
    if header != HEADER:
        fail(f"1. kayit baslik degil: {header!r}")
    return info_row[0], records


def check_info(info):
    """(last update, version) from the information block; stops when it is not english_saheeh's."""
    if "english_saheeh" not in info:
        fail("bilgi blogu english_saheeh'i anmiyor")
    m = INFO_LAST_UPDATE.search(info)
    if not m:
        fail("bilgi blogunda 'Last update: ... (vX.Y.Z-csv.N)' satiri yok")
    return m.group(1), m.group(2)


def split_footnotes(cell, where):
    """{number: text} of a footnotes cell, in order; the cell has to be rebuilt exactly from the parts."""
    if cell == "":
        return {}
    starts = list(FOOTNOTE_START.finditer(cell))
    if not starts or starts[0].start() != 0:
        fail(f"{where}: dipnot hucresi '[n] ' ile baslamiyor: {cell[:40]!r}")
    parts = {}
    for i, m in enumerate(starts):
        end = starts[i + 1].start() if i + 1 < len(starts) else len(cell)
        body = cell[m.end():end]
        if i + 1 < len(starts):
            # the line break that separates this footnote from the next one belongs to the cell, not to the footnote
            if not body.endswith("\n"):
                fail(f"{where}: [{m.group(1)}] dipnotundan sonra satir sonu yok")
            body = body[:-1]
        number = int(m.group(1))
        if number in parts:
            fail(f"{where}: [{number}] dipnotu iki kez var")
        if not body.strip():
            fail(f"{where}: [{number}] dipnotu bos")
        parts[number] = body
    rebuilt = "\n".join(f"[{n}] {body}" for n, body in parts.items())
    if rebuilt != cell:
        fail(f"{where}: dipnotlar bolununce hucre birebir geri kurulamadi")
    return parts


def build(records, order):
    """{ "surah:ayah": {"t": ..., "f": {...}} } from the data records; every check of the docstring is made here."""
    if len(records) != len(order):
        fail(f"{len(records)} ayet kaydi var, data/ayahs.json'da {len(order)} ayet")
    out = {}
    last_number = 0
    for index, (record, (surah, ayah)) in enumerate(zip(records, order), start=1):
        where = f"{surah}:{ayah}"
        if len(record) != 5:
            fail(f"{where}: kayitta {len(record)} alan var")
        ident, sura, aya, text, cell = record
        if (ident, sura, aya) != (str(index), str(surah), str(ayah)):
            fail(f"{where}: id/sura/aya {ident}/{sura}/{aya}, beklenen {index}/{surah}/{ayah}")
        if not text.strip():
            fail(f"{where}: ceviri bos")
        if "\n" in text or "\r" in text or CONTROL.search(text):
            fail(f"{where}: ceviri metninde satir sonu ya da kontrol karakteri var")
        if "\r" in cell or CONTROL.search(cell):
            fail(f"{where}: dipnot hucresinde CR ya da kontrol karakteri var")
        notes = split_footnotes(cell, where)
        markers = [int(n) for n in MARKER.findall(text)]
        if markers != list(notes):
            fail(f"{where}: metindeki isaretler {markers}, dipnot numaralari {list(notes)}")
        for number in notes:
            if number <= last_number:
                fail(f"{where}: [{number}] dipnot numarasi artmiyor (bir onceki {last_number})")
            last_number = number
        entry = {"t": text}
        if notes:
            entry["f"] = {str(n): body for n, body in notes.items()}
        out[where] = entry
    return out


def compare_sqlite(path, records):
    """Prints where QuranEnc's SQLite download differs from the CSV; informational only."""
    connection = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    try:
        rows = {(s, a): (t, f) for s, a, t, f in connection.execute("select sura, aya, translation, footnotes from translations")}
    finally:
        connection.close()

    def squash(s):
        return re.sub(r"\s+", " ", s).strip()

    different_text, different_notes = [], []
    for _ident, sura, aya, text, cell in records:
        key = (int(sura), int(aya))
        if key not in rows:
            different_text.append(f"{sura}:{aya} (SQLite'ta yok)")
            continue
        sql_text, sql_cell = rows[key]
        if squash(re.sub(r"^\(\d+\)\s+", "", sql_text)) != squash(text):
            different_text.append(f"{sura}:{aya}")
        if squash(re.sub(r"\[(\d+)\]-\s*", r"[\1] ", sql_cell)) != squash(cell):
            different_notes.append(f"{sura}:{aya}")
    print(f"SQLite karsilastirmasi: {len(rows)} ayet; metni farkli {len(different_text)} {different_text[:10]}; dipnotu farkli {len(different_notes)} {different_notes[:10]}")


def main():
    args = sys.argv[1:]
    sqlite_path = None
    if "--compare-sqlite" in args:
        i = args.index("--compare-sqlite")
        if i + 1 >= len(args):
            print(__doc__)
            sys.exit(2)
        sqlite_path = args[i + 1]
        del args[i:i + 2]
    if not args or len(args) > 2:
        print(__doc__)
        sys.exit(2)
    source_path = args[0]
    target = args[1] if len(args) > 1 else os.path.join(DATA, "meal-en.json")

    with open(source_path, "rb") as f:
        raw = f.read()
    digest = hashlib.sha256(raw).hexdigest()
    if digest != SOURCE_SHA256:
        print(f"dikkat: kaynak dosyanin SHA-256'si farkli ({digest}); depodaki veri baska bir dosyadan uretildi. Raporu dikkatle okuyun.")

    info, records = read_csv(raw)
    last_update, version = check_info(info)
    if version != EXPECTED_VERSION or last_update != EXPECTED_LAST_UPDATE:
        print(
            f"dikkat: bilgi blogu surum {version}, son guncelleme {last_update} diyor (beklenen {EXPECTED_VERSION}, {EXPECTED_LAST_UPDATE}); "
            "js/meal.js'teki atif surumunu ve VERI_KAYNAKLARI.md'yi elle guncelleyin"
        )

    meal = build(records, expected_ayahs())
    out = {"_info": info}
    out.update(meal)
    with open(target, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    with open(target, "rb") as f:
        written = f.read()
    # what was written has to read back as exactly what was built
    if json.loads(written.decode("utf-8")) != out:
        fail("yazilan dosya geri okununca ayni degil")

    footnoted = [entry for entry in meal.values() if "f" in entry]
    notes = sum(len(entry["f"]) for entry in footnoted)
    numbers = [int(n) for entry in footnoted for n in entry["f"]]
    print(f"yazildi: {target}")
    print(f"ayet {len(meal)}; dipnotlu ayet {len(footnoted)}; dipnot {notes} (numaralar {min(numbers)}..{max(numbers)})")
    print(f"bilgi blogu: surum {version}, son guncelleme {last_update}, {len(info)} karakter")
    print(f"cikti {len(written)} bayt, SHA-256: {hashlib.sha256(written).hexdigest()}")
    if sqlite_path:
        compare_sqlite(sqlite_path, records)


if __name__ == "__main__":
    main()
