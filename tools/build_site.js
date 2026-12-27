#!/usr/bin/env node
/**
 * Static site generator for animalsize.com
 * Reads content/animals.json, content/references.json, content/comparisons.json, content/site.json
 * and generates:
 *   - index.html from tools/home.html
 *   - js/animals-data.js
 *   - animals/index.html & animals/<id>/index.html
 *   - compare/index.html & compare/<a-vs-b>/index.html
 *   - speed/index.html
 *   - sitemap.xml & robots.txt
 */
const fs = require("fs");
const crypto = require("crypto");
const discover = require("./discover");
const { buildPosters } = require("./posters");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const assetHashes = {};
function asset(rel) {
  if (!assetHashes[rel]) {
    const full = path.join(ROOT, rel);
    const h = fs.existsSync(full)
      ? crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex").slice(0, 8)
      : "1";
    assetHashes[rel] = `${rel}?v=${h}`;
  }
  return assetHashes[rel];
}

const site = readJson("content/site.json");
const animals = readJson("content/animals.json");
const references = readJson("content/references.json");
const comparisons = readJson("content/comparisons.json");
const collections = fs.existsSync(path.join(ROOT, "content/collections.json")) ? readJson("content/collections.json") : [];
// "a" or "an" before an animal name ("an African Lion", but "a Eurasian Lynx").
const art = (name) => (/^[aeio]/i.test(name) && !/^eu/i.test(name) ? "an" : "a");
const Art = (name) => (art(name) === "an" ? "An" : "A");
// Plain-English wording for the scale metric shown in the FAQ answer.
const METRIC_PHRASE = { shoulderHeight: "at the shoulder", totalHeight: "tall", length: "long", wingspan: "from wingtip to wingtip" };
const photos = fs.existsSync(path.join(ROOT, "content/photos.json")) ? readJson("content/photos.json") : {};
const ANIMAL_IMAGES = (() => {
  const fp = path.join(ROOT, "js/animal-images.js");
  if (!fs.existsSync(fp)) return {};
  const raw = fs.readFileSync(fp, "utf8");
  const i = raw.indexOf("{");
  return i !== -1 ? JSON.parse(raw.slice(i).replace(/;\s*$/, "")) : {};
})();

function readAnimalMd(id) {
  const fp = path.join(ROOT, "content", "animals", `${id}.md`);
  if (!fs.existsSync(fp)) return "";
  const raw = fs.readFileSync(fp, "utf8").trim();
  if (!raw) return "";
  return raw
    .split(/\n\s*\n/)
    .map((para) => {
      const html = esc(para.trim()).replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      return `<p style="margin:0 0 10px;color:var(--ink-2);">${html}</p>`;
    })
    .join("");
}

function analyticsTag() {
  const a = site.analytics || {};
  if (!a.provider || !a.id) return "";
  if (a.provider === "cloudflare") {
    // spa: false counts real page loads only. The tools rewrite the address on every change, which would each count as a page view.
    return `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${esc(a.id)}","spa":false}'></script>`;
  }
  if (a.provider === "plausible") {
    return `<script defer data-domain="${esc(a.id)}" src="https://plausible.io/js/script.js"></script>`;
  }
  if (a.provider === "goatcounter") {
    return `<script data-goatcounter="https://${esc(a.id)}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>`;
  }
  return "";
}
const R = require(path.join(ROOT, "js/animal-renderer.js")) || globalThis.AnimalRenderer;

// Load AnimalRenderer cleanly in Node
if (!globalThis.AnimalRenderer) {
  require(path.join(ROOT, "js/animal-renderer.js"));
}
const Renderer = globalThis.AnimalRenderer;

const BY_ID = Object.fromEntries(animals.map((a) => [a.id, a]));

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeOut(rel, content) {
  const full = path.join(ROOT, rel);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, content, "utf8");
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function mid(pair) {
  return pair ? (pair[0] + pair[1]) / 2 : null;
}

function fmtLen(cm) {
  if (cm == null) return "—";
  if (cm >= 200) return `${(cm / 100).toFixed(2).replace(/\.00$/, "")} m`;
  if (cm < 10) return `${cm.toFixed(1)} cm`;
  return `${Math.round(cm)} cm`;
}

function fmtRangeLen(pair) {
  if (!pair) return "—";
  if (pair[1] >= 200) return `${(pair[0] / 100).toFixed(1)}–${(pair[1] / 100).toFixed(1)} m`;
  if (pair[1] < 10) return `${pair[0]}–${pair[1]} cm`;
  return `${Math.round(pair[0])}–${Math.round(pair[1])} cm`;
}

function fmtRangeKg(pair) {
  if (!pair) return "—";
  if (pair[1] >= 1000) return `${(pair[0] / 1000).toFixed(1)}–${(pair[1] / 1000).toFixed(1)} t`;
  if (pair[1] < 0.1) return `${Math.round(pair[0] * 1000)}–${Math.round(pair[1] * 1000)} g`;
  return `${pair[0].toLocaleString()}–${pair[1].toLocaleString()} kg`;
}

function primaryCm(a) {
  const p = a.postures.default;
  const obj = a.size[p.scaleMetric] || a.size.shoulderHeight || a.size.totalHeight || a.size.length || a.size.wingspan;
  return mid(obj && (obj.m || obj.f)) || 100;
}

function weightMidKg(a) {
  const w = a.size.weight;
  return mid(w && (w.m || w.f)) || 0;
}

