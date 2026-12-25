ROLE
You are a senior creative developer and award-level web designer (Awwwards / FWA calibre). Build the landing page for KAYCEI, an indie-pop, Gen Z bag brand. The page should feel like apple.com product pages crossed with a streetwear drop: fluid, tactile, loud, playful. Everything on screen should have weight. Objects fall, swing, squash, and settle. Nothing moves with default linear easing.

SCOPE
Single landing page, scroll-driven. I have clean cut-out images of all bags and charms (transparent PNG/WebP). Use only my images. Never invent or generate product imagery.

DESIGN REFERENCE (attached Dribbble shot, KOGY). Replicate these traits in KAYCEI's identity:
1. A saturated full-bleed colour canvas inside a rounded inset frame (radius ~28px), with a contrasting border colour around it. The border colour changes per bag.
2. Giant heavy grotesk type, UPPERCASE, white, tracking about -0.05em, line-height about 0.8. One word block sits top-left and another bottom-right. The product floats between them, layered so part of the type sits behind the product and part in front.
3. The product hangs from a ring or strap at the top edge, like a pendulum.
4. A floating, translucent glass pill nav, centred. Logo on the left. "Login" and a white pill CTA on the right.
5. A small section index "(01)" top-left, in a light weight.
6. A colourway selector top-right: three rounded tiles with product thumbnails and a tiny label under each. The active tile has a white outline.
7. Small body copy bottom-left, with a pill CTA containing an arrow chip.
8. A bottom HUD: a circular pause/play button, a thin progress bar (pink fill on white track), and an infinite ticker with items separated by "//".

DESIGN SYSTEM
- Type: Inter Tight 800/900 for headlines (or Neue Montreal / Helvetica Now Display if licensed). Body in the same family at 400/500 with -0.02em tracking. Fluid sizes with clamp(). The headline should reach about 18vw on desktop.
- Colour tokens (sample exact values from the reference where relevant): ink #0E0B1F, white #FFFFFF, valencia orange #FF8A1F, lavender #A78BFA, hot pink #FF4F9A, cobalt #2F5BFF, lime #C6F432, butter #FFE066. Each bag gets its own theme object {bg, frame, ink, accent}. Colour changes happen as animated wipes, never hard cuts.
- Shape: pill buttons, 28px frame radius, soft glass (backdrop-blur 20px, white at 12–18% opacity).
- Shadow: a soft contact shadow that scales and blurs with the bag's swing and height.

TECH STACK
Next.js (App Router) + TypeScript + Tailwind. GSAP 3 (ScrollTrigger, CustomEase, Observer, Inertia) driven by Lenis smooth scroll, wired together via gsap.ticker. Matter.js for rigid-body physics. A custom verlet integration for ropes and chains. CSS 3D transforms (perspective 1400px) for flips. Framer Motion only for small UI micro-interactions. Use a single rAF loop for everything. Keep a clean path for upgrading to React Three Fiber later.

PHYSICS PRINCIPLES (apply everywhere)
- Use springs and damped motion with named presets in physics.config.ts: snappy, floaty, heavy, wobbly. Expose all constants for tuning.
- Read Lenis scroll velocity and feed it into: the bag's pendulum angle, headline skewY and stretch, ticker speed and direction, and the swing of charms and chains.
- Apply squash and stretch on every landing and impact: scaleY 0.92 / scaleX 1.06, then settle elastically.
- Pointer parallax with inertia. Magnetic buttons and tiles. A custom cursor that follows on a spring.
- Honour prefers-reduced-motion with a static, cross-faded layout.

PAGE STRUCTURE

0. PRELOADER
KAYCEI wordmark with a counter. The first bag drops in from the top on its strap at the end of the load (see the enter beat below).

1. PERSISTENT UI
The glass pill nav (Home / Bags / Charms / Story / Shop, plus Login and a white "Get your bag" CTA). Colourway tiles top-right that jump to that bag's chapter, with a spring scale on hover. The bottom HUD: pause/play (pauses ambient motion and the ticker), a scroll-progress bar across the whole page, and a ticker. Ticker copy is placeholder. Use "BAGS ADOPTED // CHARMS CLIPPED // VIBES CHECKED" with clearly marked dummy numbers that I will replace.

2. BAG CHAPTERS (repeat for EVERY bag; each chapter is pinned for about 400vh)
Layout per the reference: bag name split across two lines (nameTop top-left, nameBottom bottom-right), bag in the middle layered between the letters, Gen Z line as small body copy bottom-left with a pill CTA, "(01)" index top-left.

