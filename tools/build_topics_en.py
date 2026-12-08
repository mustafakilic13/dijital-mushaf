#!/usr/bin/env python3
"""
Builds data/topics-en.json, the English topic index ("Konu Fihristi"), from
QUL's export "Topics" (resource ayah-topics/45:
https://qul.tarteel.ai/resources/ayah-topics/45, the SQLite file topics.db inside
topics.db.zip).

The Turkish topic index was made from the same export, so the two files
describe the same 2512 topics: same ids in the same order, same parents, same
flags, same ayahs, same related topics. Only the display text differs
(test/topics_en_test.mjs checks that the two agree on all the rest). This script
writes the English one in exactly the Turkish file's shape (a flat array of
records with the 12 keys below in this order, `json.dumps(records,
ensure_ascii=False, indent=1)`, no trailing newline), so js/topics.js reads both
the same way:

  topic_id, name, arabic_name, parent_id, thematic_parent_id,
  ontology_parent_id, description, wiki_link, thematic, ontology, ayahs,
  related_topics

The database has one table, `topics`, with these 12 columns. Nothing is
translated, reworded or "corrected" here. The one change is to `name`: 68 names
carry line breaks and runs of tabs that the QUL editor left in (for example
"...bring forth other \\n\\t\\t\\t\\t beings"), and two ("Joseph " and "Anti-terrorism
law ") end in a space. Every run of spaces, tabs and line breaks in a name
becomes one space and the ends are trimmed, which is what the browser showed
anyway. Every other field is QUL's value verbatim, `wiki_link` included (null,
or a link without its scheme such as "en.wikipedia.org//wiki/Job"; js/ does not
use it).

What the export does NOT promise, and this script cannot check: the English text
is QUL's own and has typos of its own (for example the names "Issac" and
"Muhammd", and topic 2314, which the export names "Job<TAB>the Baptist (ﷺ)"
while the Turkish file's Eyyub makes clear it is Job). They are left as they
are; see VERI_KAYNAKLARI.md.

The build checks the result and stops (exit 1) when:
  - the table is not `topics` with the 12 columns above, or a value has the
    wrong type (ids and flags are integers, flags are 0 or 1, name is a
    non-empty string, ayahs and related_topics are strings);
  - topic_id values are not unique or are not in ascending order;
  - a parent_id, thematic_parent_id, ontology_parent_id or related_topics id is
    not the id of a topic in the file, a topic is its own parent, or the
    parent chain of a topic loops;
  - an ayahs piece is not "surah:ayah" of an existing ayah (data/surahs.json);
  - a description has a tag other than <b>, <span class="ar">, <topic
    data-id="N"> and <topic> (each closed in order), a stray "<", ">" or "&", or
    a <topic data-id="N"> whose N is not a topic. js/topics-modal.js sets
    descriptions as innerHTML, so the data may not carry anything else.

Usage: python3 -I build_topics_en.py <topics.db> [output.json]
The output defaults to ../data/topics-en.json next to this script.
"""
import hashlib
import json
import os
import re
import sqlite3
import sys
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "data")

# SHA-256 of the topics.db the committed data/topics-en.json was built from (the
# file's own date: 26 May 2025; topics.db.zip is 145,471 bytes, MD5
# ca782ce127b5e3d35d8096a67fd7fdc4, the checksum QUL shows on the resource page).
# A different hash only warns: QUL may have published a newer export, which
# deserves a look at the report.
SOURCE_SHA256 = "1190772e8735965a8035b3f886c2f44cab04a204352f16edce59b7a5acf760ad"

COLUMNS = [
    "topic_id",
    "name",
    "arabic_name",
    "parent_id",
    "thematic_parent_id",
    "ontology_parent_id",
    "description",
    "wiki_link",
    "thematic",
    "ontology",
    "ayahs",
    "related_topics",
]
PARENT_FIELDS = ["parent_id", "thematic_parent_id", "ontology_parent_id"]
INT_OR_NULL = PARENT_FIELDS
STR_OR_NULL = ["arabic_name", "description", "wiki_link"]
FLAGS = ["thematic", "ontology"]

WHITESPACE = re.compile(r"[ \t\r\n]+")
TAG = re.compile(r"<[^<>]*>")
OPENING = re.compile(r'^<(b|span class="ar"|topic data-id="(\d+)"|topic)>$')
CLOSING = re.compile(r"^</(b|span|topic)>$")
AYAH = re.compile(r"^(\d+):(\d+)$")


def fail(message):
    print("HATA:", message)
    sys.exit(1)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def verse_counts():
    """surah number -> number of ayahs, from data/surahs.json."""
    surahs = load(os.path.join(DATA, "surahs.json"))
    return {int(k): v["versesCount"] for k, v in surahs.items()}


def read_rows(db_path):
    uri = Path(db_path).resolve().as_uri() + "?mode=ro"
    con = sqlite3.connect(uri, uri=True)
    try:
        columns = [r[1] for r in con.execute("PRAGMA table_info(topics)")]
        if columns != COLUMNS:
            fail(f"topics tablosunun sutunlari beklenenden farkli: {columns}")
        rows = con.execute(f"SELECT {', '.join(COLUMNS)} FROM topics ORDER BY rowid").fetchall()
    finally:
        con.close()
    return rows