function fmtWeightShort(kg) {
  if (!kg) return "";
  if (kg >= 1000) return `${(kg / 1000).toFixed(1)} t`;
  if (kg < 0.1) return `${Math.round(kg * 1000)} g`;
  if (kg < 10) return `${kg.toFixed(1)} kg`;
  return `${Math.round(kg).toLocaleString()} kg`;
}

function scaleCompareSvg(items, rootPrefix = "../../") {
  // items: [{ id, name, shape, scaleMetric, valueCm, weightKg, color, opacity }]
  const W = 760, H = 274, padL = 24, padR = 24, padT = 20, padB = 56;
  const groundY = H - padB;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const dims = items.map((it) => {
    const raster = it.id ? ANIMAL_IMAGES[it.id] : null;
    if (raster) {
      const aspect = raster[0], anchorY = raster[1] || 0.82;
      let wCm, hCm;
      if (it.scaleMetric === "length" || it.scaleMetric === "wingspan") {
        wCm = it.valueCm; hCm = it.valueCm / aspect;
      } else if (it.scaleMetric === "shoulderHeight") {
        hCm = it.valueCm / anchorY; wCm = hCm * aspect;
      } else {
        hCm = it.valueCm; wCm = it.valueCm * aspect;
      }
      return { ...it, wCm, hCm, rasterUrl: `${rootPrefix}img/animals/web/${it.id}.webp` };
    }
    return { ...it, ...Renderer.dimensionsCm(it.shape, it.scaleMetric, it.valueCm) };
  });

  const maxH = Math.max(...dims.map((d) => d.hCm));
  const gapCm = Math.max(maxH * 0.15, 14);
  const totalW = dims.reduce((acc, d) => acc + d.wCm, 0) + gapCm * Math.max(0, dims.length - 1);
  const scale = Math.min(plotH / (maxH * 1.08), plotW / (totalW * 1.02));
  let x = padL + Math.max(0, (plotW - totalW * scale) / 2);

  let body = `<line x1="${padL}" y1="${groundY}" x2="${W - padR}" y2="${groundY}" stroke="var(--ink-3)" stroke-width="1.2"/>`;
  for (const d of dims) {
    const s = Renderer.getShape(d.shape);
    const drawW = Math.max(d.wCm * scale, 3);
    const drawH = Math.max(d.hCm * scale, 3);
    const y = groundY - drawH;
    if (d.rasterUrl) {
      body += `<image href="${d.rasterUrl}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${drawW.toFixed(1)}" height="${drawH.toFixed(1)}" preserveAspectRatio="none"/>`;
    } else {
      body += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(drawW / s.vb[0]).toFixed(4)},${(drawH / s.vb[1]).toFixed(4)})"><path d="${s.d}" fill="${d.color}" fill-opacity="${d.opacity ?? 0.9}" fill-rule="evenodd"/></g>`;
    }
    const cx = x + drawW / 2;
    body += `<text x="${cx.toFixed(1)}" y="${groundY + 17}" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="600">${esc(d.name)}</text>`;
    body += `<text x="${cx.toFixed(1)}" y="${groundY + 32}" text-anchor="middle" fill="var(--ink-3)" font-size="11">${esc(fmtLen(d.valueCm))}</text>`;
    if (d.weightKg) {
      body += `<text x="${cx.toFixed(1)}" y="${groundY + 46}" text-anchor="middle" fill="var(--ink-3)" font-size="11">${esc(fmtWeightShort(d.weightKg))}</text>`;
    }
    x += d.wCm * scale + gapCm * scale;
  }

  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;" role="img" aria-label="To-scale silhouette comparison">${body}</svg>`;
}

const world = "https://www.explainmyworld.com/en/";
const sections = [
  ["/", "Size Tool"],
  ["/animals/", "Animals"],
  ["/compare/", "Matchups"],
  ["/posters/", "Posters"],
  ["/speed/", "Speed Race"]
];

