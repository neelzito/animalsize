/* 3-Domain Animal Speed Race Simulator (/speed/)
 * Supports Land / Air / Water / All domains, plus Burst (100 m), Endurance (1 km),
 * and Relative Speed (body lengths per second) modes.
 */
(function () {
  var DATA = window.ANIMALS_DATA;
  var R = window.AnimalRenderer;
  var lanesEl = document.getElementById("race-lanes");
  if (!DATA || !R || !lanesEl) return;

  var ANIMALS = DATA.animals.filter(function (a) { return a.speed && a.speed.topKmh; });
  var BY_ID = {};
  ANIMALS.forEach(function (a) { BY_ID[a.id] = a; });

  var BENCHMARKS = [
    { id: "bolt", name: "Usain Bolt", domain: "land", topKmh: 44.7, sustainedKmh: 18, lenCm: 195, shape: "human" },
    { id: "human", name: "Average Human", domain: "land", topKmh: 22, sustainedKmh: 12, lenCm: 175, shape: "human" },
    { id: "swimmer", name: "Olympic Swimmer", domain: "water", topKmh: 8.2, sustainedKmh: 6.5, lenCm: 190, shape: "human" },
    { id: "car", name: "Highway Car", domain: "land", topKmh: 110, sustainedKmh: 110, lenCm: 460, shape: "car" }
  ];
  var BENCH_BY = {};
  BENCHMARKS.forEach(function (b) { BENCH_BY[b.id] = b; });

  var PRESETS = [
    { label: "Fastest on Land", domain: "land", mode: "burst", ids: ["cheetah", "pronghorn", "african-lion", "ostrich", "grizzly-bear"], bench: ["bolt"] },
    { label: "Outrun a Bear?", domain: "land", mode: "burst", ids: ["grizzly-bear", "moose", "hippopotamus", "american-black-bear"], bench: ["bolt", "human"] },
    { label: "Endurance Test", domain: "land", mode: "endurance", ids: ["pronghorn", "ostrich", "red-kangaroo", "northwestern-wolf", "cheetah"], bench: ["human"] },
    { label: "Ocean Predators", domain: "water", mode: "burst", ids: ["orca", "great-white-shark", "sailfish", "blue-whale", "saltwater-crocodile"], bench: ["swimmer"] },
    { label: "Sky Speedsters", domain: "air", mode: "burst", ids: ["peregrine-falcon", "wandering-albatross", "bald-eagle", "harpy-eagle", "bee-hummingbird"], bench: ["car"] },
    { label: "Body Lengths / sec", domain: "all", mode: "relative", ids: ["bee-hummingbird", "peregrine-falcon", "cheetah", "domestic-cat", "blue-whale"], bench: ["bolt"] }
  ];

  var state = {
    domain: "land",
    mode: "burst", // "burst" | "endurance" | "relative"
    units: "metric",
    selected: ["cheetah", "pronghorn", "ostrich", "grizzly-bear", "african-bush-elephant"],
    bench: ["bolt", "human"]
  };

  // Accept a shared lineup, keeping the normal race for incomplete links.
  var requested = (new URLSearchParams(location.search).get("a") || "").split(",");
  var lineup = Array.from(new Set(requested.filter(function (id) {
    return Object.prototype.hasOwnProperty.call(BY_ID, id);
  }))).slice(0, 5);
  if (lineup.length >= 2) {
    var domain = BY_ID[lineup[0]].speed.domain;
    state.domain = lineup.every(function (id) { return BY_ID[id].speed.domain === domain; }) ? domain : "all";
    state.selected = lineup;
    state.bench = [];
  }

  var selectsWrap = document.getElementById("race-selects");
  var benchWrap = document.getElementById("race-bench");
  var presetsWrap = document.getElementById("race-presets");
  var clockEl = document.getElementById("race-clock");
  var resultEl = document.getElementById("race-result");
  var subEl = document.getElementById("race-sub");
  var goBtn = document.getElementById("race-go");
  var resetBtn = document.getElementById("race-reset");

  var raf = 0;
  var runners = [];

  function animalLenCm(a) {
    var sz = a.size || {};
    var p = sz.length || sz.totalHeight || sz.shoulderHeight;
    if (!p) return 150;
    var pair = p.m || p.f;
    return (pair[0] + pair[1]) / 2;
  }

  function domainList() {
    if (state.domain === "all") return ANIMALS;
    return ANIMALS.filter(function (a) { return a.speed.domain === state.domain; });
  }

  function speedDisplay(kmh, blps, approx) {
    if (state.mode === "relative") {
      return (approx ? "≈ " : "") + blps.toFixed(1) + " body len/s";
    }
    var imp = state.units === "imperial";
    var v = imp ? kmh / 1.609344 : kmh;
    return (approx ? "≈ " : "") + v.toFixed(1) + (imp ? " mph" : " km/h");
  }

  function buildControls() {
    var list = domainList();
    var opts = '<option value="">— None —</option>' + list.map(function (a) {
      return '<option value="' + a.id + '">' + a.name + ' (' + a.speed.domain + ')</option>';
    }).join("");

    selectsWrap.innerHTML = [0, 1, 2, 3, 4].map(function (i) {
      return '<label>Lane ' + (i + 1) + '<select data-lane="' + i + '">' + opts + '</select></label>';
    }).join("");

    Array.prototype.forEach.call(selectsWrap.querySelectorAll("select"), function (sel, i) {
      var val = state.selected[i] || "";
      if (val && list.some(function (a) { return a.id === val; })) {
        sel.value = val;
      } else {
        sel.value = "";
      }
      sel.addEventListener("change", function () {
        state.selected[i] = sel.value;
        stopRace();
        drawLanes();
      });
    });

    benchWrap.innerHTML = BENCHMARKS.map(function (b) {
      var checked = state.bench.indexOf(b.id) !== -1 ? " checked" : "";
      return '<label><input type="checkbox" value="' + b.id + '"' + checked + '/> ' + b.name + '</label>';
    }).join("");
    Array.prototype.forEach.call(benchWrap.querySelectorAll("input"), function (cb) {
      cb.addEventListener("change", function () {
        state.bench = Array.prototype.filter.call(benchWrap.querySelectorAll("input"), function (c) { return c.checked; }).map(function (c) { return c.value; });
        stopRace();
        drawLanes();
      });
    });
  }

  function buildLineup() {
    var list = [];
    state.selected.forEach(function (id) {
      var a = BY_ID[id];
      if (!a) return;
      if (state.domain !== "all" && a.speed.domain !== state.domain) return;
      var kmh = state.mode === "endurance" ? (a.speed.sustainedKmh || a.speed.topKmh * 0.45) : a.speed.topKmh;
      var lenM = Math.max(animalLenCm(a) / 100, 0.05);
      var blps = (kmh / 3.6) / lenM;
      list.push({
        id: a.id,
        name: a.name + (a.speed.est ? " (est.)" : ""),
        url: "../animals/" + a.id + "/index.html",
        shape: a.shape,
        kmh: kmh,
        blps: blps,
        approx: !!a.speed.est,
        isRef: false
      });
    });

    state.bench.forEach(function (id) {
      var b = BENCH_BY[id];
      if (!b) return;
      var kmh = state.mode === "endurance" ? b.sustainedKmh : b.topKmh;
      var blps = (kmh / 3.6) / (b.lenCm / 100);
      list.push({
        id: b.id,
        name: b.name,
        url: null,
        shape: b.shape,
        kmh: kmh,
        blps: blps,
        approx: false,
        isRef: true
      });
    });

    // Compute finish times in seconds
    // Burst: 100 m real-time; Endurance: 1000 m compressed 5x for watchability; Relative: 100 body lengths
    list.forEach(function (r) {
      if (state.mode === "burst") {
        r.distLabel = "100 m";
        r.realSec = 100 / (r.kmh / 3.6);
        r.simSec = r.realSec;
      } else if (state.mode === "endurance") {
        r.distLabel = "1 km";
        r.realSec = 1000 / (r.kmh / 3.6);
        r.simSec = r.realSec / 8; // 8x fast-forward
      } else {
        r.distLabel = "100 body lengths";
        r.realSec = 100 / r.blps;
        r.simSec = r.realSec; // Apply one playback speed to the whole field below.
      }
    });
    return list;
  }

  function drawLanes() {
    runners = buildLineup();
    challenge.lineup(runners);
    resultEl.innerHTML = "";
    clockEl.textContent = "0.00 s";
    subEl.textContent = state.mode === "burst"
      ? "100 m sprint in real time based on top speed."
      : state.mode === "endurance"
        ? "1 km sustained-pace race (8× playback speed) — endurance runners overtake sprinters."
        : "100 body-lengths dash — shows how fast each animal moves relative to its own body size.";
    goBtn.disabled = runners.length < 1;

    lanesEl.innerHTML = runners.map(function (r) {
      var title = r.url ? '<a href="' + r.url + '">' + r.name + '</a>' : '<span>' + r.name + '</span>';
      var imgs = window.ANIMAL_IMAGES || {};
      var pic = (!r.isRef && imgs[r.id])
        ? '<img src="../img/animals/thumb/' + r.id + '.webp" alt="" style="height:34px;width:auto;max-width:68px;object-fit:contain;"/>'
        : R.renderSvg(r.shape, r.isRef ? "var(--ink-3)" : "var(--accent)");
      return '<li class="lane' + (r.isRef ? " lane-ref" : "") + '">'
        + '<div class="lane-lbl">' + title + '<span class="lane-v">' + speedDisplay(r.kmh, r.blps, r.approx) + '</span></div>'
        + '<div class="lane-track"><div class="runner" style="--x:0">' + pic + '</div><span class="lane-time"></span></div>'
        + '</li>';
    }).join("");

    runners.forEach(function (r, i) {
      var li = lanesEl.children[i];
      r.trackEl = li.querySelector(".lane-track");
      r.node = li.querySelector(".runner");
      r.timeEl = li.querySelector(".lane-time");
    });
  }

  function stopRace() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function startRace() {
    stopRace();
    if (!runners.length) return;
    challenge.start();
    resultEl.textContent = "";
    runners.forEach(function (r) { r.timeEl.textContent = ""; });
    var start = performance.now();
    var maxSim = Math.max.apply(null, runners.map(function (r) { return r.simSec; }));
    // Cap animation at 12 seconds so slow animals don't drag forever
    var timeScale = maxSim > 12 ? maxSim / 12 : 1;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function tick(now) {
      var elapsedSim = reduced ? maxSim : Math.min(maxSim, ((now - start) / 1000) * timeScale);
      var displayClock = state.mode === "endurance" ? elapsedSim * 8 : elapsedSim;
      clockEl.textContent = displayClock.toFixed(2) + " s";

      var allDone = true;
      runners.forEach(function (r) {
        var usableW = Math.max(40, r.trackEl.clientWidth - 115);
        var frac = Math.min(1, elapsedSim / r.simSec);
        r.node.style.setProperty("--x", (frac * usableW).toFixed(1));
        if (frac >= 1) {
          r.timeEl.textContent = r.realSec.toFixed(2) + " s";
        } else {
          r.timeEl.textContent = "";
          allDone = false;
        }
      });

      if (!allDone) {
        raf = requestAnimationFrame(tick);
      } else {
        challenge.finish(runners, "realSec", state.mode === "relative"
          ? "Try the 100 m sprint. Explain why a body length is a different distance for each animal."
          : "Try racing by body lengths. Will a smaller animal have a better chance? Explain your guess.");
        var ranked = runners.slice().sort(function (a, b) { return a.realSec - b.realSec; });
        resultEl.innerHTML = "<strong>Finish order (" + ranked[0].distLabel + "):</strong> "
          + ranked.map(function (r, idx) {
            return (idx + 1) + ". " + r.name + " (" + r.realSec.toFixed(2) + " s)";
          }).join(" · ");
      }
    }
    raf = requestAnimationFrame(tick);
  }

  function bindSeg(id, key, onChange) {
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
      stopRace();
      if (onChange) onChange();
      drawLanes();
    });
    return paint;
  }

  var paintDomain = bindSeg("race-domain", "domain", function () {
    var list = domainList();
    state.selected = list.slice(0, 5).map(function (a) { return a.id; });
    buildControls();
  });
  var paintMode = bindSeg("race-mode", "mode");
  bindSeg("race-units", "units");

  presetsWrap.innerHTML = PRESETS.map(function (p, i) {
    return '<button type="button" data-rp="' + i + '">' + p.label + '</button>';
  }).join("");
  presetsWrap.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-rp]");
    if (!btn) return;
    var p = PRESETS[+btn.dataset.rp];
    state.domain = p.domain;
    state.mode = p.mode;
    state.selected = p.ids.slice();
    state.bench = p.bench.slice();
    if (paintDomain) paintDomain();
    if (paintMode) paintMode();
    stopRace();
    buildControls();
    drawLanes();
  });

  goBtn.addEventListener("click", startRace);
  resetBtn.addEventListener("click", function () {
    stopRace();
    drawLanes();
  });

  buildControls();
  drawLanes();
})();
