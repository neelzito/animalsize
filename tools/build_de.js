/**
 * German (/de/) static site mirror for animalsize.com with full bidirectional hreflang.
 * Generates:
 *   /de/ (interactive Size Tool + full German SSR directory & FAQs)
 *   /de/tiere/ & 112 /de/tiere/<id>/
 *   /de/vergleich/ & 173 /de/vergleich/<a-vs-b>/
 *   /de/gruppen/ & 11 /de/gruppen/<slug>/
 *   /de/poster/ & 15 /de/poster/<slug>/
 *   /de/geschwindigkeit/, /de/quiz/, /de/rechner/, /de/ueber-die-daten/
 */
const fs = require("fs");
const path = require("path");
const seo = require("./seo-sections");
const interactive = require("./interactive-pages");
const lineup = require("./lineup");

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function mid(pair) { return pair ? (pair[0] + pair[1]) / 2 : null; }
function primaryCm(a, pk = "default") {
  const p = (a.postures && a.postures[pk]) || a.postures.default;
  const obj = a.size[p.scaleMetric] || a.size.shoulderHeight || a.size.totalHeight || a.size.length || a.size.wingspan;
  return mid(obj && (obj.m || obj.f)) || 100;
}
function weightMidKg(a) {
  const w = a.size && a.size.weight;
  return mid(w && (w.m || w.f)) || 0;
}

const GROUP_DE = {
  bears: "Bären",
  "big-cats": "Raubkatzen",
  "land-giants": "Landgiganten",
  ocean: "Meeresgiganten",
  sharks: "Haie & Meerestiere",
  prehistoric: "Urzeittiere & Dinosaurier",
  birds: "Vögel",
  reptiles: "Reptilien",
  primates: "Primaten",
  predators: "Hundeartige & Raubtiere",
  everyday: "Alltags- & Nutztiere"
};

const METRIC_DE = {
  shoulderHeight: "Schulterhöhe",
  totalHeight: "Gesamthöhe",
  standingHeight: "aufrecht stehend",
  length: "Körperlänge",
  wingspan: "Flügelspannweite"
};

const DOMAIN_DE = { land: "Land", air: "Luft", water: "Wasser" };

const POSTER_DE = {
  "largest-bears-ever": { title: "Die 6 größten Bärenarten aller Zeiten", desc: "Vom eiszeitlichen Südamerikanischen Riesenkurzschnauzenbären bis zu Eisbär und Kodiakbär." },
  "largest-bears-ever-next-to-human": { title: "Die 6 größten Bären aller Zeiten neben einem Menschen", desc: "Die sechs größten Bärenarten der Erdgeschichte aufgerichtet im Maßstab neben 1,83 m." },
  "giant-birds-next-to-human": { title: "6 Riesenvögel neben einem 1,83 m großen Menschen", desc: "Strauß, Kasuar, Kaiserpinguin, Wanderalbatros, Andenkondor und Harpyie im exakten Maßstab." },
  "bears-standing-next-to-human": { title: "6 lebende Bärenarten aufgerichtet neben einem Menschen", desc: "Eisbär, Kodiakbär, Grizzlybär, Schwarzbär, Lippenbär und Großer Panda auf den Hinterbeinen." },
  "big-cats-next-to-human": { title: "6 Raubkatzen im Maßstab neben einem Menschen", desc: "Sibirischer Tiger, Afrikanischer Löwe, Bengaltiger, Jaguar, Puma und Gepard." },
  "prehistoric-vs-modern": { title: "Urzeitgiganten vs. moderne Gegenstücke", desc: "Wollhaarmammut, Megalodon, Titanoboa, Smilodon und Quetzalcoatlus im direkten Vergleich." },
  "africa-vs-north-america": { title: "Afrika vs. Nordamerika – Tierwelt im Vergleich", desc: "Fünf ikonische Tierarten aus Afrika im Duell mit ihren nordamerikanischen Schwergewichten." },
  "africa-vs-asia": { title: "Afrika vs. Asien – Großtiere im Vergleich", desc: "Elefanten, Großkatzen, Nashörner und Riesenkrokodile beider Kontinente." },
  "strongest-bites": { title: "Stärkste Beißkraft lebender Tiere (PSI)", desc: "Weißer Hai, Leistenkrokodil, Nilkrokodil, Alligator, Flusspferd und Jaguar im Ranking." },
  "fastest-animals": { title: "Die schnellsten Tiere in Luft, Land & Wasser", desc: "Vom Wanderfalken (320 km/h) über den Geparden bis zum Blauflossen-Thunfisch." },
  "heaviest-land-animals": { title: "Die 6 schwersten lebenden Landtiere", desc: "Afrikanischer Elefant, Asiatischer Elefant, Breitmaulnashorn, Flusspferd, Giraffe und Spitzmaulnashorn." },
  "apex-prehistoric-giants": { title: "6 Urzeitgiganten, die die Erde beherrschten", desc: "Argentinosaurus, T. rex, Spinosaurus, Megalodon, Quetzalcoatlus und Titanoboa." },
  "living-bears-of-the-world": { title: "6 lebende Bärenarten der Welt", desc: "Vom arktischen Eisbären bis zum tropischen Malaienbären mit wissenschaftlichen Namen." },
  "worlds-mightiest-birds": { title: "12 außergewöhnliche Vögel der Welt (Poster)", desc: "Die größten, schnellsten und kleinsten Vögel unseres Katalogs als Druckposter." },
  "ocean-giants-and-predators": { title: "12 Meeresgiganten & Spitzenprädatoren (Poster)", desc: "Wale, Haie, Mantarochen, Riesenkalmar und See-Elefant auf einer Übersicht." }
};

function fmtDeLen(cm) {
  if (cm == null) return "—";
  if (cm >= 200) return `${(cm / 100).toFixed(2).replace(/\.00$/, "").replace(".", ",")} m`;
  if (cm < 10) return `${cm.toFixed(1).replace(".", ",")} cm`;
  return `${Math.round(cm)} cm`;
}
function fmtDeRangeLen(pair) {
  if (!pair) return "—";
  if (pair[1] >= 200) return `${(pair[0] / 100).toFixed(1).replace(".", ",")}–${(pair[1] / 100).toFixed(1).replace(".", ",")} m`;
  if (pair[1] < 10) return `${String(pair[0]).replace(".", ",")}–${String(pair[1]).replace(".", ",")} cm`;
  return `${Math.round(pair[0])}–${Math.round(pair[1])} cm`;
}
function fmtDeKg(kg) {
  if (!kg) return "—";
  if (kg >= 1000) return `${(kg / 1000).toFixed(1).replace(/\.0$/, "").replace(".", ",")} t`;
  if (kg < 0.1) return `${Math.round(kg * 1000)} g`;
  if (kg < 10) return `${kg.toFixed(1).replace(".", ",")} kg`;
  return `${Math.round(kg).toLocaleString("de-DE")} kg`;
}
function fmtDeRangeKg(pair) {
  if (!pair) return "—";
  if (pair[1] >= 1000) return `${(pair[0] / 1000).toFixed(1).replace(".", ",")}–${(pair[1] / 1000).toFixed(1).replace(".", ",")} t`;
  if (pair[1] < 0.1) return `${Math.round(pair[0] * 1000)}–${Math.round(pair[1] * 1000)} g`;
  return `${pair[0].toLocaleString("de-DE")}–${pair[1].toLocaleString("de-DE")} kg`;
}

