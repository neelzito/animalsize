/**
 * Renders the interactive /quiz/ ("Animal Size Challenge") and
 * /calculators/human-scale/ ("How Many of You = 1 Blue Whale?") pages
 * in both English and German.
 */

function renderQuizBody(lang, rootPrefix) {
  const de = lang === "de";
  return `
    <header class="site-header"><div class="wrap">
      <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="${rootPrefix}">${de ? "Tiergrößenvergleich" : "Animal Size"}</a> · ${de ? "Interaktives Spiel" : "Interactive Game"}</div>
      <h1>${de ? "Tiergrößen-Quiz: Welches Tier ist größer?" : "Animal Size Quiz: Which Is Bigger?"}</h1>
      <p class="lede">${de
        ? "Teste dein Gefühl für echte Tiergrößen in zwei Modi: Rate im Schnell-Duell, welches Tier schwerer ist, oder skaliere Tiere in der täglichen Maßstabs-Challenge neben einem Menschen."
        : "Test your sense of real animal scale in two modes: pick the heavier animal in a fast showdown, or drag to scale wildlife accurately next to a 175 cm human in the Daily Challenge."}</p>
    </div></header>
    <main id="main" class="wrap">
      <section class="panel">
        <div class="quiz-top">
          <div class="seg" id="quiz-mode-seg" role="group" aria-label="${de ? "Spielmodus" : "Game mode"}">
            <button type="button" data-mode="which" aria-pressed="true">${de ? "1. Welches ist schwerer?" : "1. Which Is Heavier?"}</button>
            <button type="button" data-mode="scale" aria-pressed="false">${de ? "2. Maßstab treffen! (Tages-Challenge)" : "2. Scale It! (Daily Challenge)"}</button>
          </div>
          <div class="quiz-scorebar">
            <span>${de ? "Serie" : "Streak"}: <strong id="q-streak">0</strong></span>
            <span>${de ? "Rekord" : "Best"}: <strong id="q-best">0</strong></span>
          </div>
        </div>

        <div id="quiz-which">
          <p style="font-weight:700;font-size:17px;margin:14px 0 12px;">${de ? "Welches Tier ist im Durchschnitt (erwachsenes Männchen) schwerer?" : "Which animal is heavier on average (typical adult male)?"}</p>
          <div class="quiz-pair" id="q-pair"></div>
          <div id="q-feedback" class="quiz-feedback" hidden></div>
          <svg id="q-reveal-svg" style="width:100%;height:auto;display:block;margin-top:12px;" hidden></svg>
          <div style="margin-top:12px;text-align:center;">
            <button type="button" class="btn" id="q-next" hidden>${de ? "Nächste Runde →" : "Next matchup →"}</button>
          </div>
        </div>

        <div id="quiz-scale" hidden>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin:14px 0 10px;">
            <div class="seg" id="scale-var-seg" role="group">
              <button type="button" data-var="daily" aria-pressed="true">${de ? "Tages-Challenge (5 Tiere)" : "Daily 5"}</button>
              <button type="button" data-var="endless" aria-pressed="false">${de ? "Zufallsrunde" : "Random 5"}</button>
            </div>
            <strong id="s-meta" class="muted" style="font-size:14px;"></strong>
          </div>
          <p id="s-prompt" style="font-weight:700;font-size:16px;margin:0 0 10px;"></p>
          <svg id="s-svg" style="width:100%;height:auto;display:block;background:var(--surface-2);border:1px solid var(--line);border-radius:12px;"></svg>
          <div class="scale-controls">
            <label for="s-slider" style="font-weight:700;font-size:13.5px;">${de ? "Größe anpassen" : "Resize animal"}</label>
            <input type="range" id="s-slider" min="30" max="500" value="150" step="1" />
            <output id="s-slider-out" style="min-width:110px;text-align:right;font-weight:700;">?</output>
          </div>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px;">
            <button type="button" class="btn" id="s-lock">${de ? "Schätzung prüfen" : "Lock In Guess"}</button>
            <button type="button" class="btn" id="s-next" hidden>${de ? "Nächstes Tier →" : "Next Animal →"}</button>
          </div>
          <div id="s-feedback" class="quiz-feedback" hidden></div>
          <div id="s-summary" class="card" style="margin-top:14px;text-align:center;" hidden></div>
        </div>
      </section>

      <section class="card prose">
        <h2>${de ? "So funktioniert das Tiergrößen-Quiz" : "How the Animal Size Quiz Works"}</h2>
        <p>${de
          ? "Unser Gehirn verschätzt sich bei Tiergrößen ständig: Ein Elch ist viel schwerer als ein Grizzlybär, ein Jaguar schwerer als ein Gepard und ein Eisbär fast doppelt so schwer wie ein Inland-Grizzly. Im ersten Modus tritt jedes Paar mit realistischem Gewichtsunterschied (1,2× bis 4×) gegeneinander an."
          : "Humans are surprisingly bad at judging wildlife scale: a bull Moose outweighs a Grizzly Bear, a Jaguar outweighs a Cheetah, and a Polar Bear is nearly twice as heavy as an inland Grizzly. Mode 1 pairs species within a tricky 1.2×–4× weight range so every round is a real test."}</p>
        <p>${de
          ? "Im Modus „Maßstab treffen!“ skalierst du fünf Tiere neben einem 175 cm großen Menschen. Die Tages-Challenge zeigt allen Spielerinnen und Spielern heute genau dieselben fünf Tiere – perfekt zum Teilen."
          : "In Scale It!, drag the slider until the animal looks accurately sized beside a 175 cm (5 ft 9 in) human. The Daily 5 gives everyone the exact same five animals each calendar day, complete with a shareable emoji scorecard."}</p>
      </section>
    </main>
  `;
}