function layout({ title, description, canonicalPath, depth, bodyHtml, extraScripts = "", ogImage = "", ldJson = null }) {
  const root = "../".repeat(depth);
  const navigation = sections.map(([url, label]) => {
    const active = canonicalPath === url ? ' aria-current="page"'
      : url !== "/" && canonicalPath.startsWith(url) ? ' aria-current="location"' : "";
    return `<a href="${(root + url.slice(1)) || "./"}"${active}>${label}</a>`;
  }).join("\n        ");
  const family = `<a href="${world}">Explain my World</a>
        <a href="${world}explore/">Explore topics</a>
        <a href="${world}tools/">Interactive tools</a>
        <a href="${esc(site.sisterSite.url)}">${esc(site.sisterSite.name)}</a>`;
  const canonical = `${site.domain}${canonicalPath}`;
  const ogImgTag = ogImage
    ? `<meta property="og:image" content="${esc(`${site.domain}/${ogImage}`)}" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />`
    : "";
  const ldTag = ldJson ? `<script type="application/ld+json">${JSON.stringify(ldJson)}</script>` : "";
  return `<!doctype html>
<html lang="en" data-root="${root}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="icon" href="${root}favicon.ico" sizes="any" />
  <link rel="icon" href="${root}img/favicon-32.png" type="image/png" sizes="32x32" />
  <link rel="apple-touch-icon" href="${root}img/apple-touch-icon.png" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${esc(site.name)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  ${ogImgTag ? ogImgTag + "\n  " : ""}<meta name="twitter:card" content="summary_large_image" />
  ${ldTag}
  <meta name="theme-color" content="#0b1c32" />
  <link rel="icon" href="${root}img/favicon.svg" type="image/svg+xml" />
  <link rel="stylesheet" href="${root}${asset("css/styles.css")}" />${["/", "/speed/"].includes(canonicalPath) ? `
  <link rel="stylesheet" href="${root}${asset("css/challenge.css")}" />` : ""}
  <script>try{var t=localStorage.getItem("as_theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;}catch(e){}</script>
${analyticsTag()}
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="topbar">
    <div class="wrap topbar-in">
      <div class="identity">
        <a class="brand" href="${root || "./"}"><img src="${root}img/star.svg" width="32" height="32" alt="" />Animal Size</a>
        <details class="family">
          <summary>An Explain my World project</summary>
          <nav aria-label="Explore our world">
            <strong>Explore our world</strong>
            ${family}
          </nav>
        </details>
      </div>
      <button type="button" class="menu-btn" aria-controls="sections" aria-expanded="false">Menu</button>
      <nav class="topnav" id="sections" aria-label="Main">
        ${navigation}
      </nav>
      <div class="nav-search">
        <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.13l4.24 4.23-1.42 1.42-4.23-4.24A7.5 7.5 0 1 1 10.5 3Zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z"/></svg>
        <input id="nav-search" aria-label="Jump to animal" type="search" placeholder="Jump to animal…" autocomplete="off" />
        <ul id="nav-results" class="quick-results" aria-label="Animal search results" hidden></ul>
      </div>
      <button type="button" class="theme-btn" id="theme-toggle" aria-label="Switch theme" title="Switch theme"></button>
    </div>
  </header>
  ${bodyHtml}
  <footer class="site-footer">
    <div class="wrap footer-in">
      <div>
        <a class="brand" href="${world}"><img src="${root}img/star.svg" width="28" height="28" alt="" />Explain my World</a>
        <p>Complex things, simply shown.</p>
        <div class="app-promo">
          <img src="${root}img/app-space-160.webp" width="56" height="56" alt="" loading="lazy" />
          <div>
            <strong>Explain my World: Space</strong>
            <p>Fly through the solar system and peek inside a planet. For ages 5–10, offline, no ads. For iPad, iPhone and Mac.</p>
            <a class="store-btn" href="https://apps.apple.com/app/apple-store/id6845380141?pt=127791179&amp;ct=animalsize-web&amp;mt=8">View on the App Store <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </div>
      <nav aria-label="Animal Size">
        <strong>Animal Size</strong>
        ${navigation}
      </nav>
      <nav aria-label="Explore our world">
        <strong>Explore our world</strong>
        ${family}
      </nav>
    </div>
    <div class="wrap credits">
      <span>© 2026 ${esc(site.publisher)} · animalsize.com</span>
      <a href="${root}legal-notice/">Legal Notice &amp; Privacy</a>
    </div>
  </footer>
  <script src="${root}${asset("js/animals-data.js")}"></script>
  <script src="${root}${asset("js/animal-images.js")}"></script>
  <script src="${root}${asset("js/animal-renderer.js")}"></script>
  <script src="${root}${asset("js/site.js")}"></script>
  ${extraScripts}
</body>
</html>`;
}

// Include localized search terms in the browser bundle only.
const searchNames = readJson("content/search-names.json");
const searchableAnimals = animals.map(animal => {
  const names = Object.values(searchNames[animal.id] || {});
  const aliases = [...new Set([...(animal.aliases || []), ...names])];
  return { ...animal, aliases };
});

// 1. Write browser data bundle
writeOut(
  "js/animals-data.js",
  `/* Auto-generated by tools/build_site.js — do not edit by hand. */\nwindow.ANIMALS_DATA = ${JSON.stringify({ animals: searchableAnimals, references, comparisons, collections })};\n`
);

const sitemapUrls = [`${site.domain}/`, `${site.domain}/animals/`, `${site.domain}/compare/`, `${site.domain}/speed/`];

writeOut("index.html", layout({
  title: "Animal Size Comparison: Compare Wild & Prehistoric Animals to Scale",
  description: "Compare animal sizes side by side, drawn to scale. Compare bears, big cats, sharks, whales, birds by wingspan, and prehistoric giants next to a human, car, or school bus.",
  canonicalPath: "/",
  depth: 0,
  bodyHtml: fs.readFileSync(path.join(__dirname, "home.html"), "utf8").trim()
    .replace("<!-- discover -->", discover("/")),
  ldJson: readJson("content/home-schema.json"),
  extraScripts: `<script src="${asset("js/challenge.js")}"></script><script src="${asset("js/poster-export.js")}"></script><script src="${asset("js/app.js")}"></script>`
}));

