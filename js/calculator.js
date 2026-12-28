/* Human-to-Animal Scale & Outrun Calculator for animalsize.com */
(function () {
  var DATA = window.ANIMALS_DATA;
  var R = window.AnimalRenderer;
  var IMAGES = window.ANIMAL_IMAGES || {};
  if (!DATA || !R) return;

  var ROOT = document.documentElement.dataset.root || "";
  var LANG = document.documentElement.lang === "de" ? "de" : "en";
  var BY_ID = {};
  DATA.animals.forEach(function (a) { BY_ID[a.id] = a; });

  var hInput = document.getElementById("calc-h");
  var wInput = document.getElementById("calc-w");
  var sInput = document.getElementById("calc-s");
  var hOut = document.getElementById("calc-h-out");
  var wOut = document.getElementById("calc-w-out");
  var sOut = document.getElementById("calc-s-out");
  var animalSel = document.getElementById("calc-animal");
  var stageSvg = document.getElementById("calc-stage");
  var equivGrid = document.getElementById("calc-equiv-grid");
  var outrunBody = document.getElementById("calc-outrun-body");
  if (!hInput || !wInput || !animalSel) return;

  var T = LANG === "de" ? {
    you: "Du",
    ofYou: function (n, name) { return n + "× du = 1 " + name; },
    equalsOneYou: function (n, name) { return n + " " + name + " = 1× du"; },
    yesOutrun: "Ja, du bist schneller",
    noOutrun: "Nein, das Tier holt dich ein",
    tieOutrun: "Kopf-an-Kopf!",
    slowerBy: function (s) { return "Tier " + s + " s schneller auf 100 m"; },
    fasterBy: function (s) { return "Du " + s + " s schneller auf 100 m"; }
  } : {
    you: "You",
    ofYou: function (n, name) { return n + " of you = 1 " + name; },
    equalsOneYou: function (n, name) { return n + " " + name + "s = 1 of you"; },
    yesOutrun: "Yes — you outrun it",
    noOutrun: "No — it catches you",
    tieOutrun: "Dead heat!",
    slowerBy: function (s) { return "Animal finishes " + s + " s ahead over 100 m"; },
    fasterBy: function (s) { return "You finish " + s + " s ahead over 100 m"; }
  };

  function mid(pair) { return pair ? (pair[0] + pair[1]) / 2 : 0; }
  function weightKg(a) { return mid(a.size.weight && (a.size.weight.m || a.size.weight.f)); }
  function primaryInfo(a) {
    var p = a.postures.default;
    var obj = a.size[p.scaleMetric] || a.size.shoulderHeight || a.size.totalHeight || a.size.length || a.size.wingspan;
    return { metric: p.scaleMetric, cm: mid(obj && (obj.m || obj.f)) || 100, shape: p.shape };
  }
  function displayName(a) {
    if (LANG === "de" && window.ANIMAL_NAMES_DE && window.ANIMAL_NAMES_DE[a.id]) return window.ANIMAL_NAMES_DE[a.id];
    return a.name;
  }
  function fmtNum(n) {
    if (n >= 100) return Math.round(n).toLocaleString();
    if (n >= 10) return n.toFixed(1).replace(/\.0$/, "");
    return n.toFixed(2).replace(/\.00$/, "");
  }

  // Populate animal picker
  animalSel.innerHTML = DATA.animals.map(function (a) {
    return '<option value="' + a.id + '">' + displayName(a) + '</option>';
  }).join("");
  animalSel.value = "african-bush-elephant";

  var EQUIV_IDS = [
    "blue-whale", "tyrannosaurus-rex", "african-bush-elephant", "hippopotamus",
    "polar-bear", "grizzly-bear", "african-lion", "ostrich", "cheetah",
    "northwestern-wolf", "domestic-cat", "bee-hummingbird"
  ];
  var OUTRUN_IDS = [
    "cheetah", "african-lion", "ostrich", "grizzly-bear", "moose", "polar-bear",
    "african-bush-elephant", "hippopotamus", "saltwater-crocodile", "komodo-dragon",
    "giant-panda", "three-toed-sloth"
  ];

  function render() {
    var hCm = +hInput.value;
    var wKg = +wInput.value;
    var sKmh = +sInput.value;
    var ft = Math.floor(hCm / 30.48);
    var remIn = Math.round((hCm / 2.54) - ft * 12);
    if (remIn === 12) { ft++; remIn = 0; }
    hOut.textContent = hCm + " cm (" + ft + " ft " + remIn + " in)";
    wOut.textContent = wKg + " kg (" + Math.round(wKg * 2.20462) + " lb)";
    sOut.textContent = sKmh + " km/h (" + Math.round(sKmh / 1.609344) + " mph)";

    // 1. Live to-scale SVG of You vs Selected Animal
    var a = BY_ID[animalSel.value] || DATA.animals[0];
    var info = primaryInfo(a);
    var hs = R.getShape("human");
    var hW = hCm * (hs.vb[0] / hs.vb[1]);
    var raster = IMAGES[a.id];
    var aW, aH;
    if (raster) {
      var asp = raster[0], anc = raster[1] || 0.82;
      if (info.metric === "length" || info.metric === "wingspan") { aW = info.cm; aH = info.cm / asp; }
      else if (info.metric === "shoulderHeight") { aH = info.cm / anc; aW = aH * asp; }
      else { aH = info.cm; aW = info.cm * asp; }
    } else {
      var d = R.dimensionsCm(info.shape, info.metric, info.cm);
      aW = d.wCm; aH = d.hCm;
    }

    var W = 760, H = 290, padX = 28, padT = 22, padB = 52;
    var groundY = H - padB;
    var maxH = Math.max(hCm, aH);
    var gapCm = Math.max(maxH * 0.14, 16);
    var totW = hW + gapCm + aW;
    var sc = Math.min((H - padT - padB) / (maxH * 1.06), (W - padX * 2) / (totW * 1.02));
    var x = padX + (W - padX * 2 - totW * sc) / 2;

    var hwPx = Math.max(hW * sc, 3), hhPx = Math.max(hCm * sc, 3), hy = groundY - hhPx;
    var ax = x + (hW + gapCm) * sc, awPx = Math.max(aW * sc, 4), ahPx = Math.max(aH * sc, 4), ay = groundY - ahPx;

    var svg = '<line x1="' + padX + '" y1="' + groundY + '" x2="' + (W - padX) + '" y2="' + groundY + '" stroke="var(--ink-3)" stroke-width="1.2"/>'
      + '<g transform="translate(' + x.toFixed(1) + ',' + hy.toFixed(1) + ') scale(' + (hwPx / hs.vb[0]).toFixed(4) + ',' + (hhPx / hs.vb[1]).toFixed(4) + ')"><path d="' + hs.d + '" fill="var(--accent)" fill-opacity="0.72" fill-rule="evenodd"/></g>'
      + '<text x="' + (x + hwPx / 2).toFixed(1) + '" y="' + (groundY + 18) + '" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="700">' + T.you + '</text>'
      + '<text x="' + (x + hwPx / 2).toFixed(1) + '" y="' + (groundY + 34) + '" text-anchor="middle" fill="var(--ink-3)" font-size="11">' + hCm + ' cm · ' + wKg + ' kg</text>';

    if (raster) {
      svg += '<image href="' + ROOT + 'img/animals/web/' + a.id + '.webp" x="' + ax.toFixed(1) + '" y="' + ay.toFixed(1) + '" width="' + awPx.toFixed(1) + '" height="' + ahPx.toFixed(1) + '" preserveAspectRatio="none"/>';
    }
    var aWt = weightKg(a);
    svg += '<text x="' + (ax + awPx / 2).toFixed(1) + '" y="' + (groundY + 18) + '" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="700">' + displayName(a) + '</text>'
      + '<text x="' + (ax + awPx / 2).toFixed(1) + '" y="' + (groundY + 34) + '" text-anchor="middle" fill="var(--ink-3)" font-size="11">' + (info.cm >= 200 ? (info.cm / 100).toFixed(1) + ' m' : Math.round(info.cm) + ' cm') + ' · ' + (aWt >= 1000 ? (aWt / 1000).toFixed(1) + ' t' : Math.round(aWt) + ' kg') + '</text>';
    stageSvg.innerHTML = svg;

    // 2. Weight Equivalents Grid
    equivGrid.innerHTML = EQUIV_IDS.map(function (id) {
      var an = BY_ID[id];
      if (!an) return "";
      var ak = weightKg(an);
      var name = displayName(an);
      var big, sub;
      if (ak >= wKg) {
        var r = ak / wKg;
        big = fmtNum(r) + "×";
        sub = T.ofYou(fmtNum(r), name);
      } else {
        var r2 = wKg / ak;
        big = fmtNum(r2);
        sub = T.equalsOneYou(fmtNum(r2), name);
      }
      var href = LANG === "de" ? "../tiere/" + an.id + "/" : "../../animals/" + an.id + "/";
      return '<a class="ratio-card" href="' + href + '" style="text-decoration:none;color:inherit;">'
        + '<div class="ratio-big">' + big + '</div>'
        + '<div class="ratio-sub">' + sub + '</div></a>';
    }).join("");

    // 3. Could You Outrun It? (100 m sprint comparison)
    var yourSec = 100 / (sKmh / 3.6);
    outrunBody.innerHTML = OUTRUN_IDS.map(function (id) {
      var an = BY_ID[id];
      if (!an || !an.speed) return "";
      var aKmh = an.speed.topKmh;
      var aSec = 100 / (aKmh / 3.6);
      var diff = Math.abs(yourSec - aSec).toFixed(1);
      var verdict = sKmh > aKmh + 0.5 ? '<strong style="color:var(--accent);">' + T.yesOutrun + '</strong>'
        : aKmh > sKmh + 0.5 ? '<strong style="color:var(--female);">' + T.noOutrun + '</strong>'
        : '<strong>' + T.tieOutrun + '</strong>';
      var note = sKmh >= aKmh ? T.fasterBy(diff) : T.slowerBy(diff);
      var href = LANG === "de" ? "../tiere/" + an.id + "/" : "../../animals/" + an.id + "/";
      return '<tr>'
        + '<td><a href="' + href + '"><strong>' + displayName(an) + '</strong></a></td>'
        + '<td class="num-col">' + aKmh + ' km/h (' + Math.round(aKmh / 1.609344) + ' mph)</td>'
        + '<td>' + verdict + '</td>'
        + '<td class="muted" style="font-size:13px;">' + note + '</td>'
        + '</tr>';
    }).join("");
  }

  [hInput, wInput, sInput, animalSel].forEach(function (el) {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  document.querySelectorAll("[data-calc-preset]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      animalSel.value = btn.dataset.calcPreset;
      render();
    });
  });

  render();
})();