function renderCalculatorBody(lang, rootPrefix) {
  const de = lang === "de";
  const presets = [
    ["blue-whale", de ? "Blauwal" : "Blue Whale"],
    ["tyrannosaurus-rex", "T. rex"],
    ["african-bush-elephant", de ? "Elefant" : "Elephant"],
    ["giraffe", "Giraffe"],
    ["polar-bear", de ? "Eisbär" : "Polar Bear"],
    ["ostrich", de ? "Strauß" : "Ostrich"],
    ["bee-hummingbird", de ? "Bienenelfe" : "Bee Hummingbird"]
  ];
  return `
    <header class="site-header"><div class="wrap">
      <div class="muted" style="font-size:13px;margin-bottom:6px;"><a href="${rootPrefix}">${de ? "Tiergrößenvergleich" : "Animal Size"}</a> · ${de ? "Rechner" : "Calculator"}</div>
      <h1>${de ? "Wie viele von dir sind 1 Blauwal? (Mensch-Tier-Rechner)" : "How Many of You Equal a Blue Whale? (Human-to-Animal Calculator)"}</h1>
      <p class="lede">${de
        ? "Gib deine Größe, dein Gewicht und dein Sprinttempo ein – sieh dich maßstabsgetreu neben 112 Tieren, berechne Gewichts-Äquivalente und prüfe, welchen Wildtieren du davonlaufen könntest."
        : "Enter your height, weight, and running speed to stand to scale next to all 112 animals, see how many of you equal an Elephant or Blue Whale, and test which animals you could actually outrun."}</p>
    </div></header>
    <main id="main" class="wrap">
      <section class="panel">
        <div class="calc-grid">
          <div class="control">
            <label class="control-label" for="calc-h">${de ? "Deine Größe" : "Your Height"}</label>
            <input type="range" id="calc-h" min="100" max="215" value="175" step="1" />
            <output id="calc-h-out" style="font-weight:700;font-size:14px;">175 cm (5 ft 9 in)</output>
          </div>
          <div class="control">
            <label class="control-label" for="calc-w">${de ? "Dein Gewicht" : "Your Weight"}</label>
            <input type="range" id="calc-w" min="20" max="160" value="75" step="1" />
            <output id="calc-w-out" style="font-weight:700;font-size:14px;">75 kg (165 lb)</output>
          </div>
          <div class="control">
            <label class="control-label" for="calc-s">${de ? "Dein Sprinttempo" : "Your Sprint Speed"}</label>
            <input type="range" id="calc-s" min="8" max="45" value="22" step="1" />
            <output id="calc-s-out" style="font-weight:700;font-size:14px;">22 km/h (14 mph)</output>
          </div>
          <div class="control">
            <label class="control-label" for="calc-animal">${de ? "Vergleichstier" : "Compare With Animal"}</label>
            <select id="calc-animal" style="padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface-2);"></select>
          </div>
        </div>
        <div class="presets" style="margin-top:12px;">
          ${presets.map(([id, lbl]) => `<button type="button" data-calc-preset="${id}">${lbl}</button>`).join("")}
        </div>
      </section>

      <section class="stage-card">
        <div class="stage-meta">
          <span>${de ? "Du maßstabsgetreu neben deinem gewählten Tier" : "You drawn strictly to scale next to your chosen animal"}</span>
          <a class="btn-ghost" href="${rootPrefix}">${de ? "Im Größenvergleich öffnen →" : "Open full Size Tool →"}</a>
        </div>
        <svg id="calc-stage" viewBox="0 0 760 290" style="width:100%;height:auto;display:block;"></svg>
      </section>

      <section class="card">
        <h2>${de ? "Gewichts-Äquivalente: Wie viele von dir?" : "Weight Equivalents: How Many of You?"}</h2>
        <div class="ratio-grid" id="calc-equiv-grid"></div>
      </section>

      <section class="card">
        <h2>${de ? "Könntest du diesem Tier davonlaufen? (100-m-Sprint)" : "Could You Outrun It? (100 m Sprint Check)"}</h2>
        <p class="muted" style="margin:0 0 10px;font-size:13.5px;">${de
          ? "Ein durchschnittlicher Mensch sprintet etwa 22–24 km/h (14–15 mph), Usain Bolt erreichte 44,7 km/h (27,8 mph)."
          : "An average adult sprints ~22–24 km/h (14–15 mph), while Usain Bolt peaked at 44.7 km/h (27.8 mph)."}</p>
        <div class="table-wrap">
          <table class="specs">
            <thead><tr><th>${de ? "Tier" : "Animal"}</th><th>${de ? "Höchsttempo" : "Top Speed"}</th><th>${de ? "Ergebnis" : "Verdict"}</th><th>${de ? "Abstand auf 100 m" : "100 m Margin"}</th></tr></thead>
            <tbody id="calc-outrun-body"></tbody>
          </table>
        </div>
      </section>

      <section class="card prose">
        <h2>${de ? "Wie wir Mensch und Tier vergleichen" : "How the Human-to-Animal Scale Works"}</h2>
        <p>${de
          ? "Alle Berechnungen nutzen typische erwachsene Männchen-Mittelwerte aus unserem 112-Arten-Datensatz. Vierbeiner werden über die Schulterhöhe skaliert, aufrechte Tiere wie Giraffe oder Strauß über die Gesamthöhe und Wale, Haie sowie Reptilien über die Körperlänge."
          : "Every calculation uses typical wild adult male midpoints from our 112-species catalog. Quadrupeds scale by shoulder height, upright animals like giraffes and ostriches by total height, and marine or crawling giants by body length."}</p>
      </section>
    </main>
  `;
}

module.exports = { renderQuizBody, renderCalculatorBody };
