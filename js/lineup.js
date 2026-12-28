/* The animal lineup: one ground line, one scale, and a view that widens as the animals grow. */
(function () {
  var dataEl = document.getElementById("lineup-data");
  var canvas = document.getElementById("lineup-canvas");
  if (!dataEl || !canvas) return;
  var DATA = JSON.parse(dataEl.textContent);
  var UI = DATA.ui;
  var ROOT = document.documentElement.dataset.root || "";
  var ctx = canvas.getContext("2d");
  var $ = function (id) { return document.getElementById("lineup-" + id); };
  var box = document.getElementById("lineup");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  var line = [], pos = 0, target = 0, W = 0, H = 0, ground = 0, colors = {};
  var frame = 0, lastTime = 0, timer = 0, sort = "size", show = "all", shown = null;
  var images = {};

  // Lay the chosen animals out along the ground, with gaps that grow with them
  function build(keepId) {
    line = DATA.animals.filter(function (a) {
      return show === "all" || (show === "living" ? !a.extinct : a.group === show);
    }).map(function (a) { return { a: a }; });
    line.sort(function (p, q) {
      return sort === "weight" ? p.a.kg - q.a.kg : p.a.s - q.a.s;
    });
    var x = 0;
    line.forEach(function (it) {
      it.x = x += it.a.s * 0.35;
      it.right = x += it.a.w;
    });
    var at = line.findIndex(function (it) { return it.a.id === keepId; });
    pos = target = Math.max(0, at);
    $("range").max = line.length - 1;
    describe();
    draw();
  }

  function resize() {
    var r = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    if (!W) return;
    ground = H - 44;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function readColors() {
    var s = getComputedStyle(canvas);
    ["ink", "ink-3", "line"].forEach(function (k) {
      colors[k] = s.getPropertyValue("--" + k).trim();
    });
    colors.font = s.getPropertyValue("--font").trim();
  }

  // Pixels per cm for one animal: about the same area on screen each time, but never cut off
  function fit(it) {
    return Math.min(W * 0.92 / it.a.w, (ground - 34) / it.a.h, Math.min(ground * 0.6, W * 0.36) / it.a.s);
  }

  function camera(p) {
    var i = Math.min(Math.floor(p), line.length - 1), t = p - i;
    var A = line[i], B = line[Math.min(i + 1, line.length - 1)];
    var sa = fit(A), sb = fit(B);
    var ca = (A.x + A.right) / 2, cb = (B.x + B.right) / 2;
    var scale = sa * Math.pow(sb / sa, t);
    // Zoom around a fixed point, so the pan and the zoom read as one movement
    var va = 1 / sa, vb = 1 / sb;
    var k = Math.abs(vb / va - 1) < 0.001 ? t : (1 / scale - va) / (vb - va);
    return { scale: scale, x: ca + (cb - ca) * k };
  }

  function picture(id, size) {
    var key = size + id;
    if (!images[key]) {
      var im = images[key] = new Image();
      im.onload = request;
      im.src = ROOT + "img/animals/" + size + "/" + id + ".webp";
    }
    return images[key].complete && images[key].naturalWidth ? images[key] : null;
  }

  function rulerLabel(cm) {
    var metric = cm >= 100 ? cm / 100 + " m" : cm + " cm";
    if (document.documentElement.lang === "de") return metric.replace(".", ",");
    if (W < 600) return metric;
    return metric + " · " + (cm >= 50 ? (cm / 30.48).toFixed(cm < 1000 ? 1 : 0) + " ft" : (cm / 2.54).toFixed(1) + " in");
  }

  function ruler(cam) {
    var steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
    var step = steps.find(function (s) { return s * cam.scale >= 62; }) || 1000;
    ctx.font = "600 12px " + colors.font;
    ctx.textAlign = "left";
    ctx.strokeStyle = colors.line;
    ctx.fillStyle = colors["ink-3"];
    for (var cm = step; cm * cam.scale < ground - 14; cm += step) {
      var y = Math.round(ground - cm * cam.scale) + 0.5;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      ctx.fillText(rulerLabel(cm), 10, y - 5);
    }
  }

  function draw() {
    if (!W || !line.length) return;
    var cam = camera(pos), here = Math.round(pos);
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    ruler(cam);

    ctx.strokeStyle = colors["ink-3"];
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(W, ground); ctx.stroke();

    var labels = [];
    line.forEach(function (it, n) {
      var w = it.a.w * cam.scale, h = it.a.h * cam.scale;
      var x = (it.x - cam.x) * cam.scale + W / 2;
      if (x > W + 20 || x + w < -20 || w < 0.7) return;
      var im = (w > 130 && picture(it.a.id, "web")) || picture(it.a.id, "thumb");
      if (im) ctx.drawImage(im, x, ground - h, w, h);
      var a = Math.max(x, 0), b = Math.min(x + w, W);
      labels.push({ n: n, name: it.a.name, x: n === here ? x + w / 2 : (a + b) / 2, w: b - a });
    });
    ctx.textAlign = "center";
    var taken = null;
    labels.sort(function (p, q) { return (q.n === here) - (p.n === here); }).forEach(function (l) {
      ctx.font = (l.n === here ? "800 15px " : "600 12px ") + colors.font;
      var tw = ctx.measureText(l.name).width;
      var x = Math.max(tw / 2 + 6, Math.min(W - tw / 2 - 6, l.x));
      if (l.n === here) taken = [x - tw / 2 - 14, x + tw / 2 + 14];
      else if (l.w < tw || (taken && x + tw / 2 > taken[0] && x - tw / 2 < taken[1])) return;
      ctx.fillStyle = l.n === here ? colors.ink : colors["ink-3"];
      ctx.fillText(l.name, x, ground + 25);
    });
  }

  function describe() {
    var i = Math.round(target), it = line[i];
    $("range").value = i;
    $("range").setAttribute("aria-valuetext", it.a.name);
    $("count").textContent = UI.position.replace("{i}", i + 1).replace("{n}", line.length);
    $("prev").disabled = i === 0;
    $("next").disabled = i === line.length - 1;
    [i, i + 1, i + 2, i - 1].forEach(function (n) { if (line[n]) picture(line[n].a.id, "web"); });
    if (shown === it.a.id) return;
    shown = it.a.id;
    $("name").textContent = it.a.name;
    $("latin").textContent = it.a.latin;
    $("extinct").hidden = !it.a.extinct;
    $("label").textContent = it.a.label;
    $("size").textContent = it.a.size;
    $("weight").textContent = it.a.weight;
    $("link").href = linkBase + it.a.url;
    canvas.setAttribute("aria-label", UI.stage.replace("{name}", it.a.name));
  }
  var linkBase = $("link").getAttribute("href").slice(0, -DATA.animals[0].url.length);

  function request() { if (!frame) frame = requestAnimationFrame(tick); }

  function tick(now) {
    frame = 0;
    var dt = Math.min((now - (lastTime || now - 16)) / 1000, 0.05);
    lastTime = now;
    var d = target - pos;
    if (calm.matches || Math.abs(d) < 0.002) pos = target;
    else pos += d * (1 - Math.exp(-dt * 4.5));
    draw();
    if (pos !== target) request(); else lastTime = 0;
  }

  function go(i, keepPlaying) {
    if (!keepPlaying) stop();
    target = Math.max(0, Math.min(line.length - 1, i));
    describe();
    request();
    clearTimeout(go.save);
    go.save = setTimeout(function () {
      try { history.replaceState(null, "", "#" + line[Math.round(target)].a.id); } catch (e) {}
    }, 400);
  }
  function step(by) { go(Math.round(target) + by); }

  function stop() {
    clearInterval(timer);
    timer = 0;
    $("play").textContent = UI.play;
  }
  $("play").addEventListener("click", function () {
    if (timer) return stop();
    if (Math.round(target) === line.length - 1) go(0);
    $("play").textContent = UI.pause;
    timer = setInterval(function () {
      if (Math.round(target) >= line.length - 1) return stop();
      go(Math.round(target) + 1, true);
    }, 1900);
  });
  $("prev").addEventListener("click", function () { step(-1); });
  $("next").addEventListener("click", function () { step(1); });
  $("range").addEventListener("input", function () { go(+this.value); });

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest("input, select, textarea")) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    var r = box.getBoundingClientRect();
    if (r.bottom < 100 || r.top > window.innerHeight) return;
    e.preventDefault();
    step(e.key === "ArrowRight" ? 1 : -1);
  });

  // Drag or swipe along the line; a plain tap jumps to the animal under it
  var drag = null;
  canvas.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    drag = { x: e.clientX, from: target, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (drag.moved) go(drag.from - dx / Math.max(110, W * 0.16));
  });
  canvas.addEventListener("pointerup", function (e) {
    if (!drag) return;
    var moved = drag.moved;
    drag = null;
    if (moved) return go(Math.round(target));
    var cam = camera(pos), at = (e.clientX - canvas.getBoundingClientRect().left - W / 2) / cam.scale + cam.x;
    var hit = line.findIndex(function (it) { return at >= it.x && at <= it.right; });
    if (hit !== -1) go(hit);
  });
  canvas.addEventListener("pointercancel", function () { if (drag) { drag = null; go(Math.round(target)); } });

  // Sideways trackpad scrolling moves along the line; up and down still scrolls the page
  var settle = 0;
  canvas.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    go(target + e.deltaX / 260);
    clearTimeout(settle);
    settle = setTimeout(function () { go(Math.round(target)); }, 180);
  }, { passive: false });

  $("sort").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    stop();
    sort = b.dataset.v;
    this.querySelectorAll("button").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
    build(line[Math.round(target)].a.id);
  });
  $("show").addEventListener("change", function () {
    stop();
    var keep = line[Math.round(target)].a.id;
    show = this.value;
    build(keep);
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  window.addEventListener("hashchange", function () {
    var i = line.findIndex(function (it) { return it.a.id === location.hash.slice(1); });
    if (i !== -1) go(i);
  });

  readColors();
  build(location.hash.slice(1));
  new ResizeObserver(resize).observe(canvas);
  resize();
})();
