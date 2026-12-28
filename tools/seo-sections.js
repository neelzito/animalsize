/**
 * Rich SSR editorial, ranking, dual-unit, and cross-linking sections for animalsize.com.
 * Keeps index.html, /animals/<id>/, /compare/<a-vs-b>/, and /about/ deep, scannable,
 * and densely interlinked for both visitors and search engines.
 */

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function art(name) {
  return /^[aeio]/i.test(name) && !/^eu/i.test(name) ? "an" : "a";
}
function Art(name) {
  return art(name) === "an" ? "An" : "A";
}

function mid(pair) {
  return pair ? (pair[0] + pair[1]) / 2 : null;
}

const METRIC_LABEL = {
  shoulderHeight: "shoulder height",
  totalHeight: "total height",
  standingHeight: "standing height",
  length: "body length",
  wingspan: "wingspan"
};
const METRIC_PHRASE = {
  shoulderHeight: "at the shoulder",
  totalHeight: "tall",
  standingHeight: "standing upright",
  length: "long",
  wingspan: "from wingtip to wingtip"
};

function primaryCm(a, postureKey = "default") {
  const p = (a.postures && a.postures[postureKey]) || a.postures.default;
  const obj = a.size[p.scaleMetric] || a.size.shoulderHeight || a.size.totalHeight || a.size.length || a.size.wingspan;
  return mid(obj && (obj.m || obj.f)) || 100;
}

function weightMidKg(a, sex = "m") {
  const w = a.size && a.size.weight;
  return mid(w && (w[sex] || w.m || w.f)) || 0;
}

// Metric + Imperial formatters
function fmtMetricLen(cm) {
  if (cm == null) return "—";
  if (cm >= 200) return `${(cm / 100).toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1")} m`;
  if (cm < 10) return `${cm.toFixed(1)} cm`;
  return `${Math.round(cm)} cm`;
}

function fmtImpLen(cm) {
  if (cm == null) return "—";
  const inches = cm / 2.54;
  if (inches >= 36) return `${(inches / 12).toFixed(1).replace(/\.0$/, "")} ft`;
  if (inches < 10) return `${inches.toFixed(1)} in`;
  return `${Math.round(inches)} in`;
}

function fmtDualLen(cm) {
  if (cm == null) return "—";
  return `${fmtMetricLen(cm)} (${fmtImpLen(cm)})`;
}

function fmtMetricRangeLen(pair) {
  if (!pair) return "—";
  if (pair[1] >= 200) return `${(pair[0] / 100).toFixed(1)}–${(pair[1] / 100).toFixed(1)} m`;
  if (pair[1] < 10) return `${pair[0]}–${pair[1]} cm`;
  return `${Math.round(pair[0])}–${Math.round(pair[1])} cm`;
}

function fmtImpRangeLen(pair) {
  if (!pair) return "—";
  const aIn = pair[0] / 2.54;
  const bIn = pair[1] / 2.54;
  if (bIn >= 36) return `${(aIn / 12).toFixed(1)}–${(bIn / 12).toFixed(1)} ft`;
  if (bIn < 10) return `${aIn.toFixed(1)}–${bIn.toFixed(1)} in`;
  return `${Math.round(aIn)}–${Math.round(bIn)} in`;
}

function fmtDualRangeLen(pair) {
  if (!pair) return "—";
  return `${fmtMetricRangeLen(pair)} (${fmtImpRangeLen(pair)})`;
}

function fmtMetricKg(kg) {
  if (!kg) return "—";
  if (kg >= 1000) return `${(kg / 1000).toFixed(1).replace(/\.0$/, "")} t`;
  if (kg < 0.1) return `${Math.round(kg * 1000)} g`;
  if (kg < 10) return `${kg.toFixed(1)} kg`;
  return `${Math.round(kg).toLocaleString()} kg`;
}

function fmtImpKg(kg) {
  if (!kg) return "—";
  const lb = kg * 2.20462;
  if (lb < 0.5) return `${(lb * 16).toFixed(2)} oz`;
  if (lb < 10) return `${lb.toFixed(1)} lb`;
  return `${Math.round(lb).toLocaleString()} lb`;
}

function fmtDualKg(kg) {
  if (!kg) return "—";
  return `${fmtMetricKg(kg)} (${fmtImpKg(kg)})`;
}

function fmtMetricRangeKg(pair) {
  if (!pair) return "—";
  if (pair[1] >= 1000) return `${(pair[0] / 1000).toFixed(1)}–${(pair[1] / 1000).toFixed(1)} t`;
  if (pair[1] < 0.1) return `${Math.round(pair[0] * 1000)}–${Math.round(pair[1] * 1000)} g`;
  return `${pair[0].toLocaleString()}–${pair[1].toLocaleString()} kg`;
}

function fmtImpRangeKg(pair) {
  if (!pair) return "—";
  const aLb = pair[0] * 2.20462;
  const bLb = pair[1] * 2.20462;
  if (bLb < 0.5) return `${(aLb * 16).toFixed(2)}–${(bLb * 16).toFixed(2)} oz`;
  if (bLb < 10) return `${aLb.toFixed(1)}–${bLb.toFixed(1)} lb`;
  return `${Math.round(aLb).toLocaleString()}–${Math.round(bLb).toLocaleString()} lb`;
}

function fmtDualRangeKg(pair) {
  if (!pair) return "—";
  return `${fmtMetricRangeKg(pair)} (${fmtImpRangeKg(pair)})`;
}

function fmtDualSpeed(kmh) {
  if (kmh == null) return "—";
  return `${kmh} km/h (${Math.round(kmh / 1.609344)} mph)`;
}

function collectionContains(col, animalId) {
  if (col.layout === "vs-lineup") {
    return (col.pairs || []).some((p) => p.left.id === animalId || p.right.id === animalId);
  }
  return (col.items || []).some((it) => it.id === animalId);
}

