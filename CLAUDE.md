# Working in this repo

Next.js 16 / React 19 storefront for Kaycei, a brand of inflatable bags.
One page, nine pinned scroll acts, a kids grid, a founder story, and ordering
through WhatsApp.

Read `AGENTS.md` first. It carries a standing warning that this version of
Next has breaking changes against training data, and that the bundled docs in
`node_modules/next/dist/docs/` are the source of truth. That block is written
by `next dev`, so do not delete it; commit it with your work.

Already caught by that rule: **`priority` on `next/image` is deprecated in
Next 16.** Use `preload`, or `loading="eager"` if you only need to stop lazy
loading.

## Python: never bare `python3`

The image pipeline needs `rembg`, which **system Python does not have**.

```bash
.venv/bin/python scripts/sync-catalog.py --skip-drive   # correct
python3 scripts/sync-catalog.py                         # dies after stage 3
```

`.venv` is gitignored. Rebuild with: `rembg onnxruntime pillow numpy scipy
google-api-python-client google-auth-oauthlib`.

Bare `python3` is not harmless here. It gets through the split and cut stages,
writes `cuts.json` and `01_split/`, then fails, leaving the catalogue
half-updated.

## How a photo becomes a product

```
Bag_catalog_pictures/
  00_source/   raw photos            <- drop correctly-named files here
  01_split/    one product per file
  02_cutout/   transparent PNG masters (rembg/u2net)
  03_catalog/  renditions, 4 treatments

tools/batch.py -> catalog.json -> scripts/export-assets.py
  -> data/asset-manifest.json + public/bags/*.png -> data/bags.ts -> page
```

Filenames must parse as `{SKU}_{line}_{colour}_{shotType}.jpg`, where `line`
is `puffer | fungoofun | home | kids` and `shotType` is `product | lifestyle`.
Anything that does not match is reported and skipped, never guessed at.

Two things worth knowing before touching `tools/batch.py`:

- It used to write `catalog.json` containing only what it had just processed,
  so adding one bag silently deleted the rest. It merges by SKU now. Keep it
  that way.
- `--only SKU1,SKU2` does an incremental run.

**Only `kind: product` shots get a cut-out.** A photo of someone wearing or
holding a bag has no transparent master, so it cannot go on the site: the
pendulum needs alpha. Several catalogue entries sit unused for exactly this
reason and need reshoots, not code.

`scripts/sync-catalog.py --skip-drive` skips files already registered as cut
sources, which is why re-running it on unchanged input correctly does nothing.

## data/bags.ts

Hand-written editorial `COPY` merged with machine-measured asset data.

**It throws if a COPY entry has no matching asset.** That is deliberate, and
it means you cannot add copy for a bag whose cut-out does not exist yet.

- `chapter: true` gives a bag its own pinned act and costs **~400vh**, about
  four screens. It is the page-length dial.
- `chapter: false` bags appear only in the client-rendered collection pile.
  **They do not render server-side at all**, so grepping the HTML for one
  returns nothing even when the page is correct. Do not conclude from that
  that a bag is missing.
- `productLine` drives the kids section. It is named that because `line` is
  already body copy on the same type.

## Copy

**Do not invent marketing copy.** Use the client's own words, or print a stub
for a human. This has been asked for twice and both times generated prose was
rejected. The pipeline deliberately prints a naming stub and a COPY block
rather than filling them in.

**No em dashes, en dashes or middle dots in anything that renders.** They read
as machine-written and were removed from the whole site on request. Split the
sentence instead of swapping in a weaker mark.

## Ordering

There is no cart. Every buy button is a `wa.me` link built in
`lib/whatsapp.ts`, which is the only place the phone number lives, in two
forms: digits for the URL, readable for display. Per-bag buttons name the bag
and colourway in the message. Use `WhatsAppCta`, which handles the new tab and
the accessible name.

## Google Drive

`scripts/gdrive-sync.py` and a launchd agent (`com.kaycee.drive-sync`, every
10 min, logs to `~/Library/Logs/kaycee-drive-sync.log`) exist but **have no
credentials**, so the agent logs `idle` and exits 0 for ever.

The folder that was actually used is link-public, and the 50 images in it were
read by scraping the folder page for `aria-label` / `data-id` pairs, no auth.
If a Drive folder is public, that path works. Otherwise it needs
`.gdrive-service-key.json` **and** the folder shared with the service
account's email, which is the step people miss. All three credential
filenames are gitignored.

The tested path is the bypass: drop named files into `00_source/` and run with
`--skip-drive`.

## Before saying a UI change is done

Open it in a browser and look. Screenshots have caught things that passing
builds and HTML greps did not: hairlines underlining empty canvas, headings
wrapping, a photo rendering soft. `chrome-devtools` MCP works against the dev
server.

**Next's image optimiser caches by URL.** Overwrite a file at the same path
and you will keep being served the old bytes through hard reloads. Rename the
file to bust it.

## Deployment

There is none. No Vercel, no CI, no host. `npm run dev` on localhost is the
only way to see the site, and pushing to GitHub does not publish anything.
