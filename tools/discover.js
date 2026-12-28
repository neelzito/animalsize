// Each card pairs an existing illustration with a ready-to-use activity.
const world = "https://www.explainmyworld.com/en/";
const dogs = "https://dogsizecomparison.com/";
const cards = {
  atlas: ["blue-whale", "Explain my World · Atlas", world + "apps/atlas/", "Follow a blue whale through the oceans in Atlas"],
  worksheet: ["blue-whale", "Print and play", world + "parents-teachers/#sheet-whale", "Measure a whale with buses and cars"],
  dinosaur: ["tyrannosaurus-rex", "Animal Size", "/?guess=1&a=tyrannosaurus-rex,african-bush-elephant", "Which weighed more, a T. rex or an elephant?"],
  fossils: ["tyrannosaurus-rex", "Print and play", world + "parents-teachers/#sheet-giants", "Read a dinosaur’s weight range"],
  whale: ["blue-whale", "Animal Size", "/?a=blue-whale&ref=school-bus", "How many school buses long is a blue whale?"],
  wolf: ["northwestern-wolf", "Animal Size", "/?a=great-dane,northwestern-wolf", "Is a Great Dane taller than a wolf?"],
  race: ["cheetah", "Animal Speed Race", "/speed/?a=greyhound,cheetah", "Can a Greyhound outrun a cheetah?"],
  breeds: ["great-dane", "Dog Size Comparison", dogs + "#b=chihuahua:m,great-dane:m", "How small is a Chihuahua next to a Great Dane?"],
  runners: ["greyhound", "Dog Size Comparison", dogs + "speed/?b=beagle,whippet,greyhound&x=none", "How fast is a Greyhound next to a Whippet and a Beagle?"],
  story: ["northwestern-wolf", "Explain my World", world + "knowledge/how-wolves-became-dogs/", "How did wolves become dogs?"],
  giants: ["giraffe", "Animal Size", "/?a=giraffe,african-bush-elephant", "Which stands taller, a giraffe or an elephant?"],
  posters: ["ostrich", "Animal Size · Posters", "/posters/", "Download to-scale animal posters & wildlife lineups"],
  quiz: ["polar-bear", "Animal Size · Quiz", "/quiz/", "Play the Daily Animal Size & Scale Challenge"],
  lineup: ["african-bush-elephant", "Animal Size · Lineup", "/lineup/", "Walk past every animal, from smallest to largest"],
  calc: ["blue-whale", "Animal Size · Calculator", "/calculators/human-scale/", "How many of you equal a Blue Whale?"]
};
const journeys = {
  "/lineup/": ["quiz", "calc", "posters", "whale"],
  "/": ["lineup", "quiz", "calc", "posters", "whale", "race", "breeds", "worksheet", "dinosaur", "atlas"],
  "/speed/": ["runners", "wolf"],
  "blue-whale": ["whale", "worksheet", "atlas"],
  "tyrannosaurus-rex": ["dinosaur", "fossils"],
  "northwestern-wolf": ["wolf", "story"],
  "great-dane": ["wolf", "breeds", "story"],
  greyhound: ["race", "runners"],
  cheetah: ["race"],
  giraffe: ["giants"],
  "african-bush-elephant": ["giants", "dinosaur"]
};
// The ten animals in Explain my World's Prehistoric Giants tool, with the
// living animal it shows them next to by default
const prehistoric = {
  argentinosaurus: ["Argentinosaurus", "blue-whale"],
  spinosaurus: ["Spinosaurus", "saltwater-crocodile"],
  velociraptor: ["Velociraptor", "human"],
  "tyrannosaurus-rex": ["T. rex", "african-bush-elephant"],
  triceratops: ["Triceratops", "white-rhinoceros"],
  quetzalcoatlus: ["Quetzalcoatlus", "giraffe"],
  titanoboa: ["Titanoboa", "reticulated-python"],
  megalodon: ["Megalodon", "great-white-shark"],
  smilodon: ["Smilodon", "african-lion"],
  "woolly-mammoth": ["the woolly mammoth", "asian-elephant"]
};
const partners = new Set(["human", "school-bus", "african-bush-elephant", "asian-elephant", "giraffe", "white-rhinoceros", "african-lion", "saltwater-crocodile", "reticulated-python", "great-white-shark", "blue-whale", "ostrich", "wandering-albatross"]);
function timeCard(id, other) {
  const [name, partner] = prehistoric[id];
  const b = partners.has(other) ? other : partner;
  return [id, "Explain my World · Prehistoric Giants", world + "tools/prehistoric/?a=" + id + "&b=" + b, "When did " + name + " live?"];
}

const atlas = {
  africa: ["Africa", "giraffe", "african-bush-elephant", "cheetah", "african-lion", "plains-zebra", "ostrich", "african-wild-dog"],
  asia: ["Asia", "giant-panda", "asian-elephant", "bengal-tiger", "snow-leopard"],
  europe: ["Europe", "red-fox", "eurasian-lynx"],
  "north-america": ["North America", "american-bison", "moose", "northwestern-wolf", "grizzly-bear"],
  "south-america": ["South America", "capybara", "jaguar", "green-anaconda"],
  oceania: ["Oceania", "red-kangaroo", "southern-cassowary"],
  antarctica: ["Antarctica", "emperor-penguin", "gentoo-penguin"]
};

// key is "/", "/speed/", an animal id, or "a-vs-b" for a matchup page
module.exports = function discover(key, pair = []) {
  const links = (journeys[key] || []).map(id => cards[id]);
  if (prehistoric[key]) links.unshift(timeCard(key));
  const [a, b] = pair;
  for (const [id, other] of [[a, b], [b, a]]) if (prehistoric[id]) links.push(timeCard(id, other));
  for (const [slug, [name, ...ids]] of Object.entries(atlas)) {
    if (ids.includes(key)) links.push([key, "Explain my World · Atlas", world + "explore/atlas/" + slug + "/", "Explore " + name + " on the map"]);
  }
  if (!links.length) return "";
  return `<section class="discover"><h2>Keep exploring</h2><div>
    ${links.map(([image, site, url, title]) => `<a${url.startsWith("/") && url.includes("?") ? ' rel="nofollow"' : ""} href="${url.replaceAll("&", "&amp;")}">
      <img src="/img/animals/thumb/${image}.webp" width="90" height="72" loading="lazy" alt="">
      <span><small>${site}</small>${title} →</span></a>`).join("\n    ")}
  </div></section>`;
};
