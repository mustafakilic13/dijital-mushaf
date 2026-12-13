// Belgelerin birbirine bağlantılarını ve kullanıcı belgeleri (README.md İngilizce, README.tr.md Türkçe) ile geliştirici
// belgesinin (GELISTIRICI.md) ayrımını denetler.
//
// Neden: tek bir 4.000+ satırlık README, kullanıcı belgesine ve geliştirici belgesine (GELISTIRICI.md) ayrıldı; kullanıcı
// belgesi sonra iki dile ayrıldı (README.md İngilizce, GitHub'ın ilk gösterdiği; README.tr.md Türkçe). Ayrım sessizce
// bozulabilir: bölümler bir dosyadan ötekine taşınır ve bağlantılar ya da "bkz." atıfları boşa düşer; kullanıcı belgesine
// yine dosya yolları, test adları birikir ve kısa belge yeniden duvara döner; "izleme yok, tek dış sunucu ses sunucusu"
// cümlesi koddan ayrışır. Test altı şeyi sınar:
//   1. README.md, README.tr.md, CONTRIBUTING.md, ARCHITECTURE.md ve GELISTIRICI.md kökte var, her birinde tek bir "# " başlığı var.
//   2. Belgelerdeki (README.md, README.tr.md, CONTRIBUTING.md, ARCHITECTURE.md, GELISTIRICI.md, VERI_KAYNAKLARI.md, THIRD_PARTY_NOTICES.md,
//      TEST_FOYU.md)
//      göreli Markdown bağlantılarının hedef dosyası var; "#bağlantı"lar hedef belgede GERÇEK bir başlığa (GitHub'ın
//      bağlantı üretme kuralıyla) çözülüyor; bir belgede aynı bağlantıyı üreten iki başlık yok (bağlantı belirsizleşirdi).
//   3. GELISTIRICI.md'nin "İçindekiler" listesi, belgenin "## " başlıklarıyla aynı sırada ve aynı adda.
//   4. İki kullanıcı belgesi (aynı kurallar, bölüm adları dile göre): beklenen bölümler (lisans bölümü dahil) var,
//      GELISTIRICI.md'ye bağlanıyor, geliştirici ayrıntısı (js/ css/ test/ yolları, .mjs/.js/.css/.py dosya adları, jsdom,
//      npm...) taşımıyor, kısa kalıyor (<= 400 satır) ve geliştirici belgesinin bölümlerini tekrarlamıyor. İki belgenin
//      birbirinin çevirisi olarak tutarlılığını (sayılar, adresler, madde sayıları, arayüz etiketleri) test/readme_en_test.mjs sınar.
//      İki belge ayrıca katkı rehberine (CONTRIBUTING.md) ve GitHub'daki yeni sorun ekranına bağlanıyor; GELISTIRICI.md de
//      CONTRIBUTING.md'ye bağlanıyor (katkı belgelerinin kendi tutarlılığını test/katki_belgeleri_test.mjs sınar).
//   5. GELISTIRICI.md geliştirici belgesi (Türkçe): Türkçe kullanıcı belgesine (README.tr.md) bağlanıyor, geliştirici
//      bölümleri orada, "Lisans ve telif" bölümü orada DEĞİL (README.tr.md'de) ve ona yapılan atıfların hepsi README.tr.md'yi anıyor.
//   6. Gizlilik: iki kullanıcı belgesinin "Gizlilik" / "Privacy" bölümü ses sunucusunu anıyor; kodda (index.html, sw.js,
//      manifest.json, js/, css/) geçen dış adreslerin hepsi bilinen listede. Yeni bir dış adres çıkarsa test, belgenin
//      bilerek gözden geçirilmesini ister (uygulama o adrese istek yapıyorsa "izleme yok" cümlesi artık doğru olmayabilir).
// Başarısız olursa ileti, hangi belgenin neyi eklemesi/düzeltmesi gerektiğini söyler.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TEST_DIR, "..");

let failures = 0;
let checks = 0;
function check(name, cond, detail) {
  checks++;
  if (!cond) {
    failures++;
    console.error(`FAIL: ${name}`);
    if (detail !== undefined) console.error(`      ${String(detail).slice(0, 600)}`);
  }
}