// 2. Build /animals/ index
const groups = [...new Set(animals.map((a) => a.groupLabel))];
const animalsIndexBody = `
  <header class="site-header"><div class="wrap">
    <h1>All Animals (${animals.length})</h1>
    <p class="lede">Browse every wild and prehistoric animal in the Animal Size catalog. Click any species for details, or tick up to 8 cards to compare them side by side.</p>
  </div></header>
  <main id="main" class="wrap">
    <div class="filter-pills" id="group-filters">
      <button type="button" data-g="all" aria-pressed="true">All (${animals.length})</button>
      ${groups.map((g) => `<button type="button" data-g="${esc(g)}" aria-pressed="false">${esc(g)}</button>`).join("")}
    </div>
    <div class="grid-cards" id="animals-grid">
      ${animals.map((a) => `
        <div class="animal-card-wrap" data-group="${esc(a.groupLabel)}" data-id="${a.id}" data-name="${esc(a.name)}">
          <button type="button" class="pick-chk" aria-pressed="false" aria-label="Select ${esc(a.name)} to compare" title="Select to compare">✓</button>
          <a class="animal-card" href="${a.id}/">
            <div class="thumb">${ANIMAL_IMAGES[a.id] ? `<img src="../img/animals/thumb/${a.id}.webp" alt="${esc(a.name)}" loading="lazy" style="max-height:66px;max-width:100%;object-fit:contain;"/>` : Renderer.renderSvg(a.shape, a.extinct ? "var(--extinct)" : "var(--accent)")}</div>
            <h3>${esc(a.name)}${a.extinct ? '<span class="badge-extinct">Extinct</span>' : ""}</h3>
            <div class="meta">${esc(a.groupLabel)} · ${fmtLen(primaryCm(a))} · ${a.speed ? `${a.speed.topKmh} km/h` : ""}</div>
          </a>
        </div>
      `).join("")}
    </div>
  </main>
  <div class="compare-tray" id="compare-tray" hidden aria-live="polite">
    <div class="tray-chips" id="tray-chips"></div>
    <div class="tray-actions">
      <button type="button" class="btn-ghost" id="tray-clear">Clear</button>
      <a class="btn" id="tray-go" href="../">Compare →</a>
    </div>
  </div>
  <script>
    (function(){
      var bar = document.getElementById("group-filters");
      var grid = document.getElementById("animals-grid");
      var wraps = Array.prototype.slice.call(grid.querySelectorAll(".animal-card-wrap"));
      var tray = document.getElementById("compare-tray");
      var chipsEl = document.getElementById("tray-chips");
      var clearBtn = document.getElementById("tray-clear");
      var goLink = document.getElementById("tray-go");
      var picked = [];

      bar.addEventListener("click", function(e){
        var b = e.target.closest("button[data-g]");
        if(!b) return;
        var g = b.dataset.g;
        Array.prototype.forEach.call(bar.querySelectorAll("button"), function(x){ x.setAttribute("aria-pressed", String(x === b)); });
        wraps.forEach(function(c){ c.style.display = (g === "all" || c.dataset.group === g) ? "" : "none"; });
      });

      function syncTray(){
        wraps.forEach(function(w){
          var on = picked.some(function(p){ return p.id === w.dataset.id; });
          w.classList.toggle("is-picked", on);
          w.querySelector(".pick-chk").setAttribute("aria-pressed", String(on));
        });
        if(!picked.length){ tray.hidden = true; return; }
        tray.hidden = false;
        chipsEl.innerHTML = picked.map(function(p){
          return '<span class="tray-chip">' + p.name + '<button type="button" data-rm="' + p.id + '" aria-label="Remove ' + p.name + '">×</button></span>';
        }).join("");
        goLink.textContent = "Compare (" + picked.length + ") →";
        goLink.href = "../?a=" + picked.map(function(p){ return p.id; }).join(",");
      }

      grid.addEventListener("click", function(e){
        var btn = e.target.closest(".pick-chk");
        if(!btn) return;
        e.preventDefault();
        e.stopPropagation();
        var w = btn.closest(".animal-card-wrap");
        var id = w.dataset.id, name = w.dataset.name;
        var idx = picked.findIndex(function(p){ return p.id === id; });
        if(idx !== -1){ picked.splice(idx, 1); }
        else if(picked.length < 8){ picked.push({ id: id, name: name }); }
        syncTray();
      });

      chipsEl.addEventListener("click", function(e){
        var rm = e.target.closest("button[data-rm]");
        if(!rm) return;
        picked = picked.filter(function(p){ return p.id !== rm.dataset.rm; });
        syncTray();
      });

      clearBtn.addEventListener("click", function(){
        picked = [];
        syncTray();
      });
    })();
  </script>
`;
writeOut("animals/index.html", layout({
  title: `All Animals (${animals.length}) — Animal Size Comparison`,
  description: `Browse ${animals.length} wild and prehistoric animals with verified sizes, weights, and speeds.`,
  canonicalPath: "/animals/",
  depth: 1,
  bodyHtml: animalsIndexBody
}));

