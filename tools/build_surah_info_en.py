#!/usr/bin/env python3
"""
Builds data/surah-info-en.json, the English "Sure Bilgisi" (surah information),
from QUL's export "Surah Info - English" (resource surah-info/3:
https://qul.tarteel.ai/resources/surah-info/3, the file surah-info-en.json inside
surah-info-en.json.zip).

The Turkish surah information file of this project was made from the same export
(it is a translation of it), so the two files have the same shape: one object
keyed "1" .. "114", every entry

  { "surah_number": int, "surah_name": str, "text": html, "short_text": str }

in this order, with the same headings, paragraphs, lists and links in the same
order (test/surahinfo_en_test.mjs checks that the two agree). `text` is a run of
<h2>heading</h2> sections of HTML that js/surahinfo-modal.js sets as innerHTML,
so the markup may not carry anything the modal does not expect; `short_text` is
QUL's own short plain-text version (js/ does not use it). The file is written the
way QUL wrote it: `json.dumps(data, ensure_ascii=False, separators=(",", ":"))`,
no trailing newline, so the output is the source byte for byte except for the two
changes below.

Nothing is translated, reworded or "corrected" here, with TWO exceptions. They
are slips in the export itself, each in one surah's first heading, and the
Turkish file had them fixed too:

  - surah 22: the heading is "xName" (a stray letter in front) and becomes "Name";
  - surah 101: the heading is "<em>U+FEFF</em>Name" (an empty <em> around a
    zero-width no-break space) and becomes "Name".

Both are replaced only when the text still starts with the exact slip; a newer
export that has already fixed them is left alone and the report says so. What
the script does NOT promise and cannot check: the English text is QUL's own and
carries its own slips (inconsistent spellings, "vv." for verses, a link to
verses 34-48 of surah 13, which has 43). They stay as they are; see
VERI_KAYNAKLARI.md. The licence of the export is "Not yet confirmed" on QUL's
page, and the text overlaps the chapter introductions of Mawdudi's "Tafhim
al-Qur'an"; VERI_KAYNAKLARI.md says what is known.

The build checks the result and stops (exit 1) when:
  - the file is not an object with exactly the keys "1" .. "114" in order (a
    repeated key counts), or an entry does not have exactly the four keys above
    in this order with the right types (`surah_number` an integer equal to its
    key, `surah_name` equal to data/surahs.json's `nameSimple`, `text` and
    `short_text` non-empty strings);
  - `text` has a tag other than <h2> <h3> <p> <strong> <a> <em> <ol> <li> <span>
    <s>, an attribute or attribute value this data does not use today, a tag in
    a place where the data has none today (for example a <p> inside a <p>), a tag
    that is not closed in order, or a stray "<", ">" or "&" (the only entities are
    &amp; &nbsp; &gt;);
  - a link does not have one of the two href shapes js/surahinfo.js's
    parseInfoLink reads ("/7", "/7/46-47", "7/46", "/13:7?font=v1&amp;
    translations=203"), names a surah that does not exist or starts beyond the
    last ayah. A link whose END is beyond the last ayah is also a failure, except
    for the one that is known and kept: /13/34-48;
  - a heading is empty once its tags are taken away, or holds a zero-width
    character, or a line break;
  - the text holds a character other than printable ASCII, LF, CR (always
    followed by LF) and the two curly double quotes U+201C and U+201D, and
    `short_text` holds markup.

Usage: python3 -I build_surah_info_en.py <surah-info-en.json> [output.json]
The output defaults to ../data/surah-info-en.json next to this script.
"""
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "data")

# SHA-256 of the surah-info-en.json the committed data/surah-info-en.json was
# built from (950,035 bytes, the file's own date: 26 May 2025; the zip that holds it
# is 301,035 bytes, MD5 67d6ecdecae7e09f586d96018b86a89e). A different hash only
# warns: QUL may have published a newer export, which deserves a look at the report.
SOURCE_SHA256 = "8e34712118186458a71e8b3c815e5954dbc20fb65dbbbf0ba76ae7350c8c7a03"

