/**
 * Poster & curated comparison grouping renderer for animalsize.com.
 * Generates /posters/index.html and /posters/<slug>/index.html from content/collections.json.
 */
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function mid(pair) {
  return pair ? (pair[0] + pair[1]) / 2 : null;
}

function fmtCmMetric(cm) {
  if (cm == null) return "—";
  if (cm >= 100) return `${(cm / 100).toFixed(1).replace(/\.0$/, "")} m`;
  return `${Math.round(cm)} cm`;
}

function fmtCmImperial(cm) {
  if (cm == null) return "—";
  const inches = cm / 2.54;
  if (inches >= 36) return `${(inches / 12).toFixed(1)} ft`;
  return `${Math.round(inches)} in`;
}

function fmtWeightShort(kg) {
  if (!kg) return "";
  if (kg >= 1000) return `${(kg / 1000).toFixed(1).replace(/\.0$/, "")} t`;
  if (kg < 0.1) return `${Math.round(kg * 1000)} g`;
  if (kg < 10) return `${kg.toFixed(1)} kg`;
  return `${Math.round(kg).toLocaleString()} kg`;
}

function imgKeyFor(id, posture, ANIMAL_IMAGES) {
  if (posture && posture !== "default" && ANIMAL_IMAGES[`${id}-${posture}`]) {
    return `${id}-${posture}`;
  }
  return id;
}

function metricValueCm(animal, postureKey) {
  const p = (animal.postures && animal.postures[postureKey]) || animal.postures.default;
  const metric = p.scaleMetric;
  const obj = animal.size[metric] || animal.size.shoulderHeight || animal.size.totalHeight || animal.size.length || animal.size.wingspan;
  return { metric, cm: mid(obj && (obj.m || obj.f)) || 100, posture: p };
}

function weightMidKg(animal) {
  const w = animal.size && animal.size.weight;
  return mid(w && (w.m || w.f)) || 0;
}

function metricSuffix(metric) {
  if (metric === "shoulderHeight") return "AT SHOULDER";
  if (metric === "length") return "LONG";
  if (metric === "wingspan") return "WINGSPAN";
  return "TALL";
}

function renderHumanScaleCellSvg(animal, postureKey, humanCm, ANIMAL_IMAGES, Renderer, rootPrefix) {
  const { metric, cm, posture } = metricValueCm(animal, postureKey);
  const key = imgKeyFor(animal.id, postureKey, ANIMAL_IMAGES);
  const raster = ANIMAL_IMAGES[key];
  let aW, aH;
  if (raster) {
    const aspect = raster[0];
    const anchorY = raster[1] || 0.82;
    if (metric === "length" || metric === "wingspan") {
      aW = cm;
      aH = cm / aspect;
    } else if (metric === "shoulderHeight") {
      aH = cm / anchorY;
      aW = aH * aspect;
    } else {
      aH = cm;
      aW = cm * aspect;
    }
  } else {
    const d = Renderer.dimensionsCm(posture.shape || animal.shape, metric, cm);
    aW = d.wCm;
    aH = d.hCm;
  }

  const hShape = Renderer.getShape("human");
  const hH = humanCm;
  const hW = hH * (hShape.vb[0] / hShape.vb[1]);

  const W = 320;
  const H = 228;
  const padX = 14;
  const padT = 12;
  const padB = 10;
  const groundY = H - padB;
  const plotW = W - padX * 2;
  const plotH = H - padT - padB;

  const maxH = Math.max(hH, aH);
  const gapCm = Math.max(maxH * 0.08, 12);
  const totalW = hW + gapCm + aW;
  const scale = Math.min(plotH / (maxH * 1.04), plotW / (totalW * 1.02));

  const startX = padX + (plotW - totalW * scale) / 2;
  const hDrawW = hW * scale;
  const hDrawH = hH * scale;
  const hY = groundY - hDrawH;

  const aX = startX + (hW + gapCm) * scale;
  const aDrawW = aW * scale;
  const aDrawH = aH * scale;
  const aY = groundY - aDrawH;

  const humanSvg = `<g transform="translate(${startX.toFixed(1)},${hY.toFixed(1)}) scale(${(hDrawW / hShape.vb[0]).toFixed(4)},${(hDrawH / hShape.vb[1]).toFixed(4)})"><path d="${hShape.d}" fill="var(--poster-human)" fill-rule="evenodd"/></g>`;

  let animalSvg;
  if (raster) {
    animalSvg = `<image href="${rootPrefix}img/animals/web/${key}.webp" x="${aX.toFixed(1)}" y="${aY.toFixed(1)}" width="${aDrawW.toFixed(1)}" height="${aDrawH.toFixed(1)}" preserveAspectRatio="none"/>`;
  } else {
    const s = Renderer.getShape(posture.shape || animal.shape);
    animalSvg = `<g transform="translate(${aX.toFixed(1)},${aY.toFixed(1)}) scale(${(aDrawW / s.vb[0]).toFixed(4)},${(aDrawH / s.vb[1]).toFixed(4)})"><path d="${s.d}" fill="var(--poster-gold)" fill-rule="evenodd"/></g>`;
  }

  return {
    metric,
    cm,
    svg: `<svg viewBox="0 0 ${W} ${H}" class="poster-cell-svg" role="img" aria-label="${esc(animal.name)} compared to a ${humanCm} cm human">${humanSvg}${animalSvg}<line x1="10" y1="${groundY}" x2="${W - 10}" y2="${groundY}" stroke="var(--poster-line)" stroke-width="1"/></svg>`
  };
}