// 3. Build individual /animals/<id>/index.html pages
for (const a of animals) {
  sitemapUrls.push(`${site.domain}/animals/${a.id}/`);
  const p = a.postures.default;
  const valCm = primaryCm(a);
  const svg = scaleCompareSvg([
    { name: "Human", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.35 },
    { id: a.id, name: a.name, shape: p.shape, scaleMetric: p.scaleMetric, valueCm: valCm, weightKg: weightMidKg(a), color: a.extinct ? "var(--extinct)" : "var(--accent)", opacity: 0.92 }
  ]);

  const relatedMatchups = comparisons.filter((c) => c.a === a.id || c.b === a.id);
  const photo = photos[a.id];
  const aboutHtml = readAnimalMd(a.id);
  const faqItems = [
    {
      q: `How big is ${art(a.name)} ${a.name} compared to a human?`,
      a: `An average adult male ${a.name} measures around ${fmtLen(valCm)} ${METRIC_PHRASE[a.postures.default.scaleMetric] || ""} and weighs ${fmtRangeKg(a.size.weight.m)}, compared to a 175 cm, 75 kg human.`
    },
    ...(a.speed ? [{
      q: `How fast can ${art(a.name)} ${a.name} move?`,
      a: `${Art(a.name)} ${a.name} reaches a top ${a.speed.domain} speed of about ${a.speed.topKmh} km/h (${Math.round(a.speed.topKmh / 1.609344)} mph)${a.speed.est ? " (estimated)" : ""}.`
    }] : []),
    {
      q: `How long does ${art(a.name)} ${a.name} live?`,
      a: a.extras && a.extras.lifespan ? `Typical lifespan is ${a.extras.lifespan[0]}–${a.extras.lifespan[1]} years.` : `Lifespan varies by habitat and population.`
    }
  ];

  const ldJson = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Animal Size", "item": `${site.domain}/` },
          { "@type": "ListItem", "position": 2, "name": "Animals", "item": `${site.domain}/animals/` },
          { "@type": "ListItem", "position": 3, "name": a.name, "item": `${site.domain}/animals/${a.id}/` }
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": faqItems.map((f) => ({
          "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a }
        }))
      }
    ]
  };

  const bodyHtml = `
    <header class="site-header"><div class="wrap">
      <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Animals</a> · ${esc(a.groupLabel)} · <em>${esc(a.latin)}</em></div>
      <h1>${esc(a.name)}${a.extinct ? '<span class="badge-extinct">Extinct</span>' : ""}</h1>
      <p class="lede">${esc(a.region)}${a.size.record && a.size.record.note ? " — " + esc(a.size.record.note) : ""}</p>
    </div></header>
    <main id="main" class="wrap">
      <section class="stage-card">
        <div class="stage-meta">
          <span><strong>${esc(a.name)}</strong> next to a 175 cm human (to scale)</span>
          <a class="btn" rel="nofollow" href="../../?a=${a.id}">Open in Size Tool →</a>
        </div>
        ${svg}
      </section>

      <div class="facts-grid">
        ${a.size.shoulderHeight ? `<div class="fact-tile"><div class="k">Shoulder height (♂)</div><div class="v">${fmtRangeLen(a.size.shoulderHeight.m)}</div></div>` : ""}
        ${a.size.totalHeight ? `<div class="fact-tile"><div class="k">Total height (♂)</div><div class="v">${fmtRangeLen(a.size.totalHeight.m)}</div></div>` : ""}
        ${a.size.standingHeight ? `<div class="fact-tile"><div class="k">Standing upright (♂)</div><div class="v">${fmtRangeLen(a.size.standingHeight.m)}</div></div>` : ""}
        ${a.size.length ? `<div class="fact-tile"><div class="k">Body length (♂)</div><div class="v">${fmtRangeLen(a.size.length.m)}</div></div>` : ""}
        ${a.size.wingspan ? `<div class="fact-tile"><div class="k">Wingspan (♂)</div><div class="v">${fmtRangeLen(a.size.wingspan.m)}</div></div>` : ""}
        <div class="fact-tile"><div class="k">Weight (♂)</div><div class="v">${fmtRangeKg(a.size.weight.m)}</div></div>
        ${a.speed ? `<div class="fact-tile"><div class="k">Top speed (${esc(a.speed.domain)})</div><div class="v">${a.speed.topKmh} km/h${a.speed.est ? " (est.)" : ""}</div></div>` : ""}
        ${a.extras && a.extras.bitePsi ? `<div class="fact-tile"><div class="k">Bite force</div><div class="v">${a.extras.bitePsi.toLocaleString()} PSI</div></div>` : ""}
        ${a.extras && a.extras.lifespan ? `<div class="fact-tile"><div class="k">Lifespan</div><div class="v">${a.extras.lifespan[0]}–${a.extras.lifespan[1]} yr</div></div>` : ""}
      </div>

      ${photo ? `<section class="card"><figure style="margin:0;"><img src="../../${esc(photo.file)}" alt="${esc(a.name)}" style="max-width:100%;max-height:360px;border-radius:10px;display:block;" loading="lazy"/><figcaption class="muted" style="font-size:12px;margin-top:8px;">Photo: ${esc(photo.artist)} (<a href="${esc(photo.url)}" target="_blank" rel="noopener">${esc(photo.license)}</a>)</figcaption></figure></section>` : ""}

      ${aboutHtml ? `<section class="card"><h2>About the ${esc(a.name)}</h2>${aboutHtml}</section>` : ""}

      ${Array.isArray(a.sources) && a.sources.length ? `<section class="card"><h2>Sources</h2><ul style="margin:0;padding-left:18px;color:var(--ink-2);">${a.sources.map((src) => `<li><a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.title)}</a>${src.covers ? ` <span class="muted">(${esc(src.covers)})</span>` : ""}</li>`).join("")}</ul></section>` : ""}
      ${a.speed && a.speed.note ? `<section class="card"><h2>Speed &amp; Movement</h2><p style="margin:0;color:var(--ink-2);">${esc(a.speed.note)} <a href="../../speed/">Test in the Speed Race Simulator →</a></p></section>` : ""}

      <section class="card">
        <h2>Frequently Asked Questions</h2>
        ${faqItems.map((f, i) => `<details${i === 0 ? " open" : ""} style="margin-bottom:8px;"><summary style="cursor:pointer;font-weight:600;">${esc(f.q)}</summary><p class="muted" style="margin:5px 0 0;font-weight:400;">${esc(f.a)}</p></details>`).join("")}
      </section>

${discover(a.id)}
      ${relatedMatchups.length ? `
        <section class="card">
          <h2>Popular ${esc(a.name)} Comparisons</h2>
          <div class="grid-cards">
            ${relatedMatchups.map((m) => {
              const other = BY_ID[m.a === a.id ? m.b : m.a];
              if (!other) return "";
              const slug = `${m.a}-vs-${m.b}`;
              return `<a class="animal-card" href="../../compare/${slug}/"><h3>${esc(a.name)} vs. ${esc(other.name)}</h3><div class="meta">Side-by-side scale &amp; stats →</div></a>`;
            }).join("")}
          </div>
        </section>
      ` : ""}
    </main>
  `;
  writeOut(`animals/${a.id}/index.html`, layout({
    title: `How Big Is ${Art(a.name)} ${a.name}? Size, Weight & Speed — Animal Size`,
    description: `${a.name} size compared to a human, plus typical male and female weight, length, and top speed.`,
    canonicalPath: `/animals/${a.id}/`,
    depth: 2,
    ogImage: `img/og/animal-${a.id}.png`,
    ldJson,
    bodyHtml
  }));
}