KEYS = ["surah_number", "surah_name", "text", "short_text"]

# The two slips of the export that are fixed (surah, exact start of `text` before, after).
FIXES = [
    ("22", "<h2>xName</h2>", "<h2>Name</h2>"),
    ("101", "<h2><em>﻿</em>Name</h2>", "<h2>Name</h2>"),
]

# The one link of the export that ends after the surah's last ayah (surah 13 has 43): kept as it is.
KNOWN_BEYOND_END = {("13", "/13/34-48")}

# Where each tag may stand (None: directly in the text). This is what the 114 entries have today; a newer export that
# differs fails here so that somebody looks at it before the page does.
PARENTS = {
    "h2": {None},
    "h3": {None},
    "ol": {None, "li"},
    "li": {"ol"},
    "p": {None, "li"},
    "strong": {"p", "a"},
    "a": {"p", "li", "strong"},
    "em": {"h2", "p", "li"},
    "s": {"p"},
    "span": {"p"},
}
# The attributes each tag may have, and the one value each may have (None: an href, checked on its own).
ATTRIBUTES = {
    "a": {"href": None, "rel": "noopener noreferrer", "target": "_blank"},
    "li": {"class": "ql-indent-1"},
    "span": {"style": "color: rgb(77, 81, 86);"},
    "p": {"align": "center", "class": "ql-align-center"},
}

TAG = re.compile(r"<(/?)([A-Za-z][A-Za-z0-9]*)([^<>]*)>")
ATTRIBUTE = re.compile(r"""\s+([A-Za-z-]+)(?:=("[^"]*"|'[^']*'|[^\s"'=<>`]+))?""")
HEADING = re.compile(r"<h2>(.*?)</h2>", re.S)
ENTITY = re.compile(r"&(?:amp|nbsp|gt);")
INVISIBLE = re.compile("[​‌‍﻿⁠]")
EXTRA_CHARS = "\n\r“”"  # besides printable ASCII
# /7  /7/46  /7/46-47  7/46  (also the "/7:46" footnote shape with ?font=v1&amp;translations=203 behind it)
HREF_PLAIN = re.compile(r"^/?(\d+)(?:/(\d+)(?:-(\d+))?)?$")
HREF_FOOTNOTE = re.compile(r"^/(\d+):(\d+)(?:-(\d+))?\?font=v\d+&amp;translations=\d+$")


def fail(message):
    print("HATA:", message)
    sys.exit(1)


def load_json(path):
    def no_repeats(pairs):
        names = [k for k, _ in pairs]
        if len(names) != len(set(names)):
            fail(f"{path}: ayni anahtar birden fazla kez geciyor")
        return dict(pairs)

    with open(path, encoding="utf-8") as f:
        return json.load(f, object_pairs_hook=no_repeats)


def verse_counts():
    """surah number -> (number of ayahs, nameSimple), from data/surahs.json."""
    surahs = load_json(os.path.join(DATA, "surahs.json"))
    return {int(k): (v["versesCount"], v["nameSimple"]) for k, v in surahs.items()}


def check_href(where, href, counts, stats):
    m = HREF_FOOTNOTE.match(href)
    if m:
        stats["footnote"] += 1
    else:
        m = HREF_PLAIN.match(href)
        if not m:
            fail(f"{where}: baglanti {href!r} parseInfoLink'in okudugu iki bicimden biri degil")
        stats["plain"] += 1
    surah = int(m.group(1))
    if not 1 <= surah <= 114:
        fail(f"{where}: baglanti {href!r} var olmayan bir sureyi gosteriyor")
    if m.group(2) is None:
        return
    last = counts[surah][0]
    start = int(m.group(2))
    end = int(m.group(3)) if m.group(3) else start
    if not 1 <= start <= last or end < start:
        fail(f"{where}: baglanti {href!r} gecerli bir ayet ya da aralik degil (sure {surah} {last} ayet)")
    if end > last:
        if (str(surah), href) not in KNOWN_BEYOND_END:
            fail(f"{where}: baglanti {href!r} surenin son ayetinden ({last}) sonrasina uzaniyor")
        stats["beyond"] += 1


