/* Interactive Animal Size Comparison Tool (animalsize.com) */
(function () {
  var DATA = window.ANIMALS_DATA;
  var R = window.AnimalRenderer;
  if (!DATA || !R) return;

  var ANIMALS = DATA.animals;
  var REFS = DATA.references;
  var BY_ID = {};
  ANIMALS.forEach(function (a) { BY_ID[a.id] = a; });
  var REF_BY_ID = {};
  REFS.forEach(function (r) { REF_BY_ID[r.id] = r; });

  var COLORS = ["#266b4e", "#2b6cb0", "#c05621", "#805ad5", "#b84276", "#0e7490", "#975a16", "#475569"];
  var PRESETS = [
    { label: "Bears", items: [{ id: "polar-bear" }, { id: "grizzly-bear" }, { id: "american-black-bear" }], ref: "human" },
    { label: "Big Cats", items: [{ id: "siberian-tiger" }, { id: "african-lion" }, { id: "jaguar" }, { id: "cheetah" }], ref: "human" },
    { label: "Ocean Giants", items: [{ id: "blue-whale" }, { id: "orca" }, { id: "great-white-shark" }], ref: "school-bus" },
    { label: "Prehistoric", items: [{ id: "tyrannosaurus-rex" }, { id: "spinosaurus" }, { id: "african-bush-elephant" }], ref: "school-bus" },
    { label: "Wingspans", items: [{ id: "wandering-albatross" }, { id: "bald-eagle" }, { id: "peregrine-falcon" }], ref: "human" },
    { label: "Savanna", items: [{ id: "giraffe" }, { id: "african-bush-elephant" }, { id: "hippopotamus" }, { id: "white-rhinoceros" }], ref: "human" }
  ];
  (DATA.collections || []).forEach(function (c) {
    if (!c.preset) return;
    var list = c.layout === "vs-lineup"
      ? (c.pairs || []).reduce(function (acc, pair) { acc.push(pair.left, pair.right); return acc; }, []).slice(0, 8)
      : (c.items || []).slice(0, 8);
    PRESETS.push({
      label: c.shortLabel || c.title,
      items: list,
      ref: c.ref || "human",
      humanCm: c.humanCm || null
    });
  });

  var state = {
    items: [
      { id: "polar-bear", posture: "default" },
      { id: "grizzly-bear", posture: "default" },
      { id: "african-lion", posture: "default" }
    ],
    sex: "m",
    basis: "avg",
    units: "metric",
    refId: "human",
    humanCm: 175
  };

  // Load from URL params (?a=id1,id2&ref=school-bus&u=imperial&s=f&b=record)
  (function loadQuery() {
    var p = new URLSearchParams(window.location.search);
    var a = p.get("a");
    if (a) {
      var list = a.split(",").map(function (tok) {
        var parts = tok.split(":");
        var id = parts[0];
        var animal = BY_ID[id];
        if (!animal) return null;
        var posture = parts[1] && animal.postures[parts[1]] ? parts[1] : "default";
        return { id: id, posture: posture };
      }).filter(Boolean).slice(0, 8);
      if (list.length) state.items = list;
    }
    if (p.get("ref") && (p.get("ref") === "none" || REF_BY_ID[p.get("ref")])) state.refId = p.get("ref");
    if (p.get("u") === "imperial" || p.get("u") === "metric") state.units = p.get("u");
    if (p.get("s") === "m" || p.get("s") === "f") state.sex = p.get("s");
    if (["avg", "max", "record"].indexOf(p.get("b")) !== -1) state.basis = p.get("b");
  })();

  function syncUrl() {
    var p = new URLSearchParams();
    if (new URLSearchParams(location.search).get("guess") === "1") p.set("guess", "1");
    p.set("a", state.items.map(function (it) {
      return it.posture !== "default" ? it.id + ":" + it.posture : it.id;
    }).join(","));
    if (state.refId !== "human") p.set("ref", state.refId);
    if (state.units !== "metric") p.set("u", state.units);
    if (state.sex !== "m") p.set("s", state.sex);
    if (state.basis !== "avg") p.set("b", state.basis);
    try {
      window.history.replaceState(null, "", "?" + p.toString());
    } catch (e) {}
  }

  // Formatting helpers
  function fmtLen(cm) {
    if (cm == null) return "—";
    if (state.units === "imperial") {
      var inches = cm / 2.54;
      if (inches >= 36) return (inches / 12).toFixed(1) + " ft";
      return inches.toFixed(1) + " in";
    }
    if (cm >= 200) return (cm / 100).toFixed(2).replace(/\.00$/, "") + " m";
    if (cm < 10) return cm.toFixed(1) + " cm";
    return Math.round(cm) + " cm";
  }

  function fmtWeight(kg) {
    if (kg == null) return "—";
    if (state.units === "imperial") {
      var lb = kg * 2.20462;
      if (lb >= 2000) return (lb / 2000).toFixed(1) + " US tons";
      if (lb < 1) return (lb * 16).toFixed(1) + " oz";
      return Math.round(lb).toLocaleString() + " lb";
    }
    if (kg >= 1000) return (kg / 1000).toFixed(1) + " t";
    if (kg < 0.1) return Math.round(kg * 1000) + " g";
    if (kg < 10) return kg.toFixed(1) + " kg";
    return Math.round(kg).toLocaleString() + " kg";
  }

  function fmtSpeed(kmh) {
    if (kmh == null) return "—";
    if (state.units === "imperial") return Math.round(kmh / 1.609344) + " mph";
    return Math.round(kmh) + " km/h";
  }

  function rangeVal(obj) {
    if (!obj) return null;
    var pair = obj[state.sex] || obj.m || obj.f;
    if (!pair) return null;
    if (state.basis === "max") return pair[1];
    return (pair[0] + pair[1]) / 2;
  }

  function metricValCm(animal, metric) {
    var sz = animal.size;
    if (state.basis === "record" && sz.record) {
      if (metric === "length" && sz.record.length) return sz.record.length;
      if (metric === "wingspan" && sz.record.wingspan) return sz.record.wingspan;
      if ((metric === "shoulderHeight" || metric === "totalHeight") && sz.record.height) return sz.record.height;
    }
    var raw = rangeVal(sz[metric]);
    if (raw != null) return raw;
    return rangeVal(sz.shoulderHeight) || rangeVal(sz.totalHeight) || rangeVal(sz.length) || rangeVal(sz.wingspan) || 100;
  }

  function weightValKg(animal) {
    if (state.basis === "record" && animal.size.record && animal.size.record.weight) {
      return animal.size.record.weight;
    }
    return rangeVal(animal.size.weight);
  }

  function metricLabel(m) {
    return {
      shoulderHeight: "shoulder height",
      totalHeight: "total height",
      standingHeight: "standing height",
      length: "body length",
      wingspan: "wingspan"
    }[m] || m;
  }

  // DOM bindings
  var searchEl = document.getElementById("quick-search");
  var resultsEl = document.getElementById("quick-results");
  var presetsEl = document.getElementById("presets");
  var chipsEl = document.getElementById("chips");
  var refSelect = document.getElementById("ref-select");
  var humanWrap = document.getElementById("human-slider-wrap");
  var humanRange = document.getElementById("human-h");
  var humanOut = document.getElementById("human-h-out");
  var stageSvg = document.getElementById("stage-svg");
  var stageSummary = document.getElementById("stage-summary");
  var stageLegend = document.getElementById("stage-legend");
  var ratioGrid = document.getElementById("ratio-grid");
  var specsBody = document.getElementById("specs-body");

  // Populate reference dropdown
  refSelect.innerHTML = REFS.map(function (r) {
    return '<option value="' + r.id + '">' + r.name + '</option>';
  }).join("") + '<option value="none">No reference</option>';
  refSelect.value = state.refId;

  // Populate presets
  presetsEl.innerHTML = PRESETS.map(function (p, i) {
    return '<button type="button" data-preset="' + i + '">' + p.label + '</button>';
  }).join("") + '<a class="btn-ghost" href="posters/" style="text-decoration:none;display:inline-flex;align-items:center;">All Posters →</a>';
  presetsEl.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-preset]");
    if (!btn) return;
    var p = PRESETS[+btn.dataset.preset];
    state.items = (p.items || []).filter(function (it) { return !!BY_ID[it.id]; }).map(function (it) {
      var a = BY_ID[it.id];
      var posture = it.posture && a.postures[it.posture] ? it.posture : "default";
      return { id: it.id, posture: posture };
    });
    if (p.ref) {
      state.refId = p.ref;
      refSelect.value = p.ref;
    }
    if (p.humanCm) {
      state.humanCm = p.humanCm;
      humanRange.value = String(p.humanCm);
    }
    render();
  });

  var dlPosterBtn = document.getElementById("download-poster");
  if (dlPosterBtn && window.PosterExport) {
    dlPosterBtn.addEventListener("click", async function () {
      var orig = dlPosterBtn.textContent;
      dlPosterBtn.disabled = true;
      dlPosterBtn.textContent = "Rendering PNG…";
      try {
        await window.PosterExport.downloadCustomStage(state);
      } finally {
        dlPosterBtn.disabled = false;
        dlPosterBtn.textContent = orig;
      }
    });
  }

  // Search box
  searchEl.addEventListener("input", function () {
    var q = searchEl.value.trim().toLowerCase();
    if (!q) { resultsEl.hidden = true; return; }
    var hits = ANIMALS.filter(function (a) {
      return a.name.toLowerCase().indexOf(q) !== -1 ||
        (a.aliases || []).some(function (al) { return al.toLowerCase().indexOf(q) !== -1; }) ||
        a.groupLabel.toLowerCase().indexOf(q) !== -1;
    }).slice(0, 10);
    if (!hits.length) { resultsEl.hidden = true; return; }
    resultsEl.innerHTML = hits.map(function (a) {
      var ext = a.extinct ? " · Extinct" : "";
      return '<li data-id="' + a.id + '"><span>' + a.name + '</span><small>' + a.groupLabel + ext + '</small></li>';
    }).join("");
    resultsEl.hidden = false;
  });
  resultsEl.addEventListener("click", function (e) {
    var li = e.target.closest("li[data-id]");
    if (!li) return;
    if (state.items.length < 8 && !state.items.some(function (it) { return it.id === li.dataset.id; })) {
      state.items.push({ id: li.dataset.id, posture: "default" });
    }
    searchEl.value = "";
    resultsEl.hidden = true;
    render();
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".search-box")) resultsEl.hidden = true;
  });

  function bindSeg(id, key) {
    var el = document.getElementById(id);
    if (!el) return;
    function paint() {
      Array.prototype.forEach.call(el.querySelectorAll("button"), function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.v === state[key]));
      });
    }
    paint();
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-v]");
      if (!b) return;
      state[key] = b.dataset.v;
      paint();
      render();
    });
  }
  bindSeg("sex-seg", "sex");
  bindSeg("basis-seg", "basis");
  bindSeg("units-seg", "units");

  refSelect.addEventListener("change", function () {
    state.refId = refSelect.value;
    render();
  });
  humanRange.addEventListener("input", function () {
    state.humanCm = +humanRange.value;
    render();
  });

  document.getElementById("copy-link").addEventListener("click", function (e) {
    var btn = e.currentTarget;
    syncUrl();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).then(function () {
        btn.textContent = "Copied!";
        setTimeout(function () { btn.textContent = "Copy comparison link"; }, 1600);
      });
    }
  });

  // Render chips
  function renderChips() {
    if (!state.items.length) {
      chipsEl.innerHTML = '<li class="muted" style="font-size:14px;">Search above or pick a preset to compare animals.</li>';
      return;
    }
    chipsEl.innerHTML = state.items.map(function (it, idx) {
      var a = BY_ID[it.id];
      var color = COLORS[idx % COLORS.length];
      var postureKeys = Object.keys(a.postures || {});
      var postureBtn = "";
      if (postureKeys.length > 1) {
        var nextKey = postureKeys[(postureKeys.indexOf(it.posture) + 1) % postureKeys.length];
        postureBtn = '<button type="button" class="pill-btn" data-toggle-posture="' + idx + '" title="Switch posture">'
          + a.postures[it.posture].label + ' ↻</button>';
      }
      return '<li class="chip">'
        + '<span class="num" style="background:' + color + '">' + (idx + 1) + '</span>'
        + '<span class="name">' + a.name + '</span>'
        + postureBtn
        + '<button type="button" class="x" data-remove="' + idx + '" aria-label="Remove ' + a.name + '">×</button>'
        + '</li>';
    }).join("");
  }

  chipsEl.addEventListener("click", function (e) {
    var rm = e.target.closest("button[data-remove]");
    if (rm) {
      state.items.splice(+rm.dataset.remove, 1);
      render();
      return;
    }
    var tg = e.target.closest("button[data-toggle-posture]");
    if (tg) {
      var idx = +tg.dataset.togglePosture;
      var it = state.items[idx];
      var a = BY_ID[it.id];
      var keys = Object.keys(a.postures);
      it.posture = keys[(keys.indexOf(it.posture) + 1) % keys.length];
      render();
    }
  });

  function niceStep(maxVal) {
    var raw = maxVal / 5;
    var pow = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    var n = raw / pow;
    if (n <= 1) return 1 * pow;
    if (n <= 2) return 2 * pow;
    if (n <= 5) return 5 * pow;
    return 10 * pow;
  }

  function renderStage() {
    var entries = [];
    if (state.refId !== "none" && REF_BY_ID[state.refId]) {
      var ref = REF_BY_ID[state.refId];
      var refVal = ref.id === "human" ? state.humanCm : (ref.scaleMetric === "length" ? ref.lengthCm : ref.heightCm);
      var refDim = R.dimensionsCm(ref.shape, ref.scaleMetric === "length" ? "length" : "totalHeight", refVal);
      entries.push({
        isRef: true,
        name: ref.name,
        label: fmtLen(refVal),
        weightLabel: ref.weightKg ? fmtWeight(ref.weightKg) : "",
        shape: ref.shape,
        wCm: refDim.wCm,
        hCm: refDim.hCm,
        color: "var(--ink-3)",
        opacity: 0.35
      });
    }

    var IMGS = window.ANIMAL_IMAGES || {};
    state.items.forEach(function (it, idx) {
      var a = BY_ID[it.id];
      var p = a.postures[it.posture] || a.postures.default;
      var valCm = metricValCm(a, p.scaleMetric);
      var imgKey = it.posture === "default" ? a.id : a.id + "-" + it.posture;
      var raster = IMGS[imgKey];
      var dim;
      if (raster) {
        var aspect = raster[0], anchorY = raster[1] || 0.82;
        if (p.scaleMetric === "length" || p.scaleMetric === "wingspan") {
          dim = { wCm: valCm, hCm: valCm / aspect, anchorY: 1.0 };
        } else if (p.scaleMetric === "shoulderHeight") {
          var th = valCm / anchorY;
          dim = { wCm: th * aspect, hCm: th, anchorY: anchorY };
        } else {
          dim = { wCm: valCm * aspect, hCm: valCm, anchorY: 1.0 };
        }
      } else {
        dim = R.dimensionsCm(p.shape, p.scaleMetric, valCm);
      }
      entries.push({
        isRef: false,
        idx: idx,
        animal: a,
        name: a.name,
        label: fmtLen(valCm) + " (" + metricLabel(p.scaleMetric) + ")",
        shortLabel: fmtLen(valCm),
        weightLabel: fmtWeight(weightValKg(a)),
        shape: p.shape,
        rasterUrl: raster ? "img/animals/web/" + imgKey + ".webp" : null,
        wCm: dim.wCm,
        hCm: dim.hCm,
        color: COLORS[idx % COLORS.length],
        opacity: 0.92
      });
    });

    if (!entries.length) {
      stageSvg.innerHTML = '<text x="550" y="210" text-anchor="middle" fill="var(--ink-3)" font-size="16">Add an animal to begin comparing</text>';
      stageLegend.innerHTML = "";
      return;
    }

    var W = 1100, H = 420;
    var padL = 72, padR = 28, padT = 32, padB = 66;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var groundY = H - padB;

    var maxH = Math.max.apply(null, entries.map(function (e) { return e.hCm; }));
    var gapCm = Math.max(maxH * 0.12, 12);
    var totalW = entries.reduce(function (acc, e) { return acc + e.wCm; }, 0) + gapCm * Math.max(0, entries.length - 1);

    // Unified cm -> px scale so both vertical height and total width fit cleanly
    var scale = Math.min(plotH / (maxH * 1.08), plotW / (totalW * 1.02));
    var usedW = totalW * scale;
    var startX = padL + Math.max(0, (plotW - usedW) / 2);

    // Gridlines
    var gridHtml = "";
    var visibleHeightCm = plotH / scale;
    var stepCm = state.units === "imperial"
      ? niceStep(visibleHeightCm / 30.48) * 30.48
      : niceStep(visibleHeightCm);
    for (var yCm = 0; yCm <= visibleHeightCm; yCm += stepCm) {
      var yPx = groundY - yCm * scale;
      if (yPx < padT - 4) break;
      gridHtml += '<line x1="' + padL + '" y1="' + yPx.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yPx.toFixed(1)
        + '" stroke="' + (yCm === 0 ? "var(--ink-3)" : "var(--grid)") + '" stroke-width="' + (yCm === 0 ? 1.5 : 1) + '"/>';
      gridHtml += '<text x="' + (padL - 8) + '" y="' + (yPx + 4).toFixed(1) + '" text-anchor="end" fill="var(--ink-3)" font-size="11.5">'
        + (yCm === 0 ? "0" : fmtLen(yCm)) + '</text>';
    }

    // Draw silhouettes
    var xCursor = startX;
    var bodiesHtml = "";
    entries.forEach(function (e) {
      var s = R.getShape(e.shape);
      var drawW = Math.max(e.wCm * scale, 3);
      var drawH = Math.max(e.hCm * scale, 3);
      var x = xCursor;
      var y = groundY - drawH;
      var sx = drawW / s.vb[0];
      var sy = drawH / s.vb[1];
      if (e.rasterUrl) {
        bodiesHtml += '<image href="' + e.rasterUrl + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1)
          + '" width="' + drawW.toFixed(1) + '" height="' + drawH.toFixed(1) + '" preserveAspectRatio="none"/>';
      } else {
        bodiesHtml += '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')">'
          + '<path d="' + s.d + '" fill="' + e.color + '" fill-opacity="' + e.opacity + '" fill-rule="evenodd"/>'
          + '</g>';
      }

      var cx = x + drawW / 2;
      bodiesHtml += '<text x="' + cx.toFixed(1) + '" y="' + (groundY + 18) + '" text-anchor="middle" fill="'
        + (e.isRef ? "var(--ink-3)" : "var(--ink)") + '" font-size="12" font-weight="' + (e.isRef ? "500" : "650") + '">'
        + e.name + '</text>';
      bodiesHtml += '<text x="' + cx.toFixed(1) + '" y="' + (groundY + 34) + '" text-anchor="middle" fill="var(--ink-3)" font-size="11">'
        + (e.shortLabel || e.label) + '</text>';
      if (e.weightLabel && e.weightLabel !== "—") {
        bodiesHtml += '<text x="' + cx.toFixed(1) + '" y="' + (groundY + 48) + '" text-anchor="middle" fill="var(--ink-3)" font-size="11">'
          + e.weightLabel + '</text>';
      }

      xCursor += e.wCm * scale + gapCm * scale;
    });

    stageSvg.innerHTML = gridHtml + bodiesHtml;

    stageLegend.innerHTML = entries.map(function (e) {
      return '<span><strong style="color:' + e.color + '">●</strong> ' + e.name + ': ' + e.label + '</span>';
    }).join("");

    // Scale ratio summary
    var animalEntries = entries.filter(function (e) { return !e.isRef; });
    if (animalEntries.length >= 2) {
      var sorted = animalEntries.slice().sort(function (a, b) { return Math.max(b.wCm, b.hCm) - Math.max(a.wCm, a.hCm); });
      var ratio = Math.max(sorted[0].wCm, sorted[0].hCm) / Math.max(sorted[sorted.length - 1].wCm, sorted[sorted.length - 1].hCm);
      stageSummary.textContent = "Drawn to scale · " + sorted[0].name + " is " + ratio.toFixed(1) + "× larger in span than " + sorted[sorted.length - 1].name;
    } else {
      stageSummary.textContent = "Drawn strictly to scale";
    }
  }

  function renderRatios() {
    var list = state.items.map(function (it) {
      var a = BY_ID[it.id];
      return { name: a.name, kg: weightValKg(a) };
    }).filter(function (x) { return x.kg > 0; });

    if (!list.length) {
      ratioGrid.innerHTML = '<div class="muted">Add animals to see mass equivalents.</div>';
      return;
    }
    list.sort(function (a, b) { return b.kg - a.kg; });
    var heaviest = list[0];
    var cards = [];

    // Compare heaviest to human (75 kg)
    var humanRatio = heaviest.kg / 75;
    cards.push({
      big: humanRatio >= 1 ? humanRatio.toFixed(humanRatio >= 10 ? 0 : 1) + "×" : (75 / heaviest.kg).toFixed(1) + "× lighter",
      sub: humanRatio >= 1
        ? "1 " + heaviest.name + " weighs as much as " + (humanRatio >= 10 ? Math.round(humanRatio).toLocaleString() : humanRatio.toFixed(1)) + " average humans (75 kg)"
        : "An average human weighs " + (75 / heaviest.kg).toFixed(1) + "× more than a " + heaviest.name
    });

    list.slice(1).forEach(function (other) {
      var r = heaviest.kg / other.kg;
      cards.push({
        big: (r >= 10 ? Math.round(r).toLocaleString() : r.toFixed(1)) + "×",
        sub: "1 " + heaviest.name + " (" + fmtWeight(heaviest.kg) + ") = " + (r >= 10 ? Math.round(r).toLocaleString() : r.toFixed(1)) + " " + other.name + "s"
      });
    });

    ratioGrid.innerHTML = cards.map(function (c) {
      return '<div class="ratio-card"><div class="ratio-big">' + c.big + '</div><div class="ratio-sub">' + c.sub + '</div></div>';
    }).join("");
  }

  function renderSpecs() {
    specsBody.innerHTML = state.items.map(function (it) {
      var a = BY_ID[it.id];
      var p = a.postures[it.posture] || a.postures.default;
      var valCm = metricValCm(a, p.scaleMetric);
      var lenCm = rangeVal(a.size.length);
      var wtKg = weightValKg(a);
      var speedStr = a.speed ? fmtSpeed(a.speed.topKmh) + (a.speed.est ? " (est.)" : "") : "—";
      var biteStr = a.extras && a.extras.bitePsi ? a.extras.bitePsi.toLocaleString() + " PSI" : "—";
      var lifeStr = a.extras && a.extras.lifespan ? a.extras.lifespan[0] + "–" + a.extras.lifespan[1] + " yr" : "—";
      return '<tr>'
        + '<td><a href="animals/' + a.id + '/"><strong>' + a.name + '</strong></a>'
        + (a.extinct ? '<span class="badge-extinct">Extinct</span>' : '') + '</td>'
        + '<td class="num-col">' + fmtLen(valCm) + ' <span class="muted">(' + metricLabel(p.scaleMetric) + ')</span></td>'
        + '<td class="num-col">' + fmtLen(lenCm) + '</td>'
        + '<td class="num-col">' + fmtWeight(wtKg) + '</td>'
        + '<td class="num-col">' + speedStr + '</td>'
        + '<td class="num-col">' + biteStr + '</td>'
        + '<td class="num-col">' + lifeStr + '</td>'
        + '</tr>';
    }).join("");
  }

  function askSize() {
    const animals = state.items.map(item => BY_ID[item.id]);
    const ref = REF_BY_ID[state.refId];
    const first = animals[0];
    if (!first) return challenge.clear();
    const metric = first.postures[state.items[0].posture].scaleMetric;
    if (ref && ref.scaleMetric === "length" && metric === "length") {
      const length = metricValCm(first, metric);
      const ratio = length / ref.lengthCm;
      if (ratio >= 1.5) {
        const nearest = Math.round(ratio);
        const choices = [...new Set([1, 2, nearest, nearest + 2])].sort((a, b) => a - b);
        const unit = ref.id === "school-bus" ? "bus" : "car";
        return challenge.compare(
          "About how many " + unit + " lengths match the " + first.name + "?",
          choices.map(String), choices.indexOf(nearest),
          first.name + " · " + fmtLen(length) + ". " + ref.name + " · " + fmtLen(ref.lengthCm) +
            ". That’s about " + ratio.toFixed(1) + " " + unit + " lengths.",
          unit === "bus" ? "Switch to a car. Explain why you need more cars even though the animal stays the same size."
            : "Switch to a school bus. Will you need more or fewer of them?",
          {whole: first.name + " · " + fmtLen(length), unit: ref.name + " · " + fmtLen(ref.lengthCm), ratio});
      }
    }
    const weighed = animals.filter(animal => weightValKg(animal) > 0);
    if (weighed.length < 2) return challenge.clear();
    const firstAnimal = weighed[0];
    const second = weighed.find(animal => fmtWeight(weightValKg(animal)) !== fmtWeight(weightValKg(firstAnimal)));
    if (!second) return challenge.clear();
    const pair = [firstAnimal, second];
    const weights = pair.map(weightValKg);
    const winner = weights[0] > weights[1] ? 0 : 1;
    const ratio = weights[winner] / weights[1 - winner];
    const fact = pair.map((animal, i) => animal.name + " · " + fmtWeight(weights[i])).join(". ") + ".";
    challenge.compare("Which animal weighs more in this comparison?", pair.map(animal => animal.name), winner,
      fact + (ratio >= 1.1 ? " The " + pair[winner].name + " weighs about " + ratio.toFixed(1) + " times as much." : " Their weights are close."),
      "Point to each animal. Does the one that weighs more also look taller? Show someone how you checked.",
      {whole: pair[winner].name + " · " + fmtWeight(weights[winner]),
        unit: pair[1 - winner].name + " · " + fmtWeight(weights[1 - winner]), ratio});
  }

  function updateRaceLink() {
    const link = document.getElementById("race-selection");
    const eligible = state.items.filter(item => BY_ID[item.id].speed?.topKmh);
    const ids = [...new Set(eligible.map(item => item.id))].slice(0, 5);
    const ready = ids.length >= 2;
    link.href = ready ? "speed/?guess=1&a=" + ids.join(",") : "speed/";
    link.textContent = !ready ? "Explore animal races →"
      : ids.length === state.items.length ? "Race these animals →"
      : "Race the first " + ids.length + " animals with speed data →";
  }

  // The first draw on page load leaves the address alone: rewriting it there
  // (e.g. / to /?a=polar-bear,...) looks like a redirect to search engines.
  // Every change after that keeps the address in step for sharing.
  var firstRender = true;
  function render() {
    humanWrap.style.display = state.refId === "human" ? "inline-flex" : "none";
    humanOut.textContent = fmtLen(state.humanCm);
    renderChips();
    renderStage();
    askSize();
    renderRatios();
    renderSpecs();
    updateRaceLink();
    if (!firstRender) syncUrl();
    firstRender = false;
  }

  render();
})();