const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const read = (rel) => (exists(rel) ? fs.readFileSync(path.join(ROOT, rel), "utf8") : "");
const listDir = (dir, re) => (exists(dir) ? fs.readdirSync(path.join(ROOT, dir)).filter((n) => re.test(n)).sort().map((n) => `${dir}/${n}`) : []);

// ---- Markdown yardımcıları ----------------------------------------------------------------
// Kod bloklarının (``` ... ```) içi başlık ya da bağlantı sayılmaz: satırlar boşaltılır (satır numaraları korunur).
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
function headings(text) {
  const out = [];
  for (const l of stripFences(text).split("\n")) {
    const m = /^(#{1,6}) +(.+?)\s*$/.exec(l);
    if (m) out.push({ level: m[1].length, text: m[2] });
  }
  return out;
}
// GitHub'ın başlık bağlantısı (anchor) kuralı: küçük harf; harf, rakam, "_", "-" ve boşluk dışındakiler atılır;
// boşluk "-" olur ("Ezber (Dinle / Oku / Yaz)" -> "ezber-dinle--oku--yaz").
function slug(title) {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, "")
    .replace(/ /g, "-");
}
// [metin](hedef) bağlantıları; satır içi kod (`...`) ve kod blokları dışında.
function links(text) {
  const t = stripFences(text).replace(/`[^`\n]*`/g, "``");
  return [...t.matchAll(/\[([^\]\n]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => ({ text: m[1], target: m[2] }));
}
// "## <başlık>" satırından bir sonraki "## " satırına kadar.
function section(text, title) {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => l.trimEnd() === `## ${title}`);
  if (at < 0) return "";
  let end = lines.length;
  for (let i = at + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      end = i;
      break;
    }
  }
  return lines.slice(at + 1, end).join("\n");
}

// Satır sayısı `wc -l` gibi sayılır (sondaki satır sonu fazladan bir satır değildir).
const nLines = (t) => t.replace(/\n$/, "").split("\n").length;

const DOCS = ["README.md", "README.tr.md", "CONTRIBUTING.md", "ARCHITECTURE.md", "GELISTIRICI.md", "VERI_KAYNAKLARI.md", "THIRD_PARTY_NOTICES.md", "TEST_FOYU.md"];
const text = Object.fromEntries(DOCS.map((d) => [d, read(d)]));

// ---- 1. Belgeler var, tek H1 ---------------------------------------------------------------
for (const d of DOCS) check(`${d}: kökte var`, exists(d) && text[d].length > 0);
for (const d of ["README.md", "README.tr.md", "CONTRIBUTING.md", "ARCHITECTURE.md", "GELISTIRICI.md"]) {
  const h1 = headings(text[d]).filter((h) => h.level === 1);
  check(`${d}: tek bir "# " başlığı var`, h1.length === 1, h1.map((h) => h.text).join(" | "));
}

// ---- 2. Bağlantılar ------------------------------------------------------------------------
check(
  "slug(): GitHub bağlantı kuralı (örnek başlıklar)",
  slug("Ezber (Dinle / Oku / Yaz)") === "ezber-dinle--oku--yaz" &&
    slug("Nasıl çalışır (mimari)") === "nasıl-çalışır-mimari" &&
    slug("PWA ve çevrimdışı önbellekleme") === "pwa-ve-çevrimdışı-önbellekleme" &&
    slug("Testler ve CI") === "testler-ve-ci" &&
    slug("License and copyright") === "license-and-copyright" &&
    slug("Keyboard and screen readers") === "keyboard-and-screen-readers",
);
{
  const deadFiles = [];
  const deadAnchors = [];
  let relLinks = 0;
  let anchorLinks = 0;
  for (const d of DOCS) {
    for (const { target } of links(text[d])) {
      if (/^(?:[a-z][a-z0-9+.-]*:)/i.test(target)) continue; // https:, mailto: ...
      relLinks++;
      const [file, anchor] = target.split("#");
      const targetDoc = file === "" ? d : file;
      const isFile = exists(targetDoc) && fs.statSync(path.join(ROOT, targetDoc)).isFile();
      if (!isFile) {
        deadFiles.push(`${d} -> ${target}`);
        continue;
      }
      if (anchor) {
        anchorLinks++;
        const known = new Set(headings(read(targetDoc)).map((h) => slug(h.text)));
        if (!/\.md$/i.test(targetDoc) || !known.has(anchor)) deadAnchors.push(`${d} -> ${target}`);
      }
    }
  }
  check(`bağlantılar: ${relLinks} göreli bağlantının hedef dosyası depoda var`, deadFiles.length === 0, `hedefi olmayan bağlantılar: ${deadFiles.join(" | ")}`);
  check(`bağlantılar: ${anchorLinks} "#bağlantı" hedef belgede bir başlığa çözülüyor`, deadAnchors.length === 0, `başlığı olmayan bağlantılar: ${deadAnchors.join(" | ")}`);
  check(`bağlantılar: kontrol vakumlu değil (göreli ${relLinks} >= 20, "#"li ${anchorLinks} >= 15)`, relLinks >= 20 && anchorLinks >= 15);
  for (const d of DOCS) {
    const slugs = headings(text[d]).map((h) => slug(h.text));
    const dup = slugs.filter((s, i) => slugs.indexOf(s) !== i);
    check(`${d}: aynı bağlantıyı üreten iki başlık yok`, dup.length === 0, `yinelenen: ${[...new Set(dup)].join(", ")}`);
  }
}