// ---------------------------------------------------------------------------
// 1. Homepage SSR sections
// ---------------------------------------------------------------------------
function renderHomeSections({ animals, comparisons, collections, guides = [], BY_ID, ANIMAL_IMAGES }) {
  const scenes = [
    { href: "posters/largest-bears-ever/", badge: "Poster", title: "6 Largest Bear Species to Ever Live", sub: "Arctotherium, Arctodus, Polar & Kodiak Bears", imgs: ["giant-south-american-short-faced-bear", "polar-bear"] },
    { href: "compare/polar-bear-vs-grizzly-bear/", badge: "Matchup", title: "Polar Bear vs. Grizzly Bear", sub: "525 kg vs. 270 kg · 1.9× weight gap", imgs: ["polar-bear", "grizzly-bear"] },
    { href: "posters/giant-birds-next-to-human/", badge: "Poster", title: "6 Giant Birds Next to a 6-ft Human", sub: "Ostrich, Cassowary, Albatross & Harpy Eagle", imgs: ["ostrich", "southern-cassowary"] },
    { href: "compare/tyrannosaurus-rex-vs-african-bush-elephant/", badge: "Matchup", title: "T. rex vs. African Bush Elephant", sub: "12.3 m dinosaur vs. 5.8 t land giant", imgs: ["tyrannosaurus-rex", "african-bush-elephant"] },
    { href: "posters/prehistoric-vs-modern/", badge: "VS. Lineup", title: "Prehistoric Giants vs. Modern Equivalents", sub: "Mammoth, Megalodon, Titanoboa & Smilodon", imgs: ["woolly-mammoth", "african-bush-elephant"] },
    { href: "compare/orca-vs-great-white-shark/", badge: "Matchup", title: "Orca vs. Great White Shark", sub: "7.5 m apex whale vs. 4.6 m shark", imgs: ["orca", "great-white-shark"] },
    { href: "posters/strongest-bites/", badge: "Stat Poster", title: "Strongest Living Animal Bites (PSI)", sub: "Great White, Saltwater Croc, Hippo & Jaguar", imgs: ["saltwater-crocodile", "hippopotamus"] },
    { href: "compare/megalodon-vs-blue-whale/", badge: "Matchup", title: "Megalodon vs. Blue Whale", sub: "15 m extinct shark vs. 26 m ocean giant", imgs: ["megalodon", "blue-whale"] }
  ];

  const scenesHtml = `
    <section class="card" aria-label="Featured comparisons and posters">
      <div class="card-head">
        <h2>Try a Scene: Popular Matchups &amp; Posters</h2>
        <div style="display:flex;gap:14px;font-size:13.5px;font-weight:600;">
          <a href="compare/">All ${comparisons.length} matchups →</a>
          <a href="posters/">All ${collections.length} posters →</a>
        </div>
      </div>
      <div class="scene-grid">
        ${scenes.map((s) => `
          <a class="scene-card" href="${s.href}">
            <div class="scene-art">
              ${s.imgs.map((id) => ANIMAL_IMAGES[id] ? `<img src="img/animals/thumb/${id}.webp" alt="" loading="lazy" />` : "").join("")}
            </div>
            <small style="color:var(--accent);font-weight:800;text-transform:uppercase;letter-spacing:.04em;">${esc(s.badge)}</small>
            <strong>${esc(s.title)}</strong>
            <small>${esc(s.sub)}</small>
          </a>`).join("")}
      </div>
    </section>`;

  // Group directory
  const byGroup = new Map();
  for (const a of animals) {
    if (!byGroup.has(a.groupLabel)) byGroup.set(a.groupLabel, []);
    byGroup.get(a.groupLabel).push(a);
  }
  const groupCards = [...byGroup.entries()].map(([label, list]) => {
    const sorted = [...list].sort((x, y) => weightMidKg(y) - weightMidKg(x));
    const heaviest = sorted[0];
    const lightest = sorted[sorted.length - 1];
    const previews = sorted.slice(0, 3).map((a) => ANIMAL_IMAGES[a.id] ? `<img src="img/animals/thumb/${a.id}.webp" alt="" loading="lazy" />` : "").join("");
    return `
      <div class="scene-card">
        <div class="scene-art">${previews}</div>
        <strong><a href="groups/${sorted[0].group}/">${esc(label)}</a> (${list.length})</strong>
        <small>From <a href="animals/${heaviest.id}/">${esc(heaviest.name)}</a> (${esc(fmtMetricKg(weightMidKg(heaviest)))}) to <a href="animals/${lightest.id}/">${esc(lightest.name)}</a> (${esc(fmtMetricKg(weightMidKg(lightest)))})</small>
      </div>`;
  }).join("");

  const groupsHtml = `
    <section class="card" aria-label="Browse animals by group">
      <div class="card-head">
        <h2>Explore ${animals.length} Animals by Group</h2>
        <div style="display:flex;gap:14px;font-size:13.5px;font-weight:600;">
          <a href="groups/">All ${byGroup.size} group hubs →</a>
          <a href="animals/">Full catalog →</a>
        </div>
      </div>
      <div class="scene-grid">${groupCards}</div>
    </section>`;

  const guidesHtml = guides.length ? `
    <section class="card" aria-label="In-depth animal size guides">
      <div class="card-head">
        <h2>In-Depth Animal Size Guides</h2>
        <a href="guides/" style="font-size:13.5px;font-weight:600;">All ${guides.length} size guides →</a>
      </div>
      <div class="grid-cards">
        ${guides.slice(0, 6).map((gd) => `
          <a class="animal-card" href="guides/${gd.slug}/">
            <div class="meta" style="color:var(--accent);font-weight:700;">${esc(gd.tag)}</div>
            <h3>${esc(gd.h1)}</h3>
            <div class="meta">To-scale charts &amp; data →</div>
          </a>`).join("")}
      </div>
    </section>` : "";

  const scaleGuideHtml = `
    <section class="card" aria-label="Animal sizes compared to a human">
      <h2>How Animals Compare to a Human</h2>
      <p class="muted" style="margin:0 0 8px;font-size:14px;">Using an average adult human of <strong>175 cm (5 ft 9 in)</strong> and <strong>75 kg (165 lb)</strong> as our baseline, wild and prehistoric animals span more than eight orders of magnitude in body mass:</p>
      <div class="tier-grid">
        <div class="tier-card">
          <div class="tier-k">Under 10 kg · 22 lb</div>
          <h3>Tiny &amp; Small</h3>
          <p>From the <a href="animals/bee-hummingbird/">Bee Hummingbird</a> (5.5 cm / 2.2 in, under 2 g) to the <a href="animals/red-fox/">Red Fox</a> and <a href="animals/peregrine-falcon/">Peregrine Falcon</a>—small enough to fit in a palm or stand below knee height.</p>
        </div>
        <div class="tier-card">
          <div class="tier-k">30–120 kg · 66–265 lb</div>
          <h3>Human-Sized</h3>
          <p>Species like the <a href="animals/chimpanzee/">Chimpanzee</a>, <a href="animals/cheetah/">Cheetah</a>, <a href="animals/northwestern-wolf/">Northwestern Wolf</a>, and <a href="animals/red-kangaroo/">Red Kangaroo</a> overlap human weight, yet carry radically different strength and speed.</p>
        </div>
        <div class="tier-card">
          <div class="tier-k">150–1,600 kg · 330–3,500 lb</div>
          <h3>Apex Predators &amp; Bears</h3>
          <p>An <a href="animals/african-lion/">African Lion</a> or <a href="animals/siberian-tiger/">Siberian Tiger</a> outweighs a person 3×, while a standing <a href="animals/polar-bear/">Polar Bear</a> or extinct <a href="animals/giant-south-american-short-faced-bear/">Short-Faced Bear</a> towers 2.8–3.4 m (9–11 ft).</p>
        </div>
        <div class="tier-card">
          <div class="tier-k">1.2–6+ tonnes · Land</div>
          <h3>Land Megafauna</h3>
          <p>The <a href="animals/giraffe/">Giraffe</a> stands 5.2 m (17 ft)—3× human height—while the <a href="animals/african-bush-elephant/">African Bush Elephant</a> weighs 75+ humans, rivaling <a href="animals/tyrannosaurus-rex/">Tyrannosaurus rex</a>.</p>
        </div>
        <div class="tier-card">
          <div class="tier-k">Up to 150+ tonnes · Ocean</div>
          <h3>Ocean &amp; Prehistoric Giants</h3>
          <p>Buoyancy lets the <a href="animals/blue-whale/">Blue Whale</a> reach 26+ m (85+ ft) and 125 tonnes—longer than two school buses and heavier than <a href="animals/argentinosaurus/">Argentinosaurus</a> or <a href="animals/megalodon/">Megalodon</a>.</p>
        </div>
      </div>
    </section>`;

  // Full SSR 112-animal directory ranked by weight
  const rankedAll = [...animals].sort((a, b) => weightMidKg(b) - weightMidKg(a));
  const tableRows = rankedAll.map((a, i) => {
    const p = a.postures.default;
    const cm = primaryCm(a);
    const kg = weightMidKg(a);
    return `
      <tr>
        <td class="num-col">${i + 1}</td>
        <td><a href="animals/${a.id}/"><strong>${esc(a.name)}</strong></a>${a.extinct ? '<span class="badge-extinct">Extinct</span>' : ""}</td>
        <td>${esc(a.groupLabel)}</td>
        <td class="num-col">${esc(fmtDualLen(cm))} <span class="muted">(${esc(METRIC_LABEL[p.scaleMetric] || p.scaleMetric)})</span></td>
        <td class="num-col">${esc(fmtDualKg(kg))}</td>
        <td class="num-col">${a.speed ? esc(fmtDualSpeed(a.speed.topKmh)) : "—"}</td>
      </tr>`;
  }).join("");

  const libraryHtml = `
    <section class="card" aria-label="Complete animal size directory">
      <div class="card-head">
        <h2>All ${animals.length} Animals Ranked by Size &amp; Weight</h2>
        <a href="about/" style="font-size:13.5px;font-weight:600;">About our data &amp; sources →</a>
      </div>
      <p class="muted" style="margin:0 0 8px;font-size:13.5px;">Typical wild adult male midpoints in both metric (m/cm, kg, km/h) and imperial (ft/in, lb, mph). Click any animal for full male/female ranges and a to-scale human comparison.</p>
      <div class="lib-scroll">
        <table class="specs">
          <thead>
            <tr>
              <th>#</th>
              <th>Animal</th>
              <th>Group</th>
              <th>Primary Size</th>
              <th>Typical Weight</th>
              <th>Top Speed</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
    </section>`;

  return `${scenesHtml}\n${groupsHtml}\n${guidesHtml}\n${scaleGuideHtml}\n${libraryHtml}`;
}

