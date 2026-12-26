#!/usr/bin/env python3
"""
Export web assets for the KAYCEI landing page.

Reads the transparent cut-out masters produced by the catalogue pipeline
(Bag_catalog_pictures/02_cutout) and writes them into /public under the
naming convention the site expects:

    public/bags/bag-{slug}-front.png
    public/bags/bag-{slug}-chain.png     (only where a real close-up exists)
    public/charms/charm-{slug}.png

Also writes public/asset-manifest.json, which records every expected asset,
whether it is present, its intrinsic size, the measured hang point (the pivot
the pendulum swings from) and the catalogue's resolution grade.

Usage:  python3 scripts/export-assets.py
"""

from __future__ import annotations

import json
import pathlib
import sys

try:
    import numpy as np
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit("Needs Pillow + numpy. Try: /tmp/claude-501/catalogenv/bin/python scripts/export-assets.py")

ROOT = pathlib.Path(__file__).resolve().parent.parent
CATALOG_DIR = ROOT / "Bag_catalog_pictures"
CATALOG = CATALOG_DIR / "catalog.json"
NAMING = ROOT / "scripts" / "naming.json"
PUBLIC = ROOT / "public"

# Longest edge for the front cut-outs. Big enough for a 1.6x chain-beat scale
# on a 2x display without visible softening, small enough to stay under budget.
FRONT_MAX = 1400
CHAIN_MAX = 1200
ALPHA_FLOOR = 40  # alpha below this counts as empty when measuring


def load() -> tuple[dict, dict]:
    if not CATALOG.exists():
        sys.exit(f"catalogue manifest missing: {CATALOG}")
    return json.loads(CATALOG.read_text()), json.loads(NAMING.read_text())


def hang_point(img: Image.Image) -> list[float]:
    """Normalised (x, y) of the topmost opaque run's centre.

    For a bag photographed with its handles up, that is the crown of the
    handle arch, which is exactly where a strap would be hooked. The chapter
    timeline uses it as the pendulum pivot and as the origin of the colour
    clip-path expansion.
    """
    alpha = np.array(img.split()[-1])
    rows = np.nonzero((alpha > ALPHA_FLOOR).any(axis=1))[0]
    if not len(rows):
        return [0.5, 0.0]
    top = int(rows[0])
    # Average over a thin band so one stray pixel cannot drag the pivot.
    band = alpha[top : min(top + 12, alpha.shape[0])]
    cols = np.nonzero((band > ALPHA_FLOOR).any(axis=0))[0]
    cx = float((cols.min() + cols.max()) / 2 / img.width) if len(cols) else 0.5
    return [round(cx, 4), round(top / img.height, 4)]


def fit(img: Image.Image, longest: int) -> Image.Image:
    if max(img.size) <= longest:
        return img
    out = img.copy()
    out.thumbnail((longest, longest), Image.LANCZOS)
    return out


def write_png(img: Image.Image, dest: pathlib.Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest, "PNG", optimize=True)


def main() -> None:
    catalog, naming = load()
    by_sku = {p["sku"]: p for p in catalog["products"]}
    manifest: dict = {"generated": catalog.get("generated"), "bags": [], "charms": [], "missing": []}

    for kind, entries in (("bags", naming["bags"]), ("charms", naming["charms"])):
        for entry in entries:
            sku, slug = entry["sku"], entry["slug"]
            product = by_sku.get(sku)
            if product is None:
                manifest["missing"].append({"sku": sku, "slug": slug, "reason": "not in catalog.json"})
                continue

            master_rel = product.get("cutoutMaster")
            if not master_rel:
                manifest["missing"].append(
                    {"sku": sku, "slug": slug, "reason": "no transparent cut-out master (lifestyle-only shot)"}
                )
                continue

            master = CATALOG_DIR / master_rel
            if not master.exists():
                manifest["missing"].append({"sku": sku, "slug": slug, "reason": f"master not on disk: {master_rel}"})
                continue

            src = Image.open(master).convert("RGBA")
            pivot = hang_point(src)
            front = fit(src, FRONT_MAX)

            record = {
                "sku": sku,
                "slug": slug,
                "name": product["name"],
                "colour": product["colour"],
                "line": product.get("line", "puffer"),
                "accentHex": product.get("accentHex"),
                "resolutionGrade": product["resolutionGrade"],
                "hangPoint": pivot,
                "intrinsic": list(front.size),
            }

            if kind == "bags":
                write_png(front, PUBLIC / "bags" / f"bag-{slug}-front.png")
                record["front"] = f"/bags/bag-{slug}-front.png"

                crop = entry.get("chainCrop")
                if crop:
                    w, h = src.size
                    box = (int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h))
                    close = src.crop(box)
                    # Upscale a touch so the chain beat can push past 1.4x without mush.
                    scale = min(2.0, CHAIN_MAX / max(close.size))
                    if scale > 1:
                        close = close.resize(
                            (int(close.width * scale), int(close.height * scale)), Image.LANCZOS
                        )
                    write_png(fit(close, CHAIN_MAX), PUBLIC / "bags" / f"bag-{slug}-chain.png")
                    record["chain"] = f"/bags/bag-{slug}-chain.png"
                else:
                    record["chain"] = None
                    record["chainFallback"] = "css-crop"  # see BagChapter.tsx
                manifest["bags"].append(record)
            else:
                write_png(front, PUBLIC / "charms" / f"charm-{slug}.png")
                record["front"] = f"/charms/charm-{slug}.png"
                manifest["charms"].append(record)

    # Written into data/ so the site can import it at build time and keep the
    # measured hang points in exactly one place.
    out = ROOT / "data" / "asset-manifest.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(manifest, indent=2) + "\n")

    chain_real = sum(1 for b in manifest["bags"] if b.get("chain"))
    print(f"bags            {len(manifest['bags'])}")
    print(f"  chain assets  {chain_real} real, {len(manifest['bags']) - chain_real} on CSS-crop fallback")
    print(f"charms          {len(manifest['charms'])}")
    if manifest["missing"]:
        print(f"missing         {len(manifest['missing'])}")
        for m in manifest["missing"]:
            print(f"  - {m['sku']:12} {m['slug']:20} {m['reason']}")
    reshoot = [b["slug"] for b in manifest["bags"] if b["resolutionGrade"] == "reshoot"]
    if reshoot:
        print(f"\nreshoot grade   {len(reshoot)} bags are upscaled from grid screenshots:")
        print("                " + ", ".join(reshoot))


if __name__ == "__main__":
    main()