// 4. Build /compare/ index and individual matchup pages
const validComparisons = comparisons.filter((c) => BY_ID[c.a] && BY_ID[c.b]);

writeOut("compare/index.html", layout({
  title: "Animal Size Matchups — Side-by-Side Comparisons",
  description: "Explore popular animal size comparisons drawn to scale: Polar Bear vs Grizzly, Orca vs Great White Shark, T. rex vs Elephant, and more.",
  canonicalPath: "/compare/",
  depth: 1,
  bodyHtml: `
    <header class="site-header"><div class="wrap">
      <h1>Popular Animal Size Matchups</h1>
      <p class="lede">Head-to-head size, weight, and speed comparisons drawn strictly to scale.</p>
    </div></header>
    <main id="main" class="wrap">
      <div class="grid-cards">
        ${validComparisons.map((c) => {
          const A = BY_ID[c.a], B = BY_ID[c.b];
          const slug = `${c.a}-vs-${c.b}`;
          return `<a class="animal-card" href="${slug}/">
            <div class="meta">${esc(c.tag || "Comparison")}</div>
            <h3>${esc(A.name)} vs. ${esc(B.name)}</h3>
            <div class="meta">${fmtLen(primaryCm(A))} vs. ${fmtLen(primaryCm(B))}</div>
          </a>`;
        }).join("")}
      </div>
    </main>
  `
}));

