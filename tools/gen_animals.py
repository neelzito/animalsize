#!/usr/bin/env python3
"""Generate animal illustrations with Replicate (google/nano-banana-2-lite).

Usage:
  python3 tools/gen_animals.py --only grizzly-bear
  python3 tools/gen_animals.py --only grizzly-bear --posture standing
  python3 tools/gen_animals.py --all [--ref img/style-ref.png] [--dry-run]

Reads REPLICATE_API_TOKEN from the environment or .env in the project root.
Outputs raw PNGs to img/animals/raw/<key>.png (then run tools/process_images.py).
"""
import argparse, base64, json, mimetypes, os, re, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL = "google/nano-banana-2-lite"
RAW_DIR = os.path.join(ROOT, "img", "animals", "raw")

POSTURE_PROMPTS = {
    "shoulderHeight": "full side profile standing naturally on all four feet on a flat invisible ground line",
    "totalHeight": "full side profile standing upright in a natural alert posture",
    "standingHeight": "standing tall upright on its hind legs, facing three-quarters right, full body visible",
    "length": "full horizontal side profile stretched out cleanly from nose/snout to tail tip",
    "wingspan": "symmetrical top-down spread-wing flight silhouette showing full wingspan from tip to tip"
}


def token():
    t = os.environ.get("REPLICATE_API_TOKEN")
    if not t and os.path.exists(os.path.join(ROOT, ".env")):
        for line in open(os.path.join(ROOT, ".env")):
            m = re.match(r"\s*REPLICATE_API_TOKEN\s*=\s*['\"]?([^'\"\s]+)", line)
            if m:
                t = m.group(1)
    if not t:
        sys.exit("No REPLICATE_API_TOKEN found (env or .env).")
    return t


def api(method, url, body=None, extra=None):
    h = {"Authorization": f"Bearer {token()}", "Content-Type": "application/json", "User-Agent": "animalsize-tool/1.0"}
    h.update(extra or {})
    req = urllib.request.Request(url, method=method, headers=h,
                                 data=json.dumps(body).encode() if body else None)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode()[:500]}")


def data_uri(path):
    mime = mimetypes.guess_type(path)[0] or "image/png"
    return f"data:{mime};base64," + base64.b64encode(open(path, "rb").read()).decode()


def generate_one(animal, posture_key, posture_obj, tpl, refs, force=False, dry_run=False):
    key = animal["id"] if posture_key == "default" else f"{animal['id']}-{posture_key}"
    dest = os.path.join(RAW_DIR, f"{key}.png")
    if os.path.exists(dest) and not force:
        print(f"skip (exists): {key}")
        return

    metric = posture_obj.get("scaleMetric", "shoulderHeight")
    posture_desc = POSTURE_PROMPTS.get(metric, POSTURE_PROMPTS["shoulderHeight"])
    prompt = (tpl
              .replace("{NAME}", animal["name"])
              .replace("{LATIN}", animal.get("latin", ""))
              .replace("{POSTURE_DESC}", posture_desc))
    aspect = "16:9" if metric in ("length", "wingspan") else ("3:4" if metric == "standingHeight" else "4:3")

    if dry_run:
        print(f"[DRY RUN] {key} ({aspect}): {prompt[:140]}...")
        return

    inp = {"prompt": prompt, "aspect_ratio": aspect, "output_format": "png"}
    if refs:
        inp["image_input"] = [data_uri(os.path.join(ROOT, p)) for p in refs]

    pred = api("POST", f"https://api.replicate.com/v1/models/{MODEL}/predictions",
               {"input": inp}, {"Prefer": "wait=60"})
    while pred["status"] in ("starting", "processing"):
        time.sleep(2)
        pred = api("GET", pred["urls"]["get"])
    if pred["status"] != "succeeded":
        print(f"FAILED {key}: {pred.get('error')}", file=sys.stderr)
        return

    out = pred["output"]
    url = out[0] if isinstance(out, list) else out
    os.makedirs(RAW_DIR, exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "animalsize-tool/1.0"}), timeout=120) as r:
        open(dest, "wb").write(r.read())
    print(f"saved {dest} ({pred.get('metrics', {}).get('predict_time', '?')}s)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="single animal id")
    ap.add_argument("--posture", help="specific posture key (default: all postures for animal)")
    ap.add_argument("--all", action="store_true", help="generate all missing animals & postures")
    ap.add_argument("--ref", action="append", default=[], help="style reference image path")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    animals = json.load(open(os.path.join(ROOT, "content", "animals.json"), encoding="utf-8"))
    tpl = open(os.path.join(ROOT, "tools", "prompt-animal.txt"), encoding="utf-8").read().strip()

    targets = animals
    if args.only:
        targets = [a for a in animals if a["id"] == args.only]
        if not targets:
            sys.exit(f"Animal id not found: {args.only}")
    elif not args.all:
        sys.exit("Specify --only <id> or --all")

    for a in targets:
        for pk, pobj in a.get("postures", {}).items():
            if args.posture and pk != args.posture:
                continue
            generate_one(a, pk, pobj, tpl, args.ref, force=args.force, dry_run=args.dry_run)


if __name__ == "__main__":
    main()
