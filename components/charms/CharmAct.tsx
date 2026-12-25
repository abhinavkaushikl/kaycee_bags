'use client';

/**
 * One charm pair, as a pinned four-beat sequence.
 *
 *   0–25%    CLOSED  Two frames sit together. A charm hangs still in each, on a
 *                    verlet cord from a ring at the top edge.
 *  25–50%    OPEN    The frames slide apart and tilt, like doors opening, and
 *                    each charm pushes to a 1.4x close-up. Names fade in.
 *  50–75%    CLINK   The charms swing toward each other, meet at the gap, and
 *                    land: spark burst, a 6px shake through the whole stage,
 *                    and a soft squash on both. The copy swaps.
 *  75–100%   MERGE   The frames re-merge, the bag rises into the gap, and the
 *                    pair settles onto it — bag and charms swinging together
 *                    under the new weight.
 *
 * Same rules as a bag chapter: one scrubbed timeline of duration 1, so every
 * position reads as a fraction, and nothing is primed with a transform in
 * markup, because GSAP would fold it into its own values.
 */

import Image from 'next/image';
import { useEffect, useRef } from 'react';

import { gsap, ScrollTrigger } from '@/lib/gsap';
import { useMotion } from '@/components/providers/MotionProvider';
import { getBag } from '@/data/bags';
import { getCharm, type CharmPair } from '@/data/charms';
import { CHARMS_ACT, IMPACT } from '@/physics.config';
import { CharmRope } from './CharmRope';

const B = CHARMS_ACT.beats;

/** Shrinking alternation — reads as a damped settle however it is scrubbed. */
function settle(amp: number, swings = 5, decay = 0.55) {
  const out: number[] = [];
  let a = amp;
  for (let i = 0; i < swings; i++) {
    out.push(i % 2 ? -a : a);
    a *= decay;
  }
  out.push(0);
  return out;
}

/**
 * Spark geometry, rounded at module scope.
 *
 * `Math.sin`/`Math.cos` are not required by the spec to be correctly rounded,
 * and Node and V8-in-Chrome disagree in the last bit — which is enough for
 * React to report a hydration mismatch on the rendered coordinates. Rounding
 * to three decimals makes the server and client strings identical.
 */
const SPARK_LINES = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2;
  const r = (n: number) => Number(n.toFixed(3));
  return {
    x1: r(Math.cos(a) * 14),
    y1: r(Math.sin(a) * 14),
    x2: r(Math.cos(a) * 34),
    y2: r(Math.sin(a) * 34),
  };
});

