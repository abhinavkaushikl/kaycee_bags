/**
 * KAYCEI — motion constants.
 *
 * Everything that gives the page its weight is tuned from here. Nothing in the
 * components hard-codes a duration, an ease or a damping ratio; if a swing feels
 * wrong, it is wrong in this file.
 *
 * Two kinds of motion live on the page and they obey different rules:
 *
 *   SCRUBBED — tied to scroll position. A scrubbed "settle" cannot decay over
 *   time, because time is the scrollbar. So the decay is baked into the timeline
 *   as a run of shrinking keyframes (see `pendulumSwing`), which reads as a
 *   settle whichever direction you scroll.
 *
 *   AMBIENT — runs on its own clock, driven by scroll *velocity* and pointer
 *   position through quickTo setters. This is what makes the bag feel hung
 *   rather than pasted on.
 */

export type SpringPreset = {
  /** Natural frequency. Higher = quicker to arrive. */
  stiffness: number;
  /** Damping ratio. <1 overshoots, 1 is critical, >1 crawls in. */
  damping: number;
  /** Seconds a quickTo setter takes to catch its target. */
  catchUp: number;
};

export const SPRINGS = {
  /** UI affordances: tiles, nav pills, toggles. Arrives fast, barely overshoots. */
  snappy: { stiffness: 320, damping: 0.82, catchUp: 0.28 },
  /** Cursor, pointer parallax, ambient drift. Long tail, no snap. */
  floaty: { stiffness: 90, damping: 0.6, catchUp: 0.85 },
  /** Anything carrying mass: the bag, the pile, the strap. */
  heavy: { stiffness: 140, damping: 0.74, catchUp: 0.55 },
  /** Charms and clasps. Deliberately under-damped so it rings. */
  wobbly: { stiffness: 210, damping: 0.42, catchUp: 0.4 },
} as const satisfies Record<string, SpringPreset>;

export type SpringName = keyof typeof SPRINGS;

/** Custom eases registered once in lib/gsap.ts. Never use a built-in linear. */
export const EASES = {
  /** The house ease. Fast out of the gate, long glide in. */
  kaycei: 'M0,0 C0.16,1 0.3,1 1,1',
  /** Lands past its mark and settles back — use on anything that arrives. */
  overshoot: 'M0,0 C0.34,1.56 0.64,1 1,1',
  /** Weighted drop. Accelerates like gravity, then absorbs. */
  drop: 'M0,0 C0.55,0.06 0.68,0.19 1,1',
  /** Slot-machine roll for the headline swap. */
  slot: 'M0,0 C0.76,0 0.24,1 1,1',
} as const;

export const PENDULUM = {
  /** Degrees of swing on the first pass after the strap goes taut. */
  amplitude: 14,
  /** Each swing keeps this share of the last one's amplitude. */
  decay: 0.58,
  /** How many half-swings the settle is drawn with. */
  halfSwings: 7,
  /** Pivot offset above the measured hang point, in px at 1x scale. */
  pivotLift: 46,
  /** Scroll velocity -> live swing, in degrees per (px/frame). Clamped below. */
  velocityToDegrees: 0.42,
  /** Hard ceiling on velocity-driven swing so fast flings cannot spin the bag. */
  maxVelocityDegrees: 11,
} as const;

/**
 * Squash and stretch. Applied on every landing and impact, then released
 * elastically. Volume is roughly preserved — scaleX goes up as scaleY comes down.
 */
export const IMPACT = {
  squash: { scaleY: 0.92, scaleX: 1.06 },
  stretch: { scaleY: 1.05, scaleX: 0.97 },
  /** Seconds for the squash itself; the release is twice this. */
  duration: 0.14,
} as const;

/** The strap the bag hangs from, simulated as a verlet chain. */
export const ROPE = {
  segments: 14,
  /** Verlet solver passes per frame. More = stiffer rope, costs CPU. */
  constraintIterations: 6,
  gravity: 0.72,
  /** Velocity retained frame to frame. Below 1 so the rope eventually rests. */
  friction: 0.986,
  /** Horizontal pull per unit of scroll velocity. */
  scrollSway: 0.16,
  /** How strongly the cursor drags nearby rope points. */
  pointerPull: 0.08,
  pointerRadius: 220,
  thickness: 3,
} as const;

/** Pointer parallax. Layers move by depth * pointer offset, with inertia. */
export const PARALLAX = {
  /** Max px a depth-1 layer travels from centre. */
  travel: 34,
  depths: { headlineBack: 0.35, product: 1, headlineFront: 1.5, callouts: 0.7 },
  catchUp: SPRINGS.floaty.catchUp,
} as const;