// ---------------------------------------------------------------------------
// 2. Animal Profile Page Enrichments
// ---------------------------------------------------------------------------
function renderAnimalEnrichments({ a, animals, comparisons, collections, BY_ID, ANIMAL_IMAGES, scaleCompareSvg }) {
  const p = a.postures.default;
  const valCm = primaryCm(a);
  const wMale = weightMidKg(a, "m");
  const wFem = a.size.weight && a.size.weight.f ? mid(a.size.weight.f) : null;

  // Dual-unit fact tiles
  const factsHtml = `
      <div class="facts-grid">
        ${a.size.shoulderHeight ? `<div class="fact-tile"><div class="k">Shoulder height (♂)</div><div class="v">${esc(fmtMetricRangeLen(a.size.shoulderHeight.m))}</div><div class="muted" style="font-size:12px;">${esc(fmtImpRangeLen(a.size.shoulderHeight.m))}</div></div>` : ""}
        ${a.size.totalHeight ? `<div class="fact-tile"><div class="k">Total height (♂)</div><div class="v">${esc(fmtMetricRangeLen(a.size.totalHeight.m))}</div><div class="muted" style="font-size:12px;">${esc(fmtImpRangeLen(a.size.totalHeight.m))}</div></div>` : ""}
        ${a.size.standingHeight ? `<div class="fact-tile"><div class="k">Standing upright (♂)</div><div class="v">${esc(fmtMetricRangeLen(a.size.standingHeight.m))}</div><div class="muted" style="font-size:12px;">${esc(fmtImpRangeLen(a.size.standingHeight.m))}</div></div>` : ""}
        ${a.size.length ? `<div class="fact-tile"><div class="k">Body length (♂)</div><div class="v">${esc(fmtMetricRangeLen(a.size.length.m))}</div><div class="muted" style="font-size:12px;">${esc(fmtImpRangeLen(a.size.length.m))}</div></div>` : ""}
        ${a.size.wingspan ? `<div class="fact-tile"><div class="k">Wingspan (♂)</div><div class="v">${esc(fmtMetricRangeLen(a.size.wingspan.m))}</div><div class="muted" style="font-size:12px;">${esc(fmtImpRangeLen(a.size.wingspan.m))}</div></div>` : ""}
        <div class="fact-tile"><div class="k">Weight (♂)</div><div class="v">${esc(fmtMetricRangeKg(a.size.weight.m))}</div><div class="muted" style="font-size:12px;">${esc(fmtImpRangeKg(a.size.weight.m))}</div></div>
        ${a.speed ? `<div class="fact-tile"><div class="k">Top speed (${esc(a.speed.domain)})</div><div class="v">${a.speed.topKmh} km/h${a.speed.est ? " (est.)" : ""}</div><div class="muted" style="font-size:12px;">${Math.round(a.speed.topKmh / 1.609344)} mph</div></div>` : ""}
        ${a.extras && a.extras.bitePsi ? `<div class="fact-tile"><div class="k">Bite force</div><div class="v">${a.extras.bitePsi.toLocaleString()} PSI</div><div class="muted" style="font-size:12px;">${(a.extras.bitePsi / 162).toFixed(1)}× human bite</div></div>` : ""}
        ${a.extras && a.extras.lifespan ? `<div class="fact-tile"><div class="k">Lifespan</div><div class="v">${a.extras.lifespan[0]}–${a.extras.lifespan[1]} yr</div><div class="muted" style="font-size:12px;">Typical adult</div></div>` : ""}
      </div>`;

  // Compared to a human prose
  const humanCm = 175;
  const humanKg = 75;
  const weightLine = wMale >= humanKg
    ? `By body mass, a typical adult male (${fmtDualKg(wMale)}) weighs about <strong>${(wMale / humanKg).toFixed(1)}× as much as a 75 kg (165 lb) human</strong>${wMale >= 1000 ? ` — roughly ${(wMale / 1500).toFixed(1)}× the weight of a midsize car` : ""}.`
    : wMale > 0
      ? `By body mass, a typical adult male (${fmtDualKg(wMale)}) is much lighter than a 75 kg (165 lb) human—it would take roughly <strong>${Math.round(humanKg / wMale).toLocaleString()} ${a.name}s</strong> to equal one adult person.`
      : "";

  const lenCm = a.size.length && a.size.length.m ? mid(a.size.length.m) : null;
  let anchorLine = "";
  if (valCm >= 1100) {
    anchorLine = `At ${fmtDualLen(valCm)} ${METRIC_PHRASE[p.scaleMetric] || ""}, it stretches roughly <strong>${(valCm / 1100).toFixed(1)}× the length of a standard 11 m (36 ft) school bus</strong>.`;
  } else if (valCm >= 450) {
    anchorLine = `At ${fmtDualLen(valCm)} ${METRIC_PHRASE[p.scaleMetric] || ""}, it compares directly to a <strong>4.6 m (15 ft) family sedan</strong> (${(valCm / 460).toFixed(1)}× car lengths).`;
  } else if (valCm <= 25) {
    anchorLine = `At just ${fmtDualLen(valCm)}, it fits easily beside an adult <strong>human hand (19 cm / 7.5 in)</strong>.`;
  } else if (p.scaleMetric === "shoulderHeight" || p.scaleMetric === "totalHeight") {
    const pct = Math.round((valCm / humanCm) * 100);
    anchorLine = `Standing ${fmtDualLen(valCm)} ${METRIC_PHRASE[p.scaleMetric]}, it reaches about <strong>${pct}% of an average 175 cm (5 ft 9 in) human's height</strong>${a.size.standingHeight && a.size.standingHeight.m ? `, and towers to <strong>${fmtDualRangeLen(a.size.standingHeight.m)}</strong> when reared up on its hind legs` : ""}.`;
  }

  const recordLine = a.size.record && a.size.record.weight
    ? `Verified maximums reach up to <strong>${fmtDualKg(a.size.record.weight)}</strong>${a.size.record.length ? ` and ${fmtDualLen(a.size.record.length)}` : ""}.`
    : "";

  const vsHumanHtml = `
      <section class="card prose">
        <h2>How Big Is ${Art(a.name)} ${esc(a.name)} Compared to a Human?</h2>
        <p>A typical wild adult male <strong>${esc(a.name)}</strong> (<em>${esc(a.latin)}</em>) measures <strong>${esc(fmtDualLen(valCm))}</strong> ${esc(METRIC_PHRASE[p.scaleMetric] || "")}${lenCm && p.scaleMetric !== "length" ? ` with a head-to-body length of <strong>${esc(fmtDualRangeLen(a.size.length.m))}</strong>` : ""}. ${anchorLine}</p>
        ${weightLine ? `<p>${weightLine} ${recordLine}</p>` : ""}
      </section>`;

  // Alternate posture SVG (standing upright, wingspan, perched, knuckle)
  const altKey = Object.keys(a.postures || {}).find((k) => k !== "default");
  let altPostureHtml = "";
  if (altKey) {
    const altP = a.postures[altKey];
    const altValCm = primaryCm(a, altKey);
    const imgKey = ANIMAL_IMAGES[`${a.id}-${altKey}`] ? `${a.id}-${altKey}` : a.id;
    const altSvg = scaleCompareSvg([
      { name: "Human", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.35 },
      { id: a.id, imgKey, name: `${a.name} (${altP.label})`, shape: altP.shape, scaleMetric: altP.scaleMetric, valueCm: altValCm, weightKg: wMale, color: a.extinct ? "var(--extinct)" : "var(--accent)", opacity: 0.92 }
    ]);
    altPostureHtml = `
      <section class="stage-card">
        <div class="stage-meta">
          <span><strong>${esc(a.name)} — ${esc(altP.label)}</strong> (${esc(fmtDualLen(altValCm))}) next to a 175 cm (5 ft 9 in) human</span>
          <a class="btn-ghost" rel="nofollow" href="../../?a=${a.id}:${altKey}">Open posture in Size Tool →</a>
        </div>
        ${altSvg}
      </section>`;
  }

  // Male vs Female breakdown
  let dimorphismHtml = "";
  const hasFemaleWeight = a.size.weight && a.size.weight.m && a.size.weight.f && (a.size.weight.m[0] !== a.size.weight.f[0] || a.size.weight.m[1] !== a.size.weight.f[1]);
  if (hasFemaleWeight && wFem > 0) {
    const diffPct = Math.round(((wMale - wFem) / wFem) * 100);
    const dimText = diffPct > 5
      ? `Adult male ${a.name}s are roughly <strong>${diffPct}% heavier</strong> than adult females on average.`
      : diffPct < -5
        ? `Adult female ${a.name}s are roughly <strong>${Math.abs(diffPct)}% heavier</strong> than adult males on average (reverse sexual dimorphism).`
        : `Adult male and female ${a.name}s are very close in typical body weight.`;
    const dimRows = [
      a.size.shoulderHeight && a.size.shoulderHeight.f ? `<tr><td>Shoulder height</td><td class="num-col">${esc(fmtDualRangeLen(a.size.shoulderHeight.m))}</td><td class="num-col">${esc(fmtDualRangeLen(a.size.shoulderHeight.f))}</td></tr>` : "",
      a.size.totalHeight && a.size.totalHeight.f ? `<tr><td>Total height</td><td class="num-col">${esc(fmtDualRangeLen(a.size.totalHeight.m))}</td><td class="num-col">${esc(fmtDualRangeLen(a.size.totalHeight.f))}</td></tr>` : "",
      a.size.standingHeight && a.size.standingHeight.f ? `<tr><td>Standing upright</td><td class="num-col">${esc(fmtDualRangeLen(a.size.standingHeight.m))}</td><td class="num-col">${esc(fmtDualRangeLen(a.size.standingHeight.f))}</td></tr>` : "",
      a.size.length && a.size.length.f ? `<tr><td>Body length</td><td class="num-col">${esc(fmtDualRangeLen(a.size.length.m))}</td><td class="num-col">${esc(fmtDualRangeLen(a.size.length.f))}</td></tr>` : "",
      a.size.wingspan && a.size.wingspan.f ? `<tr><td>Wingspan</td><td class="num-col">${esc(fmtDualRangeLen(a.size.wingspan.m))}</td><td class="num-col">${esc(fmtDualRangeLen(a.size.wingspan.f))}</td></tr>` : "",
      `<tr><td>Weight</td><td class="num-col">${esc(fmtDualRangeKg(a.size.weight.m))}</td><td class="num-col">${esc(fmtDualRangeKg(a.size.weight.f))}</td></tr>`
    ].filter(Boolean).join("");

    dimorphismHtml = `
      <section class="card prose">
        <h2>Male vs. Female ${esc(a.name)} Size</h2>
        <p>${dimText}</p>
        <div class="table-wrap">
          <table class="specs">
            <thead><tr><th>Dimension</th><th>♂ Adult Male</th><th>♀ Adult Female</th></tr></thead>
            <tbody>${dimRows}</tbody>
          </table>
        </div>
      </section>`;
  }

  // Where it ranks + neighbor links
  const allByWeight = [...animals].sort((x, y) => weightMidKg(y) - weightMidKg(x));
  const overallRank = allByWeight.findIndex((x) => x.id === a.id) + 1;
  const groupSorted = animals.filter((x) => x.groupLabel === a.groupLabel).sort((x, y) => weightMidKg(y) - weightMidKg(x));
  const groupRank = groupSorted.findIndex((x) => x.id === a.id) + 1;
  const largerNeighbor = groupRank > 1 ? groupSorted[groupRank - 2] : null;
  const smallerNeighbor = groupRank < groupSorted.length ? groupSorted[groupRank] : null;

  const domainSpeedSorted = a.speed ? animals.filter((x) => x.speed && x.speed.domain === a.speed.domain).sort((x, y) => y.speed.topKmh - x.speed.topKmh) : [];
  const speedRank = a.speed ? domainSpeedSorted.findIndex((x) => x.id === a.id) + 1 : null;

  const rankHtml = `
      <section class="card prose">
        <h2>Where the ${esc(a.name)} Ranks</h2>
        <p>Among all <strong>${groupSorted.length} ${esc(a.groupLabel)}</strong> in our catalog, the ${esc(a.name)} ranks <strong>#${groupRank} by weight</strong> (and <strong>#${overallRank} of ${animals.length}</strong> animals overall)${speedRank ? `, plus <strong>#${speedRank} fastest in ${esc(a.speed.domain)}</strong> at ${esc(fmtDualSpeed(a.speed.topKmh))}` : ""}.</p>
        <div class="rank-neighbors">
          ${largerNeighbor ? `<a class="rank-pill" href="../${largerNeighbor.id}/">↑ Larger in ${esc(a.groupLabel)}: ${esc(largerNeighbor.name)} (${esc(fmtMetricKg(weightMidKg(largerNeighbor)))})</a>` : ""}
          ${smallerNeighbor ? `<a class="rank-pill" href="../${smallerNeighbor.id}/">↓ Smaller in ${esc(a.groupLabel)}: ${esc(smallerNeighbor.name)} (${esc(fmtMetricKg(weightMidKg(smallerNeighbor)))})</a>` : ""}
          <a class="rank-pill" href="../">All ${animals.length} animals →</a>
        </div>
      </section>`;

  // Speed & Could You Outrun It?
  let speedHtml = "";
  if (a.speed) {
    const kmh = a.speed.topKmh;
    const outrunVerdict = a.speed.domain === "land"
      ? (kmh > 44.7
        ? `No — even Usain Bolt (44.7 km/h / 27.8 mph) could not outrun ${art(a.name)} ${a.name} over a short sprint.`
        : kmh > 24
          ? `An average adult human sprints at ~24 km/h (15 mph), so ${art(a.name)} ${a.name} would outpace most people, though elite sprinters (44.7 km/h) are faster.`
          : `Yes — an average human sprinter (~24 km/h / 15 mph) is faster over a short dash.`)
      : a.speed.domain === "water"
        ? `In water, Olympic swimmers top out near 8 km/h (5 mph), making the ${a.name} roughly <strong>${(kmh / 8).toFixed(1)}× faster</strong> than the fastest human swimmer.`
        : `In the air, the ${a.name} reaches ${fmtDualSpeed(kmh)}—far beyond human running speed.`;
    speedHtml = `
      <section class="card prose">
        <h2>How Fast Is ${Art(a.name)} ${esc(a.name)}? (Speed &amp; Movement)</h2>
        <p>Top recorded ${esc(a.speed.domain)} speed: <strong>${esc(fmtDualSpeed(kmh))}</strong>${a.speed.est ? " (estimated)" : ""}${a.speed.sustainedKmh ? `, with a sustained cruising pace around <strong>${esc(fmtDualSpeed(a.speed.sustainedKmh))}</strong>` : ""}. ${outrunVerdict}</p>
        ${a.speed.note ? `<p>${esc(a.speed.note)}</p>` : ""}
        <p><a rel="nofollow" href="../../speed/?a=${a.id}">Race the ${esc(a.name)} in the 3-Domain Speed Simulator →</a></p>
      </section>`;
  }

  // Posters featuring this animal
  const featuringPosters = collections.filter((c) => collectionContains(c, a.id));
  const postersHtml = featuringPosters.length ? `
      <section class="card">
        <div class="card-head">
          <h2>Posters Featuring the ${esc(a.name)}</h2>
          <a href="../../posters/" style="font-size:13.5px;font-weight:600;">All ${collections.length} posters →</a>
        </div>
        <div class="grid-cards">
          ${featuringPosters.map((c) => `
            <a class="animal-card" href="../../posters/${c.slug}/">
              <div class="meta" style="color:var(--accent);font-weight:700;">${esc(c.tag)}</div>
              <h3>${esc(c.title)}</h3>
              <div class="meta">View &amp; download PNG poster →</div>
            </a>`).join("")}
        </div>
      </section>` : "";

  // Related matchups + fallback same-group links so every animal has >= 4 rich links
  const relatedMatchups = comparisons.filter((c) => c.a === a.id || c.b === a.id);
  const similarAnimals = groupSorted.filter((x) => x.id !== a.id).slice(0, 4);
  const comparisonsHtml = `
      ${relatedMatchups.length ? `
        <section class="card">
          <h2>Popular ${esc(a.name)} Comparisons</h2>
          <div class="grid-cards">
            ${relatedMatchups.map((m) => {
              const other = BY_ID[m.a === a.id ? m.b : m.a];
              if (!other) return "";
              const slug = `${m.a}-vs-${m.b}`;
              return `<a class="animal-card" href="../../compare/${slug}/"><h3>${esc(a.name)} vs. ${esc(other.name)}</h3><div class="meta">${esc(fmtDualLen(valCm))} vs. ${esc(fmtDualLen(primaryCm(other)))} →</div></a>`;
            }).join("")}
          </div>
        </section>` : ""}
      ${similarAnimals.length ? `
        <section class="card">
          <div class="card-head">
            <h2>More ${esc(a.groupLabel)} to Compare</h2>
            <a href="../../groups/${a.group}/" style="font-size:13.5px;font-weight:600;">All ${groupSorted.length} ${esc(a.groupLabel)} →</a>
          </div>
          <div class="grid-cards">
            ${similarAnimals.map((other) => `
              <a class="animal-card" href="../${other.id}/">
                <div class="thumb">${ANIMAL_IMAGES[other.id] ? `<img src="../../img/animals/thumb/${other.id}.webp" alt="${esc(other.name)}" loading="lazy" style="max-height:62px;max-width:100%;object-fit:contain;"/>` : ""}</div>
                <h3>${esc(other.name)}</h3>
                <div class="meta">${esc(fmtDualLen(primaryCm(other)))} · ${esc(fmtMetricKg(weightMidKg(other)))}</div>
              </a>`).join("")}
          </div>
        </section>` : ""}`;

  // Rich dual-unit FAQ items
  const faqItems = [
    {
      q: `How big is ${art(a.name)} ${a.name} compared to a human?`,
      a: `An average adult male ${a.name} measures ${fmtDualLen(valCm)} ${METRIC_PHRASE[p.scaleMetric] || ""} and weighs ${fmtDualRangeKg(a.size.weight.m)}, compared to a 175 cm (5 ft 9 in), 75 kg (165 lb) human.`
    },
    ...(a.size.standingHeight && a.size.standingHeight.m ? [{
      q: `How tall is ${art(a.name)} ${a.name} standing on its hind legs?`,
      a: `Reared up on its hind legs, an adult male ${a.name} stands ${fmtDualRangeLen(a.size.standingHeight.m)} tall.`
    }] : []),
    ...(a.speed ? [{
      q: `How fast can ${art(a.name)} ${a.name} move?`,
      a: `${Art(a.name)} ${a.name} reaches a top ${a.speed.domain} speed of about ${fmtDualSpeed(a.speed.topKmh)}${a.speed.est ? " (estimated)" : ""}.`
    }] : []),
    ...(a.extras && a.extras.bitePsi ? [{
      q: `How strong is ${art(a.name)} ${a.name}'s bite force?`,
      a: `${Art(a.name)} ${a.name}'s bite is estimated around ${a.extras.bitePsi.toLocaleString()} PSI—roughly ${(a.extras.bitePsi / 162).toFixed(1)}× stronger than a human bite (~162 PSI).`
    }] : []),
    {
      q: `How long does ${art(a.name)} ${a.name} live?`,
      a: a.extras && a.extras.lifespan ? `Typical wild lifespan is ${a.extras.lifespan[0]}–${a.extras.lifespan[1]} years.` : `Lifespan varies by habitat and population.`
    }
  ];

  return { factsHtml, vsHumanHtml, altPostureHtml, dimorphismHtml, rankHtml, speedHtml, postersHtml, comparisonsHtml, faqItems };
}

