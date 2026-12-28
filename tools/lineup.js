/**
 * Renders /lineup/ and /de/groessenreihe/: every animal on one ground line, to scale.
 * All sizes and texts are worked out here, so the browser script (js/lineup.js) stays language-free.
 */
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const mid = (pair) => (pair ? (pair[0] + pair[1]) / 2 : null);

const TEXT = {
  en: {
    locale: "en-US",
    metric: { shoulderHeight: "Shoulder height", totalHeight: "Height", length: "Length", wingspan: "Wingspan" },
    ui: {
      kg: "Weight",
      play: "Play", pause: "Pause", position: "{i} of {n}", stage: "{name}, drawn to scale"
    }
  },
  de: {
    locale: "de-DE",
    metric: { shoulderHeight: "Schulterhöhe", totalHeight: "Höhe", length: "Länge", wingspan: "Spannweite" },
    ui: {
      kg: "Gewicht",
      play: "Abspielen", pause: "Pause", position: "{i} von {n}", stage: "{name}, maßstabsgetreu gezeichnet"
    }
  }
};

/** Animals from smallest to largest, by the area each one covers when drawn to scale. */
function lineupData({ animals, ANIMAL_IMAGES, lang, nameOf, groupOf, urlOf }) {
  const T = TEXT[lang];
  const num = (n, digits = 0) => n.toLocaleString(T.locale, { maximumFractionDigits: digits });
  const len = (cm) => {
    const metric = cm >= 100 ? `${num(cm / 100, cm >= 1000 ? 1 : 2)} m` : `${num(cm, cm < 10 ? 1 : 0)} cm`;
    if (lang === "de") return metric;
    return `${metric} (${cm < 60 ? `${num(cm / 2.54, 1)} in` : `${num(cm / 30.48, 1)} ft`})`;
  };
  const weight = (kg) => {
    const metric = kg >= 1000 ? `${num(kg / 1000, 1)} t` : kg < 1 ? `${num(kg * 1000, 1)} g` : `${num(kg, kg < 10 ? 1 : 0)} kg`;
    if (lang === "de") return metric;
    const lb = kg * 2.20462;
    return `${metric} (${lb < 1 ? `${num(lb * 16, 2)} oz` : `${num(lb, lb < 10 ? 1 : 0)} lb`})`;
  };
  return animals.map((a) => {
    const metric = a.postures.default.scaleMetric;
    const size = a.size[metric];
    const cm = mid(size.m || size.f);
    const kg = mid(a.size.weight.m || a.size.weight.f);
    const [aspect, anchor, fill] = ANIMAL_IMAGES[a.id];
    const wide = metric === "length" || metric === "wingspan";
    const h = wide ? cm / aspect : metric === "shoulderHeight" ? cm / anchor : cm;
    return {
      id: a.id, name: nameOf(a), latin: a.latin, group: a.group, groupLabel: groupOf(a), extinct: !!a.extinct,
      w: +(h * aspect).toFixed(2), h: +h.toFixed(2), s: +Math.sqrt(h * aspect * h * fill).toFixed(2), kg,
      label: T.metric[metric], size: len(cm), weight: weight(kg), url: urlOf(a)
    };
  }).sort((x, y) => x.s - y.s);
}