// Keep previously published URLs on the shared layout without featuring them.
const legacyComparisons = [
  { a: "green-anaconda", b: "king-cobra", tag: "Reptiles" },
  { a: "ostrich", b: "emperor-penguin", tag: "Birds" },
  { a: "wandering-albatross", b: "bald-eagle", tag: "Birds" }
];
for (const c of [...validComparisons, ...legacyComparisons]) {
  const A = BY_ID[c.a], B = BY_ID[c.b];
  const slug = `${c.a}-vs-${c.b}`;
  if (!legacyComparisons.includes(c)) sitemapUrls.push(`${site.domain}/compare/${slug}/`);

  const svg = scaleCompareSvg([
    { name: "Human", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.32 },
    { id: A.id, name: A.name, shape: A.postures.default.shape, scaleMetric: A.postures.default.scaleMetric, valueCm: primaryCm(A), weightKg: weightMidKg(A), color: "#266b4e", opacity: 0.92 },
    { id: B.id, name: B.name, shape: B.postures.default.shape, scaleMetric: B.postures.default.scaleMetric, valueCm: primaryCm(B), weightKg: weightMidKg(B), color: "#2b6cb0", opacity: 0.92 }
  ]);

  const wA = weightMidKg(A), wB = weightMidKg(B);
  const heavier = wA >= wB ? A : B;
  const lighter = wA >= wB ? B : A;
  const weightRatio = lighter && weightMidKg(lighter) > 0 ? (weightMidKg(heavier) / weightMidKg(lighter)).toFixed(1) : null;

  const faster = (A.speed && B.speed) ? (A.speed.topKmh >= B.speed.topKmh ? A : B) : null;
  const cmpFaq = [
    {
      q: `Which is heavier, ${art(A.name)} ${A.name} or ${art(B.name)} ${B.name}?`,
      a: weightRatio ? `The ${heavier.name} is heavier on average — roughly ${weightRatio}× the mass of the ${lighter.name} (${fmtRangeKg(heavier.size.weight.m)} vs. ${fmtRangeKg(lighter.size.weight.m)} for adult males).` : `See the weight table above for full male and female ranges.`
    },
    ...(faster ? [{
      q: `Which is faster, ${art(A.name)} ${A.name} or ${art(B.name)} ${B.name}?`,
      a: `The ${faster.name} has the higher top speed at ${faster.speed.topKmh} km/h, compared to ${(faster === A ? B : A).speed.topKmh} km/h for the ${(faster === A ? B : A).name}.`
    }] : [])
  ];
  const cmpLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Animal Size", "item": `${site.domain}/` },
          { "@type": "ListItem", "position": 2, "name": "Matchups", "item": `${site.domain}/compare/` },
          { "@type": "ListItem", "position": 3, "name": `${A.name} vs. ${B.name}`, "item": `${site.domain}/compare/${slug}/` }
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": cmpFaq.map((f) => ({
          "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a }
        }))
      }
    ]
  };

  writeOut(`compare/${slug}/index.html`, layout({
    title: `${A.name} vs. ${B.name} Size Comparison — Animal Size`,
    description: `Compare ${A.name} and ${B.name} side by side, drawn to scale next to a human, with weight, length, and top speed.`,
    canonicalPath: `/compare/${slug}/`,
    depth: 2,
    ogImage: `img/og/compare-${slug}.png`,
    ldJson: cmpLd,
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Matchups</a> · ${esc(c.tag || "Comparison")}</div>
        <h1>${esc(A.name)} vs. ${esc(B.name)}</h1>
        <p class="lede">${weightRatio ? `By typical adult male mass, the ${esc(heavier.name)} is roughly ${weightRatio}× heavier than the ${esc(lighter.name)}.` : `Side-by-side scale comparison of ${esc(A.name)} and ${esc(B.name)}.`}</p>
      </div></header>
      <main id="main" class="wrap">
        <section class="stage-card">
          <div class="stage-meta">
            <span>Drawn to scale next to a 175 cm human</span>
            <a class="btn" rel="nofollow" href="../../?a=${A.id},${B.id}">Customize in Size Tool →</a>
          </div>
          ${svg}
        </section>
        <section class="card">
          <h2>Key Numbers Side by Side</h2>
          <div class="table-wrap">
            <table class="specs">
              <thead><tr><th>Metric</th><th><a href="../../animals/${A.id}/">${esc(A.name)}</a></th><th><a href="../../animals/${B.id}/">${esc(B.name)}</a></th></tr></thead>
              <tbody>
                <tr><td>Primary size (♂)</td><td class="num-col">${fmtLen(primaryCm(A))}</td><td class="num-col">${fmtLen(primaryCm(B))}</td></tr>
                <tr><td>Body length (♂)</td><td class="num-col">${fmtRangeLen(A.size.length && A.size.length.m)}</td><td class="num-col">${fmtRangeLen(B.size.length && B.size.length.m)}</td></tr>
                <tr><td>Weight (♂)</td><td class="num-col">${fmtRangeKg(A.size.weight && A.size.weight.m)}</td><td class="num-col">${fmtRangeKg(B.size.weight && B.size.weight.m)}</td></tr>
                <tr><td>Weight (♀)</td><td class="num-col">${fmtRangeKg(A.size.weight && A.size.weight.f)}</td><td class="num-col">${fmtRangeKg(B.size.weight && B.size.weight.f)}</td></tr>
                <tr><td>Top speed</td><td class="num-col">${A.speed ? `${A.speed.topKmh} km/h` : "—"}</td><td class="num-col">${B.speed ? `${B.speed.topKmh} km/h` : "—"}</td></tr>
                <tr><td>Bite force</td><td class="num-col">${A.extras && A.extras.bitePsi ? `${A.extras.bitePsi.toLocaleString()} PSI` : "—"}</td><td class="num-col">${B.extras && B.extras.bitePsi ? `${B.extras.bitePsi.toLocaleString()} PSI` : "—"}</td></tr>
              </tbody>
            </table>
          </div>
        </section>
        <section class="card">
          <h2>Quick Answers</h2>
          ${cmpFaq.map((f, i) => `<details${i === 0 ? " open" : ""} style="margin-bottom:8px;"><summary style="cursor:pointer;font-weight:600;">${esc(f.q)}</summary><p class="muted" style="margin:5px 0 0;font-weight:400;">${esc(f.a)}</p></details>`).join("")}
        </section>
${discover(slug, [c.a, c.b])}
      </main>
    `
  }));
}

// 5. Build /speed/index.html
const fastestByDomain = (dom) => animals
  .filter((a) => a.speed && a.speed.domain === dom)
  .sort((a, b) => b.speed.topKmh - a.speed.topKmh)
  .slice(0, 8);

const speedTableRows = (list) => list.map((a, i) => `
  <tr>
    <td class="num-col">${i + 1}</td>
    <td><a href="../animals/${a.id}/"><strong>${esc(a.name)}</strong></a></td>
    <td class="num-col">${a.speed.topKmh} km/h (${Math.round(a.speed.topKmh / 1.609344)} mph)${a.speed.est ? " est." : ""}</td>
    <td class="num-col">${a.speed.sustainedKmh ? `${a.speed.sustainedKmh} km/h` : "—"}</td>
  </tr>
`).join("");

writeOut("speed/index.html", layout({
  title: "Animal Speed Race Simulator: Land, Air & Water — Animal Size",
  description: "Race wild animals side by side across Land, Air, and Water. Compare 100 m burst speed, 1 km endurance, and relative body-lengths-per-second speed against Usain Bolt.",
  canonicalPath: "/speed/",
  depth: 1,
  bodyHtml: `
    <header class="site-header"><div class="wrap">
      <h1>Animal Speed Race Simulator</h1>
      <p class="lede">Pick up to 5 animals across Land, Air, or Water and watch them race in real time — or switch to Endurance and Body-Lengths/sec modes.</p>
    </div></header>
    <main id="main" class="wrap">
      <section class="panel">
        <div class="presets" id="race-presets" style="margin-bottom:14px;"></div>
        <div class="race-controls">
          <div class="control">
            <span class="control-label">Domain</span>
            <div class="seg" id="race-domain" role="group">
              <button type="button" data-v="land" aria-pressed="true">Land</button>
              <button type="button" data-v="air" aria-pressed="false">Air</button>
              <button type="button" data-v="water" aria-pressed="false">Water</button>
              <button type="button" data-v="all" aria-pressed="false">All-Terrain</button>
            </div>
          </div>
          <div class="control">
            <span class="control-label">Race Mode</span>
            <div class="seg" id="race-mode" role="group">
              <button type="button" data-v="burst" aria-pressed="true">100 m Burst</button>
              <button type="button" data-v="endurance" aria-pressed="false">1 km Endurance</button>
              <button type="button" data-v="relative" aria-pressed="false">Body Lengths / s</button>
            </div>
          </div>
          <div class="control">
            <span class="control-label">Units</span>
            <div class="seg" id="race-units" role="group">
              <button type="button" data-v="metric" aria-pressed="true">km/h</button>
              <button type="button" data-v="imperial" aria-pressed="false">mph</button>
            </div>
          </div>
        </div>

        <div class="race-selects" id="race-selects"></div>
        <div class="race-bench" id="race-bench"></div>

        <div class="race-bar">
          <button type="button" class="btn" id="race-go">Start Race</button>
          <button type="button" class="btn-ghost" id="race-reset">Reset</button>
          <span class="race-clock" id="race-clock">0.00 s</span>
          <span class="muted" id="race-sub" style="font-size:13.5px;"></span>
        </div>

        <ul class="lanes" id="race-lanes"></ul>
        <div class="race-result" id="race-result"></div>
      </section>
      ${discover("/speed/")}

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:16px;">
        <section class="card">
          <h2>Fastest Land Animals</h2>
          <div class="table-wrap"><table class="specs"><thead><tr><th>#</th><th>Animal</th><th>Top Speed</th><th>Sustained</th></tr></thead><tbody>${speedTableRows(fastestByDomain("land"))}</tbody></table></div>
        </section>
        <section class="card">
          <h2>Fastest in Air &amp; Water</h2>
          <div class="table-wrap"><table class="specs"><thead><tr><th>#</th><th>Animal</th><th>Top Speed</th><th>Sustained</th></tr></thead><tbody>${speedTableRows([...fastestByDomain("air").slice(0, 4), ...fastestByDomain("water").slice(0, 4)])}</tbody></table></div>
        </section>
      </div>
    </main>
  `,
  extraScripts: `<script src="../${asset("js/challenge.js")}"></script><script src="../${asset("js/race.js")}"></script>`
}));


// 5b. Build /legal-notice/index.html
sitemapUrls.push(`${site.domain}/legal-notice/`);
writeOut("legal-notice/index.html", layout({
  title: "Legal Notice — Animal Size",
  description: "Publisher information, contact details, and sister sites for Animal Size (animalsize.com), published by MILIVON.",
  canonicalPath: "/legal-notice/",
  depth: 1,
  bodyHtml: `
    <header class="site-header"><div class="wrap">
      <div class="muted" style="font-size:13px;margin-bottom:6px;">Legal notice</div>
      <h1>Publisher</h1>
      <p class="lede">Animal Size (<strong>animalsize.com</strong>) is published by MILIVON.</p>
    </div></header>
    <main id="main" class="wrap" style="max-width:780px;">
      <section class="card">
        <h2>Publisher</h2>
        <p style="margin:0;color:var(--ink-2);line-height:1.7;">
          <strong>MILIVON</strong><br />
          Sole proprietorship registered in Singapore<br />
          60 Paya Lebar Road, #06-28<br />
          Paya Lebar Square<br />
          Singapore 409051
        </p>
      </section>
      <section class="card">
        <h2 id="privacy">Privacy</h2>
        <p>Animal Size runs without ads or accounts. Your browser saves your theme on this device. Clear site data to reset it. A shared comparison link can include the animals and reference you selected.</p>
        <p>We count visits with Cloudflare Web Analytics. It sets no cookies and stores nothing on your device. For each page view, Cloudflare receives technical data such as the page address, the referring page, your browser type and your IP address, and shows us only totals. See <a href="https://www.cloudflare.com/privacypolicy/" rel="noopener">Cloudflare's privacy policy</a>.</p>
        <p>Our hosting provider receives ordinary web requests, including your IP address. Other sites have their own privacy policies.</p>
      </section>
      <section class="card">
        <h2>Contact</h2>
        <p style="margin:0 0 10px;color:var(--ink-2);">Email: <a href="mailto:support@milivon.com">support@milivon.com</a></p>
        <p style="margin:0;color:var(--ink-2);">Found a mistake in one of our animal measurements or speed figures? Please tell us — we verify and correct errors openly.</p>
      </section>
      <section class="card">
        <h2>Data &amp; Credits</h2>
        <p style="margin:0;color:var(--ink-2);">Animal dimensions, weights, and speeds are compiled from zoological references and published studies for general informational purposes. Individual animals can fall outside typical ranges. Species photographs are sourced from Wikimedia Commons under their respective free licences, with attribution shown on each animal page.</p>
      </section>
      <section class="card">
        <h2>Sister sites</h2>
        <p style="margin:0;color:var(--ink-2);">MILIVON also runs <a href="https://dogsizecomparison.com/" target="_blank" rel="noopener">Dog Size Comparison</a> and <a href="https://www.explainmyworld.com/" target="_blank" rel="noopener">Explain my World</a>.</p>
      </section>
    </main>
  `
}));

// 5c. Build /posters/ index and poster pages
const posterCount = buildPosters({ collections, BY_ID, ANIMAL_IMAGES, Renderer, layout, writeOut, site, sitemapUrls, discover, asset });

// 6. Sitemap & robots.txt
writeOut(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`
);
writeOut("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${site.domain}/sitemap.xml\n`);

console.log(`Built animalsize.com: ${animals.length} animal pages, ${validComparisons.length} comparison pages, ${posterCount} posters, speed race, sitemap (${sitemapUrls.length} URLs).`);
