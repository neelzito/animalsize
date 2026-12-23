/* High-resolution PNG Poster Exporter for animalsize.com */
(function () {
  var DATA = window.ANIMALS_DATA;
  var R = window.AnimalRenderer;
  var IMAGES = window.ANIMAL_IMAGES || {};
  if (!DATA || !R) return;

  var ROOT = document.documentElement.dataset.root || "";
  var BY_ID = {};
  DATA.animals.forEach(function (a) { BY_ID[a.id] = a; });
  var REF_BY_ID = {};
  DATA.references.forEach(function (r) { REF_BY_ID[r.id] = r; });

  function mid(pair) { return pair ? (pair[0] + pair[1]) / 2 : null; }
  function fmtMetric(cm) {
    if (cm == null) return "—";
    if (cm >= 100) return (cm / 100).toFixed(1).replace(/\.0$/, "") + " m";
    return Math.round(cm) + " cm";
  }
  function fmtImperial(cm) {
    if (cm == null) return "—";
    var inches = cm / 2.54;
    if (inches >= 36) return (inches / 12).toFixed(1) + " ft";
    return Math.round(inches) + " in";
  }
  function fmtWeight(kg) {
    if (!kg) return "";
    if (kg >= 1000) return (kg / 1000).toFixed(1).replace(/\.0$/, "") + " t";
    if (kg < 0.1) return Math.round(kg * 1000) + " g";
    if (kg < 10) return kg.toFixed(1) + " kg";
    return Math.round(kg).toLocaleString() + " kg";
  }
  function imgKey(id, posture) {
    if (posture && posture !== "default" && IMAGES[id + "-" + posture]) return id + "-" + posture;
    return id;
  }
  function metricInfo(animal, postureKey) {
    var p = (animal.postures && animal.postures[postureKey]) || animal.postures.default;
    var metric = p.scaleMetric;
    var obj = animal.size[metric] || animal.size.shoulderHeight || animal.size.totalHeight || animal.size.length || animal.size.wingspan;
    return { metric: metric, cm: mid(obj && (obj.m || obj.f)) || 100, posture: p };
  }
  function weightMid(a) {
    var w = a.size && a.size.weight;
    return mid(w && (w.m || w.f)) || 0;
  }
  function metricSuffix(m) {
    if (m === "shoulderHeight") return "SHOULDER";
    if (m === "length") return "LONG";
    if (m === "wingspan") return "WINGSPAN";
    return "TALL";
  }

  function loadImg(url) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = url;
    });
  }

  function palette(theme) {
    if (theme === "light") {
      return {
        bgTop: "#fffdf8", bgBot: "#f7eedb", card: "rgba(16,41,62,0.045)",
        ink: "#10293e", muted: "#4c6473", gold: "#146c53", human: "#8fa1b0",
        line: "rgba(16,41,62,0.16)", segBg: "rgba(16,41,62,0.12)",
        pillA: "#146c53", pillB: "#9e2a2b", pillInk: "#ffffff", badgeInk: "#ffffff"
      };
    }
    return {
      bgTop: "#182c45", bgBot: "#07101b", card: "rgba(255,255,255,0.05)",
      ink: "#fff6e6", muted: "#b7c8d6", gold: "#ffcf56", human: "#8b9bb0",
      line: "rgba(255,243,220,0.18)", segBg: "rgba(255,255,255,0.14)",
      pillA: "#146c53", pillB: "#9e2a2b", pillInk: "#ffffff", badgeInk: "#0b1c32"
    };
  }

  function drawBg(ctx, W, H, pal) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.bgTop);
    g.addColorStop(1, pal.bgBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawPathShape(ctx, shapeName, x, y, w, h, fill) {
    var s = R.getShape(shapeName);
    if (!s || typeof Path2D === "undefined") return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / s.vb[0], h / s.vb[1]);
    ctx.fillStyle = fill;
    ctx.fill(new Path2D(s.d), "evenodd");
    ctx.restore();
  }

  function wrapCenterText(ctx, text, cx, y, maxW, lineH) {
    var words = String(text || "").split(/\s+/);
    var line = "";
    var lines = [];
    words.forEach(function (word) {
      var test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    lines.forEach(function (ln, i) {
      ctx.fillText(ln, cx, y + i * lineH);
    });
    return y + lines.length * lineH;
  }

  function drawHeaderFooter(ctx, W, H, pal, kicker, title, note) {
    ctx.textAlign = "center";
    ctx.fillStyle = pal.gold;
    ctx.font = "800 18px Nunito, system-ui, sans-serif";
    ctx.fillText((kicker || "ANIMAL SIZE").toUpperCase(), W / 2, 62);

    ctx.fillStyle = pal.ink;
    ctx.font = "700 44px Fraunces, Georgia, serif";
    var nextY = wrapCenterText(ctx, title, W / 2, 114, W - 120, 50);

    if (note) {
      ctx.fillStyle = pal.muted;
      ctx.font = "500 18px Nunito, system-ui, sans-serif";
      nextY = wrapCenterText(ctx, note, W / 2, nextY + 6, W - 140, 24);
    }

    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(56, H - 64);
    ctx.lineTo(W - 56, H - 64);
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = "700 16px Nunito, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("ANIMALSIZE.COM · EXPLAIN MY WORLD", 56, H - 32);
    ctx.textAlign = "right";
    ctx.fillText("DRAWN TO SCALE", W - 56, H - 32);
    return nextY + 18;
  }

  function triggerDownload(canvas, filename) {
    var a = document.createElement("a");
    a.download = filename;
    a.href = canvas.toDataURL("image/png");
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function downloadCollection(slug, opts) {
    var col = (DATA.collections || []).find(function (c) { return c.slug === slug; });
    if (!col) return;
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (e) {}
    }

    var theme = (opts && opts.theme) || col.theme || "dark";
    var pal = palette(theme);
    var W = 1080;
    var H = 1350;
    var canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    drawBg(ctx, W, H, pal);

    var topY = drawHeaderFooter(ctx, W, H, pal, col.kicker, col.title, col.note);
    var botY = H - 86;
    var areaH = botY - topY;
    var padX = 56;
    var areaW = W - padX * 2;

    // Preload all needed images
    var entries = col.layout === "vs-lineup"
      ? (col.pairs || []).reduce(function (acc, p) { acc.push(p.left, p.right); return acc; }, [])
      : (col.items || []);
    var imgMap = {};
    await Promise.all(entries.map(async function (it) {
      var k = imgKey(it.id, it.posture);
      if (imgMap[k]) return;
      imgMap[k] = await loadImg(ROOT + "img/animals/web/" + k + ".webp");
    }));

    if (col.layout === "human-grid" || col.layout === "showcase-grid") {
      var cols = 2;
      var rows = Math.ceil((col.items || []).length / cols);
      var gap = 22;
      var cw = (areaW - gap * (cols - 1)) / cols;
      var ch = (areaH - gap * (rows - 1)) / rows;
      var humanCm = col.humanCm || 183;

      (col.items || []).forEach(function (it, idx) {
        var a = BY_ID[it.id];
        if (!a) return;
        var colIdx = idx % cols;
        var rowIdx = Math.floor(idx / cols);
        var x = padX + colIdx * (cw + gap);
        var y = topY + rowIdx * (ch + gap);

        roundRect(ctx, x, y, cw, ch, 18);
        ctx.fillStyle = pal.card;
        ctx.fill();

        var stageH = ch - 78;
        var groundY = y + stageH;
        var k = imgKey(a.id, it.posture);
        var im = imgMap[k];
        var info = metricInfo(a, it.posture || "default");

        if (col.layout === "human-grid") {
          var raster = IMAGES[k];
          var aW, aH;
          if (raster) {
            var asp = raster[0], anc = raster[1] || 0.82;
            if (info.metric === "length" || info.metric === "wingspan") { aW = info.cm; aH = info.cm / asp; }
            else if (info.metric === "shoulderHeight") { aH = info.cm / anc; aW = aH * asp; }
            else { aH = info.cm; aW = info.cm * asp; }
          } else {
            var d = R.dimensionsCm(info.posture.shape || a.shape, info.metric, info.cm);
            aW = d.wCm; aH = d.hCm;
          }
          var hShape = R.getShape("human");
          var hH = humanCm, hW = hH * (hShape.vb[0] / hShape.vb[1]);
          var maxH = Math.max(hH, aH);
          var gCm = Math.max(maxH * 0.08, 14);
          var totW = hW + gCm + aW;
          var sc = Math.min((stageH - 24) / (maxH * 1.04), (cw - 36) / (totW * 1.02));
          var sx = x + (cw - totW * sc) / 2;
          drawPathShape(ctx, "human", sx, groundY - hH * sc, hW * sc, hH * sc, pal.human);
          var ax = sx + (hW + gCm) * sc;
          if (im) ctx.drawImage(im, ax, groundY - aH * sc, aW * sc, aH * sc);
          else drawPathShape(ctx, info.posture.shape || a.shape, ax, groundY - aH * sc, aW * sc, aH * sc, pal.gold);
        } else if (im) {
          var maxW = cw - 44;
          var maxImgH = stageH - 24;
          var ratio = Math.min(maxW / im.width, maxImgH / im.height);
          var dw = im.width * ratio;
          var dh = im.height * ratio;
          ctx.drawImage(im, x + (cw - dw) / 2, groundY - dh, dw, dh);
        }

        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 18, groundY);
        ctx.lineTo(x + cw - 18, groundY);
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.fillStyle = pal.ink;
        ctx.font = "700 22px Fraunces, Georgia, serif";
        ctx.fillText(a.name.toUpperCase(), x + cw / 2, groundY + 32);

        ctx.fillStyle = pal.gold;
        ctx.font = col.showLatin ? "italic 600 18px Fraunces, Georgia, serif" : "800 17px Nunito, system-ui, sans-serif";
        var sub = col.layout === "human-grid"
          ? fmtImperial(info.cm) + " · " + fmtMetric(info.cm) + " " + metricSuffix(info.metric)
          : it.hook ? it.hook : col.showLatin ? (a.latin || "") : (fmtMetric(info.cm) + " · " + fmtWeight(weightMid(a)));
        ctx.fillText(sub, x + cw / 2, groundY + 58);
      });
    } else if (col.layout === "vs-lineup") {
      ctx.textAlign = "center";
      ctx.fillStyle = pal.gold;
      ctx.font = "800 24px Fraunces, Georgia, serif";
      ctx.fillText(col.leftLabel || "SIDE A", padX + areaW * 0.22, topY + 22);
      ctx.fillText(col.rightLabel || "SIDE B", padX + areaW * 0.78, topY + 22);

      var listTop = topY + 42;
      var pairs = col.pairs || [];
      var rGap = 14;
      var rh = (botY - listTop - rGap * (pairs.length - 1)) / pairs.length;

      pairs.forEach(function (pair, i) {
        var L = BY_ID[pair.left.id];
        var R_a = BY_ID[pair.right.id];
        if (!L || !R_a) return;
        var ry = listTop + i * (rh + rGap);
        roundRect(ctx, padX, ry, areaW, rh, 16);
        ctx.fillStyle = pal.card;
        ctx.fill();

        var sideW = areaW * 0.41;
        var imgMaxH = rh - 54;
        var lIm = imgMap[imgKey(L.id, pair.left.posture)];
        var rIm = imgMap[imgKey(R_a.id, pair.right.posture)];
        if (lIm) {
          var ls = Math.min((sideW - 28) / lIm.width, imgMaxH / lIm.height);
          ctx.drawImage(lIm, padX + (sideW - lIm.width * ls) / 2, ry + 8 + (imgMaxH - lIm.height * ls), lIm.width * ls, lIm.height * ls);
        }
        if (rIm) {
          var rs = Math.min((sideW - 28) / rIm.width, imgMaxH / rIm.height);
          var rx = padX + areaW - sideW + (sideW - rIm.width * rs) / 2;
          ctx.save();
          ctx.translate(rx + rIm.width * rs, ry + 8 + (imgMaxH - rIm.height * rs));
          ctx.scale(-1, 1);
          ctx.drawImage(rIm, 0, 0, rIm.width * rs, rIm.height * rs);
          ctx.restore();
        }

        ctx.textAlign = "center";
        ctx.fillStyle = pal.ink;
        ctx.font = "700 20px Fraunces, Georgia, serif";
        ctx.fillText(L.name.toUpperCase(), padX + sideW / 2, ry + rh - 18);
        ctx.fillText(R_a.name.toUpperCase(), padX + areaW - sideW / 2, ry + rh - 18);

        if (i === Math.floor((pairs.length - 1) / 2)) {
          ctx.beginPath();
          ctx.arc(W / 2, ry + rh / 2 - 10, 32, 0, Math.PI * 2);
          ctx.fillStyle = pal.gold;
          ctx.fill();
          ctx.fillStyle = pal.badgeInk;
          ctx.font = "900 24px Fraunces, Georgia, serif";
          ctx.fillText("VS.", W / 2, ry + rh / 2 - 2);
        }
        if (pair.role) {
          ctx.fillStyle = pal.muted;
          ctx.font = "800 13px Nunito, system-ui, sans-serif";
          ctx.fillText(pair.role.toUpperCase(), W / 2, ry + rh - 18);
        }
      });
    } else if (col.layout === "stat-bars") {
      var items = col.items || [];
      var rowH = areaH / items.length;
      var maxVal = col.maxValue || 100;

      items.forEach(function (it, i) {
        var a = BY_ID[it.id];
        if (!a) return;
        var ry = topY + i * rowH;
        if (i > 0) {
          ctx.strokeStyle = pal.line;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padX, ry);
          ctx.lineTo(W - padX, ry);
          ctx.stroke();
        }

        var im = imgMap[imgKey(a.id, it.posture)];
        if (im) {
          var s = Math.min(180 / im.width, (rowH - 28) / im.height);
          ctx.drawImage(im, padX + (180 - im.width * s) / 2, ry + (rowH - im.height * s) / 2, im.width * s, im.height * s);
        }

        var val = 0, valLabel = "—";
        if (col.metric === "bitePsi") { val = (a.extras && a.extras.bitePsi) || 0; valLabel = val.toLocaleString() + " PSI"; }
        else if (col.metric === "topKmh") { val = (a.speed && a.speed.topKmh) || 0; valLabel = val + " km/h"; }
        else if (col.metric === "weightKg") { val = Math.round(weightMid(a)); valLabel = val.toLocaleString() + " kg"; }

        var bx = padX + 210;
        var bw = areaW - 210;
        ctx.textAlign = "left";
        ctx.fillStyle = pal.ink;
        ctx.font = "700 26px Fraunces, Georgia, serif";
        ctx.fillText(a.name, bx, ry + 48);

        ctx.textAlign = "right";
        ctx.fillStyle = pal.gold;
        ctx.font = "800 30px Fraunces, Georgia, serif";
        ctx.fillText(valLabel, W - padX, ry + 48);

        var pct = Math.max(0, Math.min(100, (val / maxVal) * 100));
        var segGap = 6;
        var segW = (bw - segGap * 9) / 10;
        var segY = ry + 66;
        var segH = 26;
        for (var sIdx = 0; sIdx < 10; sIdx++) {
          var sx = bx + sIdx * (segW + segGap);
          roundRect(ctx, sx, segY, segW, segH, 5);
          ctx.fillStyle = pal.segBg;
          ctx.fill();
          var segFill = Math.max(0, Math.min(1, (pct - sIdx * 10) / 10));
          if (segFill > 0.02) {
            roundRect(ctx, sx, segY, segW * segFill, segH, 5);
            ctx.fillStyle = pal.gold;
            ctx.fill();
          }
        }

        ctx.textAlign = "left";
        ctx.fillStyle = pal.muted;
        ctx.font = "500 18px Nunito, system-ui, sans-serif";
        ctx.fillText(it.caption || a.region || "", bx, segY + 52);
      });
    } else if (col.layout === "field-poster") {
      var fCols = 3;
      var fRows = Math.ceil((col.items || []).length / fCols);
      var fGap = 18;
      var fcw = (areaW - fGap * (fCols - 1)) / fCols;
      var fch = (areaH - fGap * (fRows - 1)) / fRows;

      (col.items || []).forEach(function (it, idx) {
        var a = BY_ID[it.id];
        if (!a) return;
        var cx = padX + (idx % fCols) * (fcw + fGap);
        var cy = topY + Math.floor(idx / fCols) * (fch + fGap);
        var im = imgMap[imgKey(a.id, it.posture)];
        var pillH = 38;
        var imgAreaH = fch - pillH - 14;
        if (im) {
          var sc = Math.min((fcw - 20) / im.width, imgAreaH / im.height);
          ctx.drawImage(im, cx + (fcw - im.width * sc) / 2, cy + imgAreaH - im.height * sc, im.width * sc, im.height * sc);
        }
        roundRect(ctx, cx + 6, cy + fch - pillH, fcw - 12, pillH, 19);
        ctx.fillStyle = idx % 2 === 0 ? pal.pillA : pal.pillB;
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = pal.pillInk;
        ctx.font = "800 18px Nunito, system-ui, sans-serif";
        ctx.fillText(a.name, cx + fcw / 2, cy + fch - 13);
      });
    }

    triggerDownload(canvas, "animalsize-" + col.slug + "-" + theme + ".png");
  }

  async function downloadCustomStage(state) {
    if (!state || !state.items || !state.items.length) return;
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (e) {}
    }

    var isDark = document.documentElement.dataset.theme === "dark";
    var pal = palette(isDark ? "dark" : "light");
    var W = 1600;
    var H = 900;
    var canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    drawBg(ctx, W, H, pal);

    var names = state.items.map(function (it) { return BY_ID[it.id] ? BY_ID[it.id].name : ""; }).filter(Boolean);
    var title = names.length <= 3 ? names.join(" vs. ") : names.slice(0, 3).join(", ") + " + " + (names.length - 3) + " more";
    var basisNote = (state.sex === "f" ? "Adult female" : "Adult male") + " · " + (state.basis === "record" ? "Record" : state.basis === "max" ? "Large adult" : "Typical") + " size";
    var topY = drawHeaderFooter(ctx, W, H, pal, "TO-SCALE COMPARISON", title, basisNote);

    // Build drawable list (optional reference + animals)
    var drawables = [];
    if (state.refId && state.refId !== "none" && REF_BY_ID[state.refId]) {
      var ref = REF_BY_ID[state.refId];
      var refVal = ref.id === "human" ? state.humanCm : (ref.heightCm || ref.lengthCm);
      var rd = R.dimensionsCm(ref.shape, ref.scaleMetric, refVal);
      drawables.push({
        isRef: true, shape: ref.shape, name: ref.name,
        valCm: refVal, wCm: rd.wCm, hCm: rd.hCm,
        sub: state.units === "imperial" ? fmtImperial(refVal) : fmtMetric(refVal)
      });
    }

    var imgMap = {};
    await Promise.all(state.items.map(async function (it) {
      var k = imgKey(it.id, it.posture);
      if (!imgMap[k]) imgMap[k] = await loadImg(ROOT + "img/animals/web/" + k + ".webp");
    }));

    state.items.forEach(function (it) {
      var a = BY_ID[it.id];
      if (!a) return;
      var info = metricInfo(a, it.posture || "default");
      var k = imgKey(a.id, it.posture);
      var raster = IMAGES[k];
      var wCm, hCm;
      if (raster) {
        var asp = raster[0], anc = raster[1] || 0.82;
        if (info.metric === "length" || info.metric === "wingspan") { wCm = info.cm; hCm = info.cm / asp; }
        else if (info.metric === "shoulderHeight") { hCm = info.cm / anc; wCm = hCm * asp; }
        else { hCm = info.cm; wCm = info.cm * asp; }
      } else {
        var d = R.dimensionsCm(info.posture.shape || a.shape, info.metric, info.cm);
        wCm = d.wCm; hCm = d.hCm;
      }
      var wt = weightMid(a);
      drawables.push({
        isRef: false, id: a.id, key: k, shape: info.posture.shape || a.shape,
        name: a.name, valCm: info.cm, wCm: wCm, hCm: hCm,
        sub: (state.units === "imperial" ? fmtImperial(info.cm) : fmtMetric(info.cm)) + (wt ? " · " + fmtWeight(wt) : "")
      });
    });

    var groundY = H - 148;
    var plotH = groundY - topY - 16;
    var plotW = W - 140;
    var maxH = Math.max.apply(null, drawables.map(function (d) { return d.hCm; }));
    var gapCm = Math.max(maxH * 0.14, 16);
    var totalW = drawables.reduce(function (s, d) { return s + d.wCm; }, 0) + gapCm * Math.max(0, drawables.length - 1);
    var scale = Math.min(plotH / (maxH * 1.05), plotW / (totalW * 1.02));
    var x = 70 + (plotW - totalW * scale) / 2;

    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(56, groundY);
    ctx.lineTo(W - 56, groundY);
    ctx.stroke();

    drawables.forEach(function (d) {
      var dw = Math.max(d.wCm * scale, 4);
      var dh = Math.max(d.hCm * scale, 4);
      var y = groundY - dh;
      if (d.isRef) {
        drawPathShape(ctx, d.shape, x, y, dw, dh, pal.human);
      } else if (imgMap[d.key]) {
        ctx.drawImage(imgMap[d.key], x, y, dw, dh);
      } else {
        drawPathShape(ctx, d.shape, x, y, dw, dh, pal.gold);
      }
      var cx = x + dw / 2;
      ctx.textAlign = "center";
      ctx.fillStyle = d.isRef ? pal.muted : pal.ink;
      ctx.font = "700 18px Fraunces, Georgia, serif";
      ctx.fillText(d.name, cx, groundY + 30);
      ctx.fillStyle = d.isRef ? pal.muted : pal.gold;
      ctx.font = "700 15px Nunito, system-ui, sans-serif";
      ctx.fillText(d.sub, cx, groundY + 54);
      x += d.wCm * scale + gapCm * scale;
    });

    var slug = state.items.map(function (it) { return it.id; }).slice(0, 3).join("-vs-");
    triggerDownload(canvas, "animalsize-" + (slug || "comparison") + ".png");
  }

  // Auto-wire /posters/<slug>/ controls when present
  var sheet = document.getElementById("poster-sheet");
  var themeSeg = document.getElementById("poster-theme-seg");
  var dlBtn = document.getElementById("poster-download-btn");
  var printBtn = document.getElementById("poster-print-btn");

  if (sheet && themeSeg) {
    themeSeg.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-theme]");
      if (!b) return;
      sheet.dataset.posterTheme = b.dataset.theme;
      themeSeg.querySelectorAll("button").forEach(function (x) {
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
    });
  }
  if (dlBtn) {
    dlBtn.addEventListener("click", async function () {
      var orig = dlBtn.textContent;
      dlBtn.disabled = true;
      dlBtn.textContent = "Rendering PNG…";
      try {
        await downloadCollection(dlBtn.dataset.slug, { theme: sheet ? sheet.dataset.posterTheme : "dark" });
      } finally {
        dlBtn.disabled = false;
        dlBtn.textContent = orig;
      }
    });
  }
  if (printBtn) {
    printBtn.addEventListener("click", function () { window.print(); });
  }

  window.PosterExport = {
    downloadCollection: downloadCollection,
    downloadCustomStage: downloadCustomStage
  };
})();
