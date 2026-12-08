// topics.js
//
// "Konu Fihristi" (Kur'an Fihristi / Topics and Concepts in the Quran):
// loader + pure data-shaping for the topic files, one per interface
// language (see lang-data.js): data/topics-tr.json (Turkish) and
// data/topics-en.json (English). The loader hands out the file of the
// language the interface is in, same fetch-once-and-cache shape as
// surahinfo.js's loadSurahInfoData (repeat calls resolve instantly from
// the cache; only the first caller per session per language actually
// pays for the fetch). Both files have the shape described next.
//
// Source: QUL (qul.tarteel.ai/resources/ayah-topics) -- 2512 topics,
// ayah-by-ayah matched. data/topics-en.json is QUL's own English export
// (tools/build_topics_en.py); data/topics-tr.json is the same export
// translated to Turkish (İslami terimlere uygun -- terim sıklığı Saadi
// tefsiriyle karşılaştırılarak -- HTML etiketleri korunarak). The
// ayah-topic mapping itself and every numeric/relational field
// (parent_id, thematic_parent_id, ontology_parent_id, related_topics,
// thematic, ontology) are untouched from QUL's own export in BOTH files,
// so the two have the same ids, hierarchy and ayahs (test/topics_en_test.mjs
// checks it) -- only display text (name, arabic_name, description) was
// translated. See GELISTIRICI.md's "Konu Fihristi" section.
//
// Each file is a flat array of 2512 records:
//   topic_id                 unique id, referenced by the fields below
//   name, arabic_name        display text (arabic_name can be null)
//   description               HTML, can be null -- may contain nested
//                              <topic data-id="X">...</topic> cross-
//                              references to OTHER topics (see below),
//                              <b> and <span class="ar"> (Arabic inline
//                              text). Scanned once against the live data:
//                              no other tags, no event-handler
//                              attributes, no dangling data-id refs --
//                              safe to set as innerHTML unescaped, same
//                              "trusted own-shipped content" treatment
//                              the app modules already give surah-info/tafsir.
//                              (tools/build_topics_en.py refuses an English
//                              description that has anything else.)
//   parent_id                 generic (non-thematic, non-ontology)
//   thematic_parent_id        \ another record's topic_id, or null.
//   ontology_parent_id        / NOT mutually exclusive with each other or
//                              with parent_id -- 16 records set both
//                              thematic_parent_id and ontology_parent_id,
//                              10 set parent_id alongside one of the
//                              other two -- so a topic can have more than
//                              one "Ana Konu" at once; topics-modal.js shows every
//                              non-null one instead of picking just one.
//   thematic, ontology         0/1 flags, ALSO not mutually exclusive (17
//                              records have both set) -- topicCategoryKeys
//                              below turns these into the "ontology" /
//                              "thematic" / "general" categories (the
//                              "Ontoloji" / "Tematik" / "Genel" badges, in
//                              English "Ontology" / "Thematic" / "General")
//                              QUL itself shows as a single Type column
//                              ("general" is simply both flags 0, not a
//                              third flag of its own).
//   ayahs                      "4:43, 5:6" -- comma-separated "surah:ayah",
//                              parsed by parseAyahsField. 182 of the 2512
//                              topics have no ayahs at all ("").
//   related_topics             "45,167,52" -- comma-separated topic_ids,
//                              parsed by parseRelatedTopicsField. Rare (17
//                              of 2512) -- most cross-topic browsing goes
//                              through the parent/child relationship
//                              (childrenOf, below) instead, or through the
//                              <topic data-id="X"> links embedded directly
//                              in some descriptions (topics-modal.js routes a click
//                              on one of those through the exact same
//                              "open this other topic" path as a related/
//                              parent/child chip).
//   wiki_link                  not currently surfaced in the UI. (In the
//                              English file it is QUL's own value: null,
//                              or a link without its scheme.)
//
// Every parent_id/thematic_parent_id/ontology_parent_id/related_topics
// reference, and every <topic data-id> reference inside a description,
// resolves to a real topic_id in this same file, and no record is its own
// parent -- verified once here (test/topics_test.mjs) against the live
// data rather than defensively re-checked by every caller.

import { t } from "./i18n.js";
import { createLangData } from "./lang-data.js";

const topics = createLangData({ tr: "data/topics-tr.json", en: "data/topics-en.json" });
const indexes = new WeakMap(); // a loaded file's array -> its index, built on first use, see getTopicsIndex

// `lang` defaults to the interface language; none of the callers passes one.
export function isTopicsDataReady(lang) {
  return topics.isReady(lang);
}

// The parsed file of the language, or null while it has not finished loading.
export function getCachedTopicsData(lang) {
  return topics.get(lang);
}

// Fetches (once per language) and caches the language's file for the rest of
// the session; a failed fetch is not remembered.
export function loadTopicsData(lang) {
  return topics.load(lang);
}

// "4:43, 5:6" -> [{surah:4, ayah:43}, {surah:5, ayah:6}]. Malformed pieces
// (there are none in the current data -- see test/topics_test.mjs) are
// dropped rather than thrown on, same defensive style as surahinfo.js's
// parseInfoLink.
export function parseAyahsField(str) {
  if (!str) return [];
  return str
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const m = /^(\d+):(\d+)$/.exec(s);
      return m ? { surah: parseInt(m[1], 10), ayah: parseInt(m[2], 10) } : null;
    })
    .filter(Boolean);
}