def check_tag(where, closing, name, attrs, stack, counts, stats):
    if name not in PARENTS:
        fail(f"{where}: beklenmeyen etiket <{name}>")
    if closing:
        if attrs.strip():
            fail(f"{where}: kapanis etiketinde ozellik var: </{name}{attrs}>")
        if not stack or stack[-1] != name:
            fail(f"{where}: </{name}> sirasiz ya da acilmamis (acik: {stack})")
        stack.pop()
        return
    parent = stack[-1] if stack else None
    if parent not in PARENTS[name]:
        fail(f"{where}: <{name}> bu yerde beklenmiyor (ust etiket: {parent})")
    if "a" in stack and name == "a":
        fail(f"{where}: <a> icinde <a>")
    allowed = ATTRIBUTES.get(name, {})
    seen = {}
    rest = attrs
    pos = 0
    while pos < len(rest):
        m = ATTRIBUTE.match(rest, pos)
        if not m:
            fail(f"{where}: <{name}> etiketinin ozellikleri okunamadi: {attrs!r}")
        pos = m.end()
        key, raw = m.group(1), m.group(2)
        if key not in allowed or key in seen:
            fail(f"{where}: <{name}> etiketinde beklenmeyen ya da tekrarlanan ozellik {key!r}")
        if raw is None:
            fail(f"{where}: <{name} {key}> degersiz")
        value = raw[1:-1] if raw[0] in "\"'" else raw
        seen[key] = value
        if allowed[key] is None:
            if not value:
                fail(f"{where}: bos href")
            check_href(where, value, counts, stats)
        elif value != allowed[key]:
            fail(f"{where}: <{name} {key}> degeri beklenenden farkli: {value!r}")
    if name == "a":
        if "href" not in seen:
            fail(f"{where}: href'siz <a>")
        if ("rel" in seen) != ("target" in seen):
            fail(f"{where}: <a> etiketinde rel ve target birlikte olmali: {attrs!r}")
        stats["anchors"] += 1
    stack.append(name)
    stats["tags"][name] = stats["tags"].get(name, 0) + 1


def check_chars(where, text):
    for i, ch in enumerate(text):
        if ch == "\r":
            if text[i + 1 : i + 2] != "\n":
                fail(f"{where}: LF ile bitmeyen CR, konum {i}")
        elif not (" " <= ch <= "~" or ch in EXTRA_CHARS):
            fail(f"{where}: beklenmeyen karakter U+{ord(ch):04X}, konum {i}")


def check_text(key, html, counts, stats):
    where = f"sure {key} (text)"
    stack = []
    for m in TAG.finditer(html):
        check_tag(where, m.group(1) == "/", m.group(2), m.group(3), stack, counts, stats)
    if stack:
        fail(f"{where}: kapanmayan etiket: {stack}")
    plain = ENTITY.sub("", TAG.sub("", html))
    if any(ch in plain for ch in "<>&"):
        fail(f"{where}: etiket ve izinli varlik (&amp; &nbsp; &gt;) disinda '<', '>' ya da '&' var")
    check_chars(where, html)
    headings = HEADING.findall(html)
    if html.count("<h2>") != len(headings) or html.count("</h2>") != len(headings):
        fail(f"{where}: <h2> ... </h2> eslesmiyor")
    for h in headings:
        title = TAG.sub("", h)
        if not title.strip() or title != title.strip():
            fail(f"{where}: baslik bos ya da kenarlarinda bosluk var: {h!r}")
        if INVISIBLE.search(h) or "\n" in h or "\r" in h:
            fail(f"{where}: baslikta gorunmez karakter ya da satir sonu var: {h!r}")
        if "&" in title:
            fail(f"{where}: baslikta varlik var: {h!r}")
    stats["headings"] += len(headings)
    stats["entities"] += len(re.findall(r"&(?:amp|nbsp|gt);", TAG.sub("", html)))


