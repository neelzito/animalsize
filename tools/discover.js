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
  giants: ["giraffe", "Animal Size", "/?a=giraffe,african-bush-elephant", "Which stands taller, a giraffe or an elephant?"]
};
const journeys = {
  "/": ["whale", "race", "breeds", "worksheet", "dinosaur", "atlas"],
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
const atlas = {
  africa: ["Africa", "giraffe", "african-bush-elephant", "cheetah", "african-lion", "plains-zebra", "ostrich", "african-wild-dog"],
  asia: ["Asia", "giant-panda", "asian-elephant", "bengal-tiger", "snow-leopard"],
  europe: ["Europe", "red-fox", "eurasian-lynx"],
  "north-america": ["North America", "american-bison", "moose", "northwestern-wolf", "grizzly-bear"],
  "south-america": ["South America", "capybara", "jaguar", "green-anaconda"],
  oceania: ["Oceania", "red-kangaroo", "southern-cassowary"],
  antarctica: ["Antarctica", "emperor-penguin", "gentoo-penguin"]
};

module.exports = function discover(key) {
  const links = (journeys[key] || []).map(id => cards[id]);
  for (const [slug, [name, ...ids]] of Object.entries(atlas)) {
    if (ids.includes(key)) links.push([key, "Explain my World · Atlas", world + "explore/atlas/" + slug + "/", "Explore " + name + " on the map"]);
  }
  if (!links.length) return "";
  return `<section class="discover"><h2>Keep exploring</h2><div>
    ${links.map(([image, site, url, title]) => `<a href="${url.replaceAll("&", "&amp;")}">
      <img src="/img/animals/thumb/${image}.webp" width="90" height="72" loading="lazy" alt="">
      <span><small>${site}</small>${title} →</span></a>`).join("\n    ")}
  </div></section>`;
};