function renderLineupBody({ list, lang, rootPrefix, imgPrefix }) {
  const de = lang === "de";
  const n = list.length;
  const first = list[0], last = list[n - 1];
  const groups = [...new Map(list.map((a) => [a.group, a.groupLabel])).entries()].sort((a, b) => a[1].localeCompare(b[1], lang));
  const data = JSON.stringify({ ui: TEXT[lang].ui, animals: list }).replace(/</g, "\\u003c");
  return `
    <header class="site-header lineup-head"><div class="wrap">
      <h1>${de ? `${n} Tiere, vom kleinsten zum größten` : `${n} Animals, Smallest to Largest`}</h1>
      <p class="lede">${de
        ? "Alle unsere Tiere in einer Reihe, im gleichen Maßstab. Geh weiter, und der Blick weitet sich mit jedem größeren Tier."
        : "All our animals in one line, drawn to the same scale. Step along it, and the view widens as they get bigger."}</p>
    </div></header>
    <main id="main" class="wrap">
      <section class="stage-card lineup" id="lineup" aria-label="${de ? "Tiere in einer Reihe" : "Animal lineup"}">
        <div class="lineup-stage">
          <canvas id="lineup-canvas" role="img" aria-label=""></canvas>
          <button type="button" class="lineup-step" id="lineup-prev" aria-label="${de ? "Vorheriges Tier" : "Previous animal"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button type="button" class="lineup-step" id="lineup-next" aria-label="${de ? "Nächstes Tier" : "Next animal"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
        </div>
        <div class="lineup-bar">
          <button type="button" class="btn" id="lineup-play">${TEXT[lang].ui.play}</button>
          <input type="range" id="lineup-range" min="0" max="${n - 1}" value="0" step="1" aria-label="${de ? "Position in der Reihe" : "Position in the line"}" />
          <span class="lineup-count" id="lineup-count"></span>
        </div>
        <div class="lineup-info">
          <div class="lineup-title" aria-live="polite">
            <h2 id="lineup-name">${esc(first.name)}</h2>
            <p class="muted"><em id="lineup-latin">${esc(first.latin)}</em><span id="lineup-extinct" hidden> · ${de ? "ausgestorben" : "extinct"}</span></p>
          </div>
          <dl>
            <div><dt id="lineup-label">${esc(first.label)}</dt><dd id="lineup-size">${esc(first.size)}</dd></div>
            <div><dt>${TEXT[lang].ui.kg}</dt><dd id="lineup-weight">${esc(first.weight)}</dd></div>
          </dl>
          <a class="btn-ghost" id="lineup-link" href="${rootPrefix}${first.url}">${de ? "Mehr über dieses Tier" : "More about this animal"}</a>
        </div>
        <div class="lineup-options">
          <div class="control">
            <span class="control-label">${de ? "Sortieren nach" : "Order by"}</span>
            <div class="seg" id="lineup-sort" role="group" aria-label="${de ? "Sortieren nach" : "Order by"}">
              <button type="button" data-v="size" aria-pressed="true">${de ? "Größe" : "Size"}</button>
              <button type="button" data-v="weight" aria-pressed="false">${de ? "Gewicht" : "Weight"}</button>
            </div>
          </div>
          <div class="control">
            <label class="control-label" for="lineup-show">${de ? "Anzeigen" : "Show"}</label>
            <select id="lineup-show">
              <option value="all">${de ? "Alle Tiere" : "All animals"}</option>
              <option value="living">${de ? "Nur lebende Tiere" : "Living animals only"}</option>
              ${groups.map(([id, label]) => `<option value="${esc(id)}">${esc(label)}</option>`).join("")}
            </select>
          </div>
        </div>
        <script type="application/json" id="lineup-data">${data}</script>
      </section>

      <section class="card">
        <h2>${de ? "Die ganze Reihe als Liste" : "The Whole Line as a List"}</h2>
        <p class="muted lineup-note">${de
          ? `Von ${esc(first.name)} bis ${esc(last.name)}. Gezeigt sind typische ausgewachsene Männchen. Sortiert wird danach, wie viel Fläche ein Tier von der Seite gesehen einnimmt. Darum steht eine lange, dünne Schlange vor einem kürzeren, kräftigeren Tier.`
          : `From the ${esc(first.name)} to ${esc(last.name)}. Sizes are for typical adult males. The order follows how much space each animal fills when seen from the side. That is why a long, thin snake comes before a shorter, bulkier animal.`}</p>
        <ol class="lineup-list">
          ${list.map((a) => `<li><a href="${rootPrefix}${a.url}"><img src="${imgPrefix}img/animals/thumb/${a.id}.webp" width="72" height="48" loading="lazy" alt="" /><span><strong>${esc(a.name)}</strong><small>${esc(a.label)} ${esc(a.size)}</small><small>${esc(a.weight)}</small></span></a></li>`).join("\n          ")}
        </ol>
      </section>
    </main>
  `;
}

function lineupSchema({ list, name, base }) {
  return {
    "@context": "https://schema.org", "@type": "ItemList", name, numberOfItems: list.length,
    itemListElement: list.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.name, url: base + a.url }))
  };
}

module.exports = { lineupData, renderLineupBody, lineupSchema };