// ---- 3. GELISTIRICI.md İçindekiler ------------------------------------------------------------
const dev = text["GELISTIRICI.md"];
const devH2 = headings(dev).filter((h) => h.level === 2).map((h) => h.text);
{
  const lines = dev.split("\n");
  const at = lines.findIndex((l) => l.trim() === "**İçindekiler**");
  check('GELISTIRICI.md: "**İçindekiler**" listesi var', at >= 0);
  const toc = [];
  const stray = [];
  for (let i = at + 1; at >= 0 && i < lines.length && !lines[i].startsWith("## "); i++) {
    if (!lines[i].trim()) continue;
    const m = /^- \[(.+)\]\(#([^)]+)\)\s*$/.exec(lines[i]);
    if (m) toc.push({ title: m[1], anchor: m[2] });
    else stray.push(lines[i]);
  }
  check("GELISTIRICI.md: İçindekiler yalnızca '- [Başlık](#bağlantı)' satırlarından oluşuyor", stray.length === 0, stray.join(" | "));
  check(
    `GELISTIRICI.md: İçindekiler, belgenin ${devH2.length} "## " başlığıyla aynı sırada ve aynı adda`,
    JSON.stringify(toc.map((t) => t.title)) === JSON.stringify(devH2),
    `İçindekiler: ${toc.map((t) => t.title).join(" | ")} -- başlıklar: ${devH2.join(" | ")}`,
  );
  check("GELISTIRICI.md: İçindekiler bağlantıları başlıklarının GitHub bağlantısıyla aynı", toc.length === devH2.length && toc.every((t, i) => t.anchor === slug(devH2[i])));
}

// ---- 4. README.md ve README.tr.md: kullanıcı belgeleri ---------------------------------------------------
// İki dil, aynı kurallar; yalnız bölüm adları (ve gizlilik cümlesi) dile göre. İki belgenin birbirinin çevirisi olarak
// tutarlı kaldığını (aynı sayılar, adresler, madde sayıları...) test/readme_en_test.mjs sınar.
const USER_DOCS = [
  {
    file: "README.tr.md",
    need: ["Neler var", "Kullanım", "Klavye ve ekran okuyucu", "Çevrimdışı kullanım ve kurulum", "Gizlilik", "Bilinen sınırlar", "Geliştiriciler için", "Lisans ve telif"],
    privacy: "Gizlilik",
    privacyRe: /hesap, reklam ya da izleme yoktur/i,
  },
  {
    file: "README.md",
    need: ["Features", "Usage", "Keyboard and screen readers", "Offline use and installation", "Privacy", "Known limitations", "For developers", "License and copyright"],
    privacy: "Privacy",
    privacyRe: /there are no accounts, ads or tracking/i,
  },
];
// Kullanıcı belgesinde geliştirici ayrıntısı olmamalı. (tools/raw-data/ gibi veri klasörleri lisans bölümünde anılabilir.)
const DEV_MARKERS = [
  [/\b(?:js|css|test)\/[\w.-]+/, "js/, css/ ya da test/ yolu"],
  [/\.mjs\b/, ".mjs dosya adı"],
  [/\b[\w-]+\.(?:js|css|py)\b/, ".js/.css/.py dosya adı"],
  [/\bjsdom\b|\baxe-core\b|\bnpm\b|\bNode\.js\b/i, "geliştirme/test aracı adı"],
  [/\baria-[a-z]+\b/i, "ARIA öznitelik adı"],
];
const userDocH2 = {};
for (const { file, need } of USER_DOCS) {
  const doc = text[file];
  const h2 = headings(doc).filter((h) => h.level === 2).map((h) => h.text);
  userDocH2[file] = h2;
  const missing = need.filter((n) => !h2.includes(n));
  check(`${file}: kullanıcı belgesinin ${need.length} bölümü var`, missing.length === 0, `eksik bölümler: ${missing.join(", ")} (beklenen: ${need.join(", ")})`);
  check(`${file}: GELISTIRICI.md'ye bağlanıyor (geliştirici ayrıntısının nerede olduğu belli)`, links(doc).some((l) => l.target.split("#")[0] === "GELISTIRICI.md"));
  check(`${file}: katkı rehberine (CONTRIBUTING.md) ve GitHub'daki yeni sorun ekranına bağlanıyor`, links(doc).some((l) => l.target.split("#")[0] === "CONTRIBUTING.md") && doc.includes("https://github.com/mustafakilic13/dijital-mushaf/issues/new/choose"));
  const lineCount = nLines(doc);
  check(`${file}: kısa kalıyor (${lineCount} <= 400 satır; uzayan ayrıntı GELISTIRICI.md'ye gider)`, lineCount <= 400);
  const found = DEV_MARKERS.filter(([re]) => re.test(doc)).map(([re, why]) => `${why}: ${(re.exec(doc) || [""])[0]}`);
  check(`${file}: geliştirici ayrıntısı taşımıyor (dosya yolları, test/araç adları GELISTIRICI.md'de)`, found.length === 0, found.join(" | "));
  const dupSections = h2.filter((h) => devH2.includes(h));
  check(`${file}: GELISTIRICI.md'nin bölümlerini tekrarlamıyor (aynı adlı '## ' başlığı yok)`, dupSections.length === 0, dupSections.join(", "));
}

// ---- 5. GELISTIRICI.md: geliştirici belgesi -------------------------------------------------------
{
  // GELISTIRICI.md Türkçe bir belge: kullanıcı belgesi olarak Türkçe README'ye (README.tr.md) bağlanır.
  check("GELISTIRICI.md: README.tr.md'ye bağlanıyor (Türkçe kullanıcı belgesinin nerede olduğu belli)", links(dev).some((l) => l.target.split("#")[0] === "README.tr.md"));
  check("GELISTIRICI.md: CONTRIBUTING.md'ye bağlanıyor (katkı rehberinin nerede olduğu belli)", links(dev).some((l) => l.target.split("#")[0] === "CONTRIBUTING.md"));
  const essential = ["Nasıl çalışır (mimari)", "Proje yapısı", "Testler ve CI", "Yapılacaklar"];
  const missing = essential.filter((n) => !devH2.includes(n));
  check("GELISTIRICI.md: temel geliştirici bölümleri var (Nasıl çalışır (mimari), Proje yapısı, Testler ve CI, Yapılacaklar)", missing.length === 0, `eksik bölümler: ${missing.join(", ")}`);
  check('GELISTIRICI.md: "Lisans ve telif" bölümü burada değil (README.tr.md\'de; iki yerde olursa ayrışır)', !devH2.includes("Lisans ve telif"));
  // "Lisans ve telif" (kapanış tırnağıyla biten tam ad) README.tr.md'deki bölümdür; GELISTIRICI.md'de her anışın hemen önünde README.tr.md geçmeli.
  const bare = [];
  const re = /"Lisans ve telif"/g;
  let n = 0;
  for (let m = re.exec(dev); m; m = re.exec(dev)) {
    n++;
    if (!dev.slice(Math.max(0, m.index - 30), m.index).includes("README.tr.md")) bare.push(dev.slice(Math.max(0, m.index - 40), m.index + 20).replace(/\s+/g, " "));
  }
  check(`GELISTIRICI.md: "Lisans ve telif" atıflarının (${n}) hepsi README.tr.md'yi anıyor`, n >= 1 && bare.length === 0, `README.tr.md'siz atıflar: ${bare.join(" | ")}`);
}

// ---- 6. Gizlilik cümlesi koddaki dış adreslerle uyumlu ------------------------------------------
{
  for (const { file, privacy, privacyRe } of USER_DOCS) {
    const priv = section(text[file], privacy).replace(/\s+/g, " ");
    check(`${file}: "${privacy}" bölümü var`, priv.length > 0);
    check(`${file}: "${privacy}" bölümü hesap/reklam/izleme olmadığını söylüyor ve tek dış sunucuyu (audio-cdn.tarteel.ai) anıyor`, privacyRe.test(priv) && priv.includes("audio-cdn.tarteel.ai"), priv.slice(0, 200));
  }

  // Bilinen dış adresler ve nedeni. Hepsi kodda (yorum ya da bağlantı dahil) geçiyor; çalışma anında ağa çıkan TEK adres ses sunucusu.
  const ALLOWED = {
    "audio-cdn.tarteel.ai": "ayet sesleri (çalışma anında istenen tek dış sunucu; README.md ve README.tr.md gizlilik bölümlerinde anılıyor)",
    "github.com": "altbilgideki kaynak kod / VERI_KAYNAKLARI.md bağlantıları ve DigitalKhatt kaynağına yorum",
    "digitalkhatt.org": "dizgi tekniğinin kaynağı (yorum)",
    "www.w3.org": "SVG ad alanı tanımlayıcıları (ağ isteği değil)",
    "quranenc.com": "Sa'dî tefsiri ve İngilizce meal atıf bağlantıları (kullanıcı tıklarsa açılır)",
  };
  const files = ["index.html", "sw.js", "manifest.json", ...listDir("js", /\.js$/), ...listDir("css", /\.css$/)].filter(exists);
  const hosts = new Map();
  for (const f of files) {
    for (const m of read(f).matchAll(/\bhttps?:\/\/([A-Za-z0-9.-]+)/g)) {
      const h = m[1].replace(/\.$/, "");
      if (!hosts.has(h)) hosts.set(h, new Set());
      hosts.get(h).add(f);
    }
  }
  const unknown = [...hosts.keys()].filter((h) => !(h in ALLOWED));
  check(
    `kod: dış adreslerin (${[...hosts.keys()].join(", ")}) hepsi bilinen listede`,
    unknown.length === 0,
    `bilinmeyen dış adres: ${unknown.map((h) => `${h} (${[...hosts.get(h)].join(", ")})`).join("; ")} -- uygulama bu adrese istek yapıyorsa README.md ("Privacy") ve README.tr.md ("Gizlilik") bölümleri ile VERI_KAYNAKLARI.md gözden geçirilmeli; yalnızca yorum/bağlantıysa bu testteki ALLOWED listesine eklenmeli`,
  );
  // Ses adresi js/ altındaki bir dosyada geçiyor (hangisinde olduğu önemli değil: kod bölünürse test bozulmasın).
  const audioFiles = files.filter((f) => f.startsWith("js/") && read(f).includes("https://audio-cdn.tarteel.ai/quran/"));
  check(`kod: ${files.length} dosya tarandı (>= 15) ve ses sunucusunun adresi js/ altında geçiyor (tarama vakumlu değil)`, files.length >= 15 && audioFiles.length >= 1, `ses adresi bulunan dosyalar: ${audioFiles.join(", ") || "yok"}`);
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (belgeler: README.md ${nLines(text["README.md"])} satır / ${userDocH2["README.md"].length} bölüm, README.tr.md ${nLines(text["README.tr.md"])} satır / ${userDocH2["README.tr.md"].length} bölüm, GELISTIRICI.md ${nLines(dev)} satır / ${devH2.length} bölüm; bağlantılar, İçindekiler, ayrım, gizlilik; ${checks} kontrol).`);
}
