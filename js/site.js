/* Shared site utilities: theme toggle and topbar quick-jump search. */
(function () {
  var btn = document.getElementById("theme-toggle");
  var SUN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>';
  var MOON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  function currentTheme() {
    var t = document.documentElement.dataset.theme;
    if (t === "dark" || t === "light") return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function paintTheme() {
    if (!btn) return;
    btn.innerHTML = currentTheme() === "dark" ? SUN : MOON;
  }

  if (btn) {
    paintTheme();
    btn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("as_theme", next); } catch (e) {}
      paintTheme();
    });
  }

  // Quick search in topbar
  var input = document.getElementById("nav-search");
  var list = document.getElementById("nav-results");
  if (input && list && window.ANIMALS_DATA) {
    var animals = window.ANIMALS_DATA.animals || [];
    var rootPrefix = document.documentElement.dataset.root || "";
    function norm(s) { return String(s || "").toLowerCase(); }
    input.addEventListener("input", function () {
      var q = norm(input.value).trim();
      if (!q) { list.hidden = true; list.innerHTML = ""; return; }
      var hits = animals.filter(function (a) {
        return norm(a.name).indexOf(q) !== -1 ||
          (a.aliases || []).some(function (al) { return norm(al).indexOf(q) !== -1; }) ||
          norm(a.groupLabel).indexOf(q) !== -1;
      }).slice(0, 8);
      if (!hits.length) { list.hidden = true; list.innerHTML = ""; return; }
      list.innerHTML = hits.map(function (a) {
        return '<li data-id="' + a.id + '"><span>' + a.name + '</span><small>' + a.groupLabel + '</small></li>';
      }).join("");
      list.hidden = false;
    });
    list.addEventListener("click", function (e) {
      var li = e.target.closest("li[data-id]");
      if (!li) return;
      window.location.href = rootPrefix + "animals/" + li.dataset.id + "/index.html";
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".nav-search")) list.hidden = true;
    });
  }
})();
