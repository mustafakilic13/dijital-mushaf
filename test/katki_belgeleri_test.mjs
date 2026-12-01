// Katkı belgelerinin -- CONTRIBUTING.md, .github/ISSUE_TEMPLATE/ (sorun formları + config.yml) ve
// .github/PULL_REQUEST_TEMPLATE.md -- bozulmamasını ve depoyla tutarlı kalmasını denetler.
//
// Neden: bu belgeler, dışarıdan katkı verecek kişilerin ilk gördüğü yüzdür ve en sessiz bozulanlardır. GitHub bozuk bir
// sorun formunu hata vermeden listeden düşürür ("New issue" ekranında form görünmez, kimse fark etmez); rehberdeki
// komutlar bir betik adı değişince eskir; "Safari'de test raporu bekleniyor" cümlesi Safari koşulduktan sonra da yazılı
// kalır; İngilizce metne Türkçe cümleler karışır; bir şablon var olmayan bir dosyaya bağlanır. Test dokuz şeyi sınar:
//   1. Dosyalar var (CONTRIBUTING.md, PR şablonu, config.yml, üç form); ISSUE_TEMPLATE klasöründe yalnız YAML dosyaları var.
//   2. Sorun formları GitHub'ın form şemasına uyuyor: `yaml` paketiyle, GitHub'ın kullandığı YAML 1.1 kuralıyla ayrıştırılıp
//      (tırnaksız Yes/No mantıksal değer olur) üst düzey anahtarlar, öğe türleri ve öznitelikleri, eşsiz id ve etiketler,
//      dropdown seçenekleri, checkboxes, validations denetleniyor. Doğrulayıcının kendisi de bozuk örneklerle sınanıyor.
//   3. config.yml şemaya uyuyor; bağlantısı depoda var olan bir dosyaya çıkıyor.
//   4. Şablonlardaki adresler yalnız bu depoya (ve yayın sitesine) çıkıyor; /blob/main/<dosya> bağlantılarının dosyası var.
//   5. Test raporu formu föyle (TEST_FOYU.md) tutuyor: kart kodları föyün sonuç tablosunda var, sonuç kodları (G K Y ?)
//      föydeki kodlarla aynı, föy de formun adını anıyor.
//   6. CONTRIBUTING.md: bölümler, komutlar (cd test / npm ci / npm test, python3 -m http.server), Node sürümü iş akışıyla
//      aynı, --only adları gerçek testler, ters tırnaklı her depo yolu var, alıntılanan bölüm ve form adları gerçek.
//   7. PR şablonu: işaretsiz onay kutuları, `npm test`, var olan dosya adları, göreli bağlantı yok (PR gövdesinde çözülmez).
//   8. Dürüstlük: "yalnızca Türkçe" notları index.html lang="tr" ile; CONTRIBUTING.md'nin "en çok Safari, masaüstü Firefox ve
//      ekran okuyucu raporu lazım" cümlesi föyün "Durum" paragrafıyla (bunlar hâlâ koşulmadı) tutuyor.
//   9. İngilizce metin İngilizce: Türkçe harf (ğ ı İ ş) ve Türkçe işlev sözcüğü yok (kod aralığı, tırnaklı bölüm adı,
//      arayüz etiketi ve adresler hariç).
// Başarısız olursa ileti, hangi dosyada neyin düzeltileceğini söyler.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";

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
const read = (rel) => (exists(rel) ? fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/^﻿/, "").replace(/\r\n?/g, "\n") : "");
const uniq = (a) => [...new Set(a)];
const flat = (t) => t.replace(/\s+/g, " ").trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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
const h2s = (text) => [...stripFences(text).matchAll(/^## +(.+?)\s*$/gm)].map((m) => m[1]);
const h3s = (text) => [...stripFences(text).matchAll(/^### +(.+?)\s*$/gm)].map((m) => m[1]);
const h1s = (text) => [...stripFences(text).matchAll(/^# +(.+?)\s*$/gm)].map((m) => m[1]);
function allStrings(v, out = []) {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => allStrings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => allStrings(x, out));
  return out;
}

// ---- 1. Dosyalar ---------------------------------------------------------------------------------------------
const CONTRIB = "CONTRIBUTING.md";
const PR = ".github/PULL_REQUEST_TEMPLATE.md";
const TPL_DIR = ".github/ISSUE_TEMPLATE";
const CONFIG = `${TPL_DIR}/config.yml`;
const FORM_NAMES = ["bug_report.yml", "test_report.yml", "translation.yml"];
const tplFiles = exists(TPL_DIR) ? fs.readdirSync(path.join(ROOT, TPL_DIR)).sort() : [];
const formFiles = tplFiles.filter((f) => /\.ya?ml$/.test(f) && !/^config\.ya?ml$/.test(f));
for (const f of [CONTRIB, PR, CONFIG, ...FORM_NAMES.map((n) => `${TPL_DIR}/${n}`)]) {
  check(`${f}: depoda var ve boş değil`, exists(f) && read(f).trim().length > 0);
}
check(`${TPL_DIR}: yalnız YAML dosyaları var (${tplFiles.join(", ")}); GitHub başka dosyaları form saymaz`, tplFiles.length >= 4 && tplFiles.every((f) => /\.ya?ml$/.test(f)));
for (const f of [CONTRIB, PR, CONFIG, ...formFiles.map((n) => `${TPL_DIR}/${n}`)]) {
  const t = read(f);
  check(`${f}: dosya satır sonuyla bitiyor, satır sonlarında boşluk ve sekme yok`, t.endsWith("\n") && !/[ \t]+\n/.test(t) && !t.includes("\t"), "sondaki boşluk, sekme ya da eksik son satır sonu");
}

// ---- 2. Sorun formları: GitHub'ın form şeması -------------------------------------------------------------------
// GitHub, kuralları bozan bir formu "New issue" listesinden sessizce düşürür. Şema (docs.github.com, "Syntax for GitHub's form
// schema"): üst düzey name + description + body zorunlu; body öğeleri markdown | textarea | input | dropdown | checkboxes.
const FORM_KEYS = new Set(["name", "description", "body", "assignees", "labels", "projects", "title", "type"]);
const ELEMENT_ATTRS = {
  markdown: ["value"],
  textarea: ["label", "description", "placeholder", "value", "render"],
  input: ["label", "description", "placeholder", "value"],
  dropdown: ["label", "description", "multiple", "options", "default"],
  checkboxes: ["label", "description", "options"],
};
const isStr = (v) => typeof v === "string" && v.trim() !== "";
const isMap = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
function validateForm(f) {
  const p = [];
  if (!isMap(f)) return ["üst düzey değer bir eşleme (mapping) değil"];
  for (const k of Object.keys(f)) if (!FORM_KEYS.has(k)) p.push(`bilinmeyen üst düzey anahtar: ${k}`);
  if (!isStr(f.name)) p.push("name eksik ya da boş");
  if (!isStr(f.description)) p.push("description eksik ya da boş");
  if (f.title !== undefined && !isStr(f.title)) p.push("title boş ya da metin değil");
  if (f.labels !== undefined && !(Array.isArray(f.labels) && f.labels.every(isStr))) p.push("labels, dolu metinlerden oluşan bir dizi olmalı");
  if (Array.isArray(f.labels) && f.labels.some((l) => typeof l === "string" && l.length > 50)) p.push("labels: 50 karakterden uzun etiket");
  if (!Array.isArray(f.body) || f.body.length === 0) {
    p.push("body dolu bir dizi olmalı");
    return p;
  }
  const ids = new Set();
  const labels = new Set();
  let inputs = 0;
  f.body.forEach((el, i) => {
    const at = `body[${i}]`;
    if (!isMap(el)) return void p.push(`${at}: eşleme değil`);
    const t = el.type;
    if (!(typeof t === "string" && Object.hasOwn(ELEMENT_ATTRS, t))) return void p.push(`${at}: geçersiz type (${JSON.stringify(t)})`);
    for (const k of Object.keys(el)) if (!["type", "id", "attributes", "validations"].includes(k)) p.push(`${at} (${t}): bilinmeyen anahtar ${k}`);
    const a = el.attributes;
    if (!isMap(a)) return void p.push(`${at} (${t}): attributes yok`);
    for (const k of Object.keys(a)) if (!ELEMENT_ATTRS[t].includes(k)) p.push(`${at} (${t}): bilinmeyen attributes anahtarı ${k}`);
    if (t === "markdown") {
      if (!isStr(a.value)) p.push(`${at} (markdown): attributes.value boş`);
      if (el.id !== undefined) p.push(`${at} (markdown): id verilemez`);
      if (el.validations !== undefined) p.push(`${at} (markdown): validations verilemez`);
      return;
    }
    inputs++;
    if (!isStr(a.label)) p.push(`${at} (${t}): attributes.label boş`);
    else {
      const key = a.label.trim().toLowerCase();
      if (labels.has(key)) p.push(`${at}: yinelenen label "${a.label}"`);
      labels.add(key);
    }
    for (const k of ["description", "placeholder", "value"]) if (a[k] !== undefined && typeof a[k] !== "string") p.push(`${at} (${t}): attributes.${k} metin olmalı`);
    if (el.id !== undefined) {
      if (typeof el.id !== "string" || !/^[A-Za-z0-9_-]+$/.test(el.id)) p.push(`${at}: id yalnız harf, rakam, "-" ve "_" içerebilir`);
      else if (ids.has(el.id)) p.push(`${at}: yinelenen id "${el.id}"`);
      else ids.add(el.id);
    }
    if (el.validations !== undefined) {
      const v = el.validations;
      if (t === "checkboxes") p.push(`${at} (checkboxes): validations verilemez (her seçenekte required kullanılır)`);
      else if (!isMap(v) || Object.keys(v).some((k) => k !== "required") || (v.required !== undefined && typeof v.required !== "boolean")) p.push(`${at} (${t}): validations yalnız { required: true|false } olabilir`);
    }
    if (t === "dropdown") {
      const o = a.options;
      if (!Array.isArray(o) || o.length === 0 || !o.every(isStr)) p.push(`${at} (dropdown): options dolu metinlerden oluşan bir dizi olmalı (tırnaksız Yes/No YAML 1.1'de mantıksal değer olur)`);
      else {
        if (new Set(o).size !== o.length) p.push(`${at} (dropdown): yinelenen seçenek`);
        if (o.some((x) => x.trim().toLowerCase() === "none")) p.push(`${at} (dropdown): "None" seçenek adı olamaz`);
      }
      if (a.multiple !== undefined && typeof a.multiple !== "boolean") p.push(`${at} (dropdown): multiple mantıksal değer olmalı`);
      if (a.default !== undefined && !(Number.isInteger(a.default) && Array.isArray(o) && a.default >= 0 && a.default < o.length)) p.push(`${at} (dropdown): default geçerli bir sıra numarası değil`);
    }
    if (t === "checkboxes") {
      const o = a.options;
      if (!Array.isArray(o) || o.length === 0) p.push(`${at} (checkboxes): options boş`);
      else
        o.forEach((c, j) => {
          const bad = !isMap(c) || !isStr(c.label) || Object.keys(c).some((k) => !["label", "required"].includes(k)) || (c.required !== undefined && typeof c.required !== "boolean");
          if (bad) p.push(`${at} (checkboxes): options[${j}] { label, required } biçiminde olmalı`);
        });
    }
  });
  if (inputs === 0) p.push("en az bir girdi öğesi (markdown dışı) gerekli");
  return p;
}
function validateConfig(c) {
  const p = [];
  if (!isMap(c)) return ["üst düzey değer bir eşleme değil"];
  for (const k of Object.keys(c)) if (!["blank_issues_enabled", "contact_links"].includes(k)) p.push(`bilinmeyen anahtar: ${k}`);
  if (c.blank_issues_enabled !== undefined && typeof c.blank_issues_enabled !== "boolean") p.push("blank_issues_enabled mantıksal değer olmalı");
  if (c.contact_links !== undefined) {
    if (!Array.isArray(c.contact_links) || c.contact_links.length === 0) p.push("contact_links dolu bir dizi olmalı");
    else
      c.contact_links.forEach((l, i) => {
        if (!isMap(l) || Object.keys(l).sort().join() !== "about,name,url" || !isStr(l.name) || !isStr(l.about) || !/^https:\/\/\S+$/.test(l.url || "")) p.push(`contact_links[${i}]: { name, url (https), about } olmalı`);
      });
  }
  return p;
}
function loadYaml(rel) {
  const doc = parseDocument(read(rel), { version: "1.1" }); // GitHub (Ruby/Psych) YAML 1.1 kuralıyla okur
  const errors = [...doc.errors, ...doc.warnings].map((e) => e.message.split("\n")[0]);
  return { errors, value: errors.length ? null : doc.toJS() };
}

// Doğrulayıcının kendisi: iyi örnek temiz, her bozuk örnek en az bir sorun buluyor (denetim vakumlu değil).
{
  const good = {
    name: "A",
    description: "B",
    title: "[T]: ",
    labels: ["bug"],
    body: [
      { type: "markdown", attributes: { value: "x" } },
      { type: "input", id: "a", attributes: { label: "L1" }, validations: { required: true } },
      { type: "dropdown", id: "b", attributes: { label: "L2", options: ["x", "y"], default: 1 } },
      { type: "checkboxes", id: "c", attributes: { label: "L3", options: [{ label: "ok", required: true }] } },
    ],
  };
  check("form doğrulayıcı: iyi örnek temiz", validateForm(good).length === 0, validateForm(good).join(" | "));
  const breakers = {
    "name yok": (f) => delete f.name,
    "description boş": (f) => (f.description = ""),
    "body yok": (f) => delete f.body,
    "bilinmeyen üst düzey anahtar": (f) => (f.template = "x"),
    "geçersiz öğe türü": (f) => (f.body[1].type = "text"),
    "label yok": (f) => delete f.body[1].attributes.label,
    "yinelenen label (büyük/küçük harf farkıyla)": (f) => (f.body[2].attributes.label = "l1"),
    "yinelenen id": (f) => (f.body[2].id = "a"),
    "id'de boşluk": (f) => (f.body[1].id = "a b"),
    "markdown'a id": (f) => (f.body[0].id = "m"),
    "markdown değeri boş": (f) => (f.body[0].attributes.value = ""),
    "yalnız markdown öğeleri": (f) => (f.body = [f.body[0]]),
    "bilinmeyen öznitelik": (f) => (f.body[1].attributes.hint = "x"),
    "validations içinde bilinmeyen anahtar": (f) => (f.body[1].validations = { mandatory: true }),
    "validations.required metin": (f) => (f.body[1].validations = { required: "yes" }),
    "checkboxes'a validations": (f) => (f.body[3].validations = { required: true }),
    "dropdown seçenekleri mantıksal değer (tırnaksız Yes/No)": (f) => (f.body[2].attributes.options = [true, false]),
    "dropdown yinelenen seçenek": (f) => (f.body[2].attributes.options = ["x", "x"]),
    "dropdown 'None' seçeneği": (f) => (f.body[2].attributes.options = ["x", "None"]),
    "dropdown default aralık dışı": (f) => (f.body[2].attributes.default = 5),
    "checkboxes seçeneği metin (nesne değil)": (f) => (f.body[3].attributes.options = ["ok"]),
    "labels metin (dizi değil)": (f) => (f.labels = "bug"),
  };
  const silent = [];
  for (const [name, mutate] of Object.entries(breakers)) {
    const f = structuredClone(good);
    mutate(f);
    if (validateForm(f).length === 0) silent.push(name);
  }
  check(`form doğrulayıcı: ${Object.keys(breakers).length} bozuk örneğin hepsinde sorun buluyor`, silent.length === 0, `fark etmediği bozukluklar: ${silent.join(" | ")}`);
  const okCfg = { blank_issues_enabled: true, contact_links: [{ name: "n", url: "https://example.com/x", about: "a" }] };
  check("config doğrulayıcı: iyi örnek temiz", validateConfig(okCfg).length === 0);
  const cfgBreakers = [
    (c) => (c.blank_issues_enabled = "yes"),
    (c) => delete c.contact_links[0].about,
    (c) => (c.contact_links[0].url = "http://example.com"),
    (c) => (c.contact_links = []),
    (c) => (c.extra = 1),
  ];
  check(
    `config doğrulayıcı: ${cfgBreakers.length} bozuk örneğin hepsinde sorun buluyor`,
    cfgBreakers.every((m) => {
      const c = structuredClone(okCfg);
      m(c);
      return validateConfig(c).length > 0;
    }),
  );
}

const forms = {}; // dosya adı -> ayrıştırılmış form
for (const f of formFiles) {
  const rel = `${TPL_DIR}/${f}`;
  const { errors, value } = loadYaml(rel);
  check(`${rel}: geçerli YAML (1.1)`, errors.length === 0, errors.join(" | "));
  if (!value) continue;
  forms[f] = value;
  const problems = validateForm(value);
  check(`${rel}: GitHub form şemasına uyuyor`, problems.length === 0, problems.join(" | "));
  const required = (value.body || []).filter((e) => e && e.validations && e.validations.required === true).length + (value.body || []).filter((e) => e && e.type === "checkboxes").flatMap((e) => (e.attributes && e.attributes.options) || []).filter((o) => o && o.required === true).length;
  check(`${rel}: en az bir zorunlu alan var (boş form gönderilemesin)`, required >= 1, `zorunlu alan: ${required}`);
}
{
  const names = Object.values(forms).map((f) => f.name);
  check("sorun formları: adlar birbirinden farklı (GitHub aynı adlı iki şablonu kabul etmez)", names.length === uniq(names).length && names.length >= 3, names.join(" | "));
  const titles = Object.values(forms).map((f) => f.title);
  check("sorun formları: her formun başlık öneki (title) var ve farklı", titles.every(isStr) && titles.length === uniq(titles).length, titles.join(" | "));
  check('sorun formları: "Bug report" formu GitHub\'ın varsayılan "bug" etiketini kullanıyor', Array.isArray((forms["bug_report.yml"] || {}).labels) && forms["bug_report.yml"].labels.includes("bug"));
}

// ---- 3. config.yml -------------------------------------------------------------------------------------------------
let config = null;
{
  const { errors, value } = loadYaml(CONFIG);
  check(`${CONFIG}: geçerli YAML (1.1)`, errors.length === 0, errors.join(" | "));
  config = value;
  const problems = value ? validateConfig(value) : ["ayrıştırılamadı"];
  check(`${CONFIG}: GitHub şemasına uyuyor (blank_issues_enabled, contact_links)`, problems.length === 0, problems.join(" | "));
  check(`${CONFIG}: boş sorun açmaya izin veriyor (üç formun hiçbiri soru ya da öneri için uygun değil)`, !!value && value.blank_issues_enabled === true);
}

// ---- 4. Şablonlardaki adresler -------------------------------------------------------------------------------------------
const REPO = "/mustafakilic13/dijital-mushaf";
function urlProblems(text, where) {
  const bad = [];
  let n = 0;
  for (const m of text.matchAll(/https?:\/\/[^\s)"'<>\]]+/g)) {
    n++;
    const raw = m[0].replace(/[.,;:]+$/, "");
    let u;
    try {
      u = new URL(raw);
    } catch {
      bad.push(`${where}: geçersiz adres ${raw}`);
      continue;
    }
    if (u.protocol !== "https:") bad.push(`${where}: https değil: ${raw}`);
    else if (u.hostname === "mustafakilic13.github.io") continue;
    else if (u.hostname === "github.com") {
      const blob = new RegExp(`^${escapeRe(REPO)}/blob/main/(.+)$`).exec(u.pathname);
      if (blob) {
        if (!exists(decodeURIComponent(blob[1]))) bad.push(`${where}: depoda olmayan dosyaya bağlantı: ${raw}`);
      } else if (!(u.pathname === REPO || u.pathname === `${REPO}/issues` || u.pathname.startsWith(`${REPO}/issues/`))) bad.push(`${where}: beklenmeyen GitHub adresi: ${raw}`);
    } else bad.push(`${where}: bu depo ve yayın sitesi dışında bir adres: ${raw}`);
  }
  return { bad, n };
}
{
  let total = 0;
  const bad = [];
  for (const [f, v] of Object.entries(forms)) {
    const r = urlProblems(allStrings(v).join("\n"), f);
    total += r.n;
    bad.push(...r.bad);
  }
  const rc = urlProblems(allStrings(config).join("\n"), "config.yml");
  total += rc.n;
  bad.push(...rc.bad);
  const rp = urlProblems(read(PR), "PULL_REQUEST_TEMPLATE.md");
  total += rp.n;
  bad.push(...rp.bad);
  check(`şablonlardaki ${total} adresin hepsi bu depoya ya da yayın sitesine çıkıyor; /blob/main/<dosya> bağlantılarının dosyası depoda var`, bad.length === 0 && total >= 4, bad.join(" | ") || `adres sayısı ${total}`);
}

// ---- 5. Test raporu formu föyle tutuyor ---------------------------------------------------------------------------------
const foy = read("TEST_FOYU.md");
const testForm = forms["test_report.yml"];
{
  const cards = uniq([...foy.matchAll(/^\| ([A-G][1-9]) \|/gm)].map((m) => m[1]));
  const codes = uniq([...foy.matchAll(/^\| ([GKY?]) \|/gm)].map((m) => m[1]));
  check(`föy: sonuç tablosunda kart kodları (${cards.length} >= 40) ve dört sonuç kodu (${codes.join(" ")}) ayrıştırıldı`, cards.length >= 40 && codes.length === 4);
  if (testForm) {
    const text = allStrings(testForm).join("\n");
    const used = uniq(text.match(/\b[A-Z][1-9]\b/g) || []); // A-G dışındaki harf de (uydurma kod) föyde yok sayılır
    const unknown = used.filter((c) => !cards.includes(c));
    check(`test raporu formu: anılan ${used.length} kart kodunun (${used.join(", ")}) hepsi föyün sonuç tablosunda var`, used.length >= 3 && unknown.length === 0, `föyde olmayan: ${unknown.join(", ")}`);
    const results = (testForm.body.find((e) => e.id === "results") || { attributes: {} }).attributes;
    const missing = codes.filter((c) => !(results.description || "").includes(`\`${c}\``));
    check("test raporu formu: 'Results' alanının açıklaması föydeki dört sonuç kodunu (G K Y ?) anlatıyor", missing.length === 0, `anlatılmayan: ${missing.join(" ")}`);
    check('test raporu formu: föye ve föyün "Durum" paragrafı ile "Sonuç tablosu" bölümüne atıf yapıyor (hepsi föyde var)', text.includes("TEST_FOYU.md") && text.includes('"Durum"') && text.includes('"Sonuç tablosu"') && foy.includes("**Durum:**") && h2s(foy).includes("Sonuç tablosu"));
    check("test raporu formu: föyün rapor şablonundaki bilgileri istiyor (cihaz, tarayıcı, ekran okuyucu, Arapça ses, ağ, denenen sürüm)", ["device", "browser", "screen-reader", "arabic-voice", "network", "version"].every((id) => testForm.body.some((e) => e.id === id)));
  }
  check('TEST_FOYU.md: "Nasıl kullanılır" sonuçların test raporu formuyla gönderileceğini söylüyor (formun adını anıyor)', !!testForm && foy.includes(`"${testForm.name}"`), testForm && testForm.name);
}

// ---- 6. CONTRIBUTING.md --------------------------------------------------------------------------------------------------
const contrib = read(CONTRIB);
const contribFlat = flat(contrib); // satır kırılmaları tırnaklı adları bölebilir
const dev = read("GELISTIRICI.md");
const arch = read("ARCHITECTURE.md");
const readme = read("README.md");
{
  check("CONTRIBUTING.md: tek bir '# ' başlığı var", h1s(contrib).length === 1, h1s(contrib).join(" | "));
  const need = ["Ways to help", "Run the app", "Run the tests", "Make a change", "Ground rules", "License of contributions", "Conduct and questions"];
  const have = h2s(contrib);
  check(`CONTRIBUTING.md: ${need.length} beklenen bölüm var`, need.every((n) => have.includes(n)), `eksik: ${need.filter((n) => !have.includes(n)).join(", ")} (var olanlar: ${have.join(" | ")})`);
  check("CONTRIBUTING.md: kod blokları kapanıyor (``` sayısı çift)", (contrib.match(/^```/gm) || []).length % 2 === 0);

  // Komutlar
  const fenced = [];
  let inFence = false;
  for (const l of contrib.split("\n")) {
    if (l.startsWith("```")) inFence = !inFence;
    else if (inFence) fenced.push(l.replace(/\s+#.*$/, "").trim());
  }
  const at = (cmd) => fenced.indexOf(cmd);
  check("CONTRIBUTING.md: testler için sırayla `cd test`, `npm ci`, `npm test` komutları var", at("cd test") >= 0 && at("npm ci") > at("cd test") && at("npm test") > at("npm ci"), fenced.join(" | "));
  check("CONTRIBUTING.md: yerel sunucu ve `git clone` komutları GELISTIRICI.md'deki ('Çalıştırma') ile aynı", ["python3 -m http.server 8000", "git clone https://github.com/mustafakilic13/dijital-mushaf.git"].every((c) => at(c) >= 0 && dev.includes(c)), fenced.join(" | "));
  const wf = read(".github/workflows/test.yml");
  const nodeDoc = /Node\.js (\d+)/.exec(contrib);
  const nodeWf = /node-version:\s*(\d+)/.exec(wf);
  check(`CONTRIBUTING.md: istenen Node sürümü (${nodeDoc && nodeDoc[1]}) iş akışındakiyle (${nodeWf && nodeWf[1]}) aynı`, !!nodeDoc && !!nodeWf && nodeDoc[1] === nodeWf[1]);
  const runner = read("test/run_all.mjs");
  const options = uniq([...contrib.matchAll(/npm test -- (--[a-z]+)/g)].map((m) => m[1]));
  check(`CONTRIBUTING.md: anılan koşucu seçenekleri (${options.join(" ")}) test/run_all.mjs'te tanımlı`, options.length >= 2 && options.every((o) => runner.includes(`case "${o}"`)), options.join(" "));
  const only = uniq([...contrib.matchAll(/--only ([\w,]+)/g)].flatMap((m) => m[1].split(",")));
  check(`CONTRIBUTING.md: --only örneğindeki test adları (${only.join(", ")}) gerçek test dosyaları`, only.length >= 1 && only.every((n) => exists(`test/${n}_test.mjs`)));
  const pkg = JSON.parse(read("test/package.json"));
  const runs = uniq([...contrib.matchAll(/npm run ([\w:-]+)/g)].map((m) => m[1]));
  check(`CONTRIBUTING.md: \`npm run\` örnekleri (${runs.join(", ")}) test/package.json'da tanımlı`, runs.length >= 1 && runs.every((r) => Object.hasOwn(pkg.scripts || {}, r)));

  // Ters tırnaklı depo yolları gerçekten var
  const TOP = ["js", "css", "tools", "test", "data", "vendor", ".github", "fonts", "audio", "icons"];
  const repoPaths = (text) =>
    uniq(
      [...stripFences(text).matchAll(/`([^`\n]+)`/g)]
        .map((m) => m[1].trim())
        .filter((s) => !/[<>*\s:]/.test(s))
        .filter((s) => (TOP.includes(s.split("/")[0]) && s.includes("/")) || /^[\w.-]+\.(?:md|json|html|js)$/.test(s) || s === "LICENSE"),
    );
  const paths = repoPaths(contrib);
  const dead = paths.filter((p) => !exists(p.replace(/\/$/, "")));
  check(`CONTRIBUTING.md: ters tırnaklı ${paths.length} depo yolunun hepsi var`, paths.length >= 8 && dead.length === 0, `olmayan: ${dead.join(", ")}`);

  // Alıntılanan bölüm, form ve iş akışı adları gerçek
  const sectionRefs = [
    ["Yapılacaklar", "GELISTIRICI.md", dev],
    ["Çalıştırma", "GELISTIRICI.md", dev],
    ["Proje yapısı", "GELISTIRICI.md", dev],
    ["Veriyi güncellemek", "GELISTIRICI.md", dev],
    ["Erişilebilirlik", "GELISTIRICI.md", dev],
    ["Privacy", "README.md", readme],
    ["Ground rules", "CONTRIBUTING.md", contrib],
    ["Adding a module", "ARCHITECTURE.md", arch, 3], // ARCHITECTURE.md'de bir '### ' başlığı
  ];
  const badRefs = sectionRefs.filter(([name, , text, level]) => !contribFlat.includes(`"${name}"`) || !(level === 3 ? h3s(text) : h2s(text)).includes(name)).map(([name, file]) => `"${name}" (${file})`);
  check(`CONTRIBUTING.md: alıntılanan ${sectionRefs.length} bölüm adı yazılı ve gösterdiği belgede gerçek bir '## ' (ARCHITECTURE.md'dekiler '### ') başlığı`, badRefs.length === 0, badRefs.join(", "));
  const formNames = ["Device or browser test report", "Bug report", "Translation or language contribution"];
  const badForms = formNames.filter((n) => !contribFlat.includes(`"${n}"`) || !Object.values(forms).some((f) => f.name === n));
  check(`CONTRIBUTING.md: anılan ${formNames.length} sorun formunun adı gerçek formlarla aynı`, badForms.length === 0, badForms.join(" | "));
  const wfName = /^name:\s*(.+)$/m.exec(wf);
  check(`CONTRIBUTING.md: anılan iş akışı adı ("Testler") .github/workflows/test.yml'deki ad (${wfName && wfName[1]}) ile aynı`, !!wfName && contribFlat.includes(`"${wfName[1].trim()}" workflow`));
  const links = [...stripFences(contrib).matchAll(/\]\(([^)\s#]+)(?:#[^)\s]*)?\)/g)].map((m) => m[1]).filter((t) => !/^[a-z][a-z0-9+.-]*:/i.test(t));
  const need2 = ["README.md", "README.tr.md", "GELISTIRICI.md", "TEST_FOYU.md", "VERI_KAYNAKLARI.md", "THIRD_PARTY_NOTICES.md", "LICENSE"];
  check(`CONTRIBUTING.md: ${need2.length} belgeye (${need2.join(", ")}) bağlanıyor`, need2.every((n) => links.includes(n)), `bağlantılar: ${uniq(links).join(", ")}`);
  // Gizlilik cümlesi: tek dış sunucu README'dekiyle ve koddakiyle aynı
  const host = "audio-cdn.tarteel.ai";
  const codeHasHost = ["js/playback.js", "js/ezber-play.js", "sw.js"].some((f) => read(f).includes(host)) || fs.readdirSync(path.join(ROOT, "js")).some((f) => read(`js/${f}`).includes(`https://${host}/`));
  check(`CONTRIBUTING.md: "tek dış sunucu" cümlesindeki ${host} README.md'nin gizlilik bölümünde ve kodda geçiyor`, contrib.includes(host) && readme.includes(host) && codeHasHost);
}

// ---- 7. PR şablonu -------------------------------------------------------------------------------------------------
const pr = read(PR);
{
  const boxes = [...pr.matchAll(/^- \[( |x|X)\] (.+)$/gm)];
  check(`${PR}: en az 8 onay kutusu var (${boxes.length}) ve hiçbiri önceden işaretli değil`, boxes.length >= 8 && boxes.every((b) => b[1] === " "));
  check(`${PR}: HTML yorumları kapanıyor`, (pr.match(/<!--/g) || []).length === (pr.match(/-->/g) || []).length);
  check(`${PR}: test komutunu (npm test) ve "Proje yapısı" ağacını anıyor`, pr.includes("npm ci && npm test") && pr.includes('"Proje yapısı"') && h2s(dev).includes("Proje yapısı"));
  const prPaths = [...stripFences(pr).matchAll(/`([^`\n]+\.md)`/g)].map((m) => m[1]);
  const deadPr = prPaths.filter((p) => !exists(p));
  check(`${PR}: ters tırnaklı belge adlarının (${uniq(prPaths).join(", ")}) hepsi depoda var`, prPaths.length >= 2 && deadPr.length === 0, deadPr.join(", "));
  const rel = [...pr.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((t) => !/^https:\/\//.test(t));
  check(`${PR}: göreli Markdown bağlantısı yok (PR gövdesinde depo köküne göre çözülmez)`, rel.length === 0, rel.join(", "));
  const lines = pr.split("\n").filter((l) => /^\s*\d/.test(l));
  check(`${PR}: ve ${CONTRIB}: hiçbir satır rakamla başlamıyor (satır kırılırken "3. ayet" gibi bir devam satırı numaralı liste açar)`, lines.length === 0 && !stripFences(contrib).split("\n").some((l) => /^\s*\d/.test(l)), lines.join(" | "));
}

// ---- 8. Dürüstlük -------------------------------------------------------------------------------------------------------
{
  const html = read("index.html");
  const turkishUi = /<html[^>]*\blang="tr"/.test(html);
  check('index.html: arayüz dili Türkçe (<html lang="tr">); katkı belgelerindeki "yalnızca Türkçe" notları bununla tutuyor', turkishUi);
  if (turkishUi) {
    const lang = /> \*\*Language\.\*\*[\s\S]*?\n\n/.exec(contrib);
    check('CONTRIBUTING.md: dil notu uygulamanın şimdilik "Turkish only" olduğunu ve İngilizcesinin planlandığını söylüyor', !!lang && /\*\*Turkish only\*\*/.test(flat(lang[0].replace(/\n> ?/g, " "))) && /planned/.test(lang[0]));
    const tr = testForm && flat(allStrings(forms["translation.yml"]).join(" "));
    check('çeviri formu: uygulamanın şimdilik "Turkish only" olduğunu söylüyor', !!tr && /\*\*Turkish only\*\*/.test(tr) || !!tr && /Turkish only/.test(tr));
  }
  // "En çok ... raporu lazım" cümlesi, föyün Durum paragrafıyla çelişmemeli: föy hâlâ "koşulmadı" diyorsa cümle doğru.
  const durumAt = foy.indexOf("**Durum:**");
  const rest = durumAt >= 0 ? foy.slice(durumAt) : "";
  const durum = flat(rest.search(/\n\s*\n/) < 0 ? rest : rest.slice(0, rest.search(/\n\s*\n/)));
  const bullet = (/- \*\*Test on real devices and browsers\.\*\*[\s\S]*?(?=\n- \*\*|\n## )/.exec(contrib) || [""])[0].replace(/\s+/g, " ");
  // Durum paragrafı yan tümcelere (. ve ; ile) bölünür; bir eksik "hâlâ koşulmadı" sayılır: onu anan bir yan tümcede
  // "koşulmadı" ya da "koşulmayanlar" var ve "koşuldu" yok ("masaüstü Firefox koşuldu, Safari koşulmadı" bir önceki
  // düzenli ifadeyi yanıltırdı).
  const clauses = durum.split(/[.;]\s+/);
  const stillUntested = (key) => clauses.some((c) => c.includes(key) && /koşulmadı|koşulmayanlar/.test(c) && !/koşuldu\b/.test(c));
  const claims = [
    ["Safari", "Safari"],
    ["desktop Firefox", "masaüstü Firefox"],
    ["screen readers", "ekran okuyucu"],
  ];
  check('föy: "Durum" paragrafı bulundu (>= 200 karakter)', durum.length >= 200, durum.slice(0, 120));
  const claimed = claims.filter(([label]) => bullet.includes(label));
  check(`CONTRIBUTING.md: "Test on real devices and browsers" maddesi var ve föyün eksiklerinden en az birini (${claims.map((c) => c[0]).join(", ")}) istiyor (denetim vakumlu değil)`, bullet.length > 0 && claimed.length >= 1, bullet.slice(0, 200));
  for (const [label, key] of claimed) {
    check(
      `CONTRIBUTING.md "Test on real devices" maddesi ${label} raporu istiyor ve föyün "Durum" paragrafı hâlâ bunun koşulmadığını söylüyor`,
      stillUntested(key),
      `${label} koşulduysa CONTRIBUTING.md'deki "Test on real devices and browsers" maddesinden ${label} geçen cümleyi çıkarın (ya da düzeltin); föyün "Durum" paragrafı: ${durum.slice(0, 300)}`,
    );
  }
}

// ---- 9. İngilizce metin İngilizce ------------------------------------------------------------------------------------------
{
  const STOP = ["ve", "bir", "için", "ile", "değil", "olan", "gibi", "veya", "ise", "bu", "şu", "kadar", "çok", "daha", "ama", "fakat", "ancak", "hem", "mı", "mi", "mu", "mü", "sonra", "önce", "yani", "olarak", "ayrıca", "yalnızca", "henüz", "hiç", "vardır", "yoktur", "ayet", "ayeti", "tefsir", "kelime", "konu", "sayfa", "cüz", "kullanıcı", "kullanıcılar", "belge", "uygulama"];
  // Uygulamanın Türkçe arayüz adları ve sure adı; uygulamada gerçekten var olmaları ayrıca sınanıyor.
  const UI_NAMES = ["Konu Fihristi", "Sure Bilgisi", "Arama", "Ezber", "Sure"];
  const asWord = (label, flags = "u") => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(label)}(?![\\p{L}\\p{N}])`, flags);
  const appText = ["index.html", ...fs.readdirSync(path.join(ROOT, "js")).map((f) => `js/${f}`)].map(read).join("\n");
  check(`arayüz adları (${UI_NAMES.join(", ")}) uygulamada (index.html, js/) var`, UI_NAMES.every((n) => asWord(n).test(appText)), UI_NAMES.filter((n) => !asWord(n).test(appText)).join(", "));
  const surahs = JSON.parse(read("data/surahs.json"));
  check("sure adı 'Bakara' data/surahs.json'da (nameTurkish) var", Object.values(surahs).some((s) => s.nameTurkish === "Bakara"));
  const NAMES = [...UI_NAMES, "Bakara"].sort((a, b) => b.length - a.length);
  const leaks = (raw) => {
    let t = stripFences(raw).replace(/`[^`\n]*`/g, " ").replace(/\]\([^)\s]*\)/g, "] ").replace(/https?:\/\/\S+/g, " ");
    t = flat(t);
    const unevenQuotes = (t.match(/"/g) || []).length % 2 !== 0;
    t = t.replace(/"[^"]*"/g, " ");
    for (const n of NAMES) t = t.replace(asWord(n, "gu"), " ");
    return {
      unevenQuotes,
      letters: uniq(t.match(/[ğĞıİşŞ]/g) || []),
      words: uniq((t.toLowerCase().match(/[a-zçğıöşüâîû']+/g) || []).filter((w) => STOP.includes(w))),
      hits: (t.toLowerCase().match(/[a-zçğıöşüâîû']+/g) || []).filter((w) => STOP.includes(w)).length,
    };
  };
  const english = {
    [CONTRIB]: contrib,
    [PR]: pr,
    ...Object.fromEntries(Object.entries(forms).map(([f, v]) => [`${TPL_DIR}/${f}`, allStrings(v).join("\n")])),
    [CONFIG]: allStrings(config).join("\n"),
  };
  for (const [file, text] of Object.entries(english)) {
    const r = leaks(text);
    check(`${file}: çift tırnaklar eşli (tırnaklı Türkçe bölüm adları ayıklanabiliyor)`, !r.unevenQuotes);
    check(`${file}: İngilizce metinde Türkçe harf (ğ ı İ ş) ve Türkçe işlev sözcüğü yok (kod aralığı, tırnaklı bölüm adı, arayüz adı ve adresler hariç)`, r.letters.length === 0 && r.words.length === 0, `harfler: ${r.letters.join(" ")}; sözcükler: ${r.words.join(", ")} -- çevrilmemiş bir cümle olabilir; Türkçe bölüm adı çift tırnak içine, arayüz adı UI_NAMES'e alınır`);
  }
  // Süzgecin kendisi: Türkçe föye uygulanınca çok sayıda Türkçe sözcük buluyor.
  const trHits = leaks(foy).hits;
  check(`İngilizce metin denetimi vakumlu değil: aynı süzgeç Türkçe föyde ${trHits} Türkçe sözcük buluyor (>= 50)`, trHits >= 50);
}

if (failures) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
} else {
  console.log(`All checks passed (katkı belgeleri: CONTRIBUTING.md ${contrib.split("\n").length - 1} satır, ${Object.keys(forms).length} sorun formu + config.yml, PR şablonu; GitHub form şeması, adresler, föyle tutarlılık, komutlar, dürüstlük, İngilizce metin; ${checks} kontrol).`);
}
