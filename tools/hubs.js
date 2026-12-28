/**
 * Group hubs (/groups/<slug>/) and deep editorial size guides (/guides/<slug>/)
 * builder for animalsize.com.
 */
const seo = require("./seo-sections");

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function mid(pair) {
  return pair ? (pair[0] + pair[1]) / 2 : null;
}

function primaryCm(a, postureKey = "default") {
  const p = (a.postures && a.postures[postureKey]) || a.postures.default;
  const obj = a.size[p.scaleMetric] || a.size.shoulderHeight || a.size.totalHeight || a.size.length || a.size.wingspan;
  return mid(obj && (obj.m || obj.f)) || 100;
}

function weightMidKg(a) {
  const w = a.size && a.size.weight;
  return mid(w && (w.m || w.f)) || 0;
}

const METRIC_LABEL = {
  shoulderHeight: "shoulder",
  totalHeight: "height",
  standingHeight: "standing",
  length: "length",
  wingspan: "wingspan"
};

const GROUP_META = {
  bears: {
    title: "Bear Size Comparison: All 11 Living & Extinct Bears to Scale",
    lede: "Compare all 11 living and prehistoric bear species side by side—from the 1,600 kg Pleistocene Arctotherium and Polar Bear down to the Sun Bear.",
    intro: "Bears span an extraordinary range of sizes, from Southeast Asia's tree-climbing Sun Bear to the colossal Ice Age short-faced bears. Because bears shift dramatically between four-legged shoulder height and upright standing height, comparing them on a single anatomical baseline reveals just how massive the largest species really are.",
    ref: "human"
  },
  "big-cats": {
    title: "Big Cat Size Comparison: All 10 Wild & Domestic Cats to Scale",
    lede: "Compare the Siberian Tiger, Bengal Tiger, African Lion, Jaguar, Cougar, Leopard, Cheetah, Snow Leopard, Lynx, and Domestic Cat drawn strictly to scale.",
    intro: "Across the cat family (Felidae), body plans share a remarkably consistent silhouette while scaling more than 50× in body mass from a 4.5 kg domestic cat to a 230 kg male Siberian Tiger. Subtle differences in limb length, chest depth, and skull width separate sprinters like the Cheetah from heavy ambush grapplers like the Jaguar and Tiger.",
    ref: "human"
  },
  "land-giants": {
    title: "Land Giants Size Comparison: 17 Largest Herbivores & Megafauna to Scale",
    lede: "Compare Elephants, Giraffes, Rhinos, Hippos, Moose, Bison, Camels, Kangaroos, and Zebra side by side against a 175 cm human.",
    intro: "Terrestrial megafauna push against the limits of gravity. Here you can compare the world's tallest mammal (the 5.2 m Giraffe) alongside the heaviest living land animal (the 5.75-tonne African Bush Elephant) and iconic northern and savanna herbivores.",
    ref: "human"
  },
  ocean: {
    title: "Ocean Giants Size Comparison: 10 Whales, Seals & Marine Mammals to Scale",
    lede: "Compare the Blue Whale, Fin Whale, Sperm Whale, Humpback, Orca, Beluga, Walrus, Elephant Seal, Dolphin, and Sea Otter drawn strictly to scale.",
    intro: "Freed from gravity by seawater buoyancy, marine mammals evolved the largest bodies in Earth's history. Scaling ocean mammals side by side against an 11 m (36 ft) school bus makes the gap between a 2.5 m Bottlenose Dolphin, a 7.5 m Orca, and a 26 m Blue Whale immediately clear.",
    ref: "school-bus"
  },
  sharks: {
    title: "Shark & Sea Life Size Comparison: 10 Sharks, Rays & Giant Squid to Scale",
    lede: "Compare the Whale Shark, Basking Shark, Great White Shark, Hammerhead, Tiger Shark, Bull Shark, Giant Manta Ray, and Giant Squid to scale.",
    intro: "The largest living sharks are gentle plankton filter-feeders—Whale Sharks and Basking Sharks dwarf predatory sharks like the Great White, Tiger Shark, and Great Hammerhead. Compare them alongside pelagic speedsters like the Sailfish and Atlantic Bluefin Tuna.",
    ref: "school-bus"
  },
  prehistoric: {
    title: "Prehistoric Giants & Dinosaur Size Comparison: 10 Extinct Species to Scale",
    lede: "Compare Argentinosaurus, T. rex, Spinosaurus, Megalodon, Triceratops, Quetzalcoatlus, Titanoboa, Woolly Mammoth, Smilodon, and Velociraptor to scale.",
    intro: "Popular films often distort extinct animals—shrinking sauropods while scaling up Velociraptor to human height. Every prehistoric species here is scaled using published skeletal and volumetric paleontological estimates next to a school bus or human.",
    ref: "school-bus"
  },
  birds: {
    title: "Bird Size Comparison: 12 Giant, Fast & Tiny Birds Ranked to Scale",
    lede: "Compare the Ostrich, Cassowary, Emperor Penguin, Wandering Albatross, Andean Condor, Harpy Eagle, Golden Eagle, Peregrine Falcon, and Bee Hummingbird.",
    intro: "Birds show the widest proportional span between height and wingspan in the animal kingdom: flightless giants like the Ostrich tower above humans, soaring seabirds stretch over 3 meters from wingtip to wingtip, and Cuba's Bee Hummingbird weighs less than a coin.",
    ref: "human"
  },
  reptiles: {
    title: "Reptile Size Comparison: 10 Crocodiles, Snakes, Lizards & Turtles to Scale",
    lede: "Compare Saltwater & Nile Crocodiles, American Alligator, Green Anaconda, Reticulated Python, Komodo Dragon, King Cobra, and Leatherback Sea Turtle.",
    intro: "Reptiles combine extreme length with surprising bulk. Compare the world's heaviest living reptile (the Saltwater Crocodile), the longest living snake (the Reticulated Python), the heaviest snake (the Green Anaconda), and the giant Leatherback Sea Turtle on a shared scale.",
    ref: "human"
  },
  primates: {
    title: "Primate Size Comparison: All 6 Great Apes, Monkeys & Lemurs to Scale",
    lede: "Compare the Eastern Gorilla, Bornean Orangutan, Chimpanzee, Mandrill, Olive Baboon, and Ring-tailed Lemur next to a 175 cm human.",
    intro: "Our closest evolutionary relatives span from the 2.5 kg Ring-tailed Lemur to the 175 kg Eastern Silverback Gorilla. Even when a silverback stands slightly shorter than a tall human, its upper-body mass and breadth are more than double an average person's.",
    ref: "human"
  },
  predators: {
    title: "Canids & Predators Size Comparison: Wolves, Hyenas, Badgers & Dogs to Scale",
    lede: "Compare the Northwestern Wolf, Spotted Hyena, Great Dane, Greyhound, African Wild Dog, Coyote, Wolverine, Honey Badger, and Red Fox to scale.",
    intro: "Pack hunters, bone-crushing scavengers, and fearless mustelids punch far above their weight class. Compare the largest wild wolf subspecies alongside domestic dog benchmarks (Great Dane and Greyhound), Spotted Hyenas, and notoriously tough Wolverines and Honey Badgers.",
    ref: "human"
  },
  everyday: {
    title: "Everyday & Farm Animal Size Comparison: Horses, Cows, Deer & Capybara",
    lede: "Compare the Shire Horse, Holstein Cow, Arabian Horse, Wild Boar, White-tailed Deer, Capybara, and Three-toed Sloth next to a human.",
    intro: "Familiar domestic and countryside animals make intuitive mental anchors for understanding wild megafauna. See how a towering 1.8 m Shire Horse or 680 kg Holstein Cow stacks up beside a human—and beside wild capybaras, deer, and boars.",
    ref: "human"
  }
};

