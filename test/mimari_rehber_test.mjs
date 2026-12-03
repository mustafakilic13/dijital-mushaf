// Mimari rehberinin -- ARCHITECTURE.md -- koddan ve öteki belgelerden kopmamasını denetler.
//
// Neden: ARCHITECTURE.md, dışarıdan gelen bir geliştiricinin kodu anlamak için ilk okuyacağı İngilizce belgedir ve en sessiz eskiyen
// belgelerden biridir: bir modül eklenir ya da taşınır, rehber eski haritayı anlatmayı sürdürür; "kütüphane modülleri uygulama
// modüllerini içe aktarmaz" cümlesi bir import eklenince yalan olur; veri tablosu yeni bir data/ dosyasını bilmez; önbellek adı
// değişir, rehberde eski ad kalır. Rehberin sayılabilir her iddiası burada gerçek kodla karşılaştırılır (içe aktarma grafiği, data/
// klasörü, sw.js, index.html, tools/). On iki şeyi sınar:
//   1.  Yapı: tek H1, sabit H2/H3 sırası, tablo dışı satırlar <= 80 sütun, sekme/artçı boşluk yok, hiçbir kod aralığı satır
//       sonuna taşmıyor; "Repository map" kökteki her klasörü ve .html/.js/.json dosyasını, rehber kökteki her .md belgesini anıyor.
//   2.  Ters tırnaklı her depo yolu (js/, data/, test/, ...) var; göreli bağlantılar çözülüyor.
//   3.  "Modules": beş grup; js/ altındaki her dosya tam bir grupta; kütüphane grubu LIBRARY_MODULES, diğer dördü APP_MODULES.
//   4.  Bağımlılık kuralları gerçek içe aktarma grafiğiyle: tek içe aktarma biçimi, dışa aktarma biçimleri, state.js ve html.js
//       hiçbir şey almıyor, kütüphane modülleri yalnız html.js ve kütüphane modüllerini alıyor, kimse app.js'i almıyor, tek döngü
//       (Tarjan) var ve üyeleri rehberde sayılan modüller.
//   5.  Başlangıç: index.html'in üç klasik betiği + app.js modülü; app.js'te yalnız main ve registerServiceWorker; setup*
//       çağrıları; veriler Promise.all ile paralel yükleniyor.
//   6.  Veri tablosu: data/ altındaki her dosya/klasör tabloda; "start-up" satırları = app.js'in loadJSON listesi; "Loaded"
//       sütunundaki modül veriyi gerçekten çekiyor; "Made by" sütunundaki betik dosyanın adını anıyor, betiği olmayan satırı
//       hiçbir betik anmıyor.
//   7.  sw.js: önbellek adları, ses sunucusu, strateji dağılımı (ses/veri önce önbellek, kabuk önce ağ), kurulumda ve etkinleşmede
//       ne olduğu, "ASLA değiştirmeyin" uyarısı; CI iş akışı ve test koşucusu rehberin anlattığı gibi.
//   8.  Erişilebilirlik: #nav-announcer ve #ayah-nav gerçekten var; anılan modüller başka bir modülce içe aktarılıyor.
//   9.  Ad çapaları: rehberde ters tırnakla anılan işlev/değişken/işaret adları kodda var.
//  10.  Bağlantılar: rehber öteki belgelere, CONTRIBUTING/GELISTIRICI/README(+tr) rehbere bağlanıyor; alıntılanan her ad bir
//       başlık ya da arayüz adı.
//  11.  İngilizce metin İngilizce (katki_belgeleri_test.mjs'tekiyle aynı süzgeç) ve süzgeç vakumlu değil.
//  12.  Yardımcıların kendi sınamaları (Tarjan, başlık, madde, tablo, alıntı ayrıştırıcıları): denetimler vakumlu değil.
// Başarısız olursa ileti, neyin rehberde ya da kodda düzeltileceğini söyler.
//
// NOT: bunlar belge/kod tutarlılığı denetimleridir; gerçek tarayıcıda uygulamanın çalışmasının yerini tutmaz.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APP_MODULES, LIBRARY_MODULES } from "./uygulama_kaynagi.mjs";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TEST_DIR, "..");

let failures = 0;
let checks = 0;
function check(name, cond, detail) {
  checks++;
  if (!cond) {
    failures++;
    console.error(`FAIL: ${name}`);
    if (detail !== undefined) console.error(`      ${String(detail).slice(0, 900)}`);
  }
}

const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const readRaw = (rel) => (exists(rel) ? fs.readFileSync(path.join(ROOT, rel), "utf8") : "");
const read = (rel) => readRaw(rel).replace(/^﻿/, "").replace(/\r\n?/g, "\n");
const uniq = (a) => [...new Set(a)];
const flat = (t) => t.replace(/\s+/g, " ").trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const json = (v) => JSON.stringify(v);
const missing = (want, got) => want.filter((x) => !got.includes(x));
const sameSet = (want, got) => missing(want, got).length === 0 && missing(got, want).length === 0;
const diffText = (want, got) => `eksik: ${missing(want, got).join(", ") || "-"}; fazla: ${missing(got, want).join(", ") || "-"}`;

// ---- Ayrıştırıcılar (12. bölümde kendileri de sınanıyor) -----------------------------------------------------------------

// Kod blokları (``` ... ```) boşaltılır; satır numaraları korunur.
function stripFences(text) {
  let inFence = false;
  return text
    .split("\n")
    .map((l) => {
      if (l.startsWith("```")) {
        inFence = !inFence;
        return "";
      }
      return inFence ? "" : l;
    })
    .join("\n");
}