function Spark() {
  return (
    <svg
      data-spark
      viewBox="-50 -50 100 100"
      aria-hidden="true"
      className="pointer-events-none absolute h-40 w-40 opacity-0"
      style={{ left: '50%', top: '42%', marginLeft: '-5rem', marginTop: '-5rem' }}
    >
      {SPARK_LINES.map((l, i) => (
        <line
          key={i}
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

type Props = {
  pair: CharmPair;
  /** The first act owns the #charms anchor. */
  anchorId?: string;
  index: string;
};

export function CharmAct({ pair, anchorId, index }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const leftFrameRef = useRef<HTMLDivElement>(null);
  const rightFrameRef = useRef<HTMLDivElement>(null);
  const leftSwingRef = useRef<HTMLDivElement>(null);
  const rightSwingRef = useRef<HTMLDivElement>(null);
  const leftSwayRef = useRef<HTMLDivElement>(null);
  const rightSwayRef = useRef<HTMLDivElement>(null);
  const leftCharmRef = useRef<HTMLDivElement>(null);
  const rightCharmRef = useRef<HTMLDivElement>(null);
  const bagRef = useRef<HTMLDivElement>(null);
  const bagSwingRef = useRef<HTMLDivElement>(null);
  const copyReelRef = useRef<HTMLDivElement>(null);

  const { subscribe, reducedMotion } = useMotion();

  const left = getCharm(pair.left);
  const right = getCharm(pair.right);
  const bag = getBag(pair.landsOn);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || !shakeRef.current) return;

    if (reducedMotion) {
      // Static fallback: frames apart, charms at rest, nothing pinned.
      gsap.set([leftFrameRef.current, rightFrameRef.current], { clearProps: 'all' });
      return;
    }

    const ctx = gsap.context(() => {
      const names = stage.querySelectorAll('[data-charm-name]');
      const spark = stage.querySelector('[data-spark]');

      // Transform origins are set here, not in markup, so GSAP owns them.
      gsap.set(
        [leftSwingRef.current, rightSwingRef.current, leftSwayRef.current, rightSwayRef.current],
        { transformOrigin: '50% 0%' },
      );
      gsap.set([leftCharmRef.current, rightCharmRef.current], { transformOrigin: '50% 0%' });
      gsap.set(bagSwingRef.current, { transformOrigin: '50% 0%' });
      gsap.set(bagRef.current, { opacity: 0, scale: 0.55 });
      gsap.set(spark, { opacity: 0, scale: 0.3 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${window.innerHeight * (CHARMS_ACT.pinHeightVh / 100)}`,
          pin: stage,
          // Section height already equals the pin, so no extra spacer — see
          // the same note in BagChapter.
          pinSpacing: false,
          scrub: CHARMS_ACT.scrub,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      /* ---- OPEN ---------------------------------------------------------- */

      tl.fromTo(
        leftFrameRef.current,
        { xPercent: 0, rotate: 0 },
        {
          xPercent: -CHARMS_ACT.doorTravel,
          rotate: -CHARMS_ACT.doorTilt,
          duration: B.open[1] - B.open[0],
          ease: 'kaycei',
        },
        B.open[0],
      )
        .fromTo(
          rightFrameRef.current,
          { xPercent: 0, rotate: 0 },
          {
            xPercent: CHARMS_ACT.doorTravel,
            rotate: CHARMS_ACT.doorTilt,
            duration: B.open[1] - B.open[0],
            ease: 'kaycei',
          },
          B.open[0],
        )
        .fromTo(
          [leftCharmRef.current, rightCharmRef.current],
          { scale: 1 },
          { scale: CHARMS_ACT.closeUpScale, duration: 0.22, ease: 'kaycei' },
          B.open[0] + 0.02,
        )
        .fromTo(
          names,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.1, stagger: 0.04, ease: 'kaycei' },
          B.open[0] + 0.1,
        );

      /* ---- CLINK --------------------------------------------------------- */

      // They swing in, meet, and ring rather than stopping dead.
      tl.to(
        leftSwingRef.current,
        {
          keyframes: { rotation: settle(CHARMS_ACT.clinkSwing), easeEach: 'kaycei' },
          duration: 0.2,
        },
        B.clink[0],
      )
        .to(
          rightSwingRef.current,
          {
            keyframes: { rotation: settle(-CHARMS_ACT.clinkSwing), easeEach: 'kaycei' },
            duration: 0.2,
          },
          B.clink[0],
        )
        // Impact, a little after they start closing.
        .to(
          [leftCharmRef.current, rightCharmRef.current],
          {
            keyframes: {
              scaleX: [IMPACT.squash.scaleX, IMPACT.stretch.scaleX, 1].map(
                (v) => v * CHARMS_ACT.closeUpScale,
              ),
              scaleY: [IMPACT.squash.scaleY, IMPACT.stretch.scaleY, 1].map(
                (v) => v * CHARMS_ACT.closeUpScale,
              ),
              easeEach: 'overshoot',
            },
            duration: 0.07,
          },
          B.clink[0] + 0.05,
        )
        .to(spark, { opacity: 1, scale: 1.5, duration: 0.05, ease: 'overshoot' }, B.clink[0] + 0.05)
        .to(spark, { opacity: 0, scale: 1.9, duration: 0.07, ease: 'kaycei' }, B.clink[0] + 0.1)
        // The whole stage takes the hit.
        .to(
          shakeRef.current,
          {
            keyframes: {
              x: [CHARMS_ACT.shake, -CHARMS_ACT.shake, CHARMS_ACT.shake * 0.5, 0],
              y: [-CHARMS_ACT.shake * 0.6, CHARMS_ACT.shake * 0.4, 0, 0],
              easeEach: 'kaycei',
            },
            duration: 0.06,
          },
          B.clink[0] + 0.05,
        )
        .to(copyReelRef.current, { yPercent: -50, duration: 0.08, ease: 'slot' }, B.clink[0] + 0.04);

      /* ---- MERGE --------------------------------------------------------- */

      tl.to(
        [leftFrameRef.current, rightFrameRef.current],
        { xPercent: 0, rotate: 0, duration: 0.14, ease: 'kaycei' },
        B.merge[0],
      )
        .to(names, { opacity: 0, duration: 0.05, ease: 'kaycei' }, B.merge[0])
        // The bag rises into the gap and takes the pair's weight.
        .to(
          bagRef.current,
          { opacity: 1, scale: 1, duration: 0.12, ease: 'overshoot' },
          B.merge[0] + 0.02,
        )
        .to(
          bagSwingRef.current,
          { keyframes: { rotation: settle(7, 5, 0.5), easeEach: 'kaycei' }, duration: 0.16 },
          B.merge[0] + 0.08,
        )
        // The charms ride the same swing, a touch behind.
        .to(
          [leftSwingRef.current, rightSwingRef.current],
          { keyframes: { rotation: settle(5, 5, 0.5), easeEach: 'kaycei' }, duration: 0.16 },
          B.merge[0] + 0.09,
        )
        .to(
          [leftCharmRef.current, rightCharmRef.current],
          { scale: 1, duration: 0.12, ease: 'kaycei' },
          B.merge[0] + 0.02,
        );
    }, section);

    return () => ctx.revert();
  }, [pair.left, pair.right, pair.landsOn, reducedMotion]);

  /* ---- ambient: the cords react to scroll velocity ---------------------- */
  useEffect(() => {
    if (reducedMotion) return;
    const stage = stageRef.current;
    if (!stage) return;

    const sways = stage.querySelectorAll<HTMLElement>('[data-charm-sway]');
    if (!sways.length) return;

    const to = gsap.quickTo(sways, 'rotation', { duration: 0.7, ease: 'kaycei' });

    let visible = false;
    const st = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        visible = self.isActive;
      },
    });
    visible = st.isActive;

    const stop = subscribe(({ velocity, paused }) => {
      if (paused || !visible) return;
      to(gsap.utils.clamp(-9, 9, -velocity * 26));
    });

    return () => {
      stop();
      st.kill();
      gsap.killTweensOf(sways);
    };
  }, [subscribe, reducedMotion]);

  if (!left || !right) return null;

  const frame = (
    side: 'left' | 'right',
    charm: NonNullable<ReturnType<typeof getCharm>>,
    word: string,
    colour: string,
    frameRef: React.RefObject<HTMLDivElement | null>,
    swingRef: React.RefObject<HTMLDivElement | null>,
    swayRef: React.RefObject<HTMLDivElement | null>,
    charmRef: React.RefObject<HTMLDivElement | null>,
  ) => (
    <div
      ref={frameRef}
      className="relative flex-1 overflow-hidden"
      style={{ background: colour, borderRadius: 'var(--radius-frame)' }}
    >
      {/* Giant split headline, one word per line. */}
      <h3
        className="kc-display pointer-events-none absolute inset-x-0 top-[14%] px-[3vw] text-center text-white"
        style={{ fontSize: 'clamp(2rem, 7vw, 6rem)' }}
      >
        {word.split(' ').map((w) => (
          <span key={w} className="block">
            {w}
          </span>
        ))}
      </h3>

      <CharmRope swingRef={swingRef} swayRef={swayRef} colour="#FFFFFF" />

      {/* Both rotate about the ring at the top edge: the outer one is scrubbed
          by the timeline, the inner one carries the live velocity sway, so the
          two add instead of overwriting each other. */}
      <div ref={swingRef} className="absolute inset-0">
        <div ref={swayRef} data-charm-sway className="absolute inset-0">
          <div
            className="absolute left-1/2 w-[42%] max-w-[230px] -translate-x-1/2"
            style={{ top: `${CHARMS_ACT.ropeSpan * 100}%` }}
          >
            <div ref={charmRef}>
              <Image
                src={charm.img}
                alt={charm.alt}
                width={charm.intrinsic[0]}
                height={charm.intrinsic[1]}
                sizes="(max-width: 768px) 42vw, 21vw"
                className="h-auto w-full select-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div
        data-charm-name
        className="pointer-events-none absolute inset-x-0 bottom-[6%] px-4 text-center opacity-0"
      >
        <p className="kc-eyebrow text-white/80">{charm.name}</p>
        <p className="kc-body mx-auto mt-2 max-w-[28ch] text-[12px] text-white/65 md:text-[13px]">
          {charm.line}
        </p>
      </div>

      <Spark />
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id={anchorId}
      aria-label={`Charms — ${pair.leftWord} ${pair.rightWord}`}
      className="scroll-mt-0"
      style={{ background: 'var(--color-ink)', minHeight: `${CHARMS_ACT.pinHeightVh}vh` }}
    >
      <div
        ref={stageRef}
        className="relative min-h-[100dvh] overflow-hidden"
        style={{ padding: 'var(--frame-inset)' }}
      >
        <div ref={shakeRef} className="relative h-full">
          <div
            className="flex h-full min-h-[calc(100dvh-2*var(--frame-inset))] flex-col gap-2 md:flex-row md:gap-3"
          >
            {frame(
              'left',
              left,
              pair.leftWord,
              pair.frames[0],
              leftFrameRef,
              leftSwingRef,
              leftSwayRef,
              leftCharmRef,
            )}
            {frame(
              'right',
              right,
              pair.rightWord,
              pair.frames[1],
              rightFrameRef,
              rightSwingRef,
              rightSwayRef,
              rightCharmRef,
            )}
          </div>

          {/* The bag the pair lands on, rising into the gap between the frames. */}
          {bag && (
            <div
              ref={bagRef}
              aria-hidden="true"
              className="kc-layer-product pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div ref={bagSwingRef} className="w-[42vw] max-w-[380px] md:w-[22vw]">
                <Image
                  src={bag.frontImg}
                  alt=""
                  width={bag.intrinsic[0]}
                  height={bag.intrinsic[1]}
                  sizes="(max-width: 768px) 42vw, 22vw"
                  className="h-auto w-full select-none drop-shadow-[0_30px_60px_rgba(0,0,0,0.45)]"
                />
              </div>
            </div>
          )}

          {/* Section index and the swapping copy line. */}
          <div className="kc-layer-chrome pointer-events-none absolute left-[4vw] top-[3svh] md:left-[3vw]">
            <span className="kc-eyebrow text-white/60">({index})</span>
          </div>

          <div className="kc-layer-chrome pointer-events-none absolute inset-x-0 bottom-[calc(var(--hud-height)+2.5rem)] flex justify-center px-4">
            <div className="overflow-hidden text-[14px] md:text-[17px]" style={{ height: '2.2em' }}>
              <div ref={copyReelRef}>
                <p className="kc-body flex h-[2.2em] items-center justify-center text-white">
                  {pair.closedLine}
                </p>
                <p className="kc-body flex h-[2.2em] items-center justify-center text-white">
                  {pair.clinkLine}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
