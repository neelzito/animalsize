# animalsize.com

Interactive, to-scale animal size & 3-domain speed comparison web app (sister project to `dogsizecomparison.com`).

## Structure

- `tools/home.html` (generates `index.html`) + `js/app.js` — Main interactive **Animal Size Comparison** tool (multi-axis scaling, posture toggles, reference objects, verified records, weight-ratio visualizer).
- `speed/index.html` + `js/race.js` — **3-Domain Speed Race Simulator** (Land / Air / Water / All-Terrain; 100 m Burst, 1 km Endurance, and Body-Lengths/sec modes).
- `lineup/index.html` + `js/lineup.js` — **Lineup**: every animal on one ground line, smallest to largest, with a view that zooms out (built by `tools/lineup.js`, German at `/de/groessenreihe/`).
- `content/animals.json` — Master dataset of animals (dimensions, postures, records, speeds, bite force, lifespan).
- `content/references.json` — Real-world scale anchors (Human, Car, School Bus, Doorway, Basketball, Human Hand).
- `content/comparisons.json` — Curated head-to-head `/compare/<a-vs-b>/` matchup pages.
- `js/animal-renderer.js` — Vector SVG silhouette renderer used for instant local preview and as fallback before raster WebP illustrations are generated.
- `tools/build_site.js` — Zero-dependency Node static site generator.

## Explain my World branding

Edit the shared navigation and footer in `tools/build_site.js`, including for the homepage. Run the build after template changes. The star in `img/star.svg` and the licensed typefaces in `fonts/` are local copies from Explain my World. The palette and layout live in `css/styles.css`.

## Build & Preview Locally

```bash
node tools/build_site.js
python3 -m http.server 8080
```

Then open `http://localhost:8080/` in your browser.

## Generating Real Illustrations, Photos & OG Cards

Set up a Python venv once (`python3 -m venv .venv && .venv/bin/pip install -r tools/requirements.txt`), then:

```bash
# 1. Generate illustrations via Replicate (reads REPLICATE_API_TOKEN from .env)
python3 tools/gen_animals.py --only grizzly-bear
# Or generate all missing animals + postures:
python3 tools/gen_animals.py --all

# 2. Cut out white backgrounds -> img/animals/web/*.webp & update js/animal-images.js
.venv/bin/python tools/process_images.py

# 3. Fetch free-licensed Wikimedia Commons photos + credits -> content/photos.json
.venv/bin/python tools/fetch_photos.py --all

# 4. Render 1200x630 Open Graph preview cards -> img/og/
.venv/bin/python tools/build_og.py

# 5. Rebuild HTML pages
node tools/build_site.js
```

## Hand-Written Animal Notes

Drop optional Markdown files into `content/animals/<id>.md` (see `content/animals/grizzly-bear.md` and `blue-whale.md`) and run `node tools/build_site.js`.

## Moving to Its Own Repository

This folder is completely self-contained. When ready, move `animalsize/` to `MILIVON/Projects/animalsize` and run `git init`.

## Explain my World comparison library

Animal Size owns its animal measurements and illustrations. The shared importer
in the apps checkout reads those files. Its public export refreshes
`content/search-names.json` with German and available Traditional Chinese names.
The site build adds those search terms to the browser data without changing the
English records. Rebuild with `node tools/build_site.js` after refreshing the
snapshot. No sibling repository is required for the website build.