function refItemFor(refId) {
  if (refId === "school-bus") {
    return { name: "School Bus", shape: "bus", scaleMetric: "length", valueCm: 1100, weightKg: 0, color: "var(--ink-3)", opacity: 0.28 };
  }
  return { name: "Human", shape: "human", scaleMetric: "totalHeight", valueCm: 175, weightKg: 75, color: "var(--ink-3)", opacity: 0.34 };
}

function buildSvgLineup(entries, refId, BY_ID, ANIMAL_IMAGES, scaleCompareSvg, rootPrefix) {
  const palette = ["#266b4e", "#2b6cb0", "#c05621", "#805ad5", "#b84276", "#0e7490"];
  const items = [refItemFor(refId)];
  entries.forEach((entry, idx) => {
    const id = typeof entry === "string" ? entry : entry.id;
    const posture = typeof entry === "string" ? "default" : (entry.posture || "default");
    const a = BY_ID[id];
    if (!a) return;
    const p = (a.postures && a.postures[posture]) || a.postures.default;
    const imgKey = posture !== "default" && ANIMAL_IMAGES[`${a.id}-${posture}`] ? `${a.id}-${posture}` : a.id;
    items.push({
      id: a.id,
      imgKey,
      name: a.name,
      shape: p.shape,
      scaleMetric: p.scaleMetric,
      valueCm: primaryCm(a, posture),
      weightKg: weightMidKg(a),
      color: palette[idx % palette.length],
      opacity: 0.92
    });
  });
  return scaleCompareSvg(items, rootPrefix);
}

