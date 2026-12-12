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

  var menu = document.querySelector(".menu-btn");
  var family = document.querySelector(".family");
  function closeMenu() {
    menu.setAttribute("aria-expanded", "false");
  }
  menu.addEventListener("click", function () {
    menu.setAttribute("aria-expanded", String(menu.getAttribute("aria-expanded") !== "true"));
  });
  document.addEventListener("click", function (event) {
    if (!family.contains(event.target)) family.open = false;
    if (!event.target.closest(".menu-btn, .topnav")) closeMenu();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (family.open) {
      family.open = false;
      family.querySelector("summary").focus();
    } else if (menu.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menu.focus();
    }
  });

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
      list.replaceChildren();
      hits.forEach(function (animal) {
        var item = document.createElement("li");
        var link = document.createElement("a");
        var group = document.createElement("small");
        link.href = rootPrefix + "animals/" + animal.id + "/index.html";
        link.textContent = animal.name;
        group.textContent = animal.groupLabel;
        link.appendChild(group);
        item.appendChild(link);
        list.appendChild(item);
      });
      list.hidden = false;
    });
    input.parentElement.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !list.hidden) {
        list.hidden = true;
        input.focus();
      }
    });
    input.parentElement.addEventListener("focusout", function (event) {
      if (!this.contains(event.relatedTarget)) list.hidden = true;
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".nav-search")) list.hidden = true;
    });
  }
})();