def check_entries(data, counts, stats):
    if list(data) != [str(n) for n in range(1, 115)]:
        fail("anahtarlar \"1\" .. \"114\" degil ya da bu sirada degil")
    for key, entry in data.items():
        where = f"sure {key}"
        if type(entry) is not dict or list(entry) != KEYS:
            fail(f"{where}: girdinin anahtarlari {KEYS} olmali (bu sirada): {list(entry) if type(entry) is dict else entry!r}")
        if type(entry["surah_number"]) is not int or entry["surah_number"] != int(key):
            fail(f"{where}: surah_number {entry['surah_number']!r} anahtara esit bir tam sayi olmali")
        if entry["surah_name"] != counts[int(key)][1]:
            fail(f"{where}: surah_name {entry['surah_name']!r} data/surahs.json'daki nameSimple ({counts[int(key)][1]!r}) ile ayni degil")
        for field in ("text", "short_text"):
            if type(entry[field]) is not str or not entry[field].strip():
                fail(f"{where}: {field} bos ya da metin degil")
        check_text(key, entry["text"], counts, stats)
        if any(ch in entry["short_text"] for ch in "<>&"):
            fail(f"{where}: short_text isaret (<, > ya da &) iceriyor")
        check_chars(f"{where} (short_text)", entry["short_text"])
        stats["paragraphs"] += entry["text"].count("<p")  # "<p>" and "<p align=...>", no other tag starts with "<p"


def apply_fixes(data):
    applied = []
    for key, old, new in FIXES:
        text = data[key]["text"]
        if text.startswith(old):
            data[key]["text"] = new + text[len(old) :]
            applied.append(key)
        elif text.startswith(new):
            print(f"not: sure {key}: kaynakta bu kusur yok, duzeltme gerekmedi")
        else:
            fail(f"sure {key}: metin ne {old!r} ne de {new!r} ile basliyor")
    return applied


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    source_path = sys.argv[1]
    target = sys.argv[2] if len(sys.argv) > 2 else os.path.join(DATA, "surah-info-en.json")

    with open(source_path, "rb") as f:
        raw = f.read()
    digest = hashlib.sha256(raw).hexdigest()
    if digest != SOURCE_SHA256:
        print(f"dikkat: kaynak dosyanin SHA-256'si farkli ({digest}); depodaki veri baska bir surumden uretildi. Raporu dikkatle okuyun.")

    data = load_json(source_path)
    if type(data) is not dict:
        fail("dosya bir nesne degil")
    # the file must be what json.dumps writes in QUL's style, otherwise "the source byte for byte" is not true
    if json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8") != raw:
        print("dikkat: kaynak QUL'un bicimiyle (ensure_ascii=False, ayiracsiz kompakt) yazilmamis; cikti kaynaga bayt bayt benzemeyecek")

    counts = verse_counts()
    applied = apply_fixes(data)
    stats = {"headings": 0, "paragraphs": 0, "anchors": 0, "plain": 0, "footnote": 0, "beyond": 0, "entities": 0, "tags": {}}
    check_entries(data, counts, stats)

    out = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    with open(target, "w", encoding="utf-8", newline="") as f:
        f.write(out)
    with open(target, "rb") as f:
        written = f.read()
    print(f"yazildi: {target}")
    print(f"sure {len(data)}; baslik {stats['headings']}; paragraf {stats['paragraphs']}; baglanti {stats['anchors']} (duz {stats['plain']}, dipnot bicimli {stats['footnote']}, sure sonunu asan {stats['beyond']})")
    print("etiketler:", ", ".join(f"{k} {v}" for k, v in sorted(stats["tags"].items())))
    print(f"duzeltilen baslik: {', '.join(applied) if applied else 'yok'}")
    print(f"cikti {len(written)} bayt; SHA-256: {hashlib.sha256(written).hexdigest()}")


if __name__ == "__main__":
    main()
