#!/usr/bin/env python3
"""
End-to-end: Google Drive -> catalogue renditions -> site assets.

Pulls new images from the Drive folder, reads their metadata off the filename,
registers them in the catalogue cut plan, renders every treatment, and exports
the web assets the storefront reads.

    .venv/bin/python scripts/sync-catalog.py --dry-run    # show what would happen
    .venv/bin/python scripts/sync-catalog.py              # run it
    .venv/bin/python scripts/sync-catalog.py --skip-drive # process local files only

Use .venv/bin/python: the render stage needs rembg, which system Python lacks.

Each stage is skippable so a failed run can be resumed rather than restarted.
New SKUs land in catalog.json; promoting one onto the page still needs an
entry in scripts/naming.json and a COPY block in data/bags.ts, and the run
prints the stub for both.
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
CATALOG_DIR = ROOT / "Bag_catalog_pictures"
SOURCE_DIR = CATALOG_DIR / "00_source"
SPLIT_DIR = CATALOG_DIR / "01_split"
TOOLS_DIR = CATALOG_DIR / "tools"
CUTS = TOOLS_DIR / "cuts.json"
NAMING = SCRIPTS / "naming.json"

# parse-filename.py is not an importable module name, so load it by path.
_spec = importlib.util.spec_from_file_location("parse_filename", SCRIPTS / "parse-filename.py")
_pf = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_pf)


def run(cmd: list[str], label: str) -> None:
    print(f"\n--- {label} ---")
    result = subprocess.run(cmd, cwd=ROOT)
    if result.returncode != 0:
        sys.exit(f"{label} failed (exit {result.returncode})")


def drive_sync(args: argparse.Namespace) -> None:
    cmd = [sys.executable, str(SCRIPTS / "gdrive-sync.py")]
    if args.dry_run:
        cmd.append("--dry-run")
    run(cmd, "1. Drive sync")


def collect_new(args: argparse.Namespace) -> list[dict]:
    """Parse every source image, keeping those not already in the cut plan."""
    plan = json.loads(CUTS.read_text()) if CUTS.exists() else []
    known = {c["id"].upper() for c in plan}
    # Sources already cut are silent: the pre-convention WhatsApp set would
    # otherwise warn on every run forever.
    done = {c["src"] for c in plan if c.get("src")}

    found, skipped = [], []
    for path in sorted(SOURCE_DIR.iterdir()) if SOURCE_DIR.exists() else []:
        if not path.is_file() or path.name in done:
            continue
        meta = _pf.parse(path.name)
        if meta is None:
            skipped.append((path.name, "filename does not match the convention"))
            continue
        if "errors" in meta:
            skipped.append((path.name, "; ".join(meta["errors"])))
            continue
        if meta["sku"] in known:
            continue
        meta["path"] = path
        found.append(meta)

    print(f"\n--- 2. Metadata ---")
    for meta in found:
        print(f"  NEW   {meta['sku']:14} {meta['line']:10} {meta['colour']:18} {meta['shotType']}")
    for name, why in skipped:
        print(f"  SKIP  {name} — {why}")
    if not found:
        print("  no new products")
    return found


def register(found: list[dict], args: argparse.Namespace) -> None:
    """Add a full-frame cut for each new image and stage it into 01_split."""
    from PIL import Image

    cuts = json.loads(CUTS.read_text()) if CUTS.exists() else []

    print(f"\n--- 3. Cut plan ---")
    for meta in found:
        with Image.open(meta["path"]) as im:
            w, h = im.size

        cuts.append({
            "id": meta["sku"],
            "kind": meta["shotType"],
            "line": meta["line"],
            "color": meta["colour"],
            "name": meta["name"],
            "src": meta["path"].name,
            "box": [0, 0, w, h],
            "w": w,
            "h": h,
        })
        print(f"  {meta['sku']:14} full frame {w}x{h}")

        if not args.dry_run:
            SPLIT_DIR.mkdir(parents=True, exist_ok=True)
            dest = SPLIT_DIR / f"{meta['sku']}.png"
            with Image.open(meta["path"]) as im:
                im.convert("RGB").save(dest, "PNG")

    if args.dry_run:
        print(f"  --dry-run: cuts.json unchanged ({len(found)} entries withheld)")
        return
    CUTS.write_text(json.dumps(cuts, indent=1) + "\n")
    print(f"  wrote {len(found)} entries -> {CUTS.relative_to(ROOT)}")


def render(found: list[dict], args: argparse.Namespace) -> None:
    skus = ",".join(m["sku"] for m in found)
    cmd = [args.python, str(TOOLS_DIR / "batch.py"), "--only", skus]
    run(cmd, "4. Render treatments")


def export(args: argparse.Namespace) -> None:
    run([args.python, str(SCRIPTS / "export-assets.py")], "5. Export web assets")


def report(found: list[dict]) -> None:
    """Print the hand-written bits a new SKU still needs."""
    naming = json.loads(NAMING.read_text())
    mapped = {b["sku"] for b in naming["bags"]} | {c["sku"] for c in naming["charms"]}
    unmapped = [m for m in found if m["sku"] not in mapped]
    if not unmapped:
        return

    print(f"\n--- 6. Still needs a human ---")
    print(f"{len(unmapped)} new SKU(s) are in catalog.json but not yet on the page.")
    print(f"\nAdd to {NAMING.relative_to(ROOT)}:")
    for m in unmapped:
        bucket = "charms" if m["line"] == "fungoofun" else "bags"
        print(f'  ({bucket})  {{ "sku": "{m["sku"]}", "slug": "{_pf.slugify(m["colour"])}" }},')

    print("\nThen add a COPY block per bag in data/bags.ts (chapter: false to start).")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dry-run", action="store_true", help="report without writing or rendering")
    ap.add_argument("--skip-drive", action="store_true", help="process local files only")
    ap.add_argument("--skip-render", action="store_true", help="stop before the slow render stage")
    ap.add_argument("--python", default=sys.executable, help="interpreter with rembg installed")
    args = ap.parse_args()

    if not args.skip_drive:
        drive_sync(args)
    else:
        print("--- 1. Drive sync (skipped) ---")

    found = collect_new(args)
    if not found:
        print("\nNothing to do.")
        return

    register(found, args)

    if args.dry_run:
        print(f"\n--dry-run: would render and export {len(found)} product(s)")
        return

    if args.skip_render:
        print("\n--- 4-5. Render and export (skipped) ---")
    else:
        render(found, args)
        export(args)

    report(found)
    print(f"\nDone: {len(found)} product(s) through the pipeline.")


if __name__ == "__main__":
    main()