Scroll timeline:
- 0–15% ENTER. The bag drops from above on its strap, goes taut, swings, and settles with a damped pendulum (about 2.5s decay). nameTop slides in from the left and nameBottom from the right with a skew that settles, staggered per letter on a spring. The body copy reveals through a mask. The canvas colour expands from the bag's position with a clip-path circle.
- 15–40% FLOAT. A subtle scrubbed scale of 1 to 1.08. The bag sways with scroll velocity. The two headline words move at different parallax speeds. Layer duplicate text so the bag sits between the letters.
- 40–55% FLIP. The bag rotates Y 0 to 180 degrees with overshoot. The shadow compresses mid-flip. At 90 degrees, swap to the chain close-up / side-angle image. The headline rolls out and in, slot-machine style, to the flipHeadline. The body copy swaps to flipLine. The background shifts one shade.
- 55–80% CHAIN CLOSE-UP. The image is scaled 1.3–1.6x and cropped off-frame, with slow parallax. Add 2–3 callout labels with thin leader lines that draw in (placeholder copy). Overlay a verlet chain that sways with scroll velocity and cursor movement.
- 80–100% EXIT. The bag unhooks and falls out the bottom under gravity with a slight rotation. The next bag's theme colour wipes in. The index "(01)" rolls to "(02)".

Bag data lives in /data/bags.ts. Schema: {slug, nameTop, nameBottom, line, flipHeadline[2], flipLine, theme{bg, frame, ink, accent}, frontImg, chainImg}.
Example entry (fully written):
 slug: valencia-orange
 nameTop: VALENCIA, nameBottom: ORANGE
 line: "Zero chill, full capacity. Fits your phone, your snacks and your whole main-character arc."
 flipHeadline: CHAIN / REACTION
 flipLine: "Chunky links. Loud clasp. Heard before you're seen."
 theme: bg #FF8A1F, frame #A78BFA, ink #FFFFFF, accent #FF4F9A
For my other bags, scaffold entries using my image filenames with placeholder names, themes, and Gen Z lines in the same voice (short, confident, a little cheeky, no cringe overload, no fake product claims). I will edit them.

3. CHARMS: TWO-FRAME STORY (pinned)
Split the viewport into two rounded frames side by side (stacked on mobile) with a small gap, each in its own poppy colour (for example hot pink and cobalt). Each frame hangs one charm from a ring at the top on a verlet rope that reacts to scroll velocity and the cursor. Giant split headline in the reference style: "CLIP IT" in the left frame, "FLEX IT" in the right frame.
Story beats (scrubbed):
 1. Frames closed. Charms hang still. Copy: "Your bag. Your rules."
 2. Frames slide apart and tilt slightly like opening doors, revealing charm close-ups at 1.4x.
 3. The charms swing toward each other and clink. Add a spark burst, a 6px screen shake, and a soft squash on both. Copy: "Add a little plot twist."
 4. The frames re-merge and the charm pair lands on a bag, which swings under their weight.
Repeat the sequence for each charm pair with a new colour pairing each time. Charm names and one-liners come from /data/charms.ts (placeholders).

4. COLLECTION PILE (physics playground)
Headline "ALL THE BAGS" sits behind. On enter, spawn every bag cut-out above the viewport and drop them with Matter.js (gravity 1, restitution 0.5, friction 0.3). Use colliders that match each image: a rounded rect or an alpha-trimmed convex hull. The user can drag and throw bags with the mouse or touch, and scroll velocity adds an impulse. Clicking a bag scrolls back to its chapter. Pause the engine when offscreen.

5. FOOTER
A giant KAYCEI wordmark whose letters gently repel from the cursor. A newsletter pill input, social links, and the ticker.

RESPONSIVE
Mobile-first. On mobile: headline words stack, the colourway tiles become a bottom row, the charm frames stack top and bottom, the pile is capped at about 12 bodies, and the nav collapses to a glass menu button. Use dvh units. Support touch drag.

PERFORMANCE
Animate transform and opacity only. Cap DPR at 2. Use a single ticker loop. Pause everything offscreen. Preload the first bag. Lazy-load the rest. Serve AVIF/WebP via next/image. Call ScrollTrigger.refresh() after images load. Target 60fps, zero layout shift, LCP under 2.5s.

ACCESSIBILITY
Headlines are real live text (h1/h2), not images. Meaningful alt text. Visible focus rings. The colourway tiles are keyboard-operable. The pause button truly stops ambient motion. White-on-colour text must be large enough to pass contrast.

ASSETS
Images live in /public/bags/ and /public/charms/. Naming: bag-{slug}-front.png, bag-{slug}-chain.png (close-up / side angle), charm-{slug}.png. If a chain close-up is missing, fall back to a CSS crop of the front image (scale 2.2, object-position on the chain area) and leave a TODO comment. Build an asset manifest and list anything missing.

DELIVERABLES AND PHASING
Full project with clean folder structure, /data/bags.ts, /data/charms.ts, physics.config.ts, and a README explaining how to add a new bag.
Phase 1: nav, persistent UI, and the Valencia Orange chapter, fully polished (enter, flip, chain close-up, exit). Stop and show me before continuing.
Phase 2: all remaining bag chapters.
Phase 3: the charm story.
Phase 4: the collection pile and footer.

QUALITY BAR
No jank, no default easing, no placeholder-looking spacing. Every interaction should feel like it has mass and momentum.