# Kaycee — Catalogue Image Set

36 products cut from 17 WhatsApp images, cut out, colour-corrected and staged on
three background treatments at e-commerce sizes. `catalog.json` is the machine-readable
manifest and is the file the storefront should read.

## Folders

| Folder | What it is |
|---|---|
| `00_source/` | Untouched WhatsApp originals, kept for provenance |
| `01_split/` | Raw cuts — one product per file, no processing |
| `02_cutout/` | **Transparent PNG masters.** Re-stage from these, never from the JPGs |
| `03_catalog/white/` | Pure `#FFFFFF` + contact shadow — PDP / PLP standard |
| `03_catalog/studio/` | Warm gradient backdrop + floor reflection — hero & campaign |
| `03_catalog/tint/` | Backdrop tinted from each product's own colour — category tiles |
| `03_catalog/lifestyle/` | On-model and in-situ shots, graded and aspect-cropped |

## Naming

```
{sku}-{aspect}-{width}.{webp|jpg}      e.g.  ptb-0108-1x1-2000.webp
```

Every rendition ships as **WebP** (serve this) and **JPEG** (fallback).

| Treatment | Aspects / widths |
|---|---|
| white | 1x1 @ 2000, 1000, 500, 250 · 3x4 @ 1200 |
| studio | 1x1 @ 2000, 1000 · 3x4 @ 1200 |
| tint | 1x1 @ 1000, 500 |
| lifestyle | 3x4 @ 1200 · 1x1 @ 1000 · 16x9 @ 1600 |

## What the pipeline does

1. **Split** — gutters detected per source; the 9-up SKU sheet is cut on measured row/column
   boundaries, not guesses. Screenshot furniture (the "13 of 48" pill, SKU captions,
   neighbouring tiles) is cropped out.
2. **Cut out** — `rembg/u2net` with alpha matting. Four FunGooFun charms use a border
   flood-key instead, because their lanyards are the same hue as the designed backdrop
   block and a neural matte drops them. Handle and strap holes stay transparent;
   interior holes are never filled.
3. **Colour** — white balance is estimated from each shot's own backdrop, and **skipped
   when that backdrop is coloured** so a blue block can't drag a product yellow.
   Edge pixels are decontaminated against the measured backdrop to kill halos.
4. **Normalise** — every product is scaled to the same share of frame and optically
   centred. Scale accounts for visual mass, so a bag with tall thin straps doesn't
   shrink to fit its bounding box. This consistency is what makes the grid read as premium.
5. **Stage** — contact shadow plus ambient shadow; reflection on the studio treatment.

## Resolution grades (`resolutionGrade` in catalog.json)

| Grade | SKUs | Meaning |
|---|---|---|
| `production` | 7 | Sharp at full PDP zoom |
| `web-ok` | 6 | Fine to ~1000px; soft at full zoom |
| `reshoot` | 23 | Cut from grid screenshots at ~290–360px — upscaled |

The `reshoot` set is **the main gap before launch.** Upscaling cannot invent detail that
was never captured, and a Zalando-tier PDP zoom will expose it. Request the original
assets from the supplier keyed by SKU, drop them into `01_split/` under the same
filename, and re-run the pipeline — nothing else changes.

## Needs confirmation

SKU↔image mapping for the nine red bags (`PTB-0104 … PTB-0172`) was read from captions
that wrap across two lines in the source sheet. They are assigned in reading order.
Worth a check against the supplier's line sheet before these go live on a product page.

## Re-running

```bash
../.venv/bin/python tools/batch.py                       # regenerate everything
../.venv/bin/python tools/batch.py --only PTB-0108       # just these SKUs
```

`batch.py` merges into `catalog.json` rather than replacing it, so `--only`
leaves every other product untouched.

Per-SKU matting tweaks live in `OVERRIDES` at the top of `tools/engine.py`.

## Adding new product shots

New images arrive through a Google Drive folder rather than WhatsApp. Name each
file so the pipeline can read its own metadata:

```
{SKU}_{line}_{colour}_{shotType}.{jpg|jpeg|png}

PTB-BLU-01_puffer_SkyBlue_product.jpg
FGF-NEW-02_fungoofun_LemonYellow_lifestyle.png
```

`line` is `puffer`, `fungoofun` or `home`; `shotType` is `product` or
`lifestyle`; `colour` is PascalCase. Anything that does not match is reported
and skipped, never guessed at.

Then, from the repo root — with `.venv/bin/python`, never a bare `python3`.
The render stage needs `rembg`, which only the venv has, and by the time a
run reaches it `tools/cuts.json` and `01_split/` have already been written.

```bash
.venv/bin/python scripts/sync-catalog.py --dry-run   # what would change
.venv/bin/python scripts/sync-catalog.py             # download, cut, render, export
```

That pulls new files into `00_source/`, writes a full-frame cut per image into
`tools/cuts.json`, renders every treatment, and runs `scripts/export-assets.py`.
A new SKU reaches `catalog.json` on its own, but putting it **on the page** is
still a hand edit — the run prints the `scripts/naming.json` line and the
`data/bags.ts` COPY block it needs.

One image is assumed to hold one product. Multi-product grid sheets still need
their row/column boxes added to `tools/split_plan.json` by hand.

### Without Google Drive

Drive is optional. Copy correctly-named files straight into `00_source/` and
skip the download stage entirely:

```bash
cp ~/photos/PTB-BLU-01_puffer_SkyBlue_product.jpg Bag_catalog_pictures/00_source/
.venv/bin/python scripts/sync-catalog.py --skip-drive --dry-run
.venv/bin/python scripts/sync-catalog.py --skip-drive
```

Everything downstream is identical — the Drive stage only ever puts files in
`00_source/`. Running with Drive credentials absent fails at that first stage
with setup instructions rather than a traceback.