// Kod bloğu dışındaki başlıklar: [{ level, title, line }].
function headings(text) {
  const out = [];
  stripFences(text)
    .split("\n")
    .forEach((l, i) => {
      const m = /^(#{1,6}) +(.+?)\s*$/.exec(l);
      if (m) out.push({ level: m[1].length, title: m[2], line: i });
    });
  return out;
}

// Başlığın gövdesi: başlık satırından, aynı ya da daha üst düzeyde sonraki başlığa kadar (alt başlıklar dahil). Yoksa null.
function sectionBody(text, level, title) {
  const hs = headings(text);
  const at = hs.findIndex((h) => h.level === level && h.title === title);
  if (at < 0) return null;
  const next = hs.slice(at + 1).find((h) => h.level <= level);
  return text
    .split("\n")
    .slice(hs[at].line + 1, next ? next.line : undefined)
    .join("\n");
}

// Satır içi kod aralıkları (kod blokları hariç).
const spansOf = (text) => [...stripFences(text).matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
const stripSpans = (text) => text.replace(/`[^`\n]*`/g, " ");
// Metindeki `js/<ad>.js` aralıklarının dosya adları (sırasıyla, yinelenenler dahil).
const jsSpans = (text) => [...text.matchAll(/`js\/([\w.-]+\.js)`/g)].map((m) => m[1]);

// "- " ile başlayan maddeler; girintili devam satırları öncekine eklenir (tek boşlukla).
function bulletsOf(block) {
  const out = [];
  for (const line of block.split("\n")) {
    if (/^- /.test(line)) out.push(line.slice(2).trim());
    else if (out.length && /^ {2,}\S/.test(line)) out[out.length - 1] += " " + line.trim();
  }
  return out;
}

// `| a | b |` başlıklı Markdown tablosunun gövde satırları ([hücre, ...]); başlık ya da ayırıcı satır yoksa null.
function parseTable(text, header) {
  const lines = text.split("\n");
  const head = `| ${header.join(" | ")} |`;
  const at = lines.findIndex((l) => l.trim() === head);
  if (at < 0 || !/^\|(?:\s*:?-{3,}:?\s*\|)+\s*$/.test(lines[at + 1] || "")) return null;
  const rows = [];
  for (let i = at + 2; i < lines.length && lines[i].startsWith("|"); i++) {
    rows.push(lines[i].trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim()));
  }
  return rows;
}

// Tarjan: graph = { düğüm: [komşu, ...] } -> güçlü bağlı bileşenler (her biri düğüm dizisi).
function tarjan(graph) {
  let counter = 0;
  const stack = [];
  const onStack = new Set();
  const index = {};
  const low = {};
  const out = [];
  const visit = (v) => {
    index[v] = low[v] = counter++;
    stack.push(v);
    onStack.add(v);
    for (const w of graph[v] || []) {
      if (!(w in index)) {
        visit(w);
        low[v] = Math.min(low[v], low[w]);
      } else if (onStack.has(w)) {
        low[v] = Math.min(low[v], index[w]);
      }
    }
    if (low[v] === index[v]) {
      const comp = [];
      let w;
      do {
        w = stack.pop();
        onStack.delete(w);
        comp.push(w);
      } while (w !== v);
      out.push(comp);
    }
  };
  for (const v of Object.keys(graph)) if (!(v in index)) visit(v);
  return out;
}

// Çift tırnaklı ifadeler (kod blokları ve kod aralıkları atılır, boşluklar tek boşluğa indirilir: satır sonunda bölünen ifade de
// bulunur). uneven: çift tırnak sayısı tek mi (eşsiz tırnak ayıklamayı bozar).
function quotedPhrases(text) {
  const t = flat(stripSpans(stripFences(text)));
  return { uneven: (t.match(/"/g) || []).length % 2 !== 0, phrases: [...t.matchAll(/"([^"]+)"/g)].map((m) => m[1]) };
}

// Göreli bağlantı hedefleri ([metin](hedef); #parça atılır; http(s)/mailto/# ile başlayanlar hariç).
const linkTargets = (text) =>
  uniq(
    [...flat(stripFences(text)).matchAll(/\[[^\]]+\]\(([^)\s]+)\)/g)]
      .map((m) => m[1])
      .filter((t) => !/^(https?:|mailto:|#)/.test(t))
      .map((t) => t.split("#")[0]),
  );

// ---- 1. Yapı -----------------------------------------------------------------------------------------------------------------
const ARCH = "ARCHITECTURE.md";
const rawArch = readRaw(ARCH);
const arch = read(ARCH);
const archFlat = flat(arch);
const archLines = arch.split("\n");
const hs = headings(arch);
const titlesAt = (level) => hs.filter((h) => h.level === level).map((h) => h.title);
const spans = spansOf(arch);

check(`${ARCH} var ve içi dolu (>= 2000 karakter)`, arch.length >= 2000, `${ARCH} bulunamadı ya da çok kısa (${arch.length} karakter)`);
check(`${ARCH}: tek bir H1 var: "Architecture of Mushaf"`, json(titlesAt(1)) === json(["Architecture of Mushaf"]), `bulunan H1: ${titlesAt(1).join(" | ")}`);
const H2 = ["At a glance", "Repository map", "How a page is drawn", "Start-up", "Modules", "Data", "Offline support", "Accessibility", "Tests", "Where to look"];
check(`${ARCH}: H2 başlıkları ve sırası (${H2.length} bölüm)`, json(titlesAt(2)) === json(H2), `bulunan: ${titlesAt(2).join(" | ")} -- bölüm eklendi/yeniden adlandırıldıysa bu testteki H2 listesini ve bölüme verilen göndermeleri güncelleyin`);
const H3 = ["Dependency rules", "Shared state and rendering", "Interface language", "Adding a module"];
check(`${ARCH}: H3 başlıkları ve sırası`, json(titlesAt(3)) === json(H3), `bulunan: ${titlesAt(3).join(" | ")}`);
{
  const at = (title) => hs.findIndex((h) => h.level === 2 && h.title === title);
  const inside = hs.slice(at("Modules") + 1, at("Data")).filter((h) => h.level === 3).map((h) => h.title);
  check(`${ARCH}: ${H3.length} H3 başlığı da "Modules" bölümünün içinde`, at("Modules") >= 0 && json(inside) === json(H3), inside.join(" | "));
}
check(`${ARCH}: H4 ve daha derin başlık yok`, hs.every((h) => h.level <= 3));
check(`${ARCH}: kod bloğu çitleri (\`\`\`) eşli`, archLines.filter((l) => l.startsWith("```")).length % 2 === 0);
check(`${ARCH}: <= 400 satır ("short on purpose"); uzuyorsa bölümleri GELISTIRICI.md'ye taşıyın`, archLines.length <= 400, `${archLines.length} satır`);
check(`${ARCH}: sekme, CR ve satır sonu boşluğu yok; dosya tek satır sonuyla bitiyor`, !rawArch.includes("\t") && !rawArch.includes("\r") && !/[ ]+$/m.test(rawArch) && rawArch.endsWith("\n") && !rawArch.endsWith("\n\n"));
{
  const long = archLines.map((l, i) => [i + 1, [...l].length, l]).filter(([, n, l]) => n > 80 && !l.startsWith("|"));
  check(`${ARCH}: tablo dışı satırlar <= 80 sütun`, long.length === 0, long.map(([i, n]) => `satır ${i} (${n})`).join(", "));
  const odd = stripFences(arch).split("\n").map((l, i) => [i + 1, (l.match(/`/g) || []).length]).filter(([, n]) => n % 2 !== 0);
  check(`${ARCH}: her satırda çift sayıda ters tırnak (hiçbir kod aralığı satır sonuna taşmıyor; ayrıştırıcı buna güveniyor)`, odd.length === 0, odd.map(([i]) => `satır ${i}`).join(", "));
}
{
  const body = sectionBody(arch, 2, "Repository map") || "";
  const rows = parseTable(body, ["Path", "What it holds"]) || [];
  check(`"Repository map": tablo var (| Path | What it holds |), >= 10 satır`, rows.length >= 10 && rows.every((r) => r.length === 2), `${rows.length} satır`);
  const mapSpans = rows.flatMap((r) => spansOf(r[0]));
  const entries = fs.readdirSync(ROOT, { withFileTypes: true });
  const dirs = entries.filter((d) => d.isDirectory() && d.name !== ".git" && d.name !== "node_modules").map((d) => `${d.name}/`);
  const topFiles = entries.filter((d) => d.isFile() && /\.(html|js|json)$/.test(d.name)).map((d) => d.name);
  const lacking = [...dirs, ...topFiles].filter((e) => !mapSpans.some((s) => s === e || (e.endsWith("/") && s.startsWith(e))));
  check(`"Repository map": kökteki her klasör (${dirs.join(" ")}) ve .html/.js/.json dosyası (${topFiles.join(" ")}) tabloda`, lacking.length === 0, `tabloda yok: ${lacking.join(", ")}`);
  const linked = linkTargets(arch);
  const rootMd = entries.filter((d) => d.isFile() && d.name.endsWith(".md") && d.name !== ARCH).map((d) => d.name);
  check(`rehber kökteki her .md belgesine (${rootMd.join(", ")}) bağlanıyor`, rootMd.length >= 7 && missing(rootMd, linked).length === 0, `bağlantısı yok: ${missing(rootMd, linked).join(", ")}`);
}

// ---- 2. Yollar ve bağlantılar ------------------------------------------------------------------------------------------------
const PATH_PREFIXES = ["js/", "css/", "data/", "test/", "tools/", "vendor/", "fonts/", "audio/", "icons/", ".github/"];
const ROOT_FILES = fs.readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isFile()).map((d) => d.name);
const looksLikePath = (s) =>
  !/[\s*<>{}$|()#"']/.test(s) && (PATH_PREFIXES.some((p) => s.startsWith(p)) || ROOT_FILES.includes(s) || /^[\w-]+\.(html|js|json|md|yml|css|mjs|py)$/.test(s));
const pathSpans = uniq(spans.filter(looksLikePath));
check(`ters tırnaklı depo yolları ayrıştırılıyor (>= 60 farklı yol; bulunan ${pathSpans.length})`, pathSpans.length >= 60);
check(`ters tırnakla anılan her depo yolu var`, pathSpans.every(exists), pathSpans.filter((p) => !exists(p)).join(", "));
{
  const bad = linkTargets(arch).filter((t) => !exists(t));
  check(`göreli bağlantıların hedefleri var (${linkTargets(arch).length} hedef)`, linkTargets(arch).length >= 7 && bad.length === 0, bad.join(", "));
}

// ---- 3. "Modules": gruplar ---------------------------------------------------------------------------------------------------
const JS_FILES = fs.readdirSync(path.join(ROOT, "js")).filter((f) => f.endsWith(".js")).sort();
const SRC = Object.fromEntries(JS_FILES.map((f) => [f, read(`js/${f}`)]));
const modulesBody = sectionBody(arch, 2, "Modules") || "";
const groups = bulletsOf(modulesBody.split(/^### /m)[0])
  .map((b) => /^\*\*(.+?)\*\*\s*(.*)$/.exec(b))
  .filter(Boolean)
  .map((m) => ({ title: m[1].replace(/[:.]$/, ""), mods: jsSpans(m[2]) }));
const GROUPS = ["Entry and shared parts", "Page and navigation", "Panels and modals", "Audio and memorization", "Standalone library modules"];
check(`"Modules": beş grup bu sırayla sayılmış: ${GROUPS.join(" / ")}`, json(groups.map((g) => g.title)) === json(GROUPS), groups.map((g) => g.title).join(" | "));
{
  const listed = groups.flatMap((g) => g.mods);
  check(`"Modules": js/ altındaki ${JS_FILES.length} dosyanın her biri gruplarda var ve yalnız bir grupta`, sameSet(JS_FILES, listed) && listed.length === uniq(listed).length, `${diffText(JS_FILES, listed)}; birden çok grupta: ${uniq(listed.filter((m, i) => listed.indexOf(m) !== i)).join(", ") || "-"}`);
  const lib = groups.find((g) => g.title === "Standalone library modules");
  check(`"Modules": "Standalone library modules" grubu = test/uygulama_kaynagi.mjs LIBRARY_MODULES`, !!lib && sameSet(LIBRARY_MODULES, lib.mods), lib ? diffText(LIBRARY_MODULES, lib.mods) : "grup yok");
  check(`"Modules": öteki dört grup = APP_MODULES`, sameSet(APP_MODULES, groups.filter((g) => g.title !== "Standalone library modules").flatMap((g) => g.mods)), diffText(APP_MODULES, groups.filter((g) => g.title !== "Standalone library modules").flatMap((g) => g.mods)));
}

// ---- 4. Bağımlılık kuralları: gerçek içe aktarma grafiği ---------------------------------------------------------------------
const IMPORT_RE = /^import\s*\{[^}]*\}\s*from\s*"\.\/([\w.-]+\.js)";/gm;
const graph = Object.fromEntries(JS_FILES.map((f) => [f, uniq([...SRC[f].matchAll(IMPORT_RE)].map((m) => m[1]))]));
const depBody = sectionBody(arch, 3, "Dependency rules") || "";
const depBullets = bulletsOf(depBody);
{
  const odd = JS_FILES.filter((f) => (SRC[f].match(/^import\b/gm) || []).length !== (SRC[f].match(IMPORT_RE) || []).length);
  check(`her import satırı tek biçimde: import { a, b } from "./x.js"; (rehber: "Imports have one form")`, odd.length === 0, odd.join(", "));
  check(`dinamik import() yok`, JS_FILES.every((f) => !/^[^/\n]*\bimport\s*\(/m.test(SRC[f])), JS_FILES.filter((f) => /^[^/\n]*\bimport\s*\(/m.test(SRC[f])).join(", "));
  check(`her import js/ altında var olan bir dosyaya gidiyor`, JS_FILES.every((f) => graph[f].every((t) => JS_FILES.includes(t))), JS_FILES.flatMap((f) => graph[f].filter((t) => !JS_FILES.includes(t)).map((t) => `${f}->${t}`)).join(", "));
  check(`hiçbir modül kendini içe aktarmıyor`, JS_FILES.every((f) => !graph[f].includes(f)));
}
check(`state.js ve html.js hiçbir modülü içe aktarmıyor (rehber: "import nothing")`, graph["state.js"].length === 0 && graph["html.js"].length === 0, `state.js: ${graph["state.js"]}; html.js: ${graph["html.js"]}`);
check(`hiçbir modül app.js'i içe aktarmıyor (rehber: "No module imports js/app.js")`, JS_FILES.every((f) => !graph[f].includes("app.js")), JS_FILES.filter((f) => graph[f].includes("app.js")).join(", "));
{
  const bad = LIBRARY_MODULES.flatMap((f) => graph[f].filter((t) => t !== "html.js" && !LIBRARY_MODULES.includes(t)).map((t) => `${f}->${t}`));
  check(`kütüphane modülleri yalnız html.js'i ve başka kütüphane modüllerini içe aktarıyor (rehber: "never imports an application module, except js/html.js")`, bad.length === 0, bad.join(", "));
}
{
  const cycles = tarjan(graph).filter((c) => c.length > 1);
  check(`içe aktarma grafiğinde tam bir döngü (güçlü bağlı bileşen) var (rehber: "the import cycle")`, cycles.length === 1, cycles.map((c) => c.sort().join(",")).join(" | "));
  const bullet = depBullets.find((b) => /not layered/.test(b)) || "";
  // Üyeleri sayan cümle ("The modules in that import cycle are ..."); maddenin devamı state.js/html.js'i de anar.
  const named = jsSpans(bullet.split(/\.\s+A cycle is safe/)[0]);
  check(`"Dependency rules": döngü maddesi ("not layered", "A cycle is safe") var ve sayılan modüller gerçek döngüyle aynı (${cycles[0] ? cycles[0].length : 0} modül)`, bullet.includes("A cycle is safe") && cycles.length === 1 && sameSet(cycles[0], named), cycles.length === 1 ? diffText(cycles[0], named) : "döngü sayısı 1 değil");
  check(`döngüdeki her modül bir uygulama modülü`, cycles.length === 1 && cycles[0].every((m) => APP_MODULES.includes(m)));
  check(`"Dependency rules": yükleme sırası kuralı yazılı ("never read a name imported from another application module")`, flat(bullet).includes("never read a name imported from another application module"));
}
check(`"Dependency rules": her kural maddesi var (state/html, library, app.js, döngü, import-export biçimi)`, depBullets.length === 5 && /import nothing/.test(depBody) && /never imports an application module/.test(depBody) && /No module imports/.test(depBody) && /Imports have one form/.test(depBody), `${depBullets.length} madde`);
{
  // Kuralların adını verdiği modüller de doğru olmalı (kural doğru, ama yanlış modüle bağlanmış olabilir).
  const leaf = depBullets.find((b) => /import nothing/.test(b)) || "";
  check(`"Dependency rules": "import nothing" maddesi tam olarak js/state.js ve js/html.js'i anıyor (ikisi de gerçekten hiçbir şey içe aktarmıyor)`, sameSet(["state.js", "html.js"], jsSpans(leaf)) && jsSpans(leaf).every((f) => graph[f] && graph[f].length === 0), jsSpans(leaf).join(", "));
  const lib = depBullets.find((b) => /never imports an application module/.test(b)) || "";
  const except = (/except `js\/([\w.-]+\.js)`/.exec(lib) || [])[1];
  const usedApp = uniq(LIBRARY_MODULES.flatMap((f) => graph[f]).filter((t) => APP_MODULES.includes(t)));
  check(`"Dependency rules": kütüphane modüllerinin içe aktardığı tek uygulama modülü, maddenin istisnası olan js/${except}`, !!except && sameSet([except], usedApp), `istisna: ${except}; kütüphane modüllerinin aldığı uygulama modülleri: ${usedApp.join(", ")}`);
}
{
  const exportLines = (s) => (s.match(/^export\b/gm) || []).length;
  const known = (s) => (s.match(/^export\s*\{[^}]*\};?/gm) || []).length + (s.match(/^export\s+(?:async\s+)?(?:function\s*\*?|const|let|var|class)\s+[A-Za-z_$][\w$]*/gm) || []).length;
  const odd = JS_FILES.filter((f) => exportLines(SRC[f]) !== known(SRC[f]));
  check(`dışa aktarma yalnız iki biçimde: bildirimin önünde "export" ya da tek "export { a, b };" bloğu`, odd.length === 0, odd.join(", "));
  check(`default ve star ihracı yok (rehber: "Default and star exports are not supported")`, JS_FILES.every((f) => !/^export\s+(default\b|\*)/m.test(SRC[f])), JS_FILES.filter((f) => /^export\s+(default\b|\*)/m.test(SRC[f])).join(", "));
  const blocks = JS_FILES.filter((f) => /^export\s*\{/m.test(SRC[f]));
  const several = blocks.filter((f) => (SRC[f].match(/^export\s*\{/gm) || []).length > 1);
  const notLast = blocks.filter((f) => {
    const all = [...SRC[f].matchAll(/^export\s*\{[^}]*\};?/gm)];
    return SRC[f].slice(all[all.length - 1].index + all[all.length - 1][0].length).trim() !== "";
  });
  check(`dosya başına en fazla bir "export { ... }" bloğu ve (${blocks.length} dosyada) dosyanın son ifadesi`, blocks.length >= 10 && several.length === 0 && notLast.length === 0, `birden çok: ${several.join(", ") || "-"}; sonda değil: ${notLast.join(", ") || "-"}`);
}
check(`rehber, test/modul_siniri_test.mjs'in bu kuralları denetlediğini söylüyor ve o test var, kuralların anahtar sözcüklerini içeriyor`, exists("test/modul_siniri_test.mjs") && depBody.includes("`test/modul_siniri_test.mjs`") && ["APP_MODULES", "LIBRARY_MODULES", "app.js", "html.js", "state.js", "Tarjan"].every((w) => read("test/modul_siniri_test.mjs").includes(w)));

// ---- 5. Başlangıç ------------------------------------------------------------------------------------------------------------
const indexHtml = read("index.html");
const appJs = SRC["app.js"] || "";
{
  const tags = [...indexHtml.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]);
  const srcOf = (a) => (/src="([^"]+)"/.exec(a) || [])[1];
  const classic = tags.filter((a) => !/type="module"/.test(a)).map(srcOf);
  const modules = tags.filter((a) => /type="module"/.test(a)).map(srcOf);
  check(`index.html: üç klasik betik, üçü de vendor/ altında ve var (HarfBuzz, HarfBuzz sarmalayıcı, WOFF2 çözücü)`, classic.length === 3 && classic.every((s) => s && s.startsWith("vendor/") && exists(s)), classic.join(", "));
  const words = { 1: "one", 2: "two", 3: "three", 4: "four", 5: "five" };
  check(`rehber klasik betik sayısını doğru yazıyor ("${words[classic.length]} classic scripts")`, archFlat.includes(`${words[classic.length]} classic scripts`), `index.html'de ${classic.length} klasik betik var`);
  const lastIsModule = /type="module"/.test(tags[tags.length - 1] || "");
  check(`index.html: tek modül betiği js/app.js ve klasik betiklerden SONRA geliyor`, json(modules) === json(["js/app.js"]) && lastIsModule, modules.join(", "));
}
{
  const declared = [...appJs.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  check(`app.js yalnız main ve registerServiceWorker bildiriyor (rehber: "Apart from registerServiceWorker(), js/app.js contains nothing else")`, sameSet(["main", "registerServiceWorker"], declared), declared.join(", "));
  check(`app.js dosya sonunda main() ve registerServiceWorker() çağrılıyor`, /^main\(\);$/m.test(appJs) && /^registerServiceWorker\(\);$/m.test(appJs));
  check(`app.js: HarfBuzz+yazı tipi ve veri dosyaları Promise.all ile paralel yükleniyor`, /Promise\.all\(\[/.test(appJs) && /loadHarfBuzzAndFont\(\)/.test(appJs) && /loadJSON\("data\//.test(appJs));
  check(`app.js: veriler state'e yazılıyor, arama tabloları kuruluyor, LineRenderer yaratılıyor, ilk sayfa showPage ile gösteriliyor, yükleme iletisi gizleniyor`, /state\.mushaf = /.test(appJs) && /buildPageLookups\(\)/.test(appJs) && /new LineRenderer\(/.test(appJs) && /await showPage\(/.test(appJs) && /els\.loading\.classList\.add\("hidden"\)/.test(appJs));
  const setups = APP_MODULES.filter((f) => f !== "app.js").flatMap((f) => [...SRC[f].matchAll(/^(?:export\s+)?(?:async\s+)?function\s+(setup[A-Z]\w*)/gm)].map((m) => m[1]));
  check(`app.js, uygulama modüllerinin tüm setup* işlevlerini (${setups.length}) çağırıyor`, setups.length >= 5 && setups.every((n) => new RegExp(`\\b${n}\\(`).test(appJs)), setups.filter((n) => !new RegExp(`\\b${n}\\(`).test(appJs)).join(", "));
  check(`app.js setupArama'ya gezinti işlevlerini veriyor (rehber: "setupArama is handed the navigation functions")`, /setupArama\(\{[\s\S]*?nav:\s*\{[^}]*goToAyah/.test(appJs));
}

// ---- 6. Veri tablosu ---------------------------------------------------------------------------------------------------------
const dataRows = parseTable(sectionBody(arch, 2, "Data") || "", ["Data", "Content", "Loaded", "Made by"]);
check(`"Data": tablo var (| Data | Content | Loaded | Made by |), >= 10 satır, her satır 4 hücreli`, !!dataRows && dataRows.length >= 10 && dataRows.every((r) => r.length === 4), dataRows ? `${dataRows.length} satır` : "tablo bulunamadı");
const entries = (dataRows || []).map(([data, , loaded, madeBy]) => ({ data: spansOf(data), loaded, madeBy, tools: spansOf(madeBy).filter((s) => /^tools\/[\w.-]+\.py$/.test(s)) }));
const appJson = [...appJs.matchAll(/loadJSON\("(data\/[^"]+)"\)/g)].map((m) => m[1]);
{
  const onDisk = fs.readdirSync(path.join(ROOT, "data"), { withFileTypes: true }).map((d) => (d.isDirectory() ? `data/${d.name}/` : `data/${d.name}`));
  const inTable = entries.flatMap((e) => e.data);
  check(`"Data": data/ altındaki her dosya ve klasör (${onDisk.length}) tabloda tam bir kez geçiyor`, sameSet(onDisk, inTable) && inTable.length === uniq(inTable).length, diffText(onDisk, inTable));
  const startup = entries.filter((e) => e.loaded === "start-up").flatMap((e) => e.data);
  check(`"Data": "start-up" satırları = app.js'in loadJSON("data/...") listesi (${appJson.length} dosya)`, appJson.length >= 10 && sameSet(appJson, startup), diffText(appJson, startup));
}
const toolScripts = fs.readdirSync(path.join(ROOT, "tools")).filter((f) => f.endsWith(".py")).map((f) => `tools/${f}`).sort();
const mentions = (src, entry) => new RegExp(`(?<![\\w-])${escapeRe(entry.replace(/\/$/, "").split("/").pop())}`).test(src);
for (const e of entries) {
  const label = e.data.join(", ");
  if (e.loaded !== "start-up") {
    const m = /^`(js\/[\w.-]+\.js)`$/.exec(e.loaded);
    check(`veri satırı [${label}]: "Loaded" hücresi "start-up" ya da tek bir \`js/...\` modülü`, !!m, e.loaded);
    if (m) {
      const src = read(m[1]);
      check(`[${label}]: ${m[1]} var ve veriyi kendisi çekiyor (kaynağında yolu geçiyor)`, exists(m[1]) && e.data.every((d) => src.includes(d)), e.data.filter((d) => !src.includes(d)).join(", "));
      check(`[${label}]: app.js bunu açılışta yüklemiyor (tembel yükleme)`, e.data.every((d) => !appJson.includes(d)));
    }
  }
  if (e.tools.length) {
    for (const t of e.tools) check(`[${label}]: "Made by" betiği ${t} var ve dosyanın adını anıyor`, exists(t) && e.data.every((d) => mentions(read(t), d)), e.data.filter((d) => !mentions(read(t), d)).join(", "));
  } else {
    check(`[${label}]: betiği yok; "Made by" hücresi "QUL resource" ile başlıyor`, e.madeBy.startsWith("QUL resource"), e.madeBy);
    check(`[${label}]: hiçbir tools/*.py bu dosyayı anmıyor (rehber: betiği yok)`, toolScripts.every((t) => e.data.every((d) => !mentions(read(t), d))), toolScripts.filter((t) => e.data.some((d) => mentions(read(t), d))).join(", "));
  }
}
check(`tools/ altındaki her betik (${toolScripts.join(", ")}) rehberde ters tırnakla anılıyor`, toolScripts.length >= 4 && toolScripts.every((t) => spans.includes(t)), missing(toolScripts, spans).join(", "));

// ---- 7. sw.js, CI, test koşucusu ---------------------------------------------------------------------------------------------
const sw = read("sw.js");
const offlineBody = sectionBody(arch, 2, "Offline support") || "";
{
  const prefix = (/const CACHE_PREFIX = "([^"]+)"/.exec(sw) || [])[1];
  const cacheName = (kind) => {
    const m = new RegExp(`const ${kind}_CACHE = CACHE_PREFIX \\+ "([^"]+)"`).exec(sw);
    return prefix && m ? prefix + m[1] : null;
  };
  for (const kind of ["AUDIO", "SHELL", "DATA"]) {
    const name = cacheName(kind);
    check(`sw.js: ${kind}_CACHE adı okunabiliyor ve rehber onu aynen yazıyor (${name}); ad değiştiyse "Offline support" bölümünü güncelleyin`, !!name && spans.includes(name), `sw.js adı: ${name}`);
    check(`rehber ${kind}_CACHE tanımlayıcısını ters tırnakla anıyor ve sw.js'te tanımlı`, spans.includes(`${kind}_CACHE`) && new RegExp(`\\bconst ${kind}_CACHE\\b`).test(sw));
  }
  const host = (/const AUDIO_HOST = "([^"]+)"/.exec(sw) || [])[1];
  check(`sw.js: AUDIO_HOST = audio-cdn.tarteel.ai; rehber onu anıyor, js/playback.js ses adreslerini oradan kuruyor`, host === "audio-cdn.tarteel.ai" && spans.includes(host) && read("js/playback.js").includes(`https://${host}/`), `AUDIO_HOST: ${host}`);
}
{
  const strategy = (re) => (offlineBody.match(re) ? true : false);
  const bullets = bulletsOf(offlineBody).map((b) => /^\*\*(.+?)\*\*\s*(.*)$/.exec(b)).filter(Boolean).map((m) => ({ title: m[1], text: m[2] }));
  const by = (t) => (bullets.find((b) => b.title.startsWith(t)) || { text: "" }).text;
  check(`"Offline support": üç önbellek maddesi var (Audio, App shell, Data)`, bullets.length === 3 && ["Audio", "App shell", "Data"].every((t) => by(t) !== ""), bullets.map((b) => b.title).join(" | "));
  check(`rehber: ses önce önbellekten (cache first), kabuk önce ağdan (network first), veri önce önbellekten ve yenilenmeden; sw.js'te üç dal buna uyuyor`, /cache first/.test(by("Audio")) && /network first/.test(by("App shell")) && /cache first/.test(by("Data")) && /never refreshed/.test(by("Data")) && /url\.hostname === AUDIO_HOST[\s\S]{0,400}?cacheFirstForever\(request, AUDIO_CACHE/.test(sw) && /pathname\.includes\("\/data\/"\)[\s\S]{0,200}?cacheFirstForever\(request, DATA_CACHE/.test(sw) && /event\.respondWith\(networkFirstShell\(request\)\)/.test(sw));
  check(`rehberin "Offline support" bölümü bu stratejileri anlatıyor (strateji sözcükleri bölümde geçiyor)`, strategy(/cache first/) && strategy(/network first/));
  // İşleyicinin gövdesi: `self.addEventListener("<ad>", ...` satırından, satır başındaki ilk `});`ya kadar (aradaki işlev
  // bildirimleri, örneğin warmUpSurahHeaders, işleyiciye ait sayılmaz).
  const block = (name) => {
    const at = sw.indexOf(`addEventListener("${name}"`);
    const end = sw.indexOf("\n});", at);
    return at < 0 ? "" : sw.slice(at, end < 0 ? undefined : end);
  };
  check(`sw.js: kurulumda SHELL_CACHE ve DATA_CACHE dolduruluyor (rehber: "downloaded at install")`, /caches\.open\(SHELL_CACHE\)/.test(block("install")) && /caches\.open\(DATA_CACHE\)/.test(block("install")));
  check(`sw.js: etkinleşmede sure başlıkları DATA_CACHE'e ısıtılıyor (rehber: "warmed up in the background after activation")`, /warmUpSurahHeaders\(\)/.test(block("activate")) && /async function warmUpSurahHeaders\(\) \{\s*const cache = await caches\.open\(DATA_CACHE\)/.test(sw) && /data\/surah-headers\//.test(sw));
  check(`sw.js: etkinleşmede yalnız CACHE_PREFIX'li ve güncel olmayan önbellekler siliniyor; AUDIO_CACHE güncel kümede (rehber: "must not reach it")`, /CURRENT_CACHES = new Set\(\[[^\]]*AUDIO_CACHE/.test(sw) && /startsWith\(CACHE_PREFIX\) && !CURRENT_CACHES\.has\(name\)/.test(block("activate")));
  check(`sw.js: AUDIO_CACHE satırında "ASLA değiştirmeyin" uyarısı var (rehber: "Never change this cache's name")`, /const AUDIO_CACHE = .*ASLA değiştirmeyin/.test(sw) && /Never change this cache's name/.test(by("Audio")));
  check(`sw.js: kota azalınca en eski ses kayıtları siliniyor (trimAudioCache AUDIO_CACHE için çağrılıyor); Range istekleri ele alınıyor`, /function trimAudioCache\(/.test(sw) && /cacheName === AUDIO_CACHE[\s\S]{0,120}trimAudioCache\(/.test(sw) && /function respondToRange\(/.test(sw) && /Range/.test(offlineBody));
  const precache = (/const PRECACHE_URLS = \[([\s\S]*?)\n\];/.exec(sw) || [])[1] || "";
  const precached = [...precache.matchAll(/^\s*"([^"]+)",/gm)].map((m) => m[1]);
  const startup = entries.filter((e) => e.loaded === "start-up").flatMap((e) => e.data);
  check(`sw.js: PRECACHE_URLS okunabiliyor (${precached.length} adres) ve her "start-up" veri dosyasını içeriyor (rehber: "the core reading data is downloaded at install")`, precached.length >= 30 && missing(startup, precached).length === 0, missing(startup, precached).join(", "));
  check(`rehber, test/sw_test.mjs'in PRECACHE_URLS eksiğini yakaladığını söylüyor ve o test PRECACHE_URLS'a bakıyor`, exists("test/sw_test.mjs") && read("test/sw_test.mjs").includes("PRECACHE_URLS") && offlineBody.includes("`test/sw_test.mjs`"));
}
{
  const wf = read(".github/workflows/test.yml");
  check(`CI: .github/workflows/test.yml her çekme isteğinde ve main'e her push'ta \`npm test\` çalıştırıyor (rehber: "every pull request and on every push to main")`, /^on:[\s\S]*?^\s+push:\s*\n\s+branches: \[main\]/m.test(wf) && /^\s+pull_request:/m.test(wf) && /run: npm test/.test(wf) && archFlat.includes("on every pull request and on every push to `main`"));
  const runner = read("test/run_all.mjs");
  const pkg = JSON.parse(read("test/package.json") || "{}");
  check(`test/run_all.mjs her *_test.mjs dosyasını ayrı süreçte çalıştırıyor, package.json "test" betiği onu çağırıyor (rehber: "runs every test/*_test.mjs file in its own Node process")`, /const SUFFIX = "_test\.mjs"/.test(runner) && (pkg.scripts || {}).test === "node run_all.mjs" && archFlat.includes("runs every `test/*_test.mjs` file in its own Node process"));
}

// ---- 8. Erişilebilirlik ------------------------------------------------------------------------------------------------------
{
  const accBody = sectionBody(arch, 2, "Accessibility") || "";
  const accMods = uniq([...accBody.matchAll(/`js\/([\w.-]+\.js)`/g)].map((m) => m[1]));
  check(`"Accessibility": >= 7 modül anılıyor (bulunan ${accMods.length})`, accMods.length >= 7, accMods.join(", "));
  for (const f of accMods) {
    const importers = JS_FILES.filter((g) => graph[g] && graph[g].includes(f));
    check(`js/${f}: var ve başka bir modül tarafından içe aktarılıyor (ölü modül anlatılmıyor)`, JS_FILES.includes(f) && importers.length >= 1, `içe aktaran: ${importers.join(", ") || "yok"}`);
  }
  check(`#nav-announcer: index.html'de id olarak var, js/state.js onu els'e alıyor, js/announce.js onun üzerine yazıyor; rehber anıyor`, /id="nav-announcer"/.test(indexHtml) && /getElementById\("nav-announcer"\)/.test(SRC["state.js"]) && /els\.navAnnouncer\.textContent/.test(SRC["announce.js"]) && spans.includes("#nav-announcer"));
  check(`#ayah-nav: index.html'de id olarak var, js/state.js onu els'e alıyor, js/ayah-nav.js kullanıyor; rehber anıyor`, /id="ayah-nav"/.test(indexHtml) && /getElementById\("ayah-nav"\)/.test(SRC["state.js"]) && /els\.ayahNav/.test(SRC["ayah-nav.js"]) && spans.includes("#ayah-nav"));
  const roving = ["sekme-gezintisi.js", "liste-gezintisi.js", "izgara-gezintisi.js"];
  check(`rehberin "roving tabindex" modülleri (${roving.join(", ")}) gerçekten tabindex yönetiyor`, roving.every((f) => /tabindex/i.test(SRC[f])) && /roving tabindex/.test(accBody), roving.filter((f) => !/tabindex/i.test(SRC[f])).join(", "));
  check(`js/modal-odak.js: odak içeri alınıyor, Tab içeride tutuluyor (Shift+Tab dahil)`, /"Tab"/.test(SRC["modal-odak.js"]) && /shiftKey/.test(SRC["modal-odak.js"]) && /\.focus\(/.test(SRC["modal-odak.js"]));
}

// ---- 9. Ad çapaları ----------------------------------------------------------------------------------------------------------
{
  const ANCHORS = [
    // [rehberde ters tırnaklı ad, dosya, kodda aranan desen]
    ["LineRenderer", "js/render.js", /\bclass LineRenderer\b/],
    ["pageCache", "js/state.js", /\bpageCache:\s*new Map\(\)/],
    ["escapeHtml", "js/html.js", /\bexport function escapeHtml\b/],
    ["showPage", "js/page.js", /\basync function showPage\b|\bfunction showPage\b/],
    ["main()", "js/app.js", /\basync function main\(\)/],
    ["registerServiceWorker()", "js/app.js", /\bfunction registerServiceWorker\(\)/],
    ["setupArama", "js/arama.js", /\bexport function setupArama\b/],
    ["requestId", "js/state.js", /\brequestId:\s*0\b/],
    ["state", "js/state.js", /^const state = \{/m],
    ["els", "js/state.js", /^const els = \{/m],
    ["APP_MODULES", "test/uygulama_kaynagi.mjs", /export const APP_MODULES\b/],
    ["LIBRARY_MODULES", "test/uygulama_kaynagi.mjs", /export const LIBRARY_MODULES\b/],
    ["PRECACHE_URLS", "sw.js", /\bconst PRECACHE_URLS\b/],
    ["// <ezber-picker>", "js/ezber-modal.js", /^\/\/ <ezber-picker>$/m],
    ["// </ezber-picker>", "js/ezber-modal.js", /^\/\/ <\/ezber-picker>$/m],
  ];
  for (const [name, file, re] of ANCHORS) check(`"${name}": rehber ters tırnakla anıyor ve ${file} içinde var`, spans.includes(name) && re.test(read(file)), `rehberde anılıyor: ${spans.includes(name)}; kodda: ${re.test(read(file))}`);
  const goTo = (SRC["page.js"].match(/^(?:async\s+)?function goTo\w+/gm) || []).length;
  check(`"goTo*": rehber anıyor ve js/page.js'te >= 3 goTo işlevi var (bulunan ${goTo})`, spans.includes("goTo*") && goTo >= 3);
  // "Every page change goes through showPage ... the goTo* functions call it" ve "kept in a cache (pageCache)".
  const goToSegs = SRC["page.js"].split(/^(?=(?:async\s+)?function\s)/m).filter((s) => /^(?:async\s+)?function goTo\w+/.test(s));
  const callsShowPage = (s) => /\bshowPage\(|\bgoToUnitNum\(/.test(s);
  check(`js/page.js: her goTo* işlevi (${goToSegs.length}) showPage'i (ya da goToUnitNum aracılığıyla) çağırıyor (rehber: "the goTo* functions call it")`, goToSegs.length >= 6 && goToSegs.every(callsShowPage), goToSegs.filter((s) => !callsShowPage(s)).map((s) => s.split("(")[0]).join(", "));
  check(`js/page.js: çizilen sayfalar state.pageCache'te tutuluyor (rehber: "kept in a cache")`, /state\.pageCache\.get\(/.test(SRC["page.js"]) && /state\.pageCache\.set\(/.test(SRC["page.js"]));
  check(`"setup*": rehber anıyor; setupModals, setupNav, setupPlayback adları gerçek işlevler`, spans.includes("setup*") && ["setupModals", "setupNav", "setupPlayback"].every((n) => spans.includes(n) && new RegExp(`function ${n}\\(`).test(appJsModules())));
  check(`"requestId": en az bir modül state.playback.requestId'yi artırıyor (rehber: "bumped on every start, stop or advance")`, JS_FILES.some((f) => /state\.playback\.requestId \+= 1/.test(SRC[f])) && JS_FILES.some((f) => /state\.playback\.requestId !== requestId/.test(SRC[f])));
}
function appJsModules() {
  return APP_MODULES.map((f) => SRC[f] || "").join("\n");
}

// ---- 10. Bağlantılar ve alıntılanan adlar ------------------------------------------------------------------------------------
const dev = read("GELISTIRICI.md");
{
  const out = linkTargets(arch);
  for (const t of ["CONTRIBUTING.md", "GELISTIRICI.md", "README.md", "README.tr.md", "TEST_FOYU.md", "VERI_KAYNAKLARI.md", "THIRD_PARTY_NOTICES.md"]) check(`${ARCH} -> ${t} bağlantısı var`, out.includes(t));
  for (const doc of ["CONTRIBUTING.md", "GELISTIRICI.md", "README.md", "README.tr.md"]) check(`${doc} -> ${ARCH} bağlantısı var (rehber bulunabilsin)`, linkTargets(read(doc)).includes(ARCH), `${doc} içine [${ARCH}](${ARCH}) bağlantısı ekleyin`);
}
{
  const UI_NAMES = ["Konu Fihristi", "Sure Bilgisi", "Ezber"];
  const asWord = (label) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(label)}(?![\\p{L}\\p{N}])`, "u");
  const appText = [indexHtml, ...Object.values(SRC)].join("\n");
  check(`rehberde anılan arayüz adları (${UI_NAMES.join(", ")}) uygulamada (index.html, js/) var`, UI_NAMES.every((n) => asWord(n).test(appText)), UI_NAMES.filter((n) => !asWord(n).test(appText)).join(", "));
  const ALLOW = ["start-up", "Loaded"];
  const { uneven, phrases } = quotedPhrases(arch);
  check(`${ARCH}: çift tırnaklar eşli (alıntılanan adlar ayıklanabiliyor)`, !uneven);
  const known = [...hs.map((h) => h.title), ...headings(dev).map((h) => h.title), ...UI_NAMES, ...ALLOW];
  const unknown = uniq(phrases).filter((p) => !known.includes(p));
  check(`rehberde alıntılanan her ad (${uniq(phrases).length} farklı) bu rehberin ya da GELISTIRICI.md'nin bir başlığı, bir arayüz adı ya da izinli sözcük`, uniq(phrases).length >= 12 && unknown.length === 0, `bilinmeyen: ${unknown.join(" | ") || "-"} (alıntı sayısı ${uniq(phrases).length})`);
  const devQuoted = uniq(phrases).filter((p) => headings(dev).some((h) => h.title === p));
  check(`rehber GELISTIRICI.md'ye >= 4 bölüm adıyla gönderme yapıyor (${devQuoted.join(", ")})`, devQuoted.length >= 4);
}

// ---- 11. İngilizce metin İngilizce -------------------------------------------------------------------------------------------
// katki_belgeleri_test.mjs'teki süzgeçle aynı: kod aralığı, tırnaklı bölüm adı, arayüz adı ve adresler atıldıktan sonra Türkçe harf (ğ ı İ ş)
// ya da Türkçe işlev sözcüğü kalmamalı.
const STOP = ["ve", "bir", "için", "ile", "değil", "olan", "gibi", "veya", "ise", "bu", "şu", "kadar", "çok", "daha", "ama", "fakat", "ancak", "hem", "mı", "mi", "mu", "mü", "sonra", "önce", "yani", "olarak", "ayrıca", "yalnızca", "henüz", "hiç", "vardır", "yoktur", "ayet", "ayeti", "tefsir", "kelime", "konu", "sayfa", "cüz", "kullanıcı", "kullanıcılar", "belge", "uygulama"];
const NAMES = ["Konu Fihristi", "Sure Bilgisi", "Arama", "Ezber", "Sure"].sort((a, b) => b.length - a.length);
const asWordG = (label) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(label)}(?![\\p{L}\\p{N}])`, "gu");
function leaks(raw) {
  let t = stripFences(raw).replace(/`[^`\n]*`/g, " ").replace(/\]\([^)\s]*\)/g, "] ").replace(/https?:\/\/\S+/g, " ");
  t = flat(t).replace(/"[^"]*"/g, " ");
  for (const n of NAMES) t = t.replace(asWordG(n), " ");
  const tokens = t.toLowerCase().match(/[a-zçğıöşüâîû']+/g) || [];
  return { letters: uniq(t.match(/[ğĞıİşŞ]/g) || []), words: uniq(tokens.filter((w) => STOP.includes(w))), hits: tokens.filter((w) => STOP.includes(w)).length };
}
{
  const r = leaks(arch);
  check(`${ARCH}: İngilizce metinde Türkçe harf (ğ ı İ ş) ve Türkçe işlev sözcüğü yok (kod aralığı, tırnaklı bölüm adı, arayüz adı ve adresler hariç)`, r.letters.length === 0 && r.words.length === 0, `harfler: ${r.letters.join(" ")}; sözcükler: ${r.words.join(", ")} -- çevrilmemiş bir cümle olabilir; Türkçe bölüm adı çift tırnak içine alınır`);
  const trHits = leaks(read("GELISTIRICI.md")).hits;
  check(`İngilizce metin denetimi vakumlu değil: aynı süzgeç Türkçe GELISTIRICI.md'de ${trHits} Türkçe sözcük buluyor (>= 50)`, trHits >= 50);
}

// ---- 12. Yardımcıların kendi sınamaları --------------------------------------------------------------------------------------
{
  const sorted = (cs) => cs.map((c) => [...c].sort().join("")).sort();
  check(`tarjan: 3'lü döngü + dışarıdan gelen + tek düğüm -> yalnız bir 3'lü bileşen`, json(sorted(tarjan({ A: ["B"], B: ["C"], C: ["A"], D: ["A"], E: [] }).filter((c) => c.length > 1))) === json(["ABC"]));
  check(`tarjan: iki ayrı döngü iki bileşen verir; yönlü zincir (A->B->C) döngü vermez`, tarjan({ A: ["B"], B: ["A"], C: ["D"], D: ["C"] }).filter((c) => c.length > 1).length === 2 && tarjan({ A: ["B"], B: ["C"], C: [] }).filter((c) => c.length > 1).length === 0);
  const doc = "# T\n\ntext\n\n```\n# not a heading\n## nor this\n```\n\n## A\n\nbody a\n\n### A1\n\nbody a1\n\n## B\n\nbody b\n";
  check(`headings: kod bloğundaki # satırları başlık sayılmaz`, json(headings(doc).map((h) => [h.level, h.title])) === json([[1, "T"], [2, "A"], [3, "A1"], [2, "B"]]));
  check(`sectionBody: H2 gövdesi alt başlığı içerir, sonraki H2'de biter; olmayan başlık null`, /body a1/.test(sectionBody(doc, 2, "A")) && !/body b/.test(sectionBody(doc, 2, "A")) && /body b/.test(sectionBody(doc, 2, "B")) && sectionBody(doc, 2, "Z") === null && /^### A1/m.test(sectionBody(doc, 2, "A")));
  check(`spansOf: kod aralıklarını bulur, kod bloğundakini atlar`, json(spansOf("a `x` b\n```\n`no`\n```\n`y z`")) === json(["x", "y z"]));
  const list = "- **G1:** a `js/x.js`\n  and `js/y.js`\n- **G2:** b\n\ntext\n- plain";
  check(`bulletsOf: girintili devam satırı önceki maddeye eklenir, boş satırdan sonraki yeni madde ayrı olur`, json(bulletsOf(list)) === json(["**G1:** a `js/x.js` and `js/y.js`", "**G2:** b", "plain"]));
  const table = "x\n\n| A | B |\n| --- | --- |\n| `a` | b |\n| `c` | d |\n\nafter";
  check(`parseTable: başlık ve ayırıcıyı atlar, satırları hücrelere böler; başlık uymazsa null`, json(parseTable(table, ["A", "B"])) === json([["`a`", "b"], ["`c`", "d"]]) && parseTable(table, ["A", "C"]) === null && parseTable("| A | B |\nno separator\n", ["A", "B"]) === null);
  const q = quotedPhrases('see "A b" and `x "no"` and "C\n  d"\n```\n"fenced"\n```');
  check(`quotedPhrases: kod aralığı/bloğu atılır, satır sonunda bölünen ifade birleşir; eşsiz tırnak bildirilir`, json(q.phrases) === json(["A b", "C d"]) && q.uneven === false && quotedPhrases('one " quote').uneven === true);
  check(`linkTargets: göreli hedefleri verir, #parçayı atar; http/mailto/#-yalnız bağlantıları atlar`, json(linkTargets("[a](A.md) [b](B.md#x) [c](https://x.y) [d](#z) [e](mailto:q@r) [f](A.md)")) === json(["A.md", "B.md"]));
  const turk = leaks("Bu bir sayfa için yazılmıştır ve kullanıcı okur.");
  const eng = leaks('This page is drawn by the app, see "Modül haritası" and `ğ.js` and the "Ezber" modal and Ezber again, https://x.y/ğ.');
  check(`leaks: Türkçe cümleyi yakalar, İngilizce cümlede (tırnaklı ad, kod aralığı, arayüz adı, adres atılınca) hiçbir şey bulmaz`, turk.words.length >= 4 && turk.letters.includes("ı") && eng.words.length === 0 && eng.letters.length === 0, `${json(turk)} / ${json(eng)}`);
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (mimari rehber: ${ARCH} ${archLines.length - 1} satır, ${JS_FILES.length} modül, ${entries.length} veri satırı, ${pathSpans.length} depo yolu; yapı, yollar, modül grupları, içe aktarma grafiği, başlangıç, veri tablosu, sw.js, erişilebilirlik, ad çapaları, bağlantılar, İngilizce metin; ${checks} kontrol).`);
}
