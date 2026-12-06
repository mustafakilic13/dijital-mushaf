#!/usr/bin/env python3
"""
Builds data/word-meal-en.json, the English word-by-word translation, from QUL's
export "English Word by Word Translation" (translation id 92, the file
english-wbw-translation.json: https://qul.tarteel.ai/resources/translation/92).

The export has the same shape as data/word-meal.json, a flat
{ "surah:ayah:position": "gloss" } map whose positions count the ayah's real
words (see js/wordmeal.js), and it differs from it in three ways, all handled
here and nothing else is changed:

  1. Every ayah also has an entry one position past its last real word, whose
     value is the ayah number in parentheses ("(1)", "(2)", ...): the glyph that
     ends the ayah. js/wordmeal.js promises that this marker never has an entry,
     so those 6236 entries are dropped. Each one is checked to be exactly
     "(<ayah number>)"; a different value stops the build.
  2. 497 glosses carry one leading or trailing space. It is trimmed.
  3. The source order is not numeric (the marker entries sit at the end), so the
     output is written in (surah, ayah, position) order, compact, without a
     trailing newline, like data/word-meal.json.

Unlike the Turkish file, the English one has a gloss for almost every real
word: only 2:181:4, 8:6:5 and 13:37:9 (the word "ma" after "ba'da", glossed
together as "after what") have none, and js/wordmeal.js folds those into the
previous card as it does for the Turkish file.

The build checks the result against data/mushaf.json and data/ayahs.json and
stops (exit 1) when:
  - a key is not "surah:ayah:position", or a gloss is not a non-empty string;
  - an entry is for an ayah that does not exist, or beyond position n + 1;
  - an ayah has no entry at position 1;
  - a real position other than the three above has no gloss;
  - two neighbouring positions look shifted (below).

The shift check is a heuristic. QUL's Turkish export had a real error of this
kind (2:267, see tools/patch_word_meal.py). Here every position's gloss is
compared with the rest of the file (the ayah itself left out): a position is
"suspicious" when its Arabic word (as consonants, without the vowel and
recitation marks) never occurs elsewhere with that gloss, but the word before or
after it does. Two suspicious positions in a row stop the build. Measured on
made-up errors, a stretch of an ayah moved by one position (500 random ayahs of
14 or more words): 97-99% of 12-position stretches and 83-89% of 6-position
stretches were found, and none of the 6236 real ayahs raised the alarm. What it
cannot do: it knows nothing about a word that occurs only once, a single swapped
gloss passes unnoticed, and a real error may not look like the made-up ones, so a
quiet result does not prove the file is aligned. The current file has 87
isolated suspicious positions (mostly a phrase gloss that QUL repeats on two
neighbouring words) and no pair in a row.

Usage: python3 build_word_meal_en.py <english-wbw-translation.json> [output.json]
The output defaults to ../data/word-meal-en.json next to this script.
"""
import collections
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "data")
MARKER = "۝"  # ARABIC END OF AYAH, first character of the marker word in data/mushaf.json

# SHA-256 of the QUL file the committed data/word-meal-en.json was built from
# (the file's own date on QUL: 4 December 2025). A different hash only warns:
# QUL may have published a newer export, which deserves a look at the report.
SOURCE_SHA256 = "42992eec66ae5dd98659cda9bff9d350def46d953edb2622a8e3a444d56313b9"

# Real positions without a gloss in the QUL export; see the docstring.
KNOWN_UNGLOSSED = {(2, 181, 4), (8, 6, 5), (13, 37, 9)}

KEY = re.compile(r"^(\d+):(\d+):(\d+)$")


def fail(message):
    print("HATA:", message)
    sys.exit(1)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def real_words():
    """(surah, ayah) -> the ayah's real words (without the end marker), from data/mushaf.json."""
    mushaf = load(os.path.join(DATA, "mushaf.json"))
    ayahs = load(os.path.join(DATA, "ayahs.json"))
    text = {}
    for page in mushaf["pages"]:
        for line in page:
            for word in line.get("w") or []:
                text[word["i"]] = word["t"]
    out = {}
    for surah in range(1, 115):
        # data/ayahs.json: per surah, one [page, first word id, last word id] per ayah
        for ayah, (_page, first, last) in enumerate(ayahs[str(surah)], start=1):
            words = [text[i] for i in range(first, last + 1)]
            if not words[-1].startswith(MARKER) or any(w.startswith(MARKER) for w in words[:-1]):
                fail(f"{surah}:{ayah}: data/mushaf.json'da ayet sonu isareti son kelime degil")
            out[(surah, ayah)] = words[:-1]
    return out


# Vowel signs, Quranic recitation marks and tatweel; removed to compare words by their consonants.
MARKS = re.compile("[\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff]")
ALEF_AND_FRIENDS = str.maketrans({"\u0671": "\u0627", "\u0623": "\u0627", "\u0625": "\u0627", "\u0622": "\u0627", "\u0649": "\u064a", "\u0629": "\u0647"})