def clean_name(name):
    return WHITESPACE.sub(" ", name).strip()


def check_types(rec):
    tid = rec["topic_id"]
    if type(tid) is not int:
        fail(f"topic_id tam sayi degil: {tid!r}")
    where = f"konu {tid}"
    for field in INT_OR_NULL:
        if rec[field] is not None and type(rec[field]) is not int:
            fail(f"{where}: {field} tam sayi ya da bos olmali: {rec[field]!r}")
    for field in STR_OR_NULL:
        if rec[field] is not None and type(rec[field]) is not str:
            fail(f"{where}: {field} metin ya da bos olmali: {rec[field]!r}")
    for field in FLAGS:
        if rec[field] not in (0, 1) or type(rec[field]) is not int:
            fail(f"{where}: {field} 0 ya da 1 olmali: {rec[field]!r}")
    if type(rec["name"]) is not str or not rec["name"]:
        fail(f"{where}: ad bos ya da metin degil: {rec['name']!r}")
    for field in ("ayahs", "related_topics"):
        if type(rec[field]) is not str:
            fail(f"{where}: {field} metin olmali: {rec[field]!r}")


def check_description(tid, html, ids):
    """The tags of one description: only the four kinds, closed in order, no stray <, > or &."""
    stack = []
    for tag in TAG.findall(html):
        opened = OPENING.match(tag)
        if opened:
            stack.append(opened.group(1).split(" ")[0])
            ref = opened.group(2)
            if ref is not None and int(ref) not in ids:
                fail(f"konu {tid}: aciklamadaki <topic data-id={ref}> bir konu degil")
            continue
        closed = CLOSING.match(tag)
        if not closed or not stack or stack.pop() != closed.group(1):
            fail(f"konu {tid}: aciklamada beklenmeyen ya da sirasiz etiket {tag!r}")
    if stack:
        fail(f"konu {tid}: aciklamada kapanmayan etiket: {stack}")
    text = TAG.sub("", html)
    if any(ch in text for ch in "<>&"):
        fail(f"konu {tid}: aciklamada etiket disinda '<', '>' ya da '&' var")


def check_records(records):
    ids = [r["topic_id"] for r in records]
    if ids != sorted(set(ids)):
        fail("topic_id degerleri benzersiz ve artan sirada degil")
    idset = set(ids)
    counts = verse_counts()
    by_id = {r["topic_id"]: r for r in records}
    for rec in records:
        tid = rec["topic_id"]
        for field in PARENT_FIELDS:
            parent = rec[field]
            if parent is None:
                continue
            if parent == tid:
                fail(f"konu {tid}: {field} kendisi")
            if parent not in idset:
                fail(f"konu {tid}: {field} {parent} bir konu degil")
        for piece in filter(None, (p.strip() for p in rec["related_topics"].split(","))):
            if not piece.isdigit() or int(piece) not in idset:
                fail(f"konu {tid}: related_topics parcasi {piece!r} bir konu degil")
        for piece in filter(None, (p.strip() for p in rec["ayahs"].split(","))):
            m = AYAH.match(piece)
            if not m or not (1 <= int(m.group(1)) <= 114) or not (1 <= int(m.group(2)) <= counts[int(m.group(1))]):
                fail(f"konu {tid}: ayahs parcasi {piece!r} gecerli bir ayet degil")
        if rec["description"]:
            check_description(tid, rec["description"], idset)
        # no loops: follow each parent field up until it ends
        for field in PARENT_FIELDS:
            seen = {tid}
            nxt = rec[field]
            while nxt is not None:
                if nxt in seen:
                    fail(f"konu {tid}: {field} zinciri donguye giriyor ({nxt})")
                seen.add(nxt)
                nxt = by_id[nxt][field]


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    source_path = sys.argv[1]
    target = sys.argv[2] if len(sys.argv) > 2 else os.path.join(DATA, "topics-en.json")

    with open(source_path, "rb") as f:
        digest = hashlib.sha256(f.read()).hexdigest()
    if digest != SOURCE_SHA256:
        print(f"dikkat: kaynak dosyanin SHA-256'si farkli ({digest}); depodaki veri baska bir surumden uretildi. Raporu dikkatle okuyun.")

    records = []
    changed = 0
    for row in read_rows(source_path):
        rec = dict(zip(COLUMNS, row))
        check_types(rec)
        name = clean_name(rec["name"])
        if not name:
            fail(f"konu {rec['topic_id']}: ad bosluk temizlenince bos kaliyor")
        if name != rec["name"]:
            changed += 1
        rec["name"] = name
        records.append(rec)
    check_records(records)

    out = json.dumps(records, ensure_ascii=False, indent=1)
    with open(target, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    with open(target, "rb") as f:
        out_digest = hashlib.sha256(f.read()).hexdigest()
    names = [r["name"] for r in records]
    print(f"yazildi: {target}")
    print(f"konu {len(records)}; bosluklari duzeltilen ad {changed}; baska bir konuyla ayni adi tasiyan konu {len(names) - len(set(names))}")
    print(f"cikti SHA-256: {out_digest}")


if __name__ == "__main__":
    main()
