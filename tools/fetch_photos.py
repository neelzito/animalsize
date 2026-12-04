#!/usr/bin/env python3
"""Fetch free-licensed Wikimedia Commons lead photos for animal profile pages.

Usage:
  python3 tools/fetch_photos.py grizzly-bear polar-bear
  python3 tools/fetch_photos.py --all [--force]

Saves img/photos/<id>.webp (max 800px wide) and updates content/photos.json with
required attribution (photographer, license, Commons URL).
"""
import argparse, json, os, re, sys, time, urllib.parse, urllib.request
from io import BytesIO
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTO_DIR = os.path.join(ROOT, "img", "photos")
CREDITS_PATH = os.path.join(ROOT, "content", "photos.json")
UA = "animalsize.com photo fetcher/1.0 (https://animalsize.com)"
ALLOWED = ("cc0", "public domain", "pd", "cc by", "cc-by", "gfdl", "gpl", "fal")


def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def clean_html(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s or "")).strip()


def fetch_for_animal(animal):
    title = animal.get("wiki") or animal["name"]
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "redirects": 1,
        "titles": title, "prop": "pageimages", "piprop": "name|original"
    })
    data = get_json(f"https://en.wikipedia.org/w/api.php?{q}")
    pages = data.get("query", {}).get("pages", {})
    page = next(iter(pages.values()), {})
    fname = page.get("pageimage")
    if not fname:
        return None

    q2 = urllib.parse.urlencode({
        "action": "query", "format": "json",
        "titles": f"File:{fname}", "prop": "imageinfo",
        "iiprop": "url|extmetadata", "iiurlwidth": 800
    })
    info_data = get_json(f"https://commons.wikimedia.org/w/api.php?{q2}")
    ipage = next(iter(info_data.get("query", {}).get("pages", {}).values()), {})
    ii = (ipage.get("imageinfo") or [{}])[0]
    meta = ii.get("extmetadata") or {}
    lic = clean_html((meta.get("LicenseShortName") or {}).get("value", ""))
    if not any(tok in lic.lower() for tok in ALLOWED):
        print(f"skip license ({lic}): {animal['id']}")
        return None

    img_url = ii.get("thumburl") or ii.get("url")
    if not img_url:
        return None

    req = urllib.request.Request(img_url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=40) as r:
        im = Image.open(BytesIO(r.read())).convert("RGB")
    if im.width > 800:
        im = im.resize((800, round(im.height * 800 / im.width)), Image.Resampling.LANCZOS)
    os.makedirs(PHOTO_DIR, exist_ok=True)
    im.save(os.path.join(PHOTO_DIR, f"{animal['id']}.webp"), "WEBP", quality=84, method=6)

    artist = clean_html((meta.get("Artist") or {}).get("value", "")) or "Wikimedia Commons"
    return {
        "file": f"img/photos/{animal['id']}.webp",
        "artist": artist,
        "license": lic,
        "url": ii.get("descriptionurl") or f"https://commons.wikimedia.org/wiki/File:{urllib.parse.quote(fname)}"
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    animals = json.load(open(os.path.join(ROOT, "content", "animals.json"), encoding="utf-8"))
    credits = json.load(open(CREDITS_PATH, encoding="utf-8")) if os.path.exists(CREDITS_PATH) else {}

    targets = [a for a in animals if args.all or a["id"] in set(args.ids)]
    for a in targets:
        if a["id"] in credits and not args.force:
            continue
        try:
            res = fetch_for_animal(a)
            if res:
                credits[a["id"]] = res
                print(f"fetched {a['id']} ({res['license']})")
        except Exception as e:
            print(f"error {a['id']}: {e}", file=sys.stderr)
        time.sleep(0.6)

    with open(CREDITS_PATH, "w", encoding="utf-8") as f:
        json.dump(credits, f, indent=2, sort_keys=True)
        f.write("\n")


if __name__ == "__main__":
    main()