// ---------------------------------------------------------------------------
// 3. Comparison / Matchup Page Enrichments
// ---------------------------------------------------------------------------
function renderCompareEnrichments({ A, B, validComparisons, collections, BY_ID, ANIMAL_IMAGES, scaleCompareSvg }) {
  const pA = A.postures.default;
  const pB = B.postures.default;
  const cmA = primaryCm(A), cmB = primaryCm(B);
  const wA = weightMidKg(A), wB = weightMidKg(B);
  const heavier = wA >= wB ? A : B;
  const lighter = wA >= wB ? B : A;
  const weightRatio = weightMidKg(lighter) > 0 ? (weightMidKg(heavier) / weightMidKg(lighter)).toFixed(1) : null;
  const taller = cmA >= cmB ? A : B;
  const faster = (A.speed && B.speed) ? (A.speed.topKmh >= B.speed.topKmh ? A : B) : null;
  const biter = (A.extras && A.extras.bitePsi && B.extras && B.extras.bitePsi)
    ? (A.extras.bitePsi >= B.extras.bitePsi ? A : B) : null;

  // Verdict at a Glance
  const verdictHtml = `
      <div class="verdict-grid">
        <div class="verdict-tile">
          <div class="k">Heavier (♂ average)</div>
          <div class="winner">${esc(heavier.name)}</div>
          <div class="detail">${weightRatio ? `${weightRatio}× heavier (${esc(fmtDualKg(weightMidKg(heavier)))} vs. ${esc(fmtDualKg(weightMidKg(lighter)))})` : esc(fmtDualKg(weightMidKg(heavier)))}</div>
        </div>
        <div class="verdict-tile">
          <div class="k">Larger primary dimension</div>
          <div class="winner">${esc(taller.name)}</div>
          <div class="detail">${esc(fmtDualLen(Math.max(cmA, cmB)))} vs. ${esc(fmtDualLen(Math.min(cmA, cmB)))}</div>
        </div>
        ${faster ? `
        <div class="verdict-tile">
          <div class="k">Faster top speed</div>
          <div class="winner">${esc(faster.name)}</div>
          <div class="detail">${esc(fmtDualSpeed(faster.speed.topKmh))} vs. ${esc(fmtDualSpeed((faster === A ? B : A).speed.topKmh))}</div>
        </div>` : ""}
        ${biter ? `
        <div class="verdict-tile">
          <div class="k">Stronger bite force</div>
          <div class="winner">${esc(biter.name)}</div>
          <div class="detail">${biter.extras.bitePsi.toLocaleString()} PSI vs. ${(biter === A ? B : A).extras.bitePsi.toLocaleString()} PSI</div>
        </div>` : ""}
      </div>`;

  // Shared alternate posture SVG (e.g. both bears standing upright!)
  let altPostureSvgHtml = "";
  const sharedAlt = Object.keys(A.postures || {}).find((k) => k !== "default" && B.postures && B.postures[k]);
  if (sharedAlt) {
    const aAltP = A.postures[sharedAlt];
    const bAltP = B.postures[sharedAlt];
    const altSvg = scaleCompareSvg([
      { name: "Human", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.32 },
      { id: A.id, imgKey: ANIMAL_IMAGES[`${A.id}-${sharedAlt}`] ? `${A.id}-${sharedAlt}` : A.id, name: A.name, shape: aAltP.shape, scaleMetric: aAltP.scaleMetric, valueCm: primaryCm(A, sharedAlt), weightKg: wA, color: "#266b4e", opacity: 0.92 },
      { id: B.id, imgKey: ANIMAL_IMAGES[`${B.id}-${sharedAlt}`] ? `${B.id}-${sharedAlt}` : B.id, name: B.name, shape: bAltP.shape, scaleMetric: bAltP.scaleMetric, valueCm: primaryCm(B, sharedAlt), weightKg: wB, color: "#2b6cb0", opacity: 0.92 }
    ]);
    altPostureSvgHtml = `
      <section class="stage-card">
        <div class="stage-meta">
          <span><strong>${esc(aAltP.label)}</strong> comparison next to a 175 cm (5 ft 9 in) human</span>
          <a class="btn-ghost" rel="nofollow" href="../../?a=${A.id}:${sharedAlt},${B.id}:${sharedAlt}">Open upright in Size Tool →</a>
        </div>
        ${altSvg}
      </section>`;
  }

  // Narrative prose comparison
  const narrativeHtml = `
      <section class="card prose">
        <h2>How ${Art(A.name)} ${esc(A.name)} and ${Art(B.name)} ${esc(B.name)} Compare</h2>
        <p>In a side-by-side size comparison, the <strong>${esc(heavier.name)}</strong> holds the weight advantage${weightRatio ? `, tipping the scales at roughly <strong>${weightRatio}× the mass</strong> of the ${esc(lighter.name)} (${esc(fmtDualRangeKg(heavier.size.weight.m))} vs. ${esc(fmtDualRangeKg(lighter.size.weight.m))} for typical adult males)` : ""}. By primary dimension, the <a href="../../animals/${A.id}/">${esc(A.name)}</a> measures <strong>${esc(fmtDualLen(cmA))}</strong> ${esc(METRIC_PHRASE[pA.scaleMetric] || "")} while the <a href="../../animals/${B.id}/">${esc(B.name)}</a> measures <strong>${esc(fmtDualLen(cmB))}</strong> ${esc(METRIC_PHRASE[pB.scaleMetric] || "")}.</p>
        <p>${faster ? `Speed favors the <strong>${esc(faster.name)}</strong> at <strong>${esc(fmtDualSpeed(faster.speed.topKmh))}</strong> (${esc(faster.speed.domain)}), compared to ${esc(fmtDualSpeed((faster === A ? B : A).speed.topKmh))} for the ${esc((faster === A ? B : A).name)}. ` : ""}${biter ? `In bite force, the <strong>${esc(biter.name)}</strong> leads at ${biter.extras.bitePsi.toLocaleString()} PSI vs. ${(biter === A ? B : A).extras.bitePsi.toLocaleString()} PSI. ` : ""}Geographically, the ${esc(A.name)} is native to ${esc(A.region)}${A.extinct ? " (extinct)" : ""}, while the ${esc(B.name)} inhabits ${esc(B.region)}${B.extinct ? " (extinct)" : ""}.</p>
      </section>`;

  // Dual-unit spec table
  const specsTableHtml = `
      <section class="card">
        <h2>Key Numbers Side by Side (Metric &amp; Imperial)</h2>
        <div class="table-wrap">
          <table class="specs">
            <thead><tr><th>Metric</th><th><a href="../../animals/${A.id}/">${esc(A.name)}</a></th><th><a href="../../animals/${B.id}/">${esc(B.name)}</a></th></tr></thead>
            <tbody>
              <tr><td>Primary size (♂)</td><td class="num-col">${esc(fmtDualLen(cmA))} <span class="muted">(${esc(METRIC_LABEL[pA.scaleMetric] || pA.scaleMetric)})</span></td><td class="num-col">${esc(fmtDualLen(cmB))} <span class="muted">(${esc(METRIC_LABEL[pB.scaleMetric] || pB.scaleMetric)})</span></td></tr>
              ${(A.size.standingHeight || B.size.standingHeight) ? `<tr><td>Standing upright (♂)</td><td class="num-col">${esc(fmtDualRangeLen(A.size.standingHeight && A.size.standingHeight.m))}</td><td class="num-col">${esc(fmtDualRangeLen(B.size.standingHeight && B.size.standingHeight.m))}</td></tr>` : ""}
              <tr><td>Body length (♂)</td><td class="num-col">${esc(fmtDualRangeLen(A.size.length && A.size.length.m))}</td><td class="num-col">${esc(fmtDualRangeLen(B.size.length && B.size.length.m))}</td></tr>
              ${(A.size.wingspan || B.size.wingspan) ? `<tr><td>Wingspan (♂)</td><td class="num-col">${esc(fmtDualRangeLen(A.size.wingspan && A.size.wingspan.m))}</td><td class="num-col">${esc(fmtDualRangeLen(B.size.wingspan && B.size.wingspan.m))}</td></tr>` : ""}
              <tr><td>Weight (♂)</td><td class="num-col">${esc(fmtDualRangeKg(A.size.weight && A.size.weight.m))}</td><td class="num-col">${esc(fmtDualRangeKg(B.size.weight && B.size.weight.m))}</td></tr>
              <tr><td>Weight (♀)</td><td class="num-col">${esc(fmtDualRangeKg(A.size.weight && A.size.weight.f))}</td><td class="num-col">${esc(fmtDualRangeKg(B.size.weight && B.size.weight.f))}</td></tr>
              <tr><td>Top speed</td><td class="num-col">${A.speed ? esc(fmtDualSpeed(A.speed.topKmh)) : "—"}</td><td class="num-col">${B.speed ? esc(fmtDualSpeed(B.speed.topKmh)) : "—"}</td></tr>
              <tr><td>Bite force</td><td class="num-col">${A.extras && A.extras.bitePsi ? `${A.extras.bitePsi.toLocaleString()} PSI` : "—"}</td><td class="num-col">${B.extras && B.extras.bitePsi ? `${B.extras.bitePsi.toLocaleString()} PSI` : "—"}</td></tr>
              <tr><td>Lifespan</td><td class="num-col">${A.extras && A.extras.lifespan ? `${A.extras.lifespan[0]}–${A.extras.lifespan[1]} yr` : "—"}</td><td class="num-col">${B.extras && B.extras.lifespan ? `${B.extras.lifespan[0]}–${B.extras.lifespan[1]} yr` : "—"}</td></tr>
              <tr><td>Region</td><td>${esc(A.region)}</td><td>${esc(B.region)}</td></tr>
            </tbody>
          </table>
        </div>
      </section>`;

  // Cross-links: More A comparisons, More B comparisons, Posters featuring A or B
  const slugCurrent = `${A.id}-vs-${B.id}`;
  const moreFor = (animal) => validComparisons
    .filter((m) => (m.a === animal.id || m.b === animal.id) && `${m.a}-vs-${m.b}` !== slugCurrent)
    .slice(0, 6);
  const moreA = moreFor(A);
  const moreB = moreFor(B);
  const relatedPosters = collections.filter((c) => collectionContains(c, A.id) || collectionContains(c, B.id)).slice(0, 4);

  const renderMoreBlock = (animal, list) => list.length ? `
      <section class="card">
        <div class="card-head">
          <h2>More ${esc(animal.name)} Comparisons</h2>
          <a href="../../animals/${animal.id}/" style="font-size:13.5px;font-weight:600;">${esc(animal.name)} profile →</a>
        </div>
        <div class="grid-cards">
          ${list.map((m) => {
            const other = BY_ID[m.a === animal.id ? m.b : m.a];
            if (!other) return "";
            const s = `${m.a}-vs-${m.b}`;
            return `<a class="animal-card" href="../${s}/"><h3>${esc(animal.name)} vs. ${esc(other.name)}</h3><div class="meta">${esc(fmtDualLen(primaryCm(animal)))} vs. ${esc(fmtDualLen(primaryCm(other)))} →</div></a>`;
          }).join("")}
        </div>
      </section>` : "";

  const crossLinksHtml = `
      ${renderMoreBlock(A, moreA)}
      ${renderMoreBlock(B, moreB)}
      ${relatedPosters.length ? `
        <section class="card">
          <div class="card-head">
            <h2>Related To-Scale Posters</h2>
            <a href="../../posters/" style="font-size:13.5px;font-weight:600;">All ${collections.length} posters →</a>
          </div>
          <div class="grid-cards">
            ${relatedPosters.map((c) => `
              <a class="animal-card" href="../../posters/${c.slug}/">
                <div class="meta" style="color:var(--accent);font-weight:700;">${esc(c.tag)}</div>
                <h3>${esc(c.title)}</h3>
                <div class="meta">Download PNG or print →</div>
              </a>`).join("")}
          </div>
        </section>` : ""}`;

  const cmpFaq = [
    {
      q: `Which is bigger, ${art(A.name)} ${A.name} or ${art(B.name)} ${B.name}?`,
      a: weightRatio
        ? `The ${heavier.name} is heavier on average — roughly ${weightRatio}× the mass of the ${lighter.name} (${fmtDualRangeKg(heavier.size.weight.m)} vs. ${fmtDualRangeKg(lighter.size.weight.m)} for adult males).`
        : `The ${taller.name} has the larger primary dimension (${fmtDualLen(Math.max(cmA, cmB))} vs. ${fmtDualLen(Math.min(cmA, cmB))}).`
    },
    ...(faster ? [{
      q: `Which is faster, ${art(A.name)} ${A.name} or ${art(B.name)} ${B.name}?`,
      a: `The ${faster.name} has the higher top speed at ${fmtDualSpeed(faster.speed.topKmh)}, compared to ${fmtDualSpeed((faster === A ? B : A).speed.topKmh)} for the ${(faster === A ? B : A).name}.`
    }] : []),
    ...(biter ? [{
      q: `Which has a stronger bite, ${art(A.name)} ${A.name} or ${art(B.name)} ${B.name}?`,
      a: `The ${biter.name} has the stronger estimated bite at ${biter.extras.bitePsi.toLocaleString()} PSI, compared to ${(biter === A ? B : A).extras.bitePsi.toLocaleString()} PSI for the ${(biter === A ? B : A).name}.`
    }] : []),
    {
      q: `How do ${A.name} and ${B.name} compare to a human?`,
      a: `Next to a 175 cm (5 ft 9 in), 75 kg (165 lb) human, an adult male ${A.name} measures ${fmtDualLen(cmA)} (${fmtDualKg(wA)}) and an adult male ${B.name} measures ${fmtDualLen(cmB)} (${fmtDualKg(wB)}).`
    }
  ];

  return { verdictHtml, altPostureSvgHtml, narrativeHtml, specsTableHtml, crossLinksHtml, cmpFaq, heavier, lighter, weightRatio };
}