function collectionAnimalEntries(col) {
  if (col.layout === "vs-lineup") {
    const out = [];
    for (const p of col.pairs || []) {
      out.push(p.left, p.right);
    }
    return out;
  }
  return col.items || [];
}

function sizeToolUrl(col, prefix) {
  const entries = collectionAnimalEntries(col).slice(0, 8);
  const aParam = entries.map((it) => (it.posture && it.posture !== "default" ? `${it.id}:${it.posture}` : it.id)).join(",");
  const ref = col.ref && col.ref !== "human" ? `&ref=${encodeURIComponent(col.ref)}` : "";
  return `${prefix}?a=${encodeURIComponent(aParam)}${ref}`;
}

function renderPosterBody(col, BY_ID, ANIMAL_IMAGES, Renderer, rootPrefix) {
  if (col.layout === "human-grid") {
    const humanCm = col.humanCm || 183;
    const cells = (col.items || []).map((it) => {
      const a = BY_ID[it.id];
      if (!a) return "";
      const { metric, cm, svg } = renderHumanScaleCellSvg(a, it.posture || "default", humanCm, ANIMAL_IMAGES, Renderer, rootPrefix);
      const statStr = `${fmtCmImperial(cm)} · ${fmtCmMetric(cm)} ${metricSuffix(metric)}`;
      return `
        <a class="poster-human-cell" href="${rootPrefix}animals/${a.id}/">
          <div class="poster-human-stage">${svg}</div>
          <div class="poster-animal-name">${esc(a.name)}</div>
          <div class="poster-animal-stat">${esc(statStr)}</div>
        </a>`;
    }).join("");
    return `<div class="poster-grid-3x2">${cells}</div>`;
  }

  if (col.layout === "vs-lineup") {
    const rows = (col.pairs || []).map((pair, idx) => {
      const L = BY_ID[pair.left.id];
      const R = BY_ID[pair.right.id];
      if (!L || !R) return "";
      const lKey = imgKeyFor(L.id, pair.left.posture, ANIMAL_IMAGES);
      const rKey = imgKeyFor(R.id, pair.right.posture, ANIMAL_IMAGES);
      const lMeta = metricValueCm(L, pair.left.posture || "default");
      const rMeta = metricValueCm(R, pair.right.posture || "default");
      return `
        <div class="poster-vs-row">
          <a class="poster-vs-side poster-vs-left" href="${rootPrefix}animals/${L.id}/">
            <img src="${rootPrefix}img/animals/web/${lKey}.webp" alt="${esc(L.name)}" loading="lazy" />
            <div class="poster-animal-name">${esc(L.name)}</div>
            <div class="poster-animal-sub">${esc(fmtCmMetric(lMeta.cm))}${weightMidKg(L) ? ` · ${esc(fmtWeightShort(weightMidKg(L)))}` : ""}</div>
          </a>
          <div class="poster-vs-mid">
            ${idx === Math.floor((col.pairs.length - 1) / 2) ? '<span class="poster-vs-badge">VS.</span>' : ""}
            <span class="poster-vs-role">${esc(pair.role || "")}</span>
          </div>
          <a class="poster-vs-side poster-vs-right" href="${rootPrefix}animals/${R.id}/">
            <img class="flip-x" src="${rootPrefix}img/animals/web/${rKey}.webp" alt="${esc(R.name)}" loading="lazy" />
            <div class="poster-animal-name">${esc(R.name)}</div>
            <div class="poster-animal-sub">${esc(fmtCmMetric(rMeta.cm))}${weightMidKg(R) ? ` · ${esc(fmtWeightShort(weightMidKg(R)))}` : ""}</div>
          </a>
        </div>`;
    }).join("");
    return `
      <div class="poster-vs-cols">
        <span>${esc(col.leftLabel || "SIDE A")}</span>
        <span>${esc(col.rightLabel || "SIDE B")}</span>
      </div>
      <div class="poster-vs-list">${rows}</div>`;
  }

  if (col.layout === "stat-bars") {
    const maxVal = col.maxValue || 100;
    const rows = (col.items || []).map((it) => {
      const a = BY_ID[it.id];
      if (!a) return "";
      let val = 0;
      let valLabel = "—";
      if (col.metric === "bitePsi") {
        val = (a.extras && a.extras.bitePsi) || 0;
        valLabel = `${val.toLocaleString()} PSI`;
      } else if (col.metric === "topKmh") {
        val = (a.speed && a.speed.topKmh) || 0;
        valLabel = `${val} km/h (${Math.round(val / 1.609344)} mph)`;
      } else if (col.metric === "weightKg") {
        val = Math.round(weightMidKg(a));
        valLabel = val >= 1000 ? `${(val / 1000).toFixed(1).replace(/\.0$/, "")} t (${val.toLocaleString()} kg)` : `${val.toLocaleString()} kg`;
      }
      const pct = Math.max(0, Math.min(100, (val / maxVal) * 100));
      const fullSegs = Math.floor(pct / 10);
      const remPct = (pct % 10) * 10;
      let segs = "";
      for (let i = 0; i < 10; i++) {
        if (i < fullSegs) {
          segs += '<span class="poster-seg is-full"></span>';
        } else if (i === fullSegs && remPct > 4) {
          segs += `<span class="poster-seg"><i style="width:${remPct.toFixed(0)}%"></i></span>`;
        } else {
          segs += '<span class="poster-seg"></span>';
        }
      }
      const key = imgKeyFor(a.id, it.posture, ANIMAL_IMAGES);
      return `
        <a class="poster-bar-row" href="${rootPrefix}animals/${a.id}/">
          <div class="poster-bar-art">
            <img src="${rootPrefix}img/animals/web/${key}.webp" alt="${esc(a.name)}" loading="lazy" />
          </div>
          <div class="poster-bar-info">
            <div class="poster-bar-top">
              <span class="poster-bar-name">${esc(a.name)}</span>
              <span class="poster-bar-val">${esc(valLabel)}</span>
            </div>
            <div class="poster-segs" aria-hidden="true">${segs}</div>
            <div class="poster-bar-cap">${esc(it.caption || a.region || "")}</div>
          </div>
        </a>`;
    }).join("");
    return `<div class="poster-bars-list">${rows}</div>`;
  }

  if (col.layout === "showcase-grid") {
    const cells = (col.items || []).map((it) => {
      const a = BY_ID[it.id];
      if (!a) return "";
      const key = imgKeyFor(a.id, it.posture, ANIMAL_IMAGES);
      const m = metricValueCm(a, it.posture || "default");
      const sub = it.hook
        ? `<div class="poster-animal-stat">${esc(it.hook)}</div>`
        : col.showLatin
          ? `<div class="poster-animal-latin">${esc(a.latin || "")}</div><div class="poster-animal-sub">${esc(fmtCmMetric(m.cm))} · ${esc(fmtWeightShort(weightMidKg(a)))}</div>`
          : `<div class="poster-animal-stat">${esc(fmtCmMetric(m.cm))} · ${esc(fmtWeightShort(weightMidKg(a)))}</div>`;
      return `
        <a class="poster-showcase-cell" href="${rootPrefix}animals/${a.id}/">
          <div class="poster-showcase-art">
            <img src="${rootPrefix}img/animals/web/${key}.webp" alt="${esc(a.name)}" loading="lazy" />
          </div>
          <div class="poster-animal-name">${esc(a.name)}</div>
          ${sub}
        </a>`;
    }).join("");
    return `<div class="poster-grid-3x2">${cells}</div>`;
  }

  // field-poster (4x3 light printable wall chart)
  const cells = (col.items || []).map((it, idx) => {
    const a = BY_ID[it.id];
    if (!a) return "";
    const key = imgKeyFor(a.id, it.posture, ANIMAL_IMAGES);
    const pillClass = idx % 2 === 0 ? "is-a" : "is-b";
    return `
      <a class="poster-field-cell" href="${rootPrefix}animals/${a.id}/">
        <div class="poster-field-art">
          <img src="${rootPrefix}img/animals/web/${key}.webp" alt="${esc(a.name)}" loading="lazy" />
        </div>
        <span class="poster-field-pill ${pillClass}">${esc(a.name)}</span>
      </a>`;
  }).join("");
  return `<div class="poster-grid-4x3">${cells}</div>`;
}

