#!/usr/bin/env python3
"""Render 1200x630 Open Graph preview cards into img/og/ for animals and matchups.

Uses Pillow; tracks content hashes in img/og/manifest.json so unchanged cards are skipped.
If transparent WebP cutouts exist in img/animals/web/, composites them to scale;
otherwise renders clean editorial typography cards.
"""
import hashlib, json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OG_DIR = os.path.join(ROOT, "img", "og")
WEB_DIR = os.path.join(ROOT, "img", "animals", "web")
MANIFEST_PATH = os.path.join(OG_DIR, "manifest.json")

BG = (246, 244, 239)
INK = (28, 29, 26)
INK2 = (85, 87, 79)
ACCENT = (38, 107, 78)
LINE = (225, 222, 212)


def load_font(size, bold=False):
    candidates = [
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def render_card(out_path, title, subtitle, animal_ids):
    im = Image.new("RGB", (1200, 630), BG)
    draw = ImageDraw.Draw(im)
    f_brand = load_font(26, bold=True)
    f_title = load_font(56, bold=True)
    f_sub = load_font(28, bold=False)

    draw.text((64, 48), "animalsize.com", fill=ACCENT, font=f_brand)
    draw.text((64, 102), title, fill=INK, font=f_title)
    draw.text((64, 178), subtitle, fill=INK2, font=f_sub)
    draw.line([(64, 540), (1136, 540)], fill=LINE, width=3)

    # Composite cutouts if available
    slots = len(animal_ids)
    if slots:
        slot_w = int(1040 / slots)
        for i, aid in enumerate(animal_ids):
            p = os.path.join(WEB_DIR, f"{aid}.webp")
            if os.path.exists(p):
                art = Image.open(p).convert("RGBA")
                art.thumbnail((slot_w - 40, 290), Image.Resampling.LANCZOS)
                cx = 80 + i * slot_w + (slot_w - art.width) // 2
                cy = 536 - art.height
                im.paste(art, (cx, cy), art)

    os.makedirs(OG_DIR, exist_ok=True)
    im.save(out_path, "PNG", optimize=True)


def main():
    animals = json.load(open(os.path.join(ROOT, "content", "animals.json"), encoding="utf-8"))
    comparisons = json.load(open(os.path.join(ROOT, "content", "comparisons.json"), encoding="utf-8"))
    collections_path = os.path.join(ROOT, "content", "collections.json")
    collections = json.load(open(collections_path, encoding="utf-8")) if os.path.exists(collections_path) else []
    guides_path = os.path.join(ROOT, "content", "guides.json")
    guides = json.load(open(guides_path, encoding="utf-8")) if os.path.exists(guides_path) else []
    by_id = {a["id"]: a for a in animals}
    manifest = json.load(open(MANIFEST_PATH, encoding="utf-8")) if os.path.exists(MANIFEST_PATH) else {}

    jobs = [
        ("home", f"Animal Size Comparison ({len(animals)} Species)", "Compare wild & prehistoric animals side by side, drawn to scale", ["african-bush-elephant", "giraffe", "polar-bear", "tyrannosaurus-rex"])
    ]
    jobs.append(("lineup", f"{len(animals)} Animals in One Line", "From smallest to largest, all drawn to the same scale", ["bee-hummingbird", "african-lion", "giraffe", "blue-whale"]))
    for a in animals:
        key = f"animal-{a['id']}"
        jobs.append((key, a["name"], f"{a['groupLabel']} · {a['region']}", [a["id"]]))
    for c in comparisons:
        if c["a"] in by_id and c["b"] in by_id:
            A, B = by_id[c["a"]], by_id[c["b"]]
            key = f"compare-{c['a']}-vs-{c['b']}"
            jobs.append((key, f"{A['name']} vs. {B['name']}", "Side-by-side size, weight & speed comparison", [c["a"], c["b"]]))
    for col in collections:
        entries = []
        if col.get("layout") == "vs-lineup":
            for p in col.get("pairs", []):
                entries.extend([p["left"]["id"], p["right"]["id"]])
        else:
            entries = [it["id"] for it in col.get("items", [])]
        ids = [eid for eid in entries if eid in by_id][:4]
        jobs.append((f"poster-{col['slug']}", col["title"], f"{col.get('tag', 'Poster')} · animalsize.com", ids))
    by_group = {}
    for a in animals:
        by_group.setdefault(a["group"], {"label": a["groupLabel"], "ids": []})["ids"].append(a["id"])
    for gslug, ginfo in by_group.items():
        jobs.append((f"group-{gslug}", f"{ginfo['label']} Size Comparison", f"All {len(ginfo['ids'])} {ginfo['label']} drawn to scale", ginfo["ids"][:4]))
    for gd in guides:
        h_ids = [it["id"] if isinstance(it, dict) else it for it in gd.get("heroAnimals", [])]
        ids = [eid for eid in h_ids if eid in by_id][:4]
        jobs.append((f"guide-{gd['slug']}", gd["h1"], f"{gd.get('tag', 'Size Guide')} · animalsize.com", ids))

    rendered = 0
    for key, title, sub, ids in jobs:
        sig = hashlib.sha256(f"{title}|{sub}|{ids}".encode()).hexdigest()[:12]
        out = os.path.join(OG_DIR, f"{key}.png")
        if manifest.get(key) == sig and os.path.exists(out):
            continue
        render_card(out, title, sub, ids)
        manifest[key] = sig
        rendered += 1

    os.makedirs(OG_DIR, exist_ok=True)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, sort_keys=True)
        f.write("\n")
    print(f"OG cards: {rendered} rendered, {len(jobs) - rendered} up to date.")


if __name__ == "__main__":
    main()
