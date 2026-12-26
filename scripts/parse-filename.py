#!/usr/bin/env python3
"""
Parse a Kaycee catalog image filename into structured metadata.

Convention:  {SKU}_{line}_{colour}_{shotType}.{ext}

    PTB-BLU-01_puffer_SkyBlue_product.jpg
    FGF-NEW-02_fungoofun_LemonYellow_lifestyle.png
    DDH-003_home_CognacBrown_lifestyle.jpeg

SKU          alphanumeric + hyphens        PTB-BLU-01
line         puffer | fungoofun | home
colour       PascalCase, no spaces         ScarletRed, IvoryCream
shotType     product | lifestyle

Usage:
    python3 scripts/parse-filename.py PTB-BLU-01_puffer_SkyBlue_product.jpg
    python3 scripts/parse-filename.py --batch file1.jpg file2.png
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

VALID_LINES = {"puffer", "fungoofun", "home", "kids"}
VALID_SHOT_TYPES = {"product", "lifestyle"}
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}

PATTERN = re.compile(
    r"^(?P<sku>[A-Za-z0-9][-A-Za-z0-9]*)_(?P<line>[a-z]+)_(?P<colour>[A-Za-z]+)_(?P<shotType>[a-z]+)$"
)


def split_pascal(s: str) -> str:
    """ScarletRed -> Scarlet Red, IvoryCream -> Ivory Cream."""
    return re.sub(r"(?<=[a-z])(?=[A-Z])", " ", s)


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def auto_name(sku: str, line: str, colour: str, shot_type: str) -> str:
    """Generate a placeholder product name from metadata."""
    prefix_map = {
        "PTB": "Puffer Bag",
        "PBP": "Puffer Backpack",
        "FGF": "FunGooFun Accessory",
        "DDH": "Home & Living Item",
    }
    prefix = sku.split("-")[0].upper()
    base = prefix_map.get(prefix, "Product")
    return f"{base} ({colour})"


def parse(filename: str) -> dict | None:
    """Parse a single filename. Returns a metadata dict or None on failure."""
    stem = Path(filename).stem
    ext = Path(filename).suffix.lower()

    if ext not in IMAGE_EXTS:
        return None

    m = PATTERN.match(stem)
    if not m:
        return None

    sku = m.group("sku").upper()
    line = m.group("line").lower()
    colour_raw = m.group("colour")
    shot_type = m.group("shotType").lower()

    errors = []
    if line not in VALID_LINES:
        errors.append(f"unknown line '{line}', expected one of {sorted(VALID_LINES)}")
    if shot_type not in VALID_SHOT_TYPES:
        errors.append(f"unknown shotType '{shot_type}', expected one of {sorted(VALID_SHOT_TYPES)}")

    if errors:
        return {"filename": filename, "errors": errors}

    colour = split_pascal(colour_raw)
    name = auto_name(sku, line, colour, shot_type)

    return {
        "filename": filename,
        "sku": sku,
        "name": name,
        "slug": slugify(f"{sku}-{name}"),
        "line": line,
        "colour": colour,
        "shotType": shot_type,
    }


def main() -> None:
    args = sys.argv[1:]
    if not args or args == ["--help"]:
        print(__doc__.strip())
        sys.exit(0)

    batch = "--batch" in args
    filenames = [a for a in args if a != "--batch"]

    results = []
    for fn in filenames:
        basename = os.path.basename(fn)
        parsed = parse(basename)
        if parsed is None:
            print(f"SKIP  {basename} — does not match naming convention", file=sys.stderr)
            continue
        if "errors" in parsed:
            print(f"ERROR {basename} — {'; '.join(parsed['errors'])}", file=sys.stderr)
            continue
        results.append(parsed)
        if not batch:
            print(json.dumps(parsed, indent=2))

    if batch:
        print(json.dumps(results, indent=2))

    if not results:
        sys.exit(1)


if __name__ == "__main__":
    main()