function buildPosters({ collections, BY_ID, ANIMAL_IMAGES, Renderer, layout, writeOut, site, sitemapUrls, discover, asset }) {
  const tags = [...new Set(collections.map((c) => c.tag))];

  // 1. /posters/index.html
  sitemapUrls.push(`${site.domain}/posters/`);
  const cardsHtml = collections.map((col) => {
    const entries = collectionAnimalEntries(col).slice(0, 4);
    const thumbs = entries.map((it) => {
      const key = imgKeyFor(it.id, it.posture, ANIMAL_IMAGES);
      return `<img src="../img/animals/web/${key}.webp" alt="" loading="lazy" />`;
    }).join("");
    return `
      <article class="poster-index-card" data-tag="${esc(col.tag)}" data-theme-preview="${esc(col.theme || "dark")}">
        <a class="poster-index-thumb" href="${col.slug}/">
          <span class="poster-index-badge">${esc(col.tag)}</span>
          <div class="poster-index-herd">${thumbs}</div>
        </a>
        <div class="poster-index-body">
          <h3><a href="${col.slug}/">${esc(col.title)}</a></h3>
          <p class="muted">${esc(col.description)}</p>
          <div class="poster-index-actions">
            <a class="btn-ghost" href="${col.slug}/">View Poster →</a>
            <a class="poster-index-tool" rel="nofollow" href="${sizeToolUrl(col, "../")}">Open in Size Tool</a>
          </div>
        </div>
      </article>`;
  }).join("");

  writeOut("posters/index.html", layout({
    title: "Animal Size Posters & Comparison Groupings — Animal Size",
    description: "Downloadable to-scale animal posters, continent vs. continent wildlife lineups, bite force rankings, and printable field charts.",
    canonicalPath: "/posters/",
    depth: 1,
    ogImage: "img/og/home.png",
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Posters &amp; Comparison Groupings</h1>
        <p class="lede">Curated to-scale lineups, 5v5 wildlife showdowns, ranked stat posters, and printable wall charts. Open any poster to download as PNG, print, or customize in the Size Tool.</p>
      </div></header>
      <main id="main" class="wrap">
        <div class="filter-pills" id="poster-filters">
          <button type="button" data-t="all" aria-pressed="true">All (${collections.length})</button>
          ${tags.map((t) => `<button type="button" data-t="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join("")}
        </div>
        <div class="poster-index-grid" id="poster-grid">${cardsHtml}</div>
        ${discover("/")}
      </main>
      <script>
        (function(){
          var btns = document.querySelectorAll('#poster-filters button');
          var cards = document.querySelectorAll('#poster-grid .poster-index-card');
          btns.forEach(function(b){
            b.addEventListener('click', function(){
              var t = b.dataset.t;
              btns.forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
              cards.forEach(function(c){ c.style.display = (t === 'all' || c.dataset.tag === t) ? '' : 'none'; });
            });
          });
        })();
      </script>
    `
  }));

  // 2. /posters/<slug>/index.html
  for (const col of collections) {
    sitemapUrls.push(`${site.domain}/posters/${col.slug}/`);
    const posterInner = renderPosterBody(col, BY_ID, ANIMAL_IMAGES, Renderer, "../../");
    const entries = collectionAnimalEntries(col);
    const seen = new Set();
    const uniqueAnimals = entries
      .map((it) => BY_ID[it.id])
      .filter((a) => a && !seen.has(a.id) && seen.add(a.id));

    const related = collections.filter((c) => c.slug !== col.slug).slice(0, 3);
    const ldJson = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Animal Size", "item": `${site.domain}/` },
        { "@type": "ListItem", "position": 2, "name": "Posters", "item": `${site.domain}/posters/` },
        { "@type": "ListItem", "position": 3, "name": col.title, "item": `${site.domain}/posters/${col.slug}/` }
      ]
    };

    const tableRows = uniqueAnimals.map((a) => {
      const m = metricValueCm(a, "default");
      return `
        <tr>
          <td><a href="../../animals/${a.id}/"><strong>${esc(a.name)}</strong></a>${a.extinct ? '<span class="badge-extinct">Extinct</span>' : ""}</td>
          <td class="num-col">${esc(fmtCmMetric(m.cm))} <span class="muted">(${esc(fmtCmImperial(m.cm))})</span></td>
          <td class="num-col">${esc(fmtWeightShort(weightMidKg(a)) || "—")}</td>
          <td class="num-col">${a.speed ? `${a.speed.topKmh} km/h` : "—"}</td>
          <td class="num-col">${a.extras && a.extras.bitePsi ? `${a.extras.bitePsi.toLocaleString()} PSI` : "—"}</td>
        </tr>`;
    }).join("");

    writeOut(`posters/${col.slug}/index.html`, layout({
      title: `${col.title} — Animal Size Poster`,
      description: col.description,
      canonicalPath: `/posters/${col.slug}/`,
      depth: 2,
      ogImage: `img/og/poster-${col.slug}.png`,
      ldJson,
      bodyHtml: `
        <header class="site-header poster-page-head"><div class="wrap">
          <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Posters</a> · ${esc(col.tag)}</div>
          <h1>${esc(col.title)}</h1>
          <p class="lede">${esc(col.description)}</p>
        </div></header>
        <main id="main" class="wrap">
          <div class="poster-toolbar no-print">
            <div class="seg" id="poster-theme-seg" role="group" aria-label="Poster theme">
              <button type="button" data-theme="dark" aria-pressed="${col.theme !== "light" ? "true" : "false"}">Dark Social</button>
              <button type="button" data-theme="light" aria-pressed="${col.theme === "light" ? "true" : "false"}">Light Print</button>
            </div>
            <div class="poster-toolbar-actions">
              <button type="button" class="btn" id="poster-download-btn" data-slug="${esc(col.slug)}">Download PNG Poster</button>
              <button type="button" class="btn-ghost" id="poster-print-btn">Print</button>
              <a class="btn-ghost" rel="nofollow" href="${sizeToolUrl(col, "../../")}">Open in Size Tool →</a>
            </div>
          </div>

          <section class="poster-sheet" id="poster-sheet" data-layout="${esc(col.layout)}" data-poster-theme="${esc(col.theme || "dark")}">
            <div class="poster-head">
              <div class="poster-kicker">${esc(col.kicker || "Animal Size")}</div>
              <h2 class="poster-title">${esc(col.title)}</h2>
              ${col.note ? `<p class="poster-note">${esc(col.note)}</p>` : ""}
            </div>
            ${posterInner}
            <div class="poster-foot">
              <span>animalsize.com · Explain my World</span>
              <span>Drawn to scale</span>
            </div>
          </section>

          <section class="card no-print" style="margin-top:20px;">
            <div class="card-head">
              <h2>Animals in This Poster</h2>
              <a rel="nofollow" href="${sizeToolUrl(col, "../../")}" style="font-size:13.5px;font-weight:600;">Customize lineup in Size Tool →</a>
            </div>
            <div class="table-wrap">
              <table class="specs">
                <thead><tr><th>Animal</th><th>Primary Size (♂)</th><th>Weight (♂)</th><th>Top Speed</th><th>Bite Force</th></tr></thead>
                <tbody>${tableRows}</tbody>
              </table>
            </div>
          </section>

          <section class="card no-print">
            <div class="card-head">
              <h2>More Posters</h2>
              <a href="../" style="font-size:13.5px;font-weight:600;">All ${collections.length} posters →</a>
            </div>
            <div class="poster-more-grid">
              ${related.map((r) => `
                <a class="animal-card" href="../${r.slug}/">
                  <div class="meta" style="color:var(--accent);font-weight:700;">${esc(r.tag)}</div>
                  <h3>${esc(r.title)}</h3>
                  <div class="meta">${esc(r.description)}</div>
                </a>`).join("")}
            </div>
          </section>
        </main>
      `,
      extraScripts: `<script src="../../${asset ? asset("js/poster-export.js") : "js/poster-export.js"}"></script>`
    }));
  }

  return collections.length;
}

module.exports = { buildPosters };
