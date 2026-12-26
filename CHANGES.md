# Changes

Work on the Kaycei storefront, 25 to 27 December 2026. 17 commits, `7b55608`
through `e899104`, all on `main`.

Where the site stands: **18 products**, 9 with their own pinned scroll act and
9 in the collection pile, plus a kids section and a founder story. Ordering
runs through WhatsApp. `catalog.json` still holds all **54** products on disk
(34 puffer, 10 fungoofun, 9 kids, 1 home); the 36 not on the site are either
old inventory taken down or shots with no usable cut-out.

Nothing is publicly live. There is still no deploy target.

---

## New photography

**18 products added from Google Drive.** The folder turned out to be
link-public, so the 50 images in it were read without credentials by scraping
the folder page. All 18 are `production` grade, 1000 to 2289px clean product
shots: the best assets in the catalogue. For comparison, 16 of the 20 bags
previously on the site were `reshoot` grade, upscaled from ~300px screenshots.

The filenames carried no SKU, line or colour, so metadata was derived: SKUs
keep the supplier's style numbers (`PTB-1284-BBP`), colour codes were decoded
from the images, and for the styles with no code the dominant pixel colour was
measured rather than guessed.

**Styles 1291 to 1300 are children's bags.** "For Kids" tags, bunny and unicorn
prints, plush charms. They were initially filed under the puffer line and
given adult marketing copy. A new `kids` line was added through `batch.py`,
`parse-filename.py`, the source filenames, `cuts.json` and `catalog.json`, and
all nine were rewritten from the photographs.

**One recovered product.** `FGF-TOT-01`, a red silicone tote shot in October,
had been recorded as a lifestyle shot, so it never got a cut-out and the
exporter skipped it. The label was wrong; corrected and wired in.

## The site

- **Kids section** (`#kids`), nine bags, reading the catalogue `line` field
  rather than a hand-kept list. Add a kids SKU and re-export and it appears.
- **Founder story** (`#story`), Shumaila Parveen's own words cut to three
  paragraphs, with her portrait. The nav's Story link previously pointed at a
  placeholder list item inside `PhaseStub` and had never gone anywhere real.
- **Old inventory removed** from the site: 21 bags and 9 charms. The charms
  act and `data/charms.ts` were deleted. **Nothing was deleted from disk.**
  Every cut-out, source photo and rendition is still there, and any bag
  returns by re-adding its two entries.
- **Login removed.** There was no login feature: no auth dependency, no route,
  no `#login` anchor. Two dead links in the nav.
- **Metrics ticker removed.** Every figure in it was invented, each with a
  `TODO: replace with live figure` that never arrived, and one of the three
  advertised the charms that had just been taken down.
- **Em dashes, en dashes and middle dots removed** from all rendered copy,
  eight places across six files.

## Ordering

Every buy button now opens WhatsApp on **+91 96677 97712** with the message
already written. Per-bag buttons name the bag and colourway.

**Two of these were dead links before this.** The "Shop {bag}" buttons on each
chapter and in the quick-look panel pointed at `#shop-{slug}`, an anchor that
exists nowhere in the app. Clicking them did nothing.

The `#shop` section also had a developer note showing on the public page,
telling the reader to flip `chapter: true` in `data/bags.ts`.

## Fixes

- **Next.js 16.4.0 → 16.5.3**, for a security advisory raised by the build.
- **The hero image was downloaded twice.** The preloader warmed it with a bare
  `new Image()` on the public path, pulling the full 1004 KB PNG, while the
  first chapter loaded the same picture through the optimiser at 97 KB. The
  oversized copy gated the page reveal. Full page, cold cache: **2877 KB →
  1796 KB**. Long-standing, not new: the previous hero was 1736 KB.
- **Deprecated API.** `priority` on `next/image` is deprecated in Next 16;
  swapped for `preload`.
- **`tools/batch.py` could not run**, carrying hardcoded absolute paths from
  another machine, and it **destroyed data**, writing `catalog.json` with only what it
  had just processed, so adding one bag would have deleted the other 36. It
  merges by SKU now and takes `--only` for incremental runs.
- **The catalog README told you to use `python3`**, which lacks `rembg` and
  dies partway through, leaving a half-updated catalogue.

## Google Drive

`scripts/gdrive-sync.py`, `scripts/sync-catalog.py` and a launchd agent
polling every 10 minutes. **No credentials are installed**, so the agent logs
`idle` and exits cleanly; the images above came from the public-folder path
instead. The tested route is the bypass: drop correctly-named files into
`Bag_catalog_pictures/00_source/` and run with `--skip-drive`.

## Verified

Clean `next build` from a deleted `.next`, zero warnings. `tsc --noEmit`
clean. On a production server: no console errors, no failed requests, 31
images all loading, all five in-page anchors resolving, no horizontal overflow
at mobile width.

## Open

- **Nobody has confirmed the WhatsApp number reaches the right account.** One
  test order from a phone would settle it. It is the one thing that could
  silently break ordering.
- On mobile the floating bag-browser rail partly covers "Back to the top" in
  the shop section. Pre-existing.
- `public/bags` holds 41 files for 18 in use; `public/charms` has 9 unused.
  Kept on purpose so the old inventory stays recoverable.
- 32 alternate-angle Drive shots are unused, because the pipeline models one
  image per product. Styles 1286, 1287, 1288 and 1294 are not in the folder at all.
- The founder story's wording is Claude's, built from her sentences. Worth her
  reading before it goes public.