// ---------------------------------------------------------------------------
// 4. /about/ — Data, Scaling Methodology & Sources (E-E-A-T)
// ---------------------------------------------------------------------------
function renderAboutBody({ animals, comparisons, collections }) {
  const extinctCount = animals.filter((a) => a.extinct).length;
  const biteCount = animals.filter((a) => a.extras && a.extras.bitePsi).length;
  return `
    <header class="site-header"><div class="wrap">
      <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Animal Size</a> · Methodology</div>
      <h1>About the Data &amp; Scaling Methodology</h1>
      <p class="lede">How Animal Size compiles measurements for ${animals.length} living and prehistoric species, chooses anatomical scaling axes, and avoids exaggerated internet "record" myths.</p>
    </div></header>
    <main id="main" class="wrap" style="max-width:860px;">
      <section class="card prose">
        <h2>Why One Axis Does Not Fit Every Animal</h2>
        <p>Comparing a giraffe, a blue whale, a grizzly bear, and a wandering albatross on a single ruler requires respecting how zoologists actually measure each body plan. Every illustration on Animal Size is scaled strictly to one primary anatomical axis:</p>
        <ul style="color:var(--ink-2);line-height:1.7;padding-left:20px;">
          <li><strong>Shoulder height (withers)</strong> — Quadruped mammals such as bears, big cats, elephants, rhinos, moose, horses, and wolves. Because head carriage changes when an animal looks up or lowers its nose, shoulder height is the standard zoological benchmark.</li>
          <li><strong>Total height</strong> — Upright species where overall stature defines scale: giraffes, ostriches, cassowaries, penguins, perched birds, and humans.</li>
          <li><strong>Standing height</strong> — Secondary posture for bears, great apes, and giant pterosaurs reared upright so you can compare both four-legged and bipedal heights.</li>
          <li><strong>Body length</strong> — Marine mammals, sharks, fish, crocodilians, snakes, lizards, and giant squid, measured snout-to-tail (or total mantle-to-tentacle length for squid).</li>
          <li><strong>Wingspan</strong> — Soaring birds and pterosaurs in flight, measured wingtip to wingtip, with perched postures available for fair ground-level comparisons.</li>
        </ul>
      </section>

      <section class="card prose">
        <h2>Typical vs. Large Adult vs. Record</h2>
        <p>Viral size graphics routinely pit an average human against a one-in-a-million historical trophy specimen. On Animal Size, every comparison defaults to the <strong>Typical</strong> midpoint of healthy wild adult ranges (with separate male and female figures where dimorphism is documented). Switching to <strong>Large adult</strong> shows the upper end of normal wild ranges, while <strong>Record</strong> displays verified scientific maximums.</p>
        <p>For our <strong>${extinctCount} extinct prehistoric species</strong>—including <em>Tyrannosaurus rex</em>, <em>Megalodon</em>, <em>Argentinosaurus</em>, and <em>Arctotherium angustidens</em>—dimensions and weights reflect published paleontological volumetric and skeletal estimates rather than speculative upper bounds.</p>
      </section>

      <section class="card prose">
        <h2>Speed, Bite Force &amp; Sources</h2>
        <p>Speed data covers all <strong>${animals.length} species</strong> across land, air, and water, distinguishing directly measured sprints (such as GPS-collared cheetahs and radar-tracked peregrine falcons) from estimated speeds (marked <em>est.</em>). Bite force figures (${biteCount} species) distinguish direct force-transducer measurements (such as Erickson et al. on crocodilians) from biomechanical skull models.</p>
        <p>Primary zoological references include the <strong>Animal Diversity Web (University of Michigan Museum of Zoology)</strong>, <strong>IUCN Red List</strong>, <strong>Smithsonian National Zoo &amp; Museum of Natural History</strong>, <strong>Handbook of the Mammals of the World</strong>, and peer-reviewed paleontology literature. Species photographs are sourced from Wikimedia Commons with per-image license attribution.</p>
      </section>

      <section class="card prose">
        <h2>Part of the Explain my World Family</h2>
        <p>Animal Size (<strong>animalsize.com</strong>) is published by <strong>MILIVON</strong> alongside <a href="https://dogsizecomparison.com/" target="_blank" rel="noopener">Dog Size Comparison</a> (270+ dog breeds to scale) and <a href="https://www.explainmyworld.com/en/" target="_blank" rel="noopener">Explain my World</a>. Across ${animals.length} species, ${comparisons.length} curated matchups, and ${collections.length} downloadable posters, our goal is simple: accurate scale, zero ads, and open corrections. Spot a measurement we can improve? Email <a href="mailto:support@milivon.com">support@milivon.com</a>.</p>
      </section>
    </main>`;
}

module.exports = {
  fmtDualLen,
  fmtDualRangeLen,
  fmtDualKg,
  fmtDualRangeKg,
  fmtDualSpeed,
  renderHomeSections,
  renderAnimalEnrichments,
  renderCompareEnrichments,
  renderAboutBody
};