function buildDe({ animals, validComparisons, collections, BY_ID, ANIMAL_IMAGES, searchNames, scaleCompareSvg, writeOut, site, sitemapUrls, asset, analyticsTag }) {
  const deName = (a) => (searchNames[a.id] && searchNames[a.id].de) || a.name;
  const deGroup = (a) => GROUP_DE[a.group] || a.groupLabel;
  const deNamesMap = Object.fromEntries(animals.map((a) => [a.id, deName(a)]));

  const worldDe = "https://www.explainmyworld.com/de/";
  const deSections = [
    ["/de/", "Größentool"],
    ["/de/tiere/", "Tiere"],
    ["/de/groessenreihe/", "Größenreihe"],
    ["/de/vergleich/", "Vergleiche"],
    ["/de/gruppen/", "Gruppen"],
    ["/de/poster/", "Poster"],
    ["/de/quiz/", "Quiz"],
    ["/de/rechner/", "Rechner"]
  ];

  function layoutDe({ title, description, canonicalPath, enPath, depth, bodyHtml, extraScripts = "", ogImage = "img/og/home.png", ldJson = null }) {
    const root = "../".repeat(depth);
    const navigation = deSections.map(([url, label]) => {
      const active = canonicalPath === url ? ' aria-current="page"'
        : url !== "/de/" && canonicalPath.startsWith(url) ? ' aria-current="location"' : "";
      return `<a href="${root + url.slice(1)}"${active}>${label}</a>`;
    }).join("\n        ");
    const enHref = `${root}${enPath.slice(1)}` || "./";
    const canonical = `${site.domain}${canonicalPath}`;
    const enFull = `${site.domain}${enPath}`;
    const ldTag = ldJson ? `<script type="application/ld+json">${JSON.stringify(ldJson)}</script>` : "";

    return `<!doctype html>
<html lang="de" data-root="${root}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="en" href="${esc(enFull)}" />
  <link rel="alternate" hreflang="de" href="${esc(canonical)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(enFull)}" />
  <link rel="icon" href="${root}favicon.ico" sizes="any" />
  <link rel="icon" href="${root}img/favicon-32.png" type="image/png" sizes="32x32" />
  <link rel="apple-touch-icon" href="${root}img/apple-touch-icon.png" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Animal Size" />
  <meta property="og:locale" content="de_DE" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image" content="${esc(`${site.domain}/${ogImage}`)}" />
  <meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  ${ldTag}
  <meta name="theme-color" content="#0b1c32" />
  <link rel="icon" href="${root}img/favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="${root}${asset("css/styles.css")}" />
  <script>try{var t=localStorage.getItem("as_theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;}catch(e){}</script>
${analyticsTag()}
</head>
<body>
  <a class="skip" href="#main">Zum Inhalt springen</a>
  <header class="topbar">
    <div class="wrap topbar-in">
      <div class="identity">
        <a class="brand" href="${root}de/"><img src="${root}img/star.svg" width="32" height="32" alt="" />Animal Size</a>
        <details class="family">
          <summary>Ein Explain my World Projekt</summary>
          <nav aria-label="Unsere Welt entdecken">
            <strong>Unsere Welt entdecken</strong>
            <a href="${worldDe}">Explain my World (DE)</a>
            <a href="https://dogsizecomparison.com/de/">Hundegrößen-Vergleich</a>
          </nav>
        </details>
      </div>
      <button type="button" class="menu-btn" aria-controls="sections" aria-expanded="false">Menü</button>
      <nav class="topnav" id="sections" aria-label="Hauptnavigation">
        ${navigation}
        <a class="lang-switch" href="${enHref}" hreflang="en" title="Switch to English">EN</a>
      </nav>
      <button type="button" class="theme-btn" id="theme-toggle" aria-label="Design wechseln" title="Design wechseln"></button>
    </div>
  </header>
  ${bodyHtml}
  <footer class="site-footer">
    <div class="wrap footer-in">
      <div>
        <a class="brand" href="${worldDe}"><img src="${root}img/star.svg" width="28" height="28" alt="" />Explain my World</a>
        <p>Komplexe Dinge einfach gezeigt.</p>
      </div>
      <nav aria-label="Animal Size">
        <strong>Animal Size (DE)</strong>
        ${navigation}
      </nav>
      <nav aria-label="Weitere Projekte">
        <strong>Weitere Projekte</strong>
        <a href="${enHref}" hreflang="en">English version</a>
        <a href="https://dogsizecomparison.com/de/">Hundegrößen-Vergleich</a>
        <a href="${worldDe}">Explain my World</a>
      </nav>
    </div>
    <div class="wrap credits">
      <span>© 2026 ${esc(site.publisher)} · animalsize.com</span>
      <span style="display:flex;gap:16px;flex-wrap:wrap;">
        <a href="${root}de/ueber-die-daten/">Über die Daten</a>
        <a href="${root}legal-notice/">Impressum &amp; Datenschutz</a>
      </span>
    </div>
  </footer>
  <script>window.ANIMAL_NAMES_DE=${JSON.stringify(deNamesMap)};</script>
  <script src="${root}${asset("js/animals-data.js")}"></script>
  <script src="${root}${asset("js/animal-images.js")}"></script>
  <script src="${root}${asset("js/animal-renderer.js")}"></script>
  <script src="${root}${asset("js/site.js")}"></script>
  ${extraScripts}
</body>
</html>`;
  }

  let count = 0;
  const addUrl = (p) => { sitemapUrls.push(`${site.domain}${p}`); count++; };

  // 1. /de/index.html
  addUrl("/de/");
  const byGroup = new Map();
  for (const a of animals) {
    if (!byGroup.has(a.group)) byGroup.set(a.group, []);
    byGroup.get(a.group).push(a);
  }
  const rankedAll = [...animals].sort((x, y) => weightMidKg(y) - weightMidKg(x));
  const deHeroSvg = scaleCompareSvg([
    { name: "Mensch", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.34 },
    { id: "african-bush-elephant", name: deName(BY_ID["african-bush-elephant"]), shape: "elephant", scaleMetric: "shoulderHeight", valueCm: primaryCm(BY_ID["african-bush-elephant"]), weightKg: weightMidKg(BY_ID["african-bush-elephant"]) },
    { id: "giraffe", name: deName(BY_ID["giraffe"]), shape: "giraffe", scaleMetric: "totalHeight", valueCm: primaryCm(BY_ID["giraffe"]), weightKg: weightMidKg(BY_ID["giraffe"]) },
    { id: "polar-bear", name: deName(BY_ID["polar-bear"]), shape: "bear", scaleMetric: "shoulderHeight", valueCm: primaryCm(BY_ID["polar-bear"]), weightKg: weightMidKg(BY_ID["polar-bear"]) },
    { id: "african-lion", name: deName(BY_ID["african-lion"]), shape: "bigcat", scaleMetric: "shoulderHeight", valueCm: primaryCm(BY_ID["african-lion"]), weightKg: weightMidKg(BY_ID["african-lion"]) }
  ], "../");

  const deHomeFaqs = [
    { q: "Welches ist das größte Tier aller Zeiten?", a: "Der Blauwal ist das schwerste Tier der Erdgeschichte (typisch 24–28 m und 100–150 Tonnen, Rekorde über 30 m und 170 Tonnen)." },
    { q: "Welches ist das größte lebende Landtier?", a: "Der Afrikanische Elefant ist mit rund 5,75 Tonnen und 3,2 m Schulterhöhe das schwerste Landtier, während die Giraffe mit bis zu 5,5 m das höchste ist." },
    { q: "Welches Tier ist das schnellste der Welt?", a: "In der Luft erreicht der Wanderfalke im Sturzflug 320 km/h. An Land sprintet der Gepard bis zu 104 km/h schnell." },
    { q: "Welches lebende Tier hat die stärkste Beißkraft?", a: "Das Leistenkrokodil erreicht direkt gemessene ~3.700 PSI; große Weiße Haie werden auf bis zu 4.000 PSI geschätzt." }
  ];

  writeOut("de/index.html", layoutDe({
    title: `Tiergrößenvergleich: ${animals.length} wilde & prähistorische Tiere im Maßstab — Animal Size`,
    description: `Vergleiche ${animals.length} wilde und prähistorische Tiere maßstabsgetreu neben einem Menschen oder Schulbus – mit Größen, Gewichten, Beißkraft und Geschwindigkeiten.`,
    canonicalPath: "/de/",
    enPath: "/",
    depth: 1,
    ldJson: {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": deHomeFaqs.map((f) => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } }))
    },
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Tiergrößenvergleich im exakten Maßstab</h1>
        <p class="lede">Entdecke ${animals.length} wilde und ausgestorbene Tiere maßstabsgetreu neben einem 175 cm großen Menschen – inklusive ${validComparisons.length} Direktvergleichen, ${collections.length} Postern, Quiz und Mensch-Tier-Rechner.</p>
      </div></header>
      <main id="main" class="wrap">
        <section class="stage-card">
          <div class="stage-meta">
            <span>Maßstabsgetreuer Vergleich neben einem 175 cm großen Menschen</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a class="btn" href="../">Interaktives Vergleichstool öffnen →</a>
              <a class="btn-ghost" href="groessenreihe/">Alle Tiere in einer Reihe</a>
              <a class="btn-ghost" href="quiz/">Tiergrößen-Quiz spielen</a>
              <a class="btn-ghost" href="rechner/">Mensch-Tier-Rechner</a>
            </div>
          </div>
          ${deHeroSvg}
        </section>

        <section class="card">
          <div class="card-head">
            <h2>${animals.length} Tiere nach Gruppen entdecken</h2>
            <a href="gruppen/" style="font-size:13.5px;font-weight:600;">Alle ${byGroup.size} Gruppen →</a>
          </div>
          <div class="scene-grid">
            ${[...byGroup.entries()].map(([gSlug, list]) => {
              const sorted = [...list].sort((x, y) => weightMidKg(y) - weightMidKg(x));
              const thumbs = sorted.slice(0, 3).map((a) => ANIMAL_IMAGES[a.id] ? `<img src="../img/animals/thumb/${a.id}.webp" alt="" loading="lazy" />` : "").join("");
              return `<a class="scene-card" href="gruppen/${gSlug}/">
                <div class="scene-art">${thumbs}</div>
                <strong>${esc(GROUP_DE[gSlug] || gSlug)} (${list.length})</strong>
                <small>Von ${esc(deName(sorted[0]))} bis ${esc(deName(sorted[sorted.length - 1]))}</small>
              </a>`;
            }).join("")}
          </div>
        </section>

        <section class="card">
          <div class="card-head">
            <h2>Beliebte Tier-Vergleiche &amp; Poster</h2>
            <div style="display:flex;gap:14px;font-size:13.5px;font-weight:600;">
              <a href="vergleich/">Alle ${validComparisons.length} Vergleiche →</a>
              <a href="poster/">Alle ${collections.length} Poster →</a>
            </div>
          </div>
          <div class="grid-cards">
            ${validComparisons.slice(0, 8).map((c) => {
              const A = BY_ID[c.a], B = BY_ID[c.b];
              return `<a class="animal-card" href="vergleich/${c.a}-vs-${c.b}/">
                <h3>${esc(deName(A))} vs. ${esc(deName(B))}</h3>
                <div class="meta">${esc(fmtDeLen(primaryCm(A)))} vs. ${esc(fmtDeLen(primaryCm(B)))} →</div>
              </a>`;
            }).join("")}
          </div>
        </section>

        <section class="card">
          <div class="card-head">
            <h2>Alle ${animals.length} Tiere nach Gewicht sortiert</h2>
            <a href="tiere/" style="font-size:13.5px;font-weight:600;">Zur Tier-Übersicht →</a>
          </div>
          <div class="lib-scroll">
            <table class="specs">
              <thead><tr><th>#</th><th>Tier</th><th>Gruppe</th><th>Größe (♂)</th><th>Gewicht (♂)</th><th>Tempo</th></tr></thead>
              <tbody>
                ${rankedAll.map((a, i) => `
                  <tr>
                    <td class="num-col">${i + 1}</td>
                    <td><a href="tiere/${a.id}/"><strong>${esc(deName(a))}</strong></a>${a.extinct ? '<span class="badge-extinct">Ausgestorben</span>' : ""}</td>
                    <td><a href="gruppen/${a.group}/">${esc(deGroup(a))}</a></td>
                    <td class="num-col">${esc(fmtDeLen(primaryCm(a)))}</td>
                    <td class="num-col">${esc(fmtDeKg(weightMidKg(a)))}</td>
                    <td class="num-col">${a.speed ? `${a.speed.topKmh} km/h` : "—"}</td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <h2>Häufige Fragen zu Tiergrößen</h2>
          ${deHomeFaqs.map((f, i) => `<details${i === 0 ? " open" : ""} style="margin-bottom:8px;"><summary style="cursor:pointer;font-weight:600;">${esc(f.q)}</summary><p class="muted" style="margin:5px 0 0;">${esc(f.a)}</p></details>`).join("")}
        </section>
      </main>
    `
  }));

  // 2. /de/tiere/ & 112 /de/tiere/<id>/
  addUrl("/de/tiere/");
  writeOut("de/tiere/index.html", layoutDe({
    title: `Alle ${animals.length} Tiere im Größenvergleich — Animal Size`,
    description: `Durchsuche alle ${animals.length} wilden und prähistorischen Tiere mit exakten Maßen, Gewichten, Beißkräften und Geschwindigkeiten.`,
    canonicalPath: "/de/tiere/",
    enPath: "/animals/",
    depth: 2,
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Alle Tiere (${animals.length})</h1>
        <p class="lede">Klicke auf ein Tier für den maßstabsgetreuen Vergleich mit einem Menschen, Männchen-vs.-Weibchen-Werte und Geschwindigkeitsdaten.</p>
      </div></header>
      <main id="main" class="wrap">
        <div class="grid-cards">
          ${animals.map((a) => `
            <a class="animal-card" href="${a.id}/">
              <div class="thumb">${ANIMAL_IMAGES[a.id] ? `<img src="../../img/animals/thumb/${a.id}.webp" alt="${esc(deName(a))}" loading="lazy" style="max-height:66px;max-width:100%;object-fit:contain;"/>` : ""}</div>
              <h3>${esc(deName(a))}${a.extinct ? '<span class="badge-extinct">Ausgestorben</span>' : ""}</h3>
              <div class="meta">${esc(deGroup(a))} · ${esc(fmtDeLen(primaryCm(a)))} · ${esc(fmtDeKg(weightMidKg(a)))}</div>
            </a>`).join("")}
        </div>
      </main>
    `
  }));

  for (const a of animals) {
    addUrl(`/de/tiere/${a.id}/`);
    const name = deName(a);
    const p = a.postures.default;
    const cm = primaryCm(a);
    const kg = weightMidKg(a);
    const svg = scaleCompareSvg([
      { name: "Mensch", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.35 },
      { id: a.id, name, shape: p.shape, scaleMetric: p.scaleMetric, valueCm: cm, weightKg: kg, color: a.extinct ? "var(--extinct)" : "var(--accent)", opacity: 0.92 }
    ], "../../../");

    const groupSorted = animals.filter((x) => x.group === a.group).sort((x, y) => weightMidKg(y) - weightMidKg(x));
    const gRank = groupSorted.findIndex((x) => x.id === a.id) + 1;
    const relComps = validComparisons.filter((c) => c.a === a.id || c.b === a.id).slice(0, 8);
    const ratioHuman = kg >= 75
      ? `etwa <strong>${(kg / 75).toFixed(1).replace(".", ",")}× so schwer</strong> wie ein 75 kg schwerer Mensch`
      : kg > 0
        ? `deutlich leichter als ein Mensch – erst rund <strong>${Math.round(75 / kg).toLocaleString("de-DE")} Tiere</strong> wiegen zusammen 75 kg`
        : "";

    const faqs = [
      { q: `Wie groß ist ein ${name} im Vergleich zum Menschen?`, a: `Ein ausgewachsenes ${name}-Männchen misst im Schnitt ${fmtDeLen(cm)} (${METRIC_DE[p.scaleMetric] || ""}) und wiegt ${fmtDeRangeKg(a.size.weight.m)} – verglichen mit einem 175 cm großen, 75 kg schweren Menschen.` },
      ...(a.speed ? [{ q: `Wie schnell ist ein ${name}?`, a: `Die Höchstgeschwindigkeit (${DOMAIN_DE[a.speed.domain] || a.speed.domain}) liegt bei rund ${a.speed.topKmh} km/h.` }] : []),
      ...(a.extras && a.extras.bitePsi ? [{ q: `Wie stark ist die Beißkraft von ${name}?`, a: `Die Beißkraft wird auf rund ${a.extras.bitePsi.toLocaleString("de-DE")} PSI geschätzt – etwa ${(a.extras.bitePsi / 162).toFixed(1).replace(".", ",")}× stärker als ein menschlicher Biss.` }] : [])
    ];

    writeOut(`de/tiere/${a.id}/index.html`, layoutDe({
      title: `Wie groß ist ein ${name}? Größe, Gewicht & Tempo (${fmtDeLen(cm)}) — Animal Size`,
      description: `${name} (${a.latin}) maßstabsgetreu neben einem Menschen: ${fmtDeLen(cm)}, ${fmtDeRangeKg(a.size.weight.m)}${a.speed ? `, bis zu ${a.speed.topKmh} km/h` : ""}.`,
      canonicalPath: `/de/tiere/${a.id}/`,
      enPath: `/animals/${a.id}/`,
      depth: 3,
      ogImage: `img/og/animal-${a.id}.png`,
      ldJson: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Animal Size", "item": `${site.domain}/de/` },
              { "@type": "ListItem", "position": 2, "name": "Tiere", "item": `${site.domain}/de/tiere/` },
              { "@type": "ListItem", "position": 3, "name": name, "item": `${site.domain}/de/tiere/${a.id}/` }
            ]
          },
          {
            "@type": "FAQPage",
            "mainEntity": faqs.map((f) => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } }))
          }
        ]
      },
      bodyHtml: `
        <header class="site-header"><div class="wrap">
          <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Tiere</a> · <a href="../../gruppen/${a.group}/">${esc(deGroup(a))}</a> · <em>${esc(a.latin)}</em></div>
          <h1>${esc(name)}${a.extinct ? '<span class="badge-extinct">Ausgestorben</span>' : ""}</h1>
          <p class="lede">Typisches Männchen: ${esc(fmtDeLen(cm))} (${esc(METRIC_DE[p.scaleMetric] || "")}), ${esc(fmtDeRangeKg(a.size.weight.m))}${a.speed ? ` · Höchsttempo ${a.speed.topKmh} km/h` : ""}.</p>
        </div></header>
        <main id="main" class="wrap">
          <section class="stage-card">
            <div class="stage-meta">
              <span><strong>${esc(name)}</strong> maßstabsgetreu neben einem 175 cm großen Menschen</span>
              <a class="btn" rel="nofollow" href="../../../?a=${a.id}">Im Größentool öffnen →</a>
            </div>
            ${svg}
          </section>

          <div class="facts-grid">
            <div class="fact-tile"><div class="k">${esc(METRIC_DE[p.scaleMetric] || "Größe")} (♂)</div><div class="v">${esc(fmtDeLen(cm))}</div></div>
            ${a.size.standingHeight ? `<div class="fact-tile"><div class="k">Aufgerichtet (♂)</div><div class="v">${esc(fmtDeRangeLen(a.size.standingHeight.m))}</div></div>` : ""}
            ${a.size.length ? `<div class="fact-tile"><div class="k">Körperlänge (♂)</div><div class="v">${esc(fmtDeRangeLen(a.size.length.m))}</div></div>` : ""}
            <div class="fact-tile"><div class="k">Gewicht (♂)</div><div class="v">${esc(fmtDeRangeKg(a.size.weight.m))}</div></div>
            ${a.size.weight && a.size.weight.f ? `<div class="fact-tile"><div class="k">Gewicht (♀)</div><div class="v">${esc(fmtDeRangeKg(a.size.weight.f))}</div></div>` : ""}
            ${a.speed ? `<div class="fact-tile"><div class="k">Tempo (${esc(DOMAIN_DE[a.speed.domain] || a.speed.domain)})</div><div class="v">${a.speed.topKmh} km/h</div></div>` : ""}
            ${a.extras && a.extras.bitePsi ? `<div class="fact-tile"><div class="k">Beißkraft</div><div class="v">${a.extras.bitePsi.toLocaleString("de-DE")} PSI</div></div>` : ""}
            ${a.extras && a.extras.lifespan ? `<div class="fact-tile"><div class="k">Lebenserwartung</div><div class="v">${a.extras.lifespan[0]}–${a.extras.lifespan[1]} J.</div></div>` : ""}
          </div>

          <section class="card prose">
            <h2>${esc(name)} im Vergleich zum Menschen</h2>
            <p>Mit einem typischen Gewicht von <strong>${esc(fmtDeRangeKg(a.size.weight.m))}</strong> ist ein erwachsenes ${esc(name)}-Männchen ${ratioHuman}. In unserer Gruppe <a href="../../gruppen/${a.group}/">${esc(deGroup(a))}</a> belegt es <strong>Platz ${gRank} von ${groupSorted.length}</strong> nach Körpergewicht.</p>
            ${a.speed ? `<p>Bei einer Spitzengeschwindigkeit von <strong>${a.speed.topKmh} km/h</strong> (${esc(DOMAIN_DE[a.speed.domain] || a.speed.domain)}) ist ${esc(name)} ${a.speed.topKmh > 24 ? "schneller als ein durchschnittlicher menschlicher Sprinter (~24 km/h)." : "langsamer als ein durchschnittlicher menschlicher Sprinter (~24 km/h)."}</p>` : ""}
          </section>

          <section class="card">
            <h2>Häufige Fragen</h2>
            ${faqs.map((f, i) => `<details${i === 0 ? " open" : ""} style="margin-bottom:8px;"><summary style="cursor:pointer;font-weight:600;">${esc(f.q)}</summary><p class="muted" style="margin:5px 0 0;">${esc(f.a)}</p></details>`).join("")}
          </section>

          ${relComps.length ? `
            <section class="card">
              <h2>Beliebte Vergleiche mit ${esc(name)}</h2>
              <div class="grid-cards">
                ${relComps.map((c) => {
                  const other = BY_ID[c.a === a.id ? c.b : c.a];
                  return `<a class="animal-card" href="../../vergleich/${c.a}-vs-${c.b}/"><h3>${esc(name)} vs. ${esc(deName(other))}</h3><div class="meta">Maßstabsvergleich ansehen →</div></a>`;
                }).join("")}
              </div>
            </section>` : ""}
        </main>
      `
    }));
  }

  // 3. /de/vergleich/ & 173 /de/vergleich/<a-vs-b>/
  addUrl("/de/vergleich/");
  writeOut("de/vergleich/index.html", layoutDe({
    title: `Tier-Größenvergleiche (${validComparisons.length} Duelle im Maßstab) — Animal Size`,
    description: `Entdecke ${validComparisons.length} kuratierte Tiervergleiche im exakten Maßstab: Eisbär vs. Grizzlybär, Orca vs. Weißer Hai, T. rex vs. Elefant und viele mehr.`,
    canonicalPath: "/de/vergleich/",
    enPath: "/compare/",
    depth: 2,
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Beliebte Tier-Größenvergleiche (${validComparisons.length})</h1>
        <p class="lede">Direkte Kopf-an-Kopf-Vergleiche von Größe, Gewicht, Beißkraft und Geschwindigkeit neben einem 175 cm großen Menschen.</p>
      </div></header>
      <main id="main" class="wrap">
        <div class="grid-cards">
          ${validComparisons.map((c) => {
            const A = BY_ID[c.a], B = BY_ID[c.b];
            return `<a class="animal-card" href="${c.a}-vs-${c.b}/">
              <h3>${esc(deName(A))} vs. ${esc(deName(B))}</h3>
              <div class="meta">${esc(fmtDeLen(primaryCm(A)))} vs. ${esc(fmtDeLen(primaryCm(B)))} →</div>
            </a>`;
          }).join("")}
        </div>
      </main>
    `
  }));

  for (const c of validComparisons) {
    const A = BY_ID[c.a], B = BY_ID[c.b];
    const slug = `${c.a}-vs-${c.b}`;
    addUrl(`/de/vergleich/${slug}/`);
    const nA = deName(A), nB = deName(B);
    const cmA = primaryCm(A), cmB = primaryCm(B);
    const wA = weightMidKg(A), wB = weightMidKg(B);
    const heavier = wA >= wB ? A : B;
    const lighter = wA >= wB ? B : A;
    const ratio = weightMidKg(lighter) > 0 ? (weightMidKg(heavier) / weightMidKg(lighter)).toFixed(1).replace(".", ",") : null;
    const faster = (A.speed && B.speed) ? (A.speed.topKmh >= B.speed.topKmh ? A : B) : null;

    const svg = scaleCompareSvg([
      { name: "Mensch", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.32 },
      { id: A.id, name: nA, shape: A.postures.default.shape, scaleMetric: A.postures.default.scaleMetric, valueCm: cmA, weightKg: wA, color: "#266b4e", opacity: 0.92 },
      { id: B.id, name: nB, shape: B.postures.default.shape, scaleMetric: B.postures.default.scaleMetric, valueCm: cmB, weightKg: wB, color: "#2b6cb0", opacity: 0.92 }
    ], "../../../");

    const moreA = validComparisons.filter((m) => (m.a === A.id || m.b === A.id) && `${m.a}-vs-${m.b}` !== slug).slice(0, 4);
    const moreB = validComparisons.filter((m) => (m.a === B.id || m.b === B.id) && `${m.a}-vs-${m.b}` !== slug).slice(0, 4);

    const faqs = [
      { q: `Wer ist schwerer: ${nA} oder ${nB}?`, a: ratio ? `${deName(heavier)} ist im Schnitt rund ${ratio}× schwerer als ${deName(lighter)} (${fmtDeRangeKg(heavier.size.weight.m)} vs. ${fmtDeRangeKg(lighter.size.weight.m)}).` : `Siehe Tabelle oben für die genauen Gewichtsbereiche.` },
      ...(faster ? [{ q: `Wer ist schneller: ${nA} oder ${nB}?`, a: `${deName(faster)} erreicht bis zu ${faster.speed.topKmh} km/h, verglichen mit ${(faster === A ? B : A).speed.topKmh} km/h bei ${deName(faster === A ? B : A)}.` }] : [])
    ];

    writeOut(`de/vergleich/${slug}/index.html`, layoutDe({
      title: `${nA} vs. ${nB}: Wer ist größer? (Maßstabsvergleich) — Animal Size`,
      description: `${nA} und ${nB} im exakten Größenvergleich neben einem Menschen: Gewicht, Länge, Beißkraft und Geschwindigkeit auf einen Blick.`,
      canonicalPath: `/de/vergleich/${slug}/`,
      enPath: `/compare/${slug}/`,
      depth: 3,
      ogImage: `img/og/compare-${slug}.png`,
      ldJson: {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqs.map((f) => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } }))
      },
      bodyHtml: `
        <header class="site-header"><div class="wrap">
          <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Vergleiche</a></div>
          <h1>${esc(nA)} vs. ${esc(nB)}: Wer ist größer?</h1>
          <p class="lede">${ratio ? `Nach typischem Männchen-Gewicht ist ${esc(deName(heavier))} etwa ${ratio}× schwerer als ${esc(deName(lighter))} (${esc(fmtDeKg(weightMidKg(heavier)))} vs. ${esc(fmtDeKg(weightMidKg(lighter)))}).` : `Maßstabsgetreuer Vergleich von ${esc(nA)} und ${esc(nB)}.`}</p>
        </div></header>
        <main id="main" class="wrap">
          <section class="stage-card">
            <div class="stage-meta">
              <span>Maßstabsgetreu neben einem 175 cm großen Menschen</span>
              <a class="btn" rel="nofollow" href="../../../?a=${A.id},${B.id}">Im Größentool anpassen →</a>
            </div>
            ${svg}
          </section>

          <div class="verdict-grid">
            <div class="verdict-tile"><div class="k">Schwerer (♂)</div><div class="winner">${esc(deName(heavier))}</div><div class="detail">${ratio ? `${ratio}× schwerer` : esc(fmtDeKg(weightMidKg(heavier)))}</div></div>
            <div class="verdict-tile"><div class="k">Größeres Hauptmaß</div><div class="winner">${esc(cmA >= cmB ? nA : nB)}</div><div class="detail">${esc(fmtDeLen(Math.max(cmA, cmB)))} vs. ${esc(fmtDeLen(Math.min(cmA, cmB)))}</div></div>
            ${faster ? `<div class="verdict-tile"><div class="k">Schneller</div><div class="winner">${esc(deName(faster))}</div><div class="detail">${faster.speed.topKmh} km/h vs. ${(faster === A ? B : A).speed.topKmh} km/h</div></div>` : ""}
          </div>

          <section class="card">
            <h2>Zahlen im direkten Vergleich</h2>
            <div class="table-wrap">
              <table class="specs">
                <thead><tr><th>Wert</th><th><a href="../../tiere/${A.id}/">${esc(nA)}</a></th><th><a href="../../tiere/${B.id}/">${esc(nB)}</a></th></tr></thead>
                <tbody>
                  <tr><td>Hauptmaß (♂)</td><td class="num-col">${esc(fmtDeLen(cmA))}</td><td class="num-col">${esc(fmtDeLen(cmB))}</td></tr>
                  <tr><td>Körperlänge (♂)</td><td class="num-col">${esc(fmtDeRangeLen(A.size.length && A.size.length.m))}</td><td class="num-col">${esc(fmtDeRangeLen(B.size.length && B.size.length.m))}</td></tr>
                  <tr><td>Gewicht (♂)</td><td class="num-col">${esc(fmtDeRangeKg(A.size.weight && A.size.weight.m))}</td><td class="num-col">${esc(fmtDeRangeKg(B.size.weight && B.size.weight.m))}</td></tr>
                  <tr><td>Gewicht (♀)</td><td class="num-col">${esc(fmtDeRangeKg(A.size.weight && A.size.weight.f))}</td><td class="num-col">${esc(fmtDeRangeKg(B.size.weight && B.size.weight.f))}</td></tr>
                  <tr><td>Höchsttempo</td><td class="num-col">${A.speed ? `${A.speed.topKmh} km/h` : "—"}</td><td class="num-col">${B.speed ? `${B.speed.topKmh} km/h` : "—"}</td></tr>
                  <tr><td>Beißkraft</td><td class="num-col">${A.extras && A.extras.bitePsi ? `${A.extras.bitePsi.toLocaleString("de-DE")} PSI` : "—"}</td><td class="num-col">${B.extras && B.extras.bitePsi ? `${B.extras.bitePsi.toLocaleString("de-DE")} PSI` : "—"}</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="card">
            <h2>Kurzantworten</h2>
            ${faqs.map((f, i) => `<details${i === 0 ? " open" : ""} style="margin-bottom:8px;"><summary style="cursor:pointer;font-weight:600;">${esc(f.q)}</summary><p class="muted" style="margin:5px 0 0;">${esc(f.a)}</p></details>`).join("")}
          </section>

          ${(moreA.length || moreB.length) ? `
            <section class="card">
              <h2>Weitere Vergleiche</h2>
              <div class="grid-cards">
                ${[...moreA, ...moreB].slice(0, 6).map((m) => {
                  const X = BY_ID[m.a], Y = BY_ID[m.b];
                  return `<a class="animal-card" href="../${m.a}-vs-${m.b}/"><h3>${esc(deName(X))} vs. ${esc(deName(Y))}</h3><div class="meta">Vergleich ansehen →</div></a>`;
                }).join("")}
              </div>
            </section>` : ""}
        </main>
      `
    }));
  }

  // 4. /de/gruppen/ & 11 /de/gruppen/<slug>/
  addUrl("/de/gruppen/");
  writeOut("de/gruppen/index.html", layoutDe({
    title: "Tiergruppen im Größenvergleich — Animal Size",
    description: "Entdecke alle 11 Tiergruppen im Maßstab: Bären, Raubkatzen, Landgiganten, Meeresgiganten, Haie, Dinosaurier, Vögel, Reptilien und Primaten.",
    canonicalPath: "/de/gruppen/",
    enPath: "/groups/",
    depth: 2,
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Tiergruppen im Größenvergleich</h1>
        <p class="lede">Alle ${animals.length} Tiere nach zoologischen Gruppen geordnet – mit Maßstabsgrafik und Rangliste.</p>
      </div></header>
      <main id="main" class="wrap">
        <div class="scene-grid">
          ${[...byGroup.entries()].map(([gSlug, list]) => {
            const sorted = [...list].sort((x, y) => weightMidKg(y) - weightMidKg(x));
            const thumbs = sorted.slice(0, 3).map((a) => ANIMAL_IMAGES[a.id] ? `<img src="../../img/animals/thumb/${a.id}.webp" alt="" loading="lazy" />` : "").join("");
            return `<a class="scene-card" href="${gSlug}/">
              <div class="scene-art">${thumbs}</div>
              <strong>${esc(GROUP_DE[gSlug] || gSlug)} (${list.length})</strong>
              <small>${esc(deName(sorted[0]))} bis ${esc(deName(sorted[sorted.length - 1]))}</small>
            </a>`;
          }).join("")}
        </div>
      </main>
    `
  }));

  for (const [gSlug, list] of byGroup.entries()) {
    addUrl(`/de/gruppen/${gSlug}/`);
    const gName = GROUP_DE[gSlug] || gSlug;
    const sorted = [...list].sort((x, y) => weightMidKg(y) - weightMidKg(x));
    const lineup = sorted.slice(0, 5);
    const svg = scaleCompareSvg([
      { name: "Mensch", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.34 },
      ...lineup.map((a) => ({ id: a.id, name: deName(a), shape: a.postures.default.shape, scaleMetric: a.postures.default.scaleMetric, valueCm: primaryCm(a), weightKg: weightMidKg(a) }))
    ], "../../../");
    writeOut(`de/gruppen/${gSlug}/index.html`, layoutDe({
      title: `${gName} im Größenvergleich (${list.length} Arten) — Animal Size`,
      description: `Alle ${list.length} Arten aus der Gruppe ${gName} maßstabsgetreu verglichen – von ${deName(sorted[0])} bis ${deName(sorted[sorted.length - 1])}.`,
      canonicalPath: `/de/gruppen/${gSlug}/`,
      enPath: `/groups/${gSlug}/`,
      depth: 3,
      ogImage: `img/og/group-${gSlug}.png`,
      bodyHtml: `
        <header class="site-header"><div class="wrap">
          <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Tiergruppen</a> · ${list.length} Arten</div>
          <h1>${esc(gName)} im Größenvergleich</h1>
          <p class="lede">Vom größten Vertreter (${esc(deName(sorted[0]))}, ${esc(fmtDeRangeKg(sorted[0].size.weight.m))}) bis zum kleinsten (${esc(deName(sorted[sorted.length - 1]))}).</p>
        </div></header>
        <main id="main" class="wrap">
          <section class="stage-card">
            <div class="stage-meta"><span>Maßstabsgetreue Auswahl neben einem 175 cm großen Menschen</span><a class="btn" rel="nofollow" href="../../../?a=${lineup.map((a) => a.id).join(",")}">Im Größentool anpassen →</a></div>
            ${svg}
          </section>
          <section class="card">
            <h2>Alle ${list.length} Arten nach Gewicht sortiert</h2>
            <div class="table-wrap">
              <table class="specs">
                <thead><tr><th>#</th><th>Tier</th><th>Größe (♂)</th><th>Gewicht (♂)</th><th>Tempo</th></tr></thead>
                <tbody>
                  ${sorted.map((a, i) => `<tr>
                    <td class="num-col">${i + 1}</td>
                    <td><a href="../../tiere/${a.id}/"><strong>${esc(deName(a))}</strong></a>${a.extinct ? '<span class="badge-extinct">Ausgestorben</span>' : ""}</td>
                    <td class="num-col">${esc(fmtDeLen(primaryCm(a)))}</td>
                    <td class="num-col">${esc(fmtDeRangeKg(a.size.weight.m))}</td>
                    <td class="num-col">${a.speed ? `${a.speed.topKmh} km/h` : "—"}</td>
                  </tr>`).join("")}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      `
    }));
  }

  // 5. /de/poster/ & 15 /de/poster/<slug>/
  addUrl("/de/poster/");
  writeOut("de/poster/index.html", layoutDe({
    title: `Tiergrößen-Poster & Übersichten (${collections.length}) — Animal Size`,
    description: "Kuratierte Tiergrößen-Poster zum Herunterladen und Ausdrucken: größte Bären aller Zeiten, Riesenvögel neben Menschen, stärkste Beißkraft und mehr.",
    canonicalPath: "/de/poster/",
    enPath: "/posters/",
    depth: 2,
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Tiergrößen-Poster (${collections.length})</h1>
        <p class="lede">Maßstabsgetreue Übersichten, Kontinent-Duelle und Ranglisten – direkt im Browser ansehen oder als PNG herunterladen.</p>
      </div></header>
      <main id="main" class="wrap">
        <div class="grid-cards">
          ${collections.map((c) => {
            const pDe = POSTER_DE[c.slug] || { title: c.title, desc: c.description };
            return `<a class="animal-card" href="${c.slug}/">
              <div class="meta" style="color:var(--accent);font-weight:700;">${esc(c.tag)}</div>
              <h3>${esc(pDe.title)}</h3>
              <div class="meta">${esc(pDe.desc)}</div>
            </a>`;
          }).join("")}
        </div>
      </main>
    `
  }));

  for (const col of collections) {
    addUrl(`/de/poster/${col.slug}/`);
    const pDe = POSTER_DE[col.slug] || { title: col.title, desc: col.description };
    const entries = col.layout === "vs-lineup"
      ? (col.pairs || []).flatMap((p) => [p.left, p.right])
      : (col.items || []);
    const seen = new Set();
    const list = entries.map((e) => BY_ID[e.id]).filter((a) => a && !seen.has(a.id) && seen.add(a.id));
    const svg = scaleCompareSvg([
      { name: "Mensch", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.34 },
      ...list.slice(0, 6).map((a) => ({ id: a.id, name: deName(a), shape: a.postures.default.shape, scaleMetric: a.postures.default.scaleMetric, valueCm: primaryCm(a), weightKg: weightMidKg(a) }))
    ], "../../../");

    writeOut(`de/poster/${col.slug}/index.html`, layoutDe({
      title: `${pDe.title} — Tiergrößen-Poster`,
      description: pDe.desc,
      canonicalPath: `/de/poster/${col.slug}/`,
      enPath: `/posters/${col.slug}/`,
      depth: 3,
      ogImage: `img/og/poster-${col.slug}.png`,
      bodyHtml: `
        <header class="site-header"><div class="wrap">
          <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Poster</a></div>
          <h1>${esc(pDe.title)}</h1>
          <p class="lede">${esc(pDe.desc)}</p>
        </div></header>
        <main id="main" class="wrap">
          <section class="stage-card">
            <div class="stage-meta">
              <span>Maßstabsgetreue Vorschau</span>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <a class="btn" href="../../../posters/${col.slug}/">Vollbild-Poster &amp; PNG-Download →</a>
              </div>
            </div>
            ${svg}
          </section>
          <section class="card">
            <h2>Tiere in diesem Poster</h2>
            <div class="table-wrap">
              <table class="specs">
                <thead><tr><th>Tier</th><th>Größe (♂)</th><th>Gewicht (♂)</th><th>Tempo</th></tr></thead>
                <tbody>
                  ${list.map((a) => `<tr>
                    <td><a href="../../tiere/${a.id}/"><strong>${esc(deName(a))}</strong></a></td>
                    <td class="num-col">${esc(fmtDeLen(primaryCm(a)))}</td>
                    <td class="num-col">${esc(fmtDeRangeKg(a.size.weight.m))}</td>
                    <td class="num-col">${a.speed ? `${a.speed.topKmh} km/h` : "—"}</td>
                  </tr>`).join("")}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      `
    }));
  }

  // 6. /de/quiz/, /de/rechner/, /de/geschwindigkeit/, /de/ueber-die-daten/
  addUrl("/de/quiz/");
  writeOut("de/quiz/index.html", layoutDe({
    title: "Tiergrößen-Quiz: Welches Tier ist schwerer? & Tages-Challenge — Animal Size",
    description: "Teste dein Wissen im Tiergrößen-Quiz: Welches Tier wiegt mehr? Und triff den echten Maßstab in der täglichen Scale-It-Challenge.",
    canonicalPath: "/de/quiz/",
    enPath: "/quiz/",
    depth: 2,
    bodyHtml: interactive.renderQuizBody("de", "../"),
    extraScripts: `<script src="../../${asset("js/quiz.js")}"></script>`
  }));

  const lineupList = lineup.lineupData({
    animals, ANIMAL_IMAGES, lang: "de", nameOf: deName, groupOf: deGroup, urlOf: (a) => `tiere/${a.id}/`
  });
  addUrl("/de/groessenreihe/");
  writeOut("de/groessenreihe/index.html", layoutDe({
    title: `Tiergrößen im Vergleich: ${animals.length} Tiere vom kleinsten zum größten — Animal Size`,
    description: `${animals.length} Tiere in einer Reihe, alle im gleichen Maßstab: von ${lineupList[0].name} über Löwe, Elefant und Wal bis ${lineupList[lineupList.length - 1].name}.`,
    canonicalPath: "/de/groessenreihe/",
    enPath: "/lineup/",
    depth: 2,
    ogImage: "img/og/lineup.png",
    ldJson: lineup.lineupSchema({ list: lineupList, name: "Tiere vom kleinsten zum größten", base: `${site.domain}/de/` }),
    bodyHtml: lineup.renderLineupBody({ list: lineupList, lang: "de", rootPrefix: "../", imgPrefix: "../../" }),
    extraScripts: `<script src="../../${asset("js/lineup.js")}"></script>`
  }));

  addUrl("/de/rechner/");
  writeOut("de/rechner/index.html", layoutDe({
    title: "Mensch-Tier-Rechner: Wie viele von dir sind 1 Blauwal? — Animal Size",
    description: "Vergleiche deine eigene Größe, dein Gewicht und dein Sprinttempo mit 112 Wildtieren und prüfe, welchen Tieren du davonlaufen könntest.",
    canonicalPath: "/de/rechner/",
    enPath: "/calculators/human-scale/",
    depth: 2,
    bodyHtml: interactive.renderCalculatorBody("de", "../"),
    extraScripts: `<script src="../../${asset("js/calculator.js")}"></script>`
  }));

  addUrl("/de/geschwindigkeit/");
  const fastestLand = animals.filter((a) => a.speed && a.speed.domain === "land").sort((x, y) => y.speed.topKmh - x.speed.topKmh).slice(0, 12);
  writeOut("de/geschwindigkeit/index.html", layoutDe({
    title: "Schnellste Tiere der Welt: Land, Luft & Wasser — Animal Size",
    description: "Vergleiche die Höchstgeschwindigkeiten wilder Tiere in Luft, Land und Wasser – vom Wanderfalken (320 km/h) und Geparden (104 km/h) bis zum Blauflossen-Thunfisch.",
    canonicalPath: "/de/geschwindigkeit/",
    enPath: "/speed/",
    depth: 2,
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Die schnellsten Tiere der Welt</h1>
        <p class="lede">Spitzengeschwindigkeiten an Land, in der Luft und im Wasser – plus interaktiver Renn-Simulator.</p>
      </div></header>
      <main id="main" class="wrap">
        <section class="card">
          <div class="card-head">
            <h2>Schnellste Landtiere im Überblick</h2>
            <a class="btn" href="../../speed/">Zum interaktiven Renn-Simulator →</a>
          </div>
          <div class="table-wrap">
            <table class="specs">
              <thead><tr><th>#</th><th>Tier</th><th>Spitzentempo</th><th>Dauertempo</th></tr></thead>
              <tbody>
                ${fastestLand.map((a, i) => `<tr><td class="num-col">${i + 1}</td><td><a href="../tiere/${a.id}/"><strong>${esc(deName(a))}</strong></a></td><td class="num-col">${a.speed.topKmh} km/h</td><td class="num-col">${a.speed.sustainedKmh ? `${a.speed.sustainedKmh} km/h` : "—"}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    `
  }));

  addUrl("/de/ueber-die-daten/");
  writeOut("de/ueber-die-daten/index.html", layoutDe({
    title: "Über die Daten & Maßstabs-Methodik — Animal Size",
    description: "Wie Animal Size Maße für 112 wilde und ausgestorbene Tierarten recherchiert, verschiedene Körperpläne exakt skaliert und zoologische Quellen prüft.",
    canonicalPath: "/de/ueber-die-daten/",
    enPath: "/about/",
    depth: 2,
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Über die Daten &amp; Methodik</h1>
        <p class="lede">Wie wir ${animals.length} lebende und prähistorische Tierarten wissenschaftlich sauber vermessen und maßstabsgetreu darstellen.</p>
      </div></header>
      <main id="main" class="wrap" style="max-width:860px;">
        <section class="card prose">
          <h2>Warum wir verschiedene Maßachsen nutzen</h2>
          <p>Vierbeiner wie Bären, Raubkatzen und Elefanten werden über die <strong>Schulterhöhe (Widerristhöhe)</strong> skaliert, aufrecht stehende Tiere wie Giraffe oder Strauß über die <strong>Gesamthöhe</strong>, Wale, Haie, Krokodile und Schlangen über die <strong>Körperlänge</strong> und Segelflieger über die <strong>Flügelspannweite</strong>. Für Bären und Menschenaffen gibt es zusätzlich aufrechte Haltungen.</p>
          <p>Standardmäßig zeigen wir typische Mittelwerte gesunder erwachsener Wildtiere statt verzerrter Einzelrekorde. Zu unseren Hauptquellen zählen Animal Diversity Web, IUCN Red List, Smithsonian sowie begutachtete paläontologische Fachliteratur.</p>
        </section>
      </main>
    `
  }));

  return count;
}

module.exports = { buildDe };