function buildSizeToolUrl(entries, refId, prefix) {
  const aParam = entries.slice(0, 8).map((entry) => {
    if (typeof entry === "string") return entry;
    return entry.posture && entry.posture !== "default" ? `${entry.id}:${entry.posture}` : entry.id;
  }).join(",");
  const ref = refId && refId !== "human" ? `&ref=${encodeURIComponent(refId)}` : "";
  return `${prefix}?a=${encodeURIComponent(aParam)}${ref}`;
}

function buildHubsAndGuides({ animals, validComparisons, collections, guides, BY_ID, ANIMAL_IMAGES, scaleCompareSvg, layout, writeOut, site, sitemapUrls, discover }) {
  // Group map
  const byGroup = new Map();
  for (const a of animals) {
    if (!byGroup.has(a.group)) byGroup.set(a.group, { slug: a.group, label: a.groupLabel, list: [] });
    byGroup.get(a.group).list.push(a);
  }
  const groupList = [...byGroup.values()];

  // -------------------------------------------------------------------------
  // 1. /groups/index.html & 11 /groups/<slug>/index.html
  // -------------------------------------------------------------------------
  sitemapUrls.push(`${site.domain}/groups/`);
  writeOut("groups/index.html", layout({
    title: `Animal Groups by Size (${groupList.length} Categories) — Animal Size`,
    description: `Browse all ${groupList.length} animal groups drawn to scale: Bears, Big Cats, Land Giants, Ocean Giants, Sharks, Prehistoric Dinosaurs, Birds, Reptiles, and Primates.`,
    canonicalPath: "/groups/",
    depth: 1,
    ogImage: "img/og/home.png",
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Animal Size Comparisons by Group</h1>
        <p class="lede">Explore ${animals.length} wild and prehistoric species organized into ${groupList.length} zoological groups—each with a full to-scale lineup, ranked metric &amp; imperial tables, and curated matchups.</p>
      </div></header>
      <main id="main" class="wrap">
        <div class="scene-grid">
          ${groupList.map((g) => {
            const sorted = [...g.list].sort((x, y) => weightMidKg(y) - weightMidKg(x));
            const top = sorted[0], bot = sorted[sorted.length - 1];
            const thumbs = sorted.slice(0, 3).map((a) => ANIMAL_IMAGES[a.id] ? `<img src="../img/animals/thumb/${a.id}.webp" alt="" loading="lazy" />` : "").join("");
            return `
              <a class="scene-card" href="${g.slug}/">
                <div class="scene-art">${thumbs}</div>
                <small style="color:var(--accent);font-weight:800;text-transform:uppercase;letter-spacing:.04em;">${g.list.length} species</small>
                <strong>${esc(g.label)} Size Comparison</strong>
                <small>${esc(top.name)} (${esc(seo.fmtDualKg(weightMidKg(top)))}) down to ${esc(bot.name)}</small>
              </a>`;
          }).join("")}
        </div>
        ${discover("/")}
      </main>
    `
  }));

  for (const g of groupList) {
    sitemapUrls.push(`${site.domain}/groups/${g.slug}/`);
    const meta = GROUP_META[g.slug] || {
      title: `${g.label} Size Comparison — Animal Size`,
      lede: `Compare all ${g.list.length} ${g.label} drawn strictly to scale.`,
      intro: `Every species in ${g.label} ranked by weight, size, and speed.`,
      ref: "human"
    };
    const sorted = [...g.list].sort((x, y) => weightMidKg(y) - weightMidKg(x));
    const heaviest = sorted[0];
    const lightest = sorted[sorted.length - 1];
    const largestDim = [...g.list].sort((x, y) => primaryCm(y) - primaryCm(x))[0];
    const fastest = [...g.list].filter((x) => x.speed).sort((x, y) => y.speed.topKmh - x.speed.topKmh)[0];
    const topBiter = [...g.list].filter((x) => x.extras && x.extras.bitePsi).sort((x, y) => y.extras.bitePsi - x.extras.bitePsi)[0];

    const lineupSpecies = sorted.length <= 6
      ? sorted
      : [sorted[0], sorted[1], sorted[2], sorted[Math.floor(sorted.length / 2)], sorted[sorted.length - 2], sorted[sorted.length - 1]];
    const lineupSvg = buildSvgLineup(lineupSpecies.map((a) => a.id), meta.ref, BY_ID, ANIMAL_IMAGES, scaleCompareSvg, "../../");

    const groupIds = new Set(g.list.map((a) => a.id));
    const groupMatchups = validComparisons.filter((c) => groupIds.has(c.a) && groupIds.has(c.b)).slice(0, 12);
    const groupGuides = guides.filter((gd) => gd.group === g.slug);
    const groupPosters = collections.filter((col) => {
      const ids = col.layout === "vs-lineup"
        ? (col.pairs || []).flatMap((p) => [p.left.id, p.right.id])
        : (col.items || []).map((it) => it.id);
      return ids.filter((id) => groupIds.has(id)).length >= 2;
    }).slice(0, 4);

    const groupFaqs = [
      {
        q: `What is the largest species in ${g.label}?`,
        a: `By typical adult male body mass, the ${heaviest.name} is the heaviest in ${g.label} at ${seo.fmtDualRangeKg(heaviest.size.weight.m)} (${seo.fmtDualLen(primaryCm(heaviest))}).`
      },
      {
        q: `What is the smallest species in ${g.label}?`,
        a: `The ${lightest.name} is the lightest in our ${g.label} catalog at ${seo.fmtDualRangeKg(lightest.size.weight.m)}.`
      },
      ...(fastest ? [{
        q: `Which ${g.label} species is the fastest?`,
        a: `The ${fastest.name} leads ${g.label} with a top ${fastest.speed.domain} speed of ${seo.fmtDualSpeed(fastest.speed.topKmh)}.`
      }] : [])
    ];

    const ldJson = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Animal Size", "item": `${site.domain}/` },
            { "@type": "ListItem", "position": 2, "name": "Groups", "item": `${site.domain}/groups/` },
            { "@type": "ListItem", "position": 3, "name": g.label, "item": `${site.domain}/groups/${g.slug}/` }
          ]
        },
        {
          "@type": "ItemList",
          "name": meta.title,
          "numberOfItems": sorted.length,
          "itemListElement": sorted.map((a, i) => ({
            "@type": "ListItem",
            "position": i + 1,
            "name": a.name,
            "url": `${site.domain}/animals/${a.id}/`
          }))
        },
        {
          "@type": "FAQPage",
          "mainEntity": groupFaqs.map((f) => ({
            "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a }
          }))
        }
      ]
    };

    const rowsHtml = sorted.map((a, i) => `
      <tr>
        <td class="num-col">${i + 1}</td>
        <td><a href="../../animals/${a.id}/"><strong>${esc(a.name)}</strong></a>${a.extinct ? '<span class="badge-extinct">Extinct</span>' : ""}<div class="muted" style="font-size:12px;"><em>${esc(a.latin)}</em></div></td>
        <td class="num-col">${esc(seo.fmtDualLen(primaryCm(a)))} <span class="muted">(${esc(METRIC_LABEL[a.postures.default.scaleMetric] || "")})</span></td>
        <td class="num-col">${esc(seo.fmtDualRangeKg(a.size.weight.m))}</td>
        <td class="num-col">${a.speed ? esc(seo.fmtDualSpeed(a.speed.topKmh)) : "—"}</td>
        <td class="num-col">${a.extras && a.extras.bitePsi ? `${a.extras.bitePsi.toLocaleString()} PSI` : "—"}</td>
      </tr>`).join("");

    writeOut(`groups/${g.slug}/index.html`, layout({
      title: `${meta.title} — Animal Size`,
      description: meta.lede,
      canonicalPath: `/groups/${g.slug}/`,
      depth: 2,
      ogImage: `img/og/group-${g.slug}.png`,
      ldJson,
      bodyHtml: `
        <header class="site-header"><div class="wrap">
          <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Animal Groups</a> · ${g.list.length} species</div>
          <h1>${esc(meta.title)}</h1>
          <p class="lede">${esc(meta.lede)}</p>
        </div></header>
        <main id="main" class="wrap">
          <section class="stage-card">
            <div class="stage-meta">
              <span>To-scale lineup next to a ${meta.ref === "school-bus" ? "11 m (36 ft) school bus" : "175 cm (5 ft 9 in) human"}</span>
              <a class="btn" rel="nofollow" href="${buildSizeToolUrl(lineupSpecies.map((a) => a.id), meta.ref, "../../")}">Customize in Size Tool →</a>
            </div>
            ${lineupSvg}
          </section>

          <div class="verdict-grid">
            <div class="verdict-tile">
              <div class="k">Heaviest</div>
              <div class="winner"><a href="../../animals/${heaviest.id}/" style="color:inherit;">${esc(heaviest.name)}</a></div>
              <div class="detail">${esc(seo.fmtDualRangeKg(heaviest.size.weight.m))}</div>
            </div>
            <div class="verdict-tile">
              <div class="k">Largest dimension</div>
              <div class="winner"><a href="../../animals/${largestDim.id}/" style="color:inherit;">${esc(largestDim.name)}</a></div>
              <div class="detail">${esc(seo.fmtDualLen(primaryCm(largestDim)))}</div>
            </div>
            ${fastest ? `
            <div class="verdict-tile">
              <div class="k">Fastest</div>
              <div class="winner"><a href="../../animals/${fastest.id}/" style="color:inherit;">${esc(fastest.name)}</a></div>
              <div class="detail">${esc(seo.fmtDualSpeed(fastest.speed.topKmh))}</div>
            </div>` : ""}
            ${topBiter ? `
            <div class="verdict-tile">
              <div class="k">Strongest bite</div>
              <div class="winner"><a href="../../animals/${topBiter.id}/" style="color:inherit;">${esc(topBiter.name)}</a></div>
              <div class="detail">${topBiter.extras.bitePsi.toLocaleString()} PSI</div>
            </div>` : ""}
          </div>

          <section class="card prose">
            <h2>About ${esc(g.label)} Sizes</h2>
            <p>${esc(meta.intro)}</p>
          </section>

          <section class="card">
            <h2>All ${g.list.length} ${esc(g.label)} Ranked by Weight (Metric &amp; Imperial)</h2>
            <div class="table-wrap">
              <table class="specs">
                <thead><tr><th>#</th><th>Animal</th><th>Primary Size (♂)</th><th>Weight (♂)</th><th>Top Speed</th><th>Bite Force</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </section>

          ${groupMatchups.length ? `
            <section class="card">
              <div class="card-head">
                <h2>${esc(g.label)} Head-to-Head Matchups</h2>
                <a href="../../compare/" style="font-size:13.5px;font-weight:600;">All ${validComparisons.length} matchups →</a>
              </div>
              <div class="grid-cards">
                ${groupMatchups.map((c) => {
                  const A = BY_ID[c.a], B = BY_ID[c.b];
                  return `<a class="animal-card" href="../../compare/${c.a}-vs-${c.b}/"><h3>${esc(A.name)} vs. ${esc(B.name)}</h3><div class="meta">${esc(seo.fmtDualLen(primaryCm(A)))} vs. ${esc(seo.fmtDualLen(primaryCm(B)))} →</div></a>`;
                }).join("")}
              </div>
            </section>` : ""}

          ${(groupPosters.length || groupGuides.length) ? `
            <section class="card">
              <h2>Related Guides &amp; Posters</h2>
              <div class="grid-cards">
                ${groupGuides.map((gd) => `<a class="animal-card" href="../../guides/${gd.slug}/"><div class="meta" style="color:var(--accent);font-weight:700;">Size Guide</div><h3>${esc(gd.h1)}</h3><div class="meta">Read full guide →</div></a>`).join("")}
                ${groupPosters.map((c) => `<a class="animal-card" href="../../posters/${c.slug}/"><div class="meta" style="color:var(--accent);font-weight:700;">${esc(c.tag)}</div><h3>${esc(c.title)}</h3><div class="meta">Download PNG poster →</div></a>`).join("")}
              </div>
            </section>` : ""}

          <section class="card">
            <h2>${esc(g.label)} Size FAQs</h2>
            ${groupFaqs.map((f, i) => `<details${i === 0 ? " open" : ""} style="margin-bottom:8px;"><summary style="cursor:pointer;font-weight:600;">${esc(f.q)}</summary><p class="muted" style="margin:5px 0 0;font-weight:400;">${esc(f.a)}</p></details>`).join("")}
          </section>

          <section class="card">
            <h2>Explore Other Animal Groups</h2>
            <div class="rank-neighbors">
              ${groupList.filter((o) => o.slug !== g.slug).map((o) => `<a class="rank-pill" href="../${o.slug}/">${esc(o.label)} (${o.list.length})</a>`).join("")}
            </div>
          </section>
        </main>
      `
    }));
  }

  // -------------------------------------------------------------------------
  // 2. /guides/index.html & 10 /guides/<slug>/index.html
  // -------------------------------------------------------------------------
  sitemapUrls.push(`${site.domain}/guides/`);
  writeOut("guides/index.html", layout({
    title: `Animal Size Guides & Rankings (${guides.length} Deep Comparisons) — Animal Size`,
    description: "In-depth, to-scale animal size guides: largest animals on Earth, bear size comparison, dinosaur sizes, strongest animal bites, shark sizes, and wildlife speed charts.",
    canonicalPath: "/guides/",
    depth: 1,
    ogImage: "img/og/home.png",
    bodyHtml: `
      <header class="site-header"><div class="wrap">
        <h1>Animal Size Guides &amp; Rankings</h1>
        <p class="lede">Deep, illustrated comparisons answering the most-searched questions in natural history—with strict-to-scale charts, dual metric &amp; imperial tables, and honest scientific context.</p>
      </div></header>
      <main id="main" class="wrap">
        <div class="scene-grid">
          ${guides.map((gd) => {
            const thumbs = (gd.heroAnimals || []).slice(0, 3).map((it) => {
              const id = typeof it === "string" ? it : it.id;
              return ANIMAL_IMAGES[id] ? `<img src="../img/animals/thumb/${id}.webp" alt="" loading="lazy" />` : "";
            }).join("");
            return `
              <a class="scene-card" href="${gd.slug}/">
                <div class="scene-art">${thumbs}</div>
                <small style="color:var(--accent);font-weight:800;text-transform:uppercase;letter-spacing:.04em;">${esc(gd.tag)}</small>
                <strong>${esc(gd.h1)}</strong>
                <small>${esc(gd.description)}</small>
              </a>`;
          }).join("")}
        </div>
        <section class="card" style="margin-top:18px;">
          <div class="card-head">
            <h2>Browse by Animal Group</h2>
            <a href="../groups/" style="font-size:13.5px;font-weight:600;">All ${groupList.length} groups →</a>
          </div>
          <div class="rank-neighbors">
            ${groupList.map((g) => `<a class="rank-pill" href="../groups/${g.slug}/">${esc(g.label)} (${g.list.length})</a>`).join("")}
          </div>
        </section>
      </main>
    `
  }));

  for (const gd of guides) {
    sitemapUrls.push(`${site.domain}/guides/${gd.slug}/`);
    const heroSvg = buildSvgLineup(gd.heroAnimals || [], gd.ref || "human", BY_ID, ANIMAL_IMAGES, scaleCompareSvg, "../../");
    const secondaryHtml = gd.secondarySvg ? `
      <section class="stage-card">
        <div class="stage-meta">
          <span><strong>${esc(gd.secondarySvg.heading)}</strong></span>
          <a class="btn-ghost" rel="nofollow" href="${buildSizeToolUrl(gd.secondarySvg.items, gd.secondarySvg.ref || "human", "../../")}">Open lineup in Size Tool →</a>
        </div>
        ${buildSvgLineup(gd.secondarySvg.items, gd.secondarySvg.ref || "human", BY_ID, ANIMAL_IMAGES, scaleCompareSvg, "../../")}
        ${gd.secondarySvg.caption ? `<p class="muted" style="margin:10px 0 0;font-size:13px;">${esc(gd.secondarySvg.caption)}</p>` : ""}
      </section>` : "";

    const tableSpecies = (gd.tableAnimals || []).map((id) => BY_ID[id]).filter(Boolean);
    const tableIds = new Set(tableSpecies.map((a) => a.id));
    const relatedMatchups = validComparisons.filter((c) => tableIds.has(c.a) && tableIds.has(c.b)).slice(0, 8);
    const linkedPoster = gd.poster ? collections.find((c) => c.slug === gd.poster) : null;
    const otherGuides = guides.filter((o) => o.slug !== gd.slug).slice(0, 4);

    const ldJson = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Animal Size", "item": `${site.domain}/` },
            { "@type": "ListItem", "position": 2, "name": "Guides", "item": `${site.domain}/guides/` },
            { "@type": "ListItem", "position": 3, "name": gd.h1, "item": `${site.domain}/guides/${gd.slug}/` }
          ]
        },
        {
          "@type": "Article",
          "headline": gd.title,
          "description": gd.description,
          "image": `${site.domain}/img/og/guide-${gd.slug}.png`,
          "publisher": { "@type": "Organization", "name": site.publisher, "url": `${site.domain}/` }
        },
        {
          "@type": "ItemList",
          "name": gd.h1,
          "numberOfItems": tableSpecies.length,
          "itemListElement": tableSpecies.map((a, i) => ({
            "@type": "ListItem", "position": i + 1, "name": a.name, "url": `${site.domain}/animals/${a.id}/`
          }))
        },
        ...(gd.faqs && gd.faqs.length ? [{
          "@type": "FAQPage",
          "mainEntity": gd.faqs.map((f) => ({
            "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a }
          }))
        }] : [])
      ]
    };

    const tableRows = tableSpecies.map((a, i) => `
      <tr>
        <td class="num-col">${i + 1}</td>
        <td><a href="../../animals/${a.id}/"><strong>${esc(a.name)}</strong></a>${a.extinct ? '<span class="badge-extinct">Extinct</span>' : ""}</td>
        <td class="num-col">${esc(seo.fmtDualLen(primaryCm(a)))} <span class="muted">(${esc(METRIC_LABEL[a.postures.default.scaleMetric] || "")})</span></td>
        <td class="num-col">${esc(seo.fmtDualRangeKg(a.size.weight.m))}</td>
        <td class="num-col">${a.speed ? esc(seo.fmtDualSpeed(a.speed.topKmh)) : "—"}</td>
        <td class="num-col">${a.extras && a.extras.bitePsi ? `${a.extras.bitePsi.toLocaleString()} PSI` : "—"}</td>
      </tr>`).join("");

    const sectionsHtml = (gd.sections || []).map((sec) => `
      <section class="card prose">
        <h2>${esc(sec.h2)}</h2>
        ${(sec.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("")}
      </section>`).join("");

    writeOut(`guides/${gd.slug}/index.html`, layout({
      title: `${gd.title} — Animal Size`,
      description: gd.description,
      canonicalPath: `/guides/${gd.slug}/`,
      depth: 2,
      ogImage: `img/og/guide-${gd.slug}.png`,
      ldJson,
      bodyHtml: `
        <header class="site-header"><div class="wrap">
          <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="../">Size Guides</a> · ${esc(gd.tag)}${gd.group && byGroup.has(gd.group) ? ` · <a href="../../groups/${gd.group}/">${esc(byGroup.get(gd.group).label)} Hub</a>` : ""}</div>
          <h1>${esc(gd.h1)}</h1>
          <p class="lede">${esc(gd.lede)}</p>
        </div></header>
        <main id="main" class="wrap">
          <section class="stage-card">
            <div class="stage-meta">
              <span>Drawn strictly to scale next to a ${gd.ref === "school-bus" ? "11 m (36 ft) school bus" : "175 cm (5 ft 9 in) human"}</span>
              <a class="btn" rel="nofollow" href="${buildSizeToolUrl(gd.heroAnimals || [], gd.ref || "human", "../../")}">Customize in Size Tool →</a>
            </div>
            ${heroSvg}
          </section>

          ${sectionsHtml}
          ${secondaryHtml}

          <section class="card">
            <h2>Full Side-by-Side Data Table (Metric &amp; Imperial)</h2>
            <div class="table-wrap">
              <table class="specs">
                <thead><tr><th>#</th><th>Animal</th><th>Primary Size (♂)</th><th>Weight (♂)</th><th>Top Speed</th><th>Bite Force</th></tr></thead>
                <tbody>${tableRows}</tbody>
              </table>
            </div>
          </section>

          ${relatedMatchups.length ? `
            <section class="card">
              <div class="card-head">
                <h2>Popular Matchups From This Guide</h2>
                <a href="../../compare/" style="font-size:13.5px;font-weight:600;">All ${validComparisons.length} matchups →</a>
              </div>
              <div class="grid-cards">
                ${relatedMatchups.map((c) => {
                  const A = BY_ID[c.a], B = BY_ID[c.b];
                  return `<a class="animal-card" href="../../compare/${c.a}-vs-${c.b}/"><h3>${esc(A.name)} vs. ${esc(B.name)}</h3><div class="meta">${esc(seo.fmtDualLen(primaryCm(A)))} vs. ${esc(seo.fmtDualLen(primaryCm(B)))} →</div></a>`;
                }).join("")}
              </div>
            </section>` : ""}

          ${linkedPoster ? `
            <section class="card">
              <div class="card-head">
                <h2>Downloadable Poster</h2>
                <a href="../../posters/" style="font-size:13.5px;font-weight:600;">All ${collections.length} posters →</a>
              </div>
              <a class="animal-card" href="../../posters/${linkedPoster.slug}/">
                <div class="meta" style="color:var(--accent);font-weight:700;">${esc(linkedPoster.tag)}</div>
                <h3>${esc(linkedPoster.title)}</h3>
                <div class="meta">${esc(linkedPoster.description)} →</div>
              </a>
            </section>` : ""}

          ${gd.faqs && gd.faqs.length ? `
            <section class="card">
              <h2>Frequently Asked Questions</h2>
              ${gd.faqs.map((f, i) => `<details${i === 0 ? " open" : ""} style="margin-bottom:8px;"><summary style="cursor:pointer;font-weight:600;">${esc(f.q)}</summary><p class="muted" style="margin:5px 0 0;font-weight:400;">${esc(f.a)}</p></details>`).join("")}
            </section>` : ""}

          <section class="card">
            <div class="card-head">
              <h2>More Size Guides</h2>
              <a href="../" style="font-size:13.5px;font-weight:600;">All ${guides.length} guides →</a>
            </div>
            <div class="grid-cards">
              ${otherGuides.map((o) => `
                <a class="animal-card" href="../${o.slug}/">
                  <div class="meta" style="color:var(--accent);font-weight:700;">${esc(o.tag)}</div>
                  <h3>${esc(o.h1)}</h3>
                  <div class="meta">Read guide →</div>
                </a>`).join("")}
            </div>
          </section>
        </main>
      `
    }));
  }

  return { groupCount: groupList.length, guideCount: guides.length };
}

module.exports = { buildHubsAndGuides };