def skeleton(word):
    return MARKS.sub("", word).translate(ALEF_AND_FRIENDS)


def suspicious_positions(words_by_ayah, glosses):
    """{(surah, ayah): [positions]} of the suspicious positions, see the docstring."""
    total = collections.Counter()
    per_ayah = {}
    for key, words in words_by_ayah.items():
        counts = collections.Counter()
        for pos, word in enumerate(words, start=1):
            gloss = glosses.get(key + (pos,))
            if gloss is not None:
                counts[(skeleton(word), gloss)] += 1
        per_ayah[key] = counts
        total.update(counts)
    found = {}
    for key, words in words_by_ayah.items():
        def elsewhere(word, gloss):
            pair = (skeleton(word), gloss)
            return total[pair] - per_ayah[key][pair]

        positions = []
        for pos, word in enumerate(words, start=1):
            gloss = glosses.get(key + (pos,))
            if gloss is None or elsewhere(word, gloss) > 0:
                continue
            before = elsewhere(words[pos - 2], gloss) if pos > 1 else 0
            after = elsewhere(words[pos], gloss) if pos < len(words) else 0
            if before > 0 or after > 0:
                positions.append(pos)
        if positions:
            found[key] = positions
    return found


def neighbours(positions):
    """The pairs of positions next to each other, from a sorted list."""
    return [(a, b) for a, b in zip(positions, positions[1:]) if b == a + 1]


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    source_path = sys.argv[1]
    target = sys.argv[2] if len(sys.argv) > 2 else os.path.join(DATA, "word-meal-en.json")

    with open(source_path, "rb") as f:
        digest = hashlib.sha256(f.read()).hexdigest()
    if digest != SOURCE_SHA256:
        print(f"dikkat: kaynak dosyanin SHA-256'si farkli ({digest}); depodaki veri baska bir surumden uretildi. Raporu dikkatle okuyun.")
    source = load(source_path)

    words_by_ayah = real_words()
    glosses = {}
    markers = 0
    trimmed = 0
    for key, value in source.items():
        m = KEY.match(key)
        if not m or not isinstance(value, str) or not value.strip():
            fail(f"gecersiz girdi: {key!r}: {value!r}")
        surah, ayah, pos = (int(g) for g in m.groups())
        if (surah, ayah) not in words_by_ayah:
            fail(f"{key}: boyle bir ayet yok")
        count = len(words_by_ayah[(surah, ayah)])
        if pos > count + 1 or pos < 1:
            fail(f"{key}: konum 1..{count + 1} disinda (ayette {count} kelime var)")
        if pos == count + 1:
            if value.strip() != f"({ayah})":
                fail(f"{key}: ayet sonu girdisi '({ayah})' olmali, bulunan {value!r}")
            markers += 1
            continue
        clean = value.strip()
        if clean != value:
            trimmed += 1
        glosses[(surah, ayah, pos)] = clean

    missing = set()
    for (surah, ayah), words in words_by_ayah.items():
        if (surah, ayah, 1) not in glosses:
            fail(f"{surah}:{ayah}: 1. konumda karsilik yok")
        for pos in range(1, len(words) + 1):
            if (surah, ayah, pos) not in glosses:
                missing.add((surah, ayah, pos))
    if missing != KNOWN_UNGLOSSED:
        fail(f"karsiligi olmayan gercek konumlar beklenenden farkli: {sorted(missing)} (beklenen {sorted(KNOWN_UNGLOSSED)})")

    suspicious = suspicious_positions(words_by_ayah, glosses)
    pairs = [(key, pair) for key, positions in suspicious.items() for pair in neighbours(positions)]
    if pairs:
        for (surah, ayah), (a, b) in pairs[:20]:
            print(f"kayma suphesi: {surah}:{ayah} konum {a}-{b}")
        fail(f"{len(pairs)} yerde yan yana iki supheli konum var; kaynakla elle karsilastirip duzeltin (bkz. tools/patch_word_meal.py)")

    out = {f"{s}:{a}:{p}": glosses[(s, a, p)] for (s, a, p) in sorted(glosses)}
    with open(target, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    with open(target, "rb") as f:
        out_digest = hashlib.sha256(f.read()).hexdigest()
    total = sum(len(w) for w in words_by_ayah.values())
    print(f"yazildi: {target}")
    print(f"kaynak girdisi {len(source)}; atilan ayet sonu girdisi {markers}; kirpilan bosluk {trimmed}; yazilan karsilik {len(out)}")
    print(f"gercek kelime {total}; karsiligi olmayan {len(missing)} (bilinen uc konum)")
    print(f"kayma taramasi: tek basina supheli konum {sum(len(p) for p in suspicious.values())}, yan yana cift 0")
    print(f"cikti SHA-256: {out_digest}")


if __name__ == "__main__":
    main()