// "45,167,52" -> [45, 167, 52]
export function parseRelatedTopicsField(str) {
  if (!str) return [];
  return str
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (/^\d+$/.test(s) ? parseInt(s, 10) : null))
    .filter((n) => n !== null);
}

// record -> ["ontology", "thematic"] (both, when both flags are set),
// ["ontology"], ["thematic"], or ["general"] (both flags 0). The keys do not
// depend on the interface language (topics-modal.js builds its badge class
// names from them); topicCategoryLabel gives the text.
export function topicCategoryKeys(record) {
  const keys = [];
  if (record.ontology) keys.push("ontology");
  if (record.thematic) keys.push("thematic");
  if (!keys.length) keys.push("general");
  return keys;
}

// "ontology" | "thematic" | "general" -> its text in the interface language
// ("Ontoloji" / "Tematik" / "Genel", "Ontology" / "Thematic" / "General").
// Literal t() calls, so test/i18n_test.mjs can see which keys are in use.
export function topicCategoryLabel(key) {
  if (key === "ontology") return t("topics.ontology");
  if (key === "thematic") return t("topics.thematic");
  return t("topics.general");
}

// record -> ["Ontoloji", "Tematik"] (both, when both flags are set),
// ["Ontoloji"], ["Tematik"], or ["Genel"] (both flags 0) -- in English
// "Ontology", "Thematic", "General".
export function topicCategoryLabels(record) {
  return topicCategoryKeys(record).map(topicCategoryLabel);
}

// Açıklamalardaki satır içi Arapça parçalar (<span class="ar">…</span>, 246 adet)
// veriden geliyor ve dil işareti taşımıyor; belge dili `tr` olduğundan ekran
// okuyucu bunları Türkçe sesle okumaya çalışırdı (WCAG 3.1.2). Çizim anında
// lang="ar" ekler, veri dosyasına dokunmaz. Açıklamalarda başka <span> yok
// (bkz. test/topics_test.mjs), bu yüzden tam eşleşme yeterli ve güvenli.
export function markArabicSpans(html) {
  if (!html) return "";
  return html.replace(/<span class="ar">/g, '<span class="ar" lang="ar">');
}

// Açıklamalardaki iç bağlantılar (<topic data-id="N">…</topic>; 273 konuda 461 adet) tarayıcı için bilinmeyen bir
// öğe: Tab ile odaklanamıyor ve erişilebilirlik ağacında yok sayılıyor (rol "none"), yani klavye ve ekran okuyucu
// kullanıcısı için düz metin. Bağlantı olarak işaretler (role="link" tabindex="0"); Enter'a basınca açılması
// topics-modal.js'te setupTopicsModal'da. data-id'siz <topic>'lere (48 adet) dokunmaz: hedefleri yok, tıklanınca hiçbir
// şey olmuyor, odak durağı olmamalı. Veri dosyasına dokunmaz. Tam eşleşme yeterli ve güvenli: verideki <topic>
// etiketleri yalnızca `<topic data-id="N">` ya da `<topic>` biçiminde (bkz. test/topics_test.mjs).
export function markTopicLinks(html) {
  if (!html) return "";
  return html.replace(/<topic data-id="(\d+)">/g, '<topic data-id="$1" role="link" tabindex="0">');
}

// One pass over the flat array building three lookups:
//  - byId: topic_id -> record
//  - byAyah: "surah:ayah" -> [topic_id, ...], source order
//  - childrenOf: parent topic_id -> [topic_id, ...] -- the REVERSE of
//    parent_id/thematic_parent_id/ontology_parent_id (QUL's own UI shows
//    this as "Child Topics" on a topic's page; the source data has no
//    field for it directly, it only records each child's own parent(s)).
//    A topic can end up listed once per parent field that points at it,
//    but no current record has two of its own three parent fields
//    pointing at the SAME id, so that can't actually double a child up.
export function buildTopicsIndex(data) {
  const byId = new Map();
  const byAyah = new Map();
  const childrenOf = new Map();

  for (const rec of data) {
    byId.set(rec.topic_id, rec);
  }
  for (const rec of data) {
    for (const { surah, ayah } of parseAyahsField(rec.ayahs)) {
      const key = `${surah}:${ayah}`;
      const list = byAyah.get(key);
      if (list) list.push(rec.topic_id);
      else byAyah.set(key, [rec.topic_id]);
    }
    for (const parentField of ["parent_id", "thematic_parent_id", "ontology_parent_id"]) {
      const parentId = rec[parentField];
      if (parentId == null) continue;
      const list = childrenOf.get(parentId);
      if (list) list.push(rec.topic_id);
      else childrenOf.set(parentId, [rec.topic_id]);
    }
  }

  return { byId, byAyah, childrenOf };
}

// The indexed form of whatever's currently cached for the language, built
// once per file on first use and reused after that (2512 records / ~31k ayah
// refs -- cheap either way, but no reason to redo it on every ayah panel
// open). Returns null if loadTopicsData() hasn't resolved yet.
export function getTopicsIndex(lang) {
  const data = topics.get(lang);
  if (!data) return null;
  let index = indexes.get(data);
  if (!index) {
    index = buildTopicsIndex(data);
    indexes.set(data, index);
  }
  return index;
}
