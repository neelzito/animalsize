// Explain my World prediction panel. Both comparison sites ship a local copy.
(function () {
  "use strict";
  const de = document.documentElement.lang === "de";
  const text = (en, german) => de ? german : en;
  const race = document.getElementById("race-go");
  const anchor = race ? race.parentElement : document.querySelector(".stage-card");
  const panel = document.createElement("details");
  panel.className = "guess";
  panel.hidden = true;
  panel.open = new URLSearchParams(location.search).get("guess") === "1";
  panel.innerHTML = '<summary><span></span></summary><div class="guess-body"><h2></h2><div class="guess-options"></div><div role="status"></div><div class="guess-scale" aria-hidden="true"></div><p></p></div>';
  anchor.before(panel);
  const title = panel.querySelector("h2");
  const options = panel.querySelector(".guess-options");
  const message = panel.querySelector('[role="status"]');
  const scale = panel.querySelector(".guess-scale");
  const prompt = panel.querySelector("p");
  panel.querySelector("summary span").textContent = race
    ? text("Pick a winner", "Tippe auf den Sieger")
    : text("Take a guess", "Was schätzt du?");
  let pick = null;
  let running = false;

  function reset() {
    pick = null;
    running = false;
    panel.classList.remove("solved");
    message.textContent = "";
    prompt.textContent = "";
    options.replaceChildren();
    scale.replaceChildren();
  }

  function show(question, labels, onPick) {
    reset();
    panel.hidden = labels.length < 2;
    if (panel.hidden) return;
    title.textContent = question;
    for (const [i, label] of labels.entries()) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        if (running) return;
        pick = i;
        for (const other of options.children) other.setAttribute("aria-pressed", String(other === button));
        onPick(i);
      });
      options.append(button);
    }
  }

  function reveal(correct, fact, next) {
    panel.classList.add("solved");
    const result = correct ? text("You got it!", "Richtig!") : text("Here’s what we found.", "Schau mal!");
    message.textContent = result + " " + fact;
    prompt.textContent = next;
  }

  // The top strip is the whole measure. Each full tile below is one unit.
  function showScale({whole, unit, ratio}) {
    if (ratio < 1 || ratio > 12) return;
    const label = document.createElement("strong");
    label.textContent = whole;
    const row = document.createElement("div");
    for (let i = 0; i < ratio; i++) {
      const tile = document.createElement("span");
      const fraction = Math.min(1, ratio - i);
      tile.style.flex = String(fraction) + " 1 0";
      if (fraction === 1) tile.textContent = i + 1;
      else tile.className = "partial";
      row.append(tile);
    }
    const caption = document.createElement("small");
    caption.textContent = text("Each full block = ", "Ein ganzer Block = ") + unit;
    scale.replaceChildren(label, row, caption);
  }

  window.challenge = {
    compare(question, choices, answer, fact, next, measurement) {
      show(question, choices, index => {
        reveal(index === answer, fact, next);
        if (measurement) showScale(measurement);
      });
    },
    clear() {
      reset();
      panel.hidden = true;
    },
    lineup(runners) {
      const names = [...new Set(runners.map(r => r.name))];
      show(text("Who will finish first?", "Wer kommt zuerst ins Ziel?"), names, () => {
        message.textContent = text("Now start the race to test your guess.", "Starte jetzt das Rennen und prüfe deinen Tipp.");
      });
    },
    start() {
      running = true;
      if (!panel.open) {
        pick = null;
        for (const button of options.children) button.setAttribute("aria-pressed", "false");
      }
      panel.classList.remove("solved");
      for (const button of options.children) button.disabled = true;
      message.textContent = pick === null ? "" : text("Watch the finish line…", "Achte auf die Ziellinie …");
      prompt.textContent = "";
    },
    finish(runners, timeKey, next) {
      running = false;
      panel.classList.add("solved");
      for (const button of options.children) button.disabled = false;
      if (pick === null) return;
      const best = Math.min(...runners.map(r => r[timeKey]));
      const winners = [...new Set(runners.filter(r => r[timeKey] === best).map(r => r.name))];
      const time = best.toLocaleString(de ? "de" : "en", {maximumFractionDigits: 2}) + " s";
      const names = winners.join(text(" and ", " und "));
      const label = winners.length > 1 ? text("Tie", "Gleichstand") : text("First place", "Erster Platz");
      reveal(winners.includes(options.children[pick].textContent), label + " · " + names + " · " + time + ".", next);
    }
  };
})();
