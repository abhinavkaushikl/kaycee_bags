'use client';

/**
 * One bag, one pinned act.
 *
 * The section is pinned for `CHAPTER.pinHeightVh` and a single scrubbed
 * timeline of total duration 1 is laid across it, so every position in the
 * code reads as a fraction of the chapter and matches the beats in
 * physics.config.ts exactly.
 *
 *   0 – 15%   ENTER  drop on the strap, go taut, swing, settle. Letters stagger
 *                    in, copy reveals through its mask, the canvas colour opens
 *                    out of the bag's own position as a clip-path circle.
 *  15 – 40%   FLOAT  scrubbed scale, the two headline words drift at different
 *                    rates, the bag sways with scroll velocity.
 *  40 – 55%   FLIP   rotateY past 180 and settle back. The shadow compresses
 *                    through the half-turn and the back face — the chain
 *                    close-up — takes over at 90 degrees on its own. Headline
 *                    rolls slot-machine style to the flip words.
 *  55 – 80%   CHAIN  push to 1.6x and off-frame, parallax it, draw the callout
 *                    leaders in, let the verlet strap keep swaying.
 *  80 – 100%  EXIT   unhook and fall out of frame under gravity with a little
 *                    rotation, roll the index, wipe the next colourway in.
 *
 * Scrubbed motion cannot decay over time, because time is the scrollbar — so
 * the pendulum settle is authored as a run of shrinking keyframes. On top of
 * that sits an ambient layer driven by live scroll velocity and the pointer,
 * which is what the HUD pause button actually stops.
 */

import Image from 'next/image';
import { useEffect, useRef } from 'react';

import { gsap, ScrollTrigger } from '@/lib/gsap';
import { useMotion } from '@/components/providers/MotionProvider';
import { useChapter } from '@/components/providers/ChapterProvider';
import type { Bag } from '@/data/bags';
import { CHAPTER, HEADLINE, IMPACT, PARALLAX, PENDULUM } from '@/physics.config';
import { ChapterHeadline } from './ChapterHeadline';
import { Callouts, CalloutLabels, DEFAULT_CALLOUTS } from './Callouts';
import { Strap } from './Strap';
import { WhatsAppCta } from '@/components/ui/WhatsAppCta';
import { bagOrderUrl } from '@/lib/whatsapp';

type Props = {
  bag: Bag;
  index: string;
  /** The index the counter rolls to on exit. */
  nextIndex: string;
  /** Colour that wipes in as this chapter leaves. */
  nextBg: string;
  /** First chapter on the page: its image is preloaded and it owns the LCP. */
  priority?: boolean;
  /**
   * Play the entrance in real time when the preloader lifts, instead of
   * scrubbing it. True for the chapter that is already on screen at load.
   */
  playIntro?: boolean;
};

/** Shrinking alternation that reads as a damped settle when scrubbed. */
function pendulumKeyframes() {
  const out: number[] = [];
  let amp = PENDULUM.amplitude;
  for (let i = 0; i < PENDULUM.halfSwings; i++) {
    out.push(i % 2 ? -amp : amp);
    amp *= PENDULUM.decay;
  }
  out.push(0);
  return out;
}

