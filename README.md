# KAYCEI

Scroll-driven landing page for the KAYCEI bag line. Every chapter is a pinned
act: the bag drops on its strap, swings, settles, flips to its chain, gets
inspected close up, then unhooks and falls out of frame while the next
colourway wipes in.

**Built**: the persistent chrome, seven bag acts, and the charm two-frame
story. The Matter.js collection pile is the one piece left — see
[What's left](#whats-left).

---

## Running it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # production build
npx tsc --noEmit     # typecheck
```

Node 24 is what this was built and tested against.

---

## Adding a bag

Three steps, in order.

**1. Give it a slug.** Add a row to `scripts/naming.json` mapping the catalogue
SKU to an editorial slug:

```json
{ "sku": "PTB-0120", "slug": "cherry-gloss" }
```

If the bag has visible hardware worth a close-up, add a `chainCrop` — the
region of the cut-out master to crop, as `[x1, y1, x2, y2]` fractions:

```json
{ "sku": "PTB-ORG-01", "slug": "valencia-orange", "chainCrop": [0.02, 0.1, 0.44, 0.62] }
```

**2. Export the assets.**

```bash
python3 scripts/export-assets.py       # needs Pillow + numpy
```

This reads the transparent masters in `Bag_catalog_pictures/02_cutout/`, writes
`public/bags/bag-{slug}-front.png` (and `-chain.png` where a crop was given),
and regenerates `data/asset-manifest.json`. The manifest carries the measured
**hang point** — the centre of the topmost opaque run, which is the crown of
the handle arch and therefore the pivot the pendulum swings from. Don't hand-edit
it; it comes from the alpha channel.

**3. Write the copy.** Add an entry to the `COPY` array in `data/bags.ts` with
the same slug. Everything else — image paths, hang point, intrinsic size,
resolution grade — is merged in from the manifest, and a slug with no exported
asset throws at build rather than rendering a broken image.

```ts
{
  slug: 'cherry-gloss',
  nameTop: 'CHERRY',          // top-left word
  nameBottom: 'GLOSS',        // bottom-right word
  line: 'Patent red, zero subtlety…',
  flipHeadline: ['HIGH', 'SHINE'],   // what the slot machine rolls to
  flipLine: 'Gathered seams, wipe-clean finish…',
  theme: { bg: '#2F5BFF', frame: '#C6F432', ink: '#FFFFFF', accent: '#FFE066' },
  chainFocus: [50, 18],       // object-position % for the CSS-crop fallback
  chapter: true,              // gets its own pinned act
  alt: 'Glossy red patent puffer hobo…',
}
```

`chapter: false` still ships the bag — it appears in the colourway rail and
(from phase 4) the collection pile. It just doesn't get its own 400vh act.
**That flag is the page-length dial.** Seven chapters is already ~28 screens of
scroll, so turn them on deliberately.

### Themes

`ink` is the headline colour and is checked for contrast against `bg`, not
against the frame. Keep it white on saturated backgrounds; the one entry that
uses dark ink (`petal-red`, on lime) does so because white would fail.

Colour never cuts. The page chrome tweens between colourways in
`ChapterProvider`, and the chapter's own canvas wipes to the next bag's `bg` on
exit.

---

## How a chapter is put together

`components/chapter/BagChapter.tsx` pins the section for `CHAPTER.pinHeightVh`
and lays a single scrubbed timeline of total duration 1 across it, so every
position in the code is a fraction of the chapter and matches
`physics.config.ts` directly:

| Beat | Window | What happens |
|---|---|---|
| ENTER | 0–15% | Drops on the strap, goes taut, swings, settles. Letters stagger out of their mask, copy reveals, canvas colour opens from the bag's position as a clip-path circle. |
| FLOAT | 15–40% | Scrubbed scale 1 → 1.08. The two headline words drift at different rates. The bag sways with live scroll velocity. |
| FLIP | 40–55% | rotateY past 180 and settles back. The shadow compresses through the half-turn. The back face — the chain close-up — takes over at 90° on its own. Headline rolls slot-machine style. |
| CHAIN | 55–80% | Pushes to 2.4x and off-frame with parallax. Callout leaders draw in. The verlet strap keeps swaying. |
| EXIT | 80–100% | Turns back to the front face, unhooks, falls out under gravity with rotation. Index rolls, next colourway wipes up. |

### The two kinds of motion

**Scrubbed** motion is tied to scroll position. A scrubbed settle can't decay
over *time*, because time is the scrollbar — so the pendulum settle is authored
as a run of shrinking keyframes (`pendulumKeyframes()`), which reads as damped
whichever direction you scroll.

**Ambient** motion runs on its own clock, driven by live scroll velocity and
pointer position through `quickTo` setters. This is what the HUD pause button
actually stops.

### The entrance is special

The first chapter plays its entrance in real time the moment the preloader
lifts, rather than waiting for a wheel click — the brief puts the bag's drop at
the end of the load. The beat is authored once, in chapter fractions, and
`CHAPTER.introScale` reinterprets those fractions as seconds. Later chapters
are scrolled into, so theirs stays scrubbed. One beat, two meanings, no second
copy (`playIntro` on `BagChapter`).

---

## Tuning the motion

Everything lives in `physics.config.ts`. Nothing in the components hard-codes a
duration, an ease or a damping ratio — if a swing feels wrong, it's wrong in
that file.

- `SPRINGS` — named presets: `snappy`, `floaty`, `heavy`, `wobbly`.
- `EASES` — custom cubic curves, registered once in `lib/gsap.ts`. The house
  default is `kaycei`; there is no `linear` or `ease-in-out` anywhere except a
  constant-speed marquee, where it is correct.
- `PENDULUM` — swing amplitude, decay per half-swing, velocity coupling.
- `IMPACT` — the squash/stretch applied on every landing.
- `ROPE` — verlet strap: segments, gravity, friction, how hard scroll and the
  cursor drag it.
- `CHAPTER` — beat windows, pin length, flip overshoot, chain scale.

---

## Architecture notes

**One clock.** `MotionProvider` owns the only animation loop: Lenis drives
smooth scroll, `gsap.ticker` drives the frame, and ScrollTrigger updates from
Lenis rather than its own scroll listener. Every ambient animation subscribes
through `useFrame` instead of starting its own `requestAnimationFrame`. There is
no `window.addEventListener('scroll')` in the codebase.

**Three traps worth knowing**, all of which bit during the build:

1. *GSAP folds an existing transform into its own values.* If an element already
   carries a transform — inline, or via a Tailwind `translate-*` utility — GSAP
   parses it into its internal `x`/`y` in pixels and then **adds** the tweened
   `yPercent` on top. Prime starting positions in the timeline, not in markup.
2. *Array-form `keyframes` overrides the tween's own duration.* GSAP sums the
   per-keyframe durations. On a scrubbed timeline with a fraction budget that
   silently blows the beat. Use the object form.
3. *Trig in render output is not hydration-safe.* `Math.sin`/`Math.cos` are not
   required by the spec to be correctly rounded, and Node and V8-in-Chrome
   disagree in the last bit — enough for React to report a hydration mismatch on
   rendered SVG coordinates. The charm spark rounds its geometry at module scope
   (`SPARK_LINES`).
4. *`quickTo` only takes GSAP's canonical property names.* It goes through
   `Tween.resetTo`, which cannot apply the shorthand aggregates — `rotate` and
   `scale` do nothing, where `rotation`, `scaleX` and `scaleY` work. An ordinary
   tween resolves the aliases, so the same string works in a timeline and fails
   in a `quickTo`. It warns to the console and is otherwise silent: this is what
   had the bag's velocity sway doing nothing at all.

**Masks and `em`.** The slot-machine reels (headline, body copy, section index)
translate by exactly `-50%`, which only lands on the next cell if the mask and
the cells resolve `em` against the same font size. The font size goes on the
mask; the cells inherit it.

**Touch.** Anything that follows the cursor is gated behind `hasPointer`, which
stays false on a touch device. Without it, `pointerPx` sits at `(0, 0)` forever
and the strap is permanently dragged into the top-left corner.

---

## Performance

Every act is mounted at once, so anything that runs per frame runs ten times
over unless it is told not to. The things that actually mattered, measured:

| | before | after |
|---|---|---|
| elements with `will-change` | 247 | 15 |
| `backdrop-filter` elements | 22 | 1 |
| canvases solving per frame | 13 | 1 |

**`will-change` is not a free hint.** It promotes a compositing layer, and
`ChapterHeadline` had one on every letter span — about 224 layers across seven
chapters, enough to choke a real GPU while profiling clean in headless. GSAP
already promotes what it is actively tweening, so almost none of these need
declaring by hand. If you add one, be able to say which element animates
*continuously*.

**Off-screen work is gated**, not merely cheap. `lib/useOnScreen.ts` wraps an
IntersectionObserver, and every rope canvas sits behind it: twelve of the
thirteen never size their backing store or run their solver. Use it for anything
new that runs on the shared ticker.

**Canvases clear a dirty rect**, not the whole surface. A rope canvas spans the
full stage, so at DPR 2 clearing all of it repaints ~5M pixels to erase a 3px
line. `Rope.bounds()` gives the extent to clear.

**`scrub` is a number, not `true`.** `true` binds the timeline to the raw scroll
position and passes every bit of wheel jitter straight into the animation. The
short catch-up in `CHAPTER.scrub` / `CHARMS_ACT.scrub` lets motion keep easing
after the scroll stops, which is most of what makes it feel fluid. `LENIS.lerp`
is the other half.

Also holding:

- Only `transform` and `opacity` are animated. Nothing touches `top`, `left`,
  `width` or `height`.
- `backdrop-filter` only on fixed layers — the nav, the HUD, the overlays. The
  callout pills use a flat tint instead: three per chapter is twenty-one blur
  passes over content that is being scaled at the same time.
- The grain overlay is one fixed, `pointer-events: none` layer with no
  `mix-blend-mode` — a full-screen blend makes the compositor re-blend
  everything beneath it every frame.
- Canvas DPR is capped at 2 (`PERF.maxDpr`).
- Layout reads are cached and refreshed on resize plus a few times a second,
  never per frame.
- Z-indexes are systemic, declared once in `globals.css` as `.kc-layer-*`. No
  arbitrary `z-50` anywhere.

### Accessibility

Headlines are real `h1`/`h2` text, split into spans for the stagger but carrying
`aria-label` of the whole word so screen readers say "VALENCIA", not "V, A, L".
Colourway tiles are buttons with `aria-current`. Focus rings are visible. The
pause button genuinely stops ambient motion. `prefers-reduced-motion` gets a
static, unpinned layout with no canvas and no preloader.

---

## Navigation

Every act is pinned and scrubbed, which makes a long jump actively unpleasant:
smooth-scrolling from the footer to the top plays all seven acts at once.

So `navigateTo` in `MotionProvider` splits the difference. Under one and a half
viewports it scrolls smoothly. Past that it fades a full-screen curtain in,
jumps with `lenis.scrollTo(..., { immediate: true })` behind it, and fades back
out — nothing in between is ever seen mid-scrub.

Everything routes through it: the nav links (via one delegated handler on
`a[href^="#"]`), the colourway tiles, and the CTAs. **Native hash links do not
work on this page** — Lenis owns the scroll position, so a browser hash jump
either does nothing or gets snapped back. Anything that needs to move the page
calls `navigateTo`.

## The bag drawer

The colourway rail shows three bags. `components/ui/BagBrowser.tsx` wires it to
a drawer holding all twenty: hovering the rail peeks it out from the right edge,
"ALL" pins it open, and a preview at the top swaps to whichever row the cursor
is on.

Seven rows are marked `ACT nn` and curtain-jump to that chapter. The other
thirteen have no act to jump to, so they open `QuickLook` instead — the cut-out
large on its own colourway with its copy and a shop link. No row is a dead end.

Two things that matter if you touch it:

- The drawer's list carries `data-lenis-prevent`. Without it Lenis swallows the
  wheel and scrolls the page behind the open drawer.
- The hover path never fires on touch, which is why the "ALL" chip exists. It is
  the only way into the drawer on a phone.

## The charm story

`components/charms/` holds the two-frame sequence, one pinned act per pair in
`PAIRS`. Four beats: frames closed, frames open like doors, the charms swing in
and clink (spark, 6px stage shake, squash on both), then the frames re-merge and
the pair lands on a bag that swings under the weight.

Each charm hangs on its own verlet cord from `lib/verlet.ts`. Its angle is the
sum of two nested rotations — the scrubbed swing the timeline owns, and the live
velocity sway — and `CharmRope` reads both, because tracking only one would
leave the cord's end and the charm in different places.

Tuning lives in `CHARMS_ACT` in `physics.config.ts`.

## What's left

| Phase | Status |
|---|---|
| 1 — nav, persistent UI, Valencia Orange act | **built** |
| 2 — the other six bag acts | **built** |
| 3 — charm two-frame story | **built** |
| 4 — Matter.js collection pile, footer | `PILE` constants in `physics.config.ts`; `matter-js` installed |

`components/PhaseStub.tsx` closes the page so the last act's exit wipe has
somewhere to land and `#story` / `#shop` resolve. Delete it when phase 4 lands.

### Page length, and why `pinSpacing: false`

Every act sets its section's `minHeight` to its own pin length and pins with
**`pinSpacing: false`**. Those two go together and must stay together.

The default, `pinSpacing: true`, makes ScrollTrigger add a spacer as long as the
pin — *on top of* the pinned element's own 100vh. A 400vh act then occupies
500vh, and the extra screen is dead: the bag has already fallen out of frame and
the next act has not started, so it takes two scrolls to reach the next bag.
Sizing the section to the pin and dropping the spacer makes act N+1 begin on
exactly the frame act N's pin ends. It took 9,000px off the page.

If you change `CHAPTER.pinHeightVh` or `CHARMS_ACT.pinHeightVh`, the section
heights follow automatically — they read the same constant. Seven bag acts at
400vh plus three charm acts at 300vh is about 38 screens; dropping the first to
250 shortens the page by a third without touching a timeline.

One consequence worth knowing: because the previous act's exit wipe already
fills the frame with the *next* act's background, a scrubbed act must not open
its canvas with a clip-path from zero — that flashes its frame colour in
between. Only the first act, which plays its own entrance with nothing before
it, gets the reveal (`buildEnter(..., reveal)`).

---

## Known gaps

**Image resolution is the real constraint.** 16 of 20 bags are graded `reshoot`
in the catalogue — cut from grid screenshots at ~290–360px and upscaled. They
are fine at tile size but will not survive a full-frame chapter, and the chain
beat pushes to 2.4x. Valencia Orange is `production` grade and is why it leads.
`Bag_catalog_pictures/README.md` has the per-SKU list and the re-run procedure;
drop better masters into `01_split/` under the same filenames and re-run the
catalogue pipeline, then `scripts/export-assets.py`.

**Only two real chain close-ups exist** (`valencia-orange`, `copper-chain`).
Every other bag falls back to a CSS crop of its front image at `scale(2.2)`,
positioned by `chainFocus`. It reads as a macro shot but it is not a second
angle. Drop a `bag-{slug}-chain.png` into `public/bags/` and the fallback
switches itself off.

**Placeholder copy** is marked with `TODO` — the ticker figures in
`components/ui/Ticker.tsx` and the callout labels in
`components/chapter/Callouts.tsx`.

**Red-bag SKU mapping is unconfirmed.** `PTB-0104`…`PTB-0172` were read from
captions that wrap across two lines in the source sheet and assigned in reading
order. Worth checking against the supplier line sheet before those go live.

---

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · GSAP 3.15 (ScrollTrigger,
Observer, CustomEase, InertiaPlugin — all free as of 3.13) · Lenis · Matter.js
(phase 4) · Framer Motion, used only for the colourway rail's shared-element
transitions.

Type is **Inter Tight** 800/900, per the brief. It is loaded through
`next/font` and referenced everywhere as `--font-display`, so swapping to Neue
Montreal or Helvetica Now Display if they get licensed is a one-line change in
`app/layout.tsx`.
# kaycee_bags
