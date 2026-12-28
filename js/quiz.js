/* Interactive Animal Size Quiz: "Which Is Heavier?" + "Scale It!" Daily & Endless */
(function () {
  var DATA = window.ANIMALS_DATA;
  var R = window.AnimalRenderer;
  var IMAGES = window.ANIMAL_IMAGES || {};
  if (!DATA || !R) return;

  var ROOT = document.documentElement.dataset.root || "";
  var LANG = document.documentElement.lang === "de" ? "de" : "en";
  var ANIMALS = DATA.animals.filter(function (a) { return a.size && a.size.weight && a.size.weight.m; });
  var BY_ID = {};
  ANIMALS.forEach(function (a) { BY_ID[a.id] = a; });

  var T = LANG === "de" ? {
    whichQ: "Welches Tier ist im Durchschnitt schwerer?",
    streak: "Serie", best: "Rekord", next: "Nächste Runde →",
    correct: "Richtig!", wrong: "Knapp daneben!",
    heavierBy: function (w, l, r) { return w + " ist etwa " + r + "× schwerer als " + l + "."; },
    scalePrompt: function (name) { return "Ziehe den Regler, bis " + name + " maßstabsgetreu neben einem 175 cm großen Menschen steht."; },
    lockIn: "Schätzung prüfen", nextRound: "Nächstes Tier →", playAgain: "Neue Runde starten",
    dailyDone: "Tages-Challenge abgeschlossen!", share: "Ergebnis kopieren", copied: "Kopiert!",
    round: "Runde", score: "Punkte", yourGuess: "Deine Schätzung", trueSize: "Echte Größe",
    human: "Mensch (175 cm)", bullseye: "Volltreffer!", close: "Sehr nah dran!", off: "Ganz schön verschätzt!"
  } : {
    whichQ: "Which animal is heavier on average?",
    streak: "Streak", best: "Best", next: "Next matchup →",
    correct: "Correct!", wrong: "Not quite!",
    heavierBy: function (w, l, r) { return w + " is roughly " + r + "× heavier than " + l + "."; },
    scalePrompt: function (name) { return "Drag the slider until " + name + " is drawn to true scale next to a 175 cm (5 ft 9 in) human."; },
    lockIn: "Lock In Guess", nextRound: "Next Animal →", playAgain: "Play Again",
    dailyDone: "Daily Challenge Complete!", share: "Copy Score", copied: "Copied!",
    round: "Round", score: "Score", yourGuess: "Your guess", trueSize: "True size",
    human: "Human (175 cm)", bullseye: "Bullseye!", close: "Very close!", off: "Way off!"
  };

  function mid(pair) { return pair ? (pair[0] + pair[1]) / 2 : 0; }
  function weightKg(a) { return mid(a.size.weight.m || a.size.weight.f); }
  function primaryInfo(a) {
    var p = a.postures.default;
    var obj = a.size[p.scaleMetric] || a.size.shoulderHeight || a.size.totalHeight || a.size.length || a.size.wingspan;
    return { metric: p.scaleMetric, cm: mid(obj && (obj.m || obj.f)) || 100, shape: p.shape };
  }
  function displayName(a) {
    if (LANG === "de" && window.ANIMAL_NAMES_DE && window.ANIMAL_NAMES_DE[a.id]) return window.ANIMAL_NAMES_DE[a.id];
    return a.name;
  }
  function fmtKg(kg) {
    if (kg >= 1000) return (kg / 1000).toFixed(1).replace(/\.0$/, "") + " t (" + Math.round(kg * 2.20462).toLocaleString() + " lb)";
    if (kg < 0.1) return Math.round(kg * 1000) + " g";
    if (kg < 10) return kg.toFixed(1) + " kg (" + (kg * 2.20462).toFixed(1) + " lb)";
    return Math.round(kg).toLocaleString() + " kg (" + Math.round(kg * 2.20462).toLocaleString() + " lb)";
  }
  function fmtCm(cm) {
    var imp = cm / 2.54 >= 36 ? (cm / 30.48).toFixed(1) + " ft" : Math.round(cm / 2.54) + " in";
    var met = cm >= 200 ? (cm / 100).toFixed(2).replace(/\.00$/, "") + " m" : Math.round(cm) + " cm";
    return met + " (" + imp + ")";
  }
  function animalDimsCm(a, valueCm) {
    var info = primaryInfo(a);
    var raster = IMAGES[a.id];
    if (raster) {
      var asp = raster[0], anc = raster[1] || 0.82;
      if (info.metric === "length" || info.metric === "wingspan") return { wCm: valueCm, hCm: valueCm / asp };
      if (info.metric === "shoulderHeight") { var th = valueCm / anc; return { wCm: th * asp, hCm: th }; }
      return { wCm: valueCm * asp, hCm: valueCm };
    }
    return R.dimensionsCm(info.shape, info.metric, valueCm);
  }

  // Deterministic PRNG for Daily Challenge
  function seededRng(seedStr) {
    var h = 2166136261;
    for (var i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5;
      var t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Mode tabs
  var modeSeg = document.getElementById("quiz-mode-seg");
  var panelWhich = document.getElementById("quiz-which");
  var panelScale = document.getElementById("quiz-scale");
  if (!modeSeg || !panelWhich || !panelScale) return;

  modeSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-mode]");
    if (!b) return;
    var mode = b.dataset.mode;
    modeSeg.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    panelWhich.hidden = mode !== "which";
    panelScale.hidden = mode !== "scale";
    if (mode === "scale" && !scaleState.started) startScaleMode("daily");
  });

  // =========================================================================
  // MODE 1: WHICH IS HEAVIER?
  // =========================================================================
  var streak = 0;
  var best = 0;
  try { best = parseInt(localStorage.getItem("as_quiz_best") || "0", 10) || 0; } catch (e) {}
  var currentPair = null;
  var answered = false;

  var streakEl = document.getElementById("q-streak");
  var bestEl = document.getElementById("q-best");
  var pairWrap = document.getElementById("q-pair");
  var feedbackEl = document.getElementById("q-feedback");
  var revealSvgEl = document.getElementById("q-reveal-svg");
  var nextBtn = document.getElementById("q-next");

  function pickInterestingPair() {
    var tries = 0;
    while (tries++ < 80) {
      var a = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
      var b = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
      if (a.id === b.id) continue;
      var wa = weightKg(a), wb = weightKg(b);
      if (wa <= 0 || wb <= 0) continue;
      var ratio = Math.max(wa, wb) / Math.min(wa, wb);
      if (ratio >= 1.15 && ratio <= 4.2) return [a, b];
    }
    return [BY_ID["polar-bear"] || ANIMALS[0], BY_ID["grizzly-bear"] || ANIMALS[1]];
  }

  function renderScaleRevealSvg(svgEl, items) {
    var W = 720, H = 250, padX = 24, padT = 18, padB = 48;
    var groundY = H - padB;
    var plotW = W - padX * 2, plotH = H - padT - padB;
    var dims = items.map(function (it) {
      if (it.isHuman) {
        var hs = R.getShape("human");
        return { it: it, wCm: 175 * (hs.vb[0] / hs.vb[1]), hCm: 175 };
      }
      var d = animalDimsCm(it.a, it.cm);
      return { it: it, wCm: d.wCm, hCm: d.hCm };
    });
    var maxH = Math.max.apply(null, dims.map(function (d) { return d.hCm; }));
    var gapCm = Math.max(maxH * 0.14, 14);
    var totW = dims.reduce(function (s, d) { return s + d.wCm; }, 0) + gapCm * Math.max(0, dims.length - 1);
    var sc = Math.min(plotH / (maxH * 1.06), plotW / (totW * 1.02));
    var x = padX + (plotW - totW * sc) / 2;
    var html = '<line x1="' + padX + '" y1="' + groundY + '" x2="' + (W - padX) + '" y2="' + groundY + '" stroke="var(--ink-3)" stroke-width="1.2"/>';
    dims.forEach(function (d) {
      var dw = Math.max(d.wCm * sc, 4), dh = Math.max(d.hCm * sc, 4), y = groundY - dh;
      if (d.it.isHuman) {
        var hs = R.getShape("human");
        html += '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + (dw / hs.vb[0]).toFixed(4) + ',' + (dh / hs.vb[1]).toFixed(4) + ')"><path d="' + hs.d + '" fill="var(--ink-3)" fill-opacity="0.35" fill-rule="evenodd"/></g>';
      } else if (IMAGES[d.it.a.id]) {
        html += '<image href="' + ROOT + 'img/animals/web/' + d.it.a.id + '.webp" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + dw.toFixed(1) + '" height="' + dh.toFixed(1) + '" preserveAspectRatio="none" opacity="' + (d.it.opacity || 1) + '"/>';
      }
      var cx = x + dw / 2;
      html += '<text x="' + cx.toFixed(1) + '" y="' + (groundY + 18) + '" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="700">' + d.it.label + '</text>';
      if (d.it.sub) html += '<text x="' + cx.toFixed(1) + '" y="' + (groundY + 34) + '" text-anchor="middle" fill="var(--ink-3)" font-size="11">' + d.it.sub + '</text>';
      x += d.wCm * sc + gapCm * sc;
    });
    svgEl.setAttribute("viewBox", "0 0 " + W + " " + H);
    svgEl.innerHTML = html;
  }

  function renderWhichRound() {
    currentPair = pickInterestingPair();
    answered = false;
    streakEl.textContent = String(streak);
    bestEl.textContent = String(best);
    feedbackEl.hidden = true;
    revealSvgEl.hidden = true;
    nextBtn.hidden = true;

    pairWrap.innerHTML = currentPair.map(function (a, i) {
      return '<button type="button" class="quiz-choice" data-idx="' + i + '">'
        + '<div class="quiz-art"><img src="' + ROOT + 'img/animals/web/' + a.id + '.webp" alt="' + displayName(a) + '"/></div>'
        + '<div class="quiz-name">' + displayName(a) + '</div>'
        + '<div class="quiz-sub">' + a.region + '</div>'
        + '</button>';
    }).join("");
  }

  pairWrap.addEventListener("click", function (e) {
    if (answered) return;
    var btn = e.target.closest("button.quiz-choice");
    if (!btn) return;
    answered = true;
    var pick = +btn.dataset.idx;
    var a = currentPair[0], b = currentPair[1];
    var wa = weightKg(a), wb = weightKg(b);
    var winnerIdx = wa >= wb ? 0 : 1;
    var win = pick === winnerIdx;
    if (win) {
      streak++;
      if (streak > best) {
        best = streak;
        try { localStorage.setItem("as_quiz_best", String(best)); } catch (er) {}
      }
    } else {
      streak = 0;
    }
    streakEl.textContent = String(streak);
    bestEl.textContent = String(best);

    pairWrap.querySelectorAll("button.quiz-choice").forEach(function (el, i) {
      el.disabled = true;
      if (i === winnerIdx) el.classList.add("is-correct");
      else if (i === pick) el.classList.add("is-wrong");
    });

    var W_a = currentPair[winnerIdx], L_a = currentPair[1 - winnerIdx];
    var ratio = (weightKg(W_a) / weightKg(L_a)).toFixed(1);
    feedbackEl.hidden = false;
    feedbackEl.className = "quiz-feedback " + (win ? "is-correct" : "is-wrong");
    feedbackEl.innerHTML = "<strong>" + (win ? T.correct : T.wrong) + "</strong> "
      + T.heavierBy(displayName(W_a), displayName(L_a), ratio)
      + " <span class=\"muted\">(" + fmtKg(weightKg(W_a)) + " vs. " + fmtKg(weightKg(L_a)) + ")</span>";

    revealSvgEl.hidden = false;
    renderScaleRevealSvg(revealSvgEl, [
      { isHuman: true, label: T.human, sub: "75 kg" },
      { a: a, cm: primaryInfo(a).cm, label: displayName(a), sub: fmtKg(wa) },
      { a: b, cm: primaryInfo(b).cm, label: displayName(b), sub: fmtKg(wb) }
    ]);
    nextBtn.hidden = false;
  });

  nextBtn.addEventListener("click", renderWhichRound);
  renderWhichRound();

  // =========================================================================
  // MODE 2: SCALE IT! (Drag-to-Scale Daily + Endless)
  // =========================================================================
  var scaleAnimals = ANIMALS.filter(function (a) {
    var cm = primaryInfo(a).cm;
    return cm >= 45 && cm <= 700 && IMAGES[a.id];
  });

  var scaleState = {
    started: false,
    variant: "daily",
    rounds: [],
    idx: 0,
    scores: [],
    locked: false,
    guessCm: 150
  };

  var scaleVarSeg = document.getElementById("scale-var-seg");
  var scalePromptEl = document.getElementById("s-prompt");
  var scaleMetaEl = document.getElementById("s-meta");
  var scaleSvgEl = document.getElementById("s-svg");
  var scaleSlider = document.getElementById("s-slider");
  var scaleSliderOut = document.getElementById("s-slider-out");
  var scaleLockBtn = document.getElementById("s-lock");
  var scaleNextBtn = document.getElementById("s-next");
  var scaleFeedbackEl = document.getElementById("s-feedback");
  var scaleSummaryEl = document.getElementById("s-summary");

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function startScaleMode(variant) {
    scaleState.started = true;
    scaleState.variant = variant;
    scaleState.idx = 0;
    scaleState.scores = [];
    scaleState.locked = false;
    var rng = variant === "daily" ? seededRng("animalsize-" + todayStr()) : Math.random;
    var pool = scaleAnimals.slice();
    var picked = [];
    for (var i = 0; i < 5 && pool.length; i++) {
      var j = Math.floor(rng() * pool.length);
      picked.push(pool.splice(j, 1)[0]);
    }
    scaleState.rounds = picked;
    scaleSummaryEl.hidden = true;
    renderScaleRound();
  }

  function drawScaleInteractive() {
    var a = scaleState.rounds[scaleState.idx];
    if (!a) return;
    var trueCm = primaryInfo(a).cm;
    var guessCm = scaleState.guessCm;
    var items = [{ isHuman: true, label: T.human, sub: "" }];
    if (scaleState.locked) {
      items.push({ a: a, cm: guessCm, label: T.yourGuess, sub: fmtCm(guessCm), opacity: 0.42 });
      items.push({ a: a, cm: trueCm, label: T.trueSize + " (" + displayName(a) + ")", sub: fmtCm(trueCm), opacity: 1 });
    } else {
      items.push({ a: a, cm: guessCm, label: displayName(a), sub: T.yourGuess, opacity: 0.95 });
    }
    renderScaleRevealSvg(scaleSvgEl, items);
  }

  function renderScaleRound() {
    var a = scaleState.rounds[scaleState.idx];
    scaleState.locked = false;
    scaleFeedbackEl.hidden = true;
    scaleNextBtn.hidden = true;
    scaleLockBtn.hidden = false;
    scaleSlider.disabled = false;

    var trueCm = primaryInfo(a).cm;
    var minCm = Math.max(25, Math.round(trueCm * 0.25));
    var maxCm = Math.min(900, Math.round(Math.max(trueCm * 2.2, 320)));
    scaleSlider.min = String(minCm);
    scaleSlider.max = String(maxCm);
    var startCm = Math.round(minCm + (maxCm - minCm) * (scaleState.idx % 2 === 0 ? 0.22 : 0.78));
    scaleState.guessCm = startCm;
    scaleSlider.value = String(startCm);
    scaleSliderOut.textContent = "?";

    scaleMetaEl.textContent = T.round + " " + (scaleState.idx + 1) + " / " + scaleState.rounds.length
      + " · " + T.score + ": " + scaleState.scores.reduce(function (s, n) { return s + n; }, 0);
    scalePromptEl.textContent = T.scalePrompt(displayName(a));
    drawScaleInteractive();
  }

  scaleSlider.addEventListener("input", function () {
    if (scaleState.locked) return;
    scaleState.guessCm = +scaleSlider.value;
    drawScaleInteractive();
  });

  scaleLockBtn.addEventListener("click", function () {
    if (scaleState.locked) return;
    scaleState.locked = true;
    scaleSlider.disabled = true;
    scaleLockBtn.hidden = true;

    var a = scaleState.rounds[scaleState.idx];
    var trueCm = primaryInfo(a).cm;
    var err = Math.abs(scaleState.guessCm - trueCm) / trueCm;
    var pts = Math.max(0, Math.round(100 * (1 - Math.min(1, err * 1.15))));
    scaleState.scores.push(pts);
    scaleSliderOut.textContent = fmtCm(scaleState.guessCm);

    var tag = pts >= 85 ? T.bullseye : pts >= 60 ? T.close : T.off;
    scaleFeedbackEl.hidden = false;
    scaleFeedbackEl.className = "quiz-feedback " + (pts >= 60 ? "is-correct" : "is-wrong");
    scaleFeedbackEl.innerHTML = "<strong>" + tag + " (" + pts + "/100)</strong> — "
      + T.trueSize + ": <strong>" + fmtCm(trueCm) + "</strong> · " + T.yourGuess + ": " + fmtCm(scaleState.guessCm);
    drawScaleInteractive();

    if (scaleState.idx + 1 < scaleState.rounds.length) {
      scaleNextBtn.textContent = T.nextRound;
      scaleNextBtn.hidden = false;
    } else {
      var total = scaleState.scores.reduce(function (s, n) { return s + n; }, 0);
      var squares = scaleState.scores.map(function (p) { return p >= 85 ? "🟩" : p >= 60 ? "🟨" : "🟥"; }).join("");
      var shareText = "🦁 Animal Size " + (scaleState.variant === "daily" ? "Daily (" + todayStr() + ")" : "Scale Challenge")
        + " · " + total + "/500\n" + squares + "\nhttps://animalsize.com/quiz/";
      scaleSummaryEl.hidden = false;
      scaleSummaryEl.innerHTML = '<h3>' + T.dailyDone + ' — ' + total + ' / 500</h3>'
        + '<div style="font-size:28px;letter-spacing:4px;margin:8px 0;">' + squares + '</div>'
        + '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px;">'
        + '<button type="button" class="btn" id="s-share">' + T.share + '</button>'
        + '<button type="button" class="btn-ghost" id="s-again">' + T.playAgain + '</button>'
        + '</div>';
      document.getElementById("s-share").addEventListener("click", function () {
        var b = this;
        if (navigator.clipboard) navigator.clipboard.writeText(shareText);
        b.textContent = T.copied;
        setTimeout(function () { b.textContent = T.share; }, 1800);
      });
      document.getElementById("s-again").addEventListener("click", function () {
        startScaleMode("endless");
      });
    }
  });

  scaleNextBtn.addEventListener("click", function () {
    scaleState.idx++;
    renderScaleRound();
  });

  if (scaleVarSeg) {
    scaleVarSeg.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-var]");
      if (!b) return;
      scaleVarSeg.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      startScaleMode(b.dataset.var);
    });
  }
})();