export function BagChapter({
  bag,
  index,
  nextIndex,
  nextBg,
  priority = false,
  playIntro = false,
}: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const wipeRef = useRef<HTMLDivElement>(null);

  const dropRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const squashRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  const topHeadRef = useRef<HTMLDivElement>(null);
  const bottomHeadRef = useRef<HTMLDivElement>(null);
  const copyReelRef = useRef<HTMLDivElement>(null);
  const copyBlockRef = useRef<HTMLDivElement>(null);
  const indexReelRef = useRef<HTMLSpanElement>(null);
  const introRef = useRef<gsap.core.Timeline | null>(null);

  const { subscribe, reducedMotion, ready } = useMotion();
  const { setActiveSlug } = useChapter();

  const [px, py] = bag.hangPoint;
  // Where the bag hangs from, as a fraction of the stage. The strap pins its
  // free end here and the product is offset so its measured hang point lands
  // on exactly the same spot — one number, so they cannot drift apart.
  const pivot = { x: 0.5, y: 0.17 };

  /* ---- the act ----------------------------------------------------------- */
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    if (reducedMotion) {
      // Static fallback: everything at rest, nothing pinned, nothing clipped.
      gsap.set([dropRef.current, swingRef.current, squashRef.current, flipRef.current], {
        clearProps: 'all',
      });
      gsap.set(canvasRef.current, { clipPath: 'none' });
      gsap.set(stage.querySelectorAll('[data-letter]'), { opacity: 1, yPercent: 0, skewY: 0 });
      ScrollTrigger.create({
        trigger: section,
        start: 'top 60%',
        onEnter: () => setActiveSlug(bag.slug),
        onEnterBack: () => setActiveSlug(bag.slug),
      });
      return;
    }

    const ctx = gsap.context(() => {
      const topLetters = topHeadRef.current?.querySelectorAll('[data-letter]') ?? [];
      const bottomLetters = bottomHeadRef.current?.querySelectorAll('[data-letter]') ?? [];
      const reels = stage.querySelectorAll('[data-reel]');
      const leaders = stage.querySelectorAll<SVGPathElement>('[data-leader]');
      const dots = stage.querySelectorAll('[data-leader-dot]');
      const labels = stage.querySelectorAll('[data-callout-label]');
      const calloutSvg = stage.querySelector('[data-callouts]');
      const strap = stage.querySelector('[data-strap]');

      // The wipe is primed here rather than in markup, for the reason above.
      gsap.set(wipeRef.current, { yPercent: 100, opacity: 1 });

      // Prime each leader so it can be drawn in with a dash offset.
      leaders.forEach((path) => {
        const len = path.getTotalLength();
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      });

      /**
       * The entrance is authored once, in chapter fractions, and `k` decides
       * what those fractions mean. At k = 1 it is 15% of a scrubbed timeline;
       * at `CHAPTER.introScale` the same numbers are seconds, so the first
       * chapter can drop its bag in real time when the preloader lifts — which
       * is where the brief puts it — without a second copy of the beat.
       */
      const buildEnter = (tl: gsap.core.Timeline, k: number, reveal: boolean) => {
        if (reveal) {
          tl.fromTo(
            canvasRef.current,
            { clipPath: `circle(0% at ${pivot.x * 100}% ${pivot.y * 100}%)` },
            {
              clipPath: `circle(145% at ${pivot.x * 100}% ${pivot.y * 100}%)`,
              duration: 0.085 * k,
              ease: 'kaycei',
            },
            0,
          );
        }

        tl
          // The drop. Accelerates like gravity, arrives as the strap goes taut.
          .fromTo(
            dropRef.current,
            { yPercent: -165 },
            { yPercent: 0, duration: 0.055 * k, ease: 'drop' },
            0,
          )
          // Taut: squash, release past rest, settle.
          .to(
            squashRef.current,
            {
              // Object-form keyframes, so the tween's own duration still governs.
              keyframes: {
                scaleX: [IMPACT.squash.scaleX, IMPACT.stretch.scaleX, 1],
                scaleY: [IMPACT.squash.scaleY, IMPACT.stretch.scaleY, 1],
                easeEach: 'overshoot',
              },
              duration: 0.045 * k,
            },
            0.052 * k,
          )
          // The settle. Shrinking alternation, so it reads as damped either way
          // it is played or scrubbed.
          .to(
            swingRef.current,
            {
              keyframes: { rotate: pendulumKeyframes(), easeEach: 'kaycei' },
              duration: 0.09 * k,
            },
            0.056 * k,
          )
          // Words slide in from opposite sides…
          .fromTo(
            topHeadRef.current,
            { xPercent: -9 },
            { xPercent: 0, duration: 0.1 * k, ease: 'kaycei' },
            0.01 * k,
          )
          .fromTo(
            bottomHeadRef.current,
            { xPercent: 9 },
            { xPercent: 0, duration: 0.1 * k, ease: 'kaycei' },
            0.01 * k,
          )
          // …with the letters rising out of the mask on a stagger.
          .fromTo(
            topLetters,
            { yPercent: 118, skewY: 8, opacity: 0 },
            {
              yPercent: 0,
              skewY: 0,
              opacity: 1,
              duration: 0.07 * k,
              ease: 'overshoot',
              stagger: HEADLINE.letterStagger * k,
            },
            0.015 * k,
          )
          .fromTo(
            bottomLetters,
            { yPercent: 118, skewY: -8, opacity: 0 },
            {
              yPercent: 0,
              skewY: 0,
              opacity: 1,
              duration: 0.07 * k,
              ease: 'overshoot',
              stagger: HEADLINE.letterStagger * k,
            },
            0.03 * k,
          )
          .fromTo(
            copyReelRef.current,
            { yPercent: 40, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.05 * k, ease: 'kaycei' },
            0.085 * k,
          );
      };

      // When the entrance is lifted out of the scrub, the remaining four beats
      // stretch to fill the pin. `at` and `len` convert a chapter fraction into
      // a position on whichever timeline is actually carrying it.
      const lo = playIntro ? CHAPTER.beats.float[0] : 0;
      const span = 1 - lo;
      const at = (t: number) => (t - lo) / span;
      const len = (d: number) => d / span;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${window.innerHeight * (CHAPTER.pinHeightVh / 100)}`,
          pin: stage,
          // The section is already exactly as tall as the pin (see its
          // minHeight below), so ScrollTrigger must not add its own spacer —
          // that is what left a dead screen between every act.
          pinSpacing: false,
          scrub: CHAPTER.scrub,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onToggle: (self) => {
            if (self.isActive) setActiveSlug(bag.slug);
          },
        },
      });

      if (playIntro) {
        introRef.current = gsap.timeline({ paused: true });
        // Nothing precedes the first act, so it opens its own colour.
        buildEnter(introRef.current, CHAPTER.introScale, true);
      } else {
        buildEnter(tl, 1, false);
      }

      /* ---- FLOAT ---------------------------------------------------------- */

      tl.fromTo(
        flipRef.current,
        { scale: CHAPTER.floatScale[0] },
        { scale: CHAPTER.floatScale[1], duration: len(0.25), ease: 'kaycei' },
        at(0.15),
      )
        // Two different parallax rates is what opens the gap the bag sits in.
        .to(topHeadRef.current, { xPercent: -1.5, duration: len(0.25), ease: 'kaycei' }, at(0.15))
        .to(bottomHeadRef.current, { xPercent: 1.5, duration: len(0.25), ease: 'kaycei' }, at(0.15));

      /* ---- FLIP ----------------------------------------------------------- */

      tl.to(
        flipRef.current,
        { rotateY: 180 + CHAPTER.flipOvershoot, duration: len(0.105), ease: 'kaycei' },
        at(0.4),
      )
        .to(flipRef.current, { rotateY: 180, duration: len(0.045), ease: 'overshoot' }, at(0.505))
        // Shadow narrows as the bag turns edge-on, then opens back out.
        .to(
          shadowRef.current,
          {
            keyframes: {
              scaleX: [1, 0.4, 1],
              opacity: [0.4, 0.22, 0.4],
              easeEach: 'kaycei',
            },
            duration: len(0.15),
          },
          at(0.4),
        )
        // Slot machine: every reel rolls to its second cell together.
        .to(reels, { yPercent: -50, duration: len(0.085), ease: 'slot' }, at(0.43))
        // Background drops one shade so the flip reads as a different face.
        .to(
          canvasRef.current,
          { backgroundColor: shade(bag.theme.bg, -0.1), duration: len(0.1), ease: 'kaycei' },
          at(0.42),
        );

      /* ---- CHAIN ---------------------------------------------------------- */

      tl.to(flipRef.current, { scale: CHAPTER.chainScale[0], duration: len(0.05), ease: 'kaycei' }, at(0.55))
        .to(
          flipRef.current,
          {
            scale: CHAPTER.chainScale[1],
            xPercent: -14,
            yPercent: 7,
            duration: len(0.2),
            ease: 'kaycei',
          },
          at(0.6),
        )
        .to(calloutSvg, { opacity: 1, duration: len(0.02) }, at(0.62))
        .fromTo(
          dots,
          { opacity: 0, scale: 0.4 },
          { opacity: 1, scale: 1, duration: len(0.03), stagger: len(0.012), ease: 'overshoot' },
          at(0.62),
        )
        .to(
          leaders,
          { strokeDashoffset: 0, duration: len(0.07), stagger: len(0.015), ease: 'kaycei' },
          at(0.625),
        )
        .fromTo(
          labels,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: len(0.04), stagger: len(0.015), ease: 'kaycei' },
          at(0.68),
        );

      /* ---- EXIT ----------------------------------------------------------- */

      tl.to([calloutSvg, labels, dots], { opacity: 0, duration: len(0.025), ease: 'kaycei' }, at(0.8))
        .to(
          flipRef.current,
          { scale: 1, xPercent: 0, yPercent: 0, duration: len(0.06), ease: 'kaycei' },
          at(0.8),
        )
        // Turn the front face back, so it is a whole bag that falls and not a
        // cropped detail.
        .to(flipRef.current, { rotateY: 0, duration: len(0.06), ease: 'kaycei' }, at(0.8))
        // Unhooks and falls, turning as it goes.
        .to(strap, { opacity: 0, duration: len(0.05), ease: 'kaycei' }, at(0.86))
        .to(dropRef.current, { yPercent: 170, duration: len(0.14), ease: 'drop' }, at(0.86))
        .to(swingRef.current, { rotate: 17, duration: len(0.14), ease: 'kaycei' }, at(0.86))
        .to(shadowRef.current, { opacity: 0, scaleX: 0.3, duration: len(0.08), ease: 'kaycei' }, at(0.86))
        // Type and copy leave with the chapter rather than sitting on the
        // next colourway after the wipe has passed over them.
        .to(
          [topHeadRef.current, bottomHeadRef.current, copyBlockRef.current],
          { opacity: 0, duration: len(0.06), ease: 'kaycei' },
          at(0.88),
        )
        .to(indexReelRef.current, { yPercent: -50, duration: len(0.05), ease: 'slot' }, at(0.88))
        // The next colourway wipes up over this one.
        .fromTo(
          wipeRef.current,
          { yPercent: 100 },
          { yPercent: 0, duration: len(0.12), ease: 'kaycei' },
          at(0.88),
        );
    }, section);

    return () => {
      introRef.current = null;
      ctx.revert();
    };
  }, [bag.slug, bag.theme.bg, pivot.x, pivot.y, reducedMotion, setActiveSlug, playIntro]);

  /* ---- hand the entrance its cue ---------------------------------------- */
  useEffect(() => {
    if (!playIntro || !ready || reducedMotion) return;
    introRef.current?.play(0);
  }, [playIntro, ready, reducedMotion]);

  /* ---- the ambient layer ------------------------------------------------ */
  useEffect(() => {
    if (reducedMotion) return;
    const swing = swingRef.current;
    const stage = stageRef.current;
    if (!swing || !stage) return;

    // Live sway rides on a wrapper of its own so it cannot fight the scrubbed
    // rotation the timeline owns on `swingRef`.
    const sway = stage.querySelector<HTMLElement>('[data-sway]');
    const product = stage.querySelector<HTMLElement>('[data-parallax-product]');
    if (!sway) return;

    // `rotation`, not `rotate`: quickTo goes through Tween.resetTo, which only
    // takes GSAP's canonical property names. The shorthand aliases are accepted
    // by an ordinary tween but silently ignored here.
    const toRot = gsap.quickTo(sway, 'rotation', { duration: 0.65, ease: 'kaycei' });
    const toSkew = gsap.quickTo([topHeadRef.current, bottomHeadRef.current], 'skewY', {
      duration: 0.5,
      ease: 'kaycei',
    });
    const toStretch = gsap.quickTo([topHeadRef.current, bottomHeadRef.current], 'scaleX', {
      duration: 0.5,
      ease: 'kaycei',
    });
    const toPx = product
      ? gsap.quickTo(product, 'x', { duration: PARALLAX.catchUp, ease: 'kaycei' })
      : null;
    const toPy = product
      ? gsap.quickTo(product, 'y', { duration: PARALLAX.catchUp, ease: 'kaycei' })
      : null;

    let visible = true;
    const st = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        visible = self.isActive;
      },
    });
    // onToggle does not fire for a section that is already on screen at create
    // time, so seed it from the trigger rather than waiting for a scroll.
    visible = st.isActive;

    const stop = subscribe(({ velocity, pointer, hasPointer, paused }) => {
      if (paused || !visible) return;

      const swingDeg = gsap.utils.clamp(
        -PENDULUM.maxVelocityDegrees,
        PENDULUM.maxVelocityDegrees,
        velocity * PENDULUM.velocityToDegrees * 60,
      );
      toRot(-swingDeg);

      toSkew(gsap.utils.clamp(-HEADLINE.maxSkew, HEADLINE.maxSkew, velocity * HEADLINE.skewPerVelocity * 60));
      toStretch(1 + Math.abs(velocity) * HEADLINE.stretch);

      if (toPx && toPy && hasPointer) {
        toPx(pointer.x * PARALLAX.travel * PARALLAX.depths.product);
        toPy(pointer.y * PARALLAX.travel * PARALLAX.depths.product * 0.5);
      }
    });

    return () => {
      stop();
      st.kill();
      gsap.killTweensOf(
        [sway, topHeadRef.current, bottomHeadRef.current, product].filter(Boolean) as Element[],
      );
    };
  }, [subscribe, reducedMotion]);

  const chainSrc = bag.chainImg ?? bag.frontImg;
  const usesFallbackCrop = !bag.chainImg;

  return (
    <section
      ref={sectionRef}
      id={`chapter-${bag.slug}`}
      aria-labelledby={`chapter-${bag.slug}-title`}
      style={
        {
          '--bag-bg': bag.theme.bg,
          '--bag-frame': bag.theme.frame,
          '--bag-ink': bag.theme.ink,
          '--bag-accent': bag.theme.accent,
          background: bag.theme.frame,
          // Exactly the pin length. Paired with pinSpacing: false, this is what
          // makes one act hand straight over to the next.
          minHeight: `${CHAPTER.pinHeightVh}vh`,
        } as React.CSSProperties
      }
    >
      {/* Outer shell is the contrasting frame colour; the inner core is the canvas. */}
      <div
        ref={stageRef}
        className="relative min-h-[100dvh] overflow-hidden"
        style={{ padding: 'var(--frame-inset)', perspective: `${CHAPTER.perspective}px` }}
      >
        <div
          ref={canvasRef}
          className="relative h-full w-full overflow-hidden"
          style={{
            background: bag.theme.bg,
            minHeight: 'calc(100dvh - 2 * var(--frame-inset))',
            borderRadius: 'var(--radius-frame)',
            // Inner highlight so the canvas reads as a plate sitting in a tray.
            boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.18)',
          }}
        >
          {/* Section index, top-left. */}
          <div className="kc-layer-chrome absolute left-[4vw] top-[5svh] md:left-[3vw]">
            {/* The mask carries the eyebrow size so its `em` and the cells'
                resolve against the same font size — otherwise both indices show. */}
            <span
              className="kc-eyebrow block overflow-hidden"
              style={{ height: '1.4em', color: 'var(--bag-ink)' }}
            >
              <span ref={indexReelRef} className="block">
                <span className="flex h-[1.4em] items-center opacity-70">({index})</span>
                <span className="flex h-[1.4em] items-center opacity-70">({nextIndex})</span>
              </span>
            </span>
          </div>

          {/* Headline, back half. The product covers its lower edge. */}
          <ChapterHeadline
            ref={topHeadRef}
            word={bag.nameTop}
            flipWord={bag.flipHeadline[0]}
            position="top"
            layer="back"
          />

          <Strap dropRef={dropRef} pivot={pivot} colour={bag.theme.ink} />

          {/* The product well. */}
          <div className="kc-layer-product pointer-events-none absolute inset-0">
            <div
              data-parallax-product
              className="absolute"
              style={{ left: '50%', top: `${pivot.y * 100}%` }}
            >
              {/* Shifts the image so its measured hang point sits on the anchor
                  above. Kept on its own node so the pointer parallax, which
                  GSAP writes as x/y on the parent, cannot overwrite it. */}
              <div
                className="w-[78vw] max-w-[620px] md:w-[46vw]"
                style={{ transform: `translate(${-px * 100}%, ${-py * 100}%)` }}
              >
              <div ref={dropRef}>
                <div
                  ref={swingRef}
                  style={{ transformOrigin: `${px * 100}% ${py * 100}%` }}
                >
                  {/* Live sway sits inside the scrubbed rotation so the two add
                      rather than overwrite each other. */}
                  <div
                    data-sway
                    style={{ transformOrigin: `${px * 100}% ${py * 100}%` }}
                  >
                    <div
                      ref={squashRef}
                      style={{ transformOrigin: `${px * 100}% ${py * 100}%` }}
                    >
                      <div
                        ref={flipRef}
                        className="relative"
                        style={{ transformStyle: 'preserve-3d' }}
                      >
                        {/* Front face */}
                        <Image
                          src={bag.frontImg}
                          alt={bag.alt}
                          width={bag.intrinsic[0]}
                          height={bag.intrinsic[1]}
                          priority={priority}
                          // Explicit, not just implied by `priority`: this is
                          // the LCP element on mobile and Next asks for it.
                          loading={priority ? 'eager' : undefined}
                          sizes="(max-width: 768px) 78vw, 46vw"
                          className="h-auto w-full select-none"
                          style={{ backfaceVisibility: 'hidden' }}
                          onLoad={() => ScrollTrigger.refresh()}
                        />

                        {/* Back face: the chain close-up, pre-turned so it is
                            the right way round once the flip passes 90°. */}
                        <div
                          className="absolute inset-0 overflow-hidden"
                          style={{
                            backfaceVisibility: 'hidden',
                            transform: 'rotateY(180deg)',
                            borderRadius: '22px',
                            boxShadow: '0 30px 70px -40px rgb(0 0 0 / 0.55)',
                          }}
                        >
                          <Image
                            src={chainSrc}
                            alt={`${bag.nameTop} ${bag.nameBottom}, chain and hardware detail`}
                            width={bag.intrinsic[0]}
                            height={bag.intrinsic[1]}
                            // A back face is still a painted element as far as
                            // the LCP heuristic is concerned, so the hero's is
                            // loaded up front rather than being flagged as a
                            // lazy LCP candidate. It is needed by the flip anyway.
                            loading={priority ? 'eager' : 'lazy'}
                            sizes="(max-width: 768px) 78vw, 46vw"
                            className="h-full w-full select-none object-cover"
                            style={
                              usesFallbackCrop
                                ? {
                                    // TODO: no dedicated close-up shipped for this
                                    // bag — crop the front image at the hardware.
                                    // Drop a real bag-{slug}-chain.png into
                                    // public/bags and the fallback switches off.
                                    transform: 'scale(2.2)',
                                    objectPosition: `${bag.chainFocus[0]}% ${bag.chainFocus[1]}%`,
                                  }
                                : undefined
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contact shadow, under everything, driven by the flip. */}
                <div
                  ref={shadowRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-full h-[4vh] w-[62%] -translate-x-1/2 rounded-[50%]"
                  style={{
                    background: 'radial-gradient(closest-side, rgb(0 0 0 / 0.5), transparent)',
                    filter: 'blur(14px)',
                    opacity: 0.4,
                  }}
                />
              </div>
              </div>
            </div>
          </div>

          <Callouts />
          <CalloutLabels />

          {/* Headline, front half. The product passes behind these letters. */}
          <ChapterHeadline
            ref={bottomHeadRef}
            word={bag.nameBottom}
            flipWord={bag.flipHeadline[1]}
            position="bottom"
            layer="front"
          />

          {/* Body copy, bottom-left. */}
          <div
            ref={copyBlockRef}
            className="kc-layer-chrome absolute bottom-[calc(var(--hud-height)+9rem)] left-[4vw] max-w-[min(92vw,34ch)] md:bottom-[5svh] md:left-[3vw] md:max-w-[34ch]"
          >
            <h2 id={`chapter-${bag.slug}-title`} className="sr-only">
              {bag.nameTop} {bag.nameBottom}, {bag.colour}
            </h2>

            {/* The mask is exactly one cell tall, and carries the font size so
                both cells and the mask resolve `em` against the same value —
                otherwise the reel's -50% lands mid-line. */}
            <div className="overflow-hidden text-[13px] md:text-[15px]" style={{ height: '6em' }}>
              <div ref={copyReelRef}>
                <div data-reel>
                  <p
                    className="kc-body flex h-[6em] items-start"
                    style={{ color: 'var(--bag-ink)', opacity: 0.88 }}
                  >
                    {bag.line}
                  </p>
                  <p
                    className="kc-body flex h-[6em] items-start"
                    style={{ color: 'var(--bag-ink)', opacity: 0.88 }}
                  >
                    {bag.flipLine}
                  </p>
                </div>
              </div>
            </div>

            <div className="pointer-events-auto mt-4">
              <WhatsAppCta href={bagOrderUrl(bag)} label={`Order the ${bag.nameTop.toLowerCase()}`}>
                Shop {bag.nameTop.toLowerCase()}
              </WhatsAppCta>
            </div>
          </div>

          {/* Next colourway, wiping up on exit. */}
          <div
            ref={wipeRef}
            aria-hidden="true"
            className="kc-layer-front pointer-events-none absolute inset-0"
            style={{
              background: nextBg,
              borderRadius: 'var(--radius-frame)',
              // No transform here on purpose. GSAP parses whatever transform an
              // element already carries into its own `y`, then adds the tweened
              // yPercent to it — so priming this in markup (inline, or with
              // Tailwind's translate-y-full) leaves the wipe a full height low
              // and it never arrives. It starts transparent instead, and the
              // timeline below places it on the first frame it owns.
              opacity: 0,
            }}
          />
        </div>
      </div>
    </section>
  );
}

/** Nudge a hex colour darker or lighter. Used for the one-shade flip shift. */
function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 255) * (1 + amount));
  const g = clamp(((n >> 8) & 255) * (1 + amount));
  const b = clamp((n & 255) * (1 + amount));
  return `rgb(${r} ${g} ${b})`;
}