/** Magnetic buttons and tiles. */
export const MAGNET = {
  /** Share of the cursor's offset the element travels. */
  strength: 0.32,
  /** Cursor must be inside this many px of the element's edge to pull. */
  radius: 90,
  catchUp: SPRINGS.snappy.catchUp,
} as const;

/** The scroll-velocity-reactive ticker in the bottom HUD. */
export const TICKER = {
  /** Seconds for one full loop at rest. */
  baseDuration: 26,
  /** Velocity multiplier — scrolling hard speeds the ticker up and can flip it. */
  velocityBoost: 0.055,
  maxMultiplier: 5,
} as const;

/** Headline reaction to scroll velocity. */
export const HEADLINE = {
  skewPerVelocity: 0.055,
  maxSkew: 7,
  /** Horizontal stretch at full velocity, as a scaleX delta. */
  stretch: 0.035,
  /**
   * Per-letter stagger on entry, as a fraction of the chapter — the same unit
   * as the beat windows, because the entrance is authored in those units and
   * scaled up when it plays in real time. An eight-letter word at 0.006 takes
   * ~1s to land at intro scale.
   */
  letterStagger: 0.006,
} as const;

/** Chapter timeline shape. Progress fractions, not seconds — this is scrubbed. */
export const CHAPTER = {
  /** Scroll length of a pinned chapter, as a multiple of viewport height. */
  pinHeightVh: 400,
  /**
   * Seconds the scrub takes to catch up to the scrollbar. `true` would bind the
   * timeline to the raw scroll position and pass every bit of wheel jitter
   * straight through; a short lag lets the motion keep easing after the scroll
   * stops. Raise it for heavier, more cinematic; lower for tighter.
   */
  scrub: 0.6,
  beats: {
    enter: [0, 0.15],
    float: [0.15, 0.4],
    flip: [0.4, 0.55],
    chain: [0.55, 0.8],
    exit: [0.8, 1],
  },
  /** Product scale across the float beat. */
  floatScale: [1, 1.08],
  /**
   * Product scale across the chain close-up. The product well is 46vw, so it
   * takes more than 2x for the crop to actually bleed off the frame edges the
   * way the reference does — at 1.6 it reads as a floating rectangle.
   */
  chainScale: [1.7, 2.4],
  /** Degrees the bag rotates past 180 before settling, on the flip. */
  flipOvershoot: 8,
  /** CSS perspective for the flip, in px. */
  perspective: 1400,
  /**
   * The first chapter plays its entrance in real time when the preloader lifts,
   * rather than waiting for the first wheel click. This converts the beat's
   * timeline fractions into seconds: the enter window is 0.15 long, so at 20
   * the entrance runs 3s and the pendulum settles over roughly 1.8 of them.
   */
  introScale: 20,
} as const;

/** The two-frame charm story. */
export const CHARMS_ACT = {
  /** Scroll length of one pair's pinned sequence, as a multiple of viewport height. */
  pinHeightVh: 300,
  /** See CHAPTER.scrub. */
  scrub: 0.5,
  beats: {
    closed: [0, 0.25],
    open: [0.25, 0.5],
    clink: [0.5, 0.75],
    merge: [0.75, 1],
  },
  /** How far each frame slides out when the doors open, as a % of its width. */
  doorTravel: 7,
  /** Degrees each frame tilts as it opens. */
  doorTilt: 2,
  /** Charm scale once its frame is open. */
  closeUpScale: 1.4,
  /** Degrees the charms swing toward each other before they meet. */
  clinkSwing: 23,
  /** Screen shake on impact, in px. */
  shake: 6,
  /** Rope length from the ring to the charm, as a fraction of frame height. */
  ropeSpan: 0.3,
} as const;

/** Matter.js collection pile (phase 4). Kept here so the dials live together. */
export const PILE = {
  gravity: 1,
  restitution: 0.5,
  friction: 0.3,
  frictionAir: 0.012,
  /** Mobile caps the body count — 20 puffer bags on a phone is not a good time. */
  maxBodies: { mobile: 12, desktop: 24 },
  /** Scroll velocity -> upward impulse on the pile. */
  scrollImpulse: 0.0032,
} as const;

/** Device/perf guards. */
export const PERF = {
  maxDpr: 2,
  /** Below this viewport width, asymmetric layouts collapse to one column. */
  mobileBreakpoint: 768,
} as const;

export const LENIS = {
  lerp: 0.1,
  wheelMultiplier: 1,
  touchMultiplier: 1.6,
  syncTouch: true,
} as const;
