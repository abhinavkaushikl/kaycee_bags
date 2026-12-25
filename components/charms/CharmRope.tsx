'use client';

/**
 * The cord a charm hangs from, inside one frame.
 *
 * Same trick as the bag's strap: both ends are pinned, so the timeline keeps
 * control of where the charm is while the middle is simulated and reacts to
 * scroll velocity and the cursor.
 *
 * The charm swings by rotating about the ring, which *does* move its pivot —
 * unlike the bag, which rotates about its own hang point. So the free end is
 * placed from the swing angle directly: ring + span * (sin θ, cos θ). Reading
 * the angle off the GSAP transform costs nothing and keeps the rope and the
 * charm from ever disagreeing about where the charm is.
 */

import { useEffect, useRef } from 'react';

import { gsap } from '@/lib/gsap';
import { Rope } from '@/lib/verlet';
import { useMotion } from '@/components/providers/MotionProvider';
import { useOnScreen } from '@/lib/useOnScreen';
import { CHARMS_ACT, PERF, ROPE } from '@/physics.config';

type Props = {
  /** Carries the scrubbed swing. Origin at the ring. */
  swingRef: React.RefObject<HTMLDivElement | null>;
  /** Carries the live, velocity-driven sway. Also origin at the ring. */
  swayRef: React.RefObject<HTMLDivElement | null>;
  colour: string;
};

export function CharmRope({ swingRef, swayRef, colour }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { subscribe, reducedMotion } = useMotion();
  // Off-screen acts solve nothing. See the same note in Strap.
  const { ref: hostRef, onScreen } = useOnScreen<HTMLDivElement>();

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent || reducedMotion || !onScreen) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let span = 0;
    let rope: Rope | null = null;
    let box = parent.getBoundingClientRect();

    const measure = () => {
      box = parent.getBoundingClientRect();
    };

    const build = () => {
      measure();
      w = box.width;
      h = box.height;
      span = Math.max(h * CHARMS_ACT.ropeSpan, 1);

      const dpr = Math.min(window.devicePixelRatio || 1, PERF.maxDpr);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      rope = new Rope(
        {
          segments: 10,
          // Shorter than the gap it spans, so it hangs taut rather than bowing.
          segmentLength: span / 10,
          gravity: ROPE.gravity,
          friction: ROPE.friction,
          iterations: ROPE.constraintIterations,
        },
        w * 0.5,
        0,
      );
    };

    build();
    const ro = new ResizeObserver(build);
    ro.observe(parent);

    let frames = 0;

    const stop = subscribe(({ velocity, pointerPx, hasPointer, delta, paused }) => {
      if (!rope) return;

      if (!paused) {
        if (frames++ % 12 === 0) measure();

        const dt = gsap.utils.clamp(0.4, 2, delta * 60);
        // The two rotations are nested, so the charm's real angle is their sum.
        const scrubbed = swingRef.current
          ? (gsap.getProperty(swingRef.current, 'rotation') as number)
          : 0;
        const ambient = swayRef.current
          ? (gsap.getProperty(swayRef.current, 'rotation') as number)
          : 0;
        const rad = ((scrubbed + ambient) * Math.PI) / 180;

        rope.pin(0, w * 0.5, 0);
        rope.pin(rope.length - 1, w * 0.5 + Math.sin(rad) * span, Math.cos(rad) * span);

        rope.push(velocity * ROPE.scrollSway * 40 * -1, 0);

        if (hasPointer) {
          rope.attract(
            pointerPx.x - box.left,
            pointerPx.y - box.top,
            ROPE.pointerRadius * 0.7,
            ROPE.pointerPull,
          );
        }

        rope.solve(dt);
      }

      // Clear only what was drawn. The canvas spans the whole stage, so
      // clearing all of it repaints millions of pixels to erase one line.
      const dirty = rope.bounds(20);
      ctx.clearRect(dirty.x, dirty.y, dirty.w, dirty.h);
      ctx.clearRect(w * 0.5 - 14, -14, 28, 28);
      rope.stroke(ctx, 2.5, colour);

      ctx.beginPath();
      ctx.arc(w * 0.5, 2, 8, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = colour;
      ctx.stroke();
    });

    return () => {
      stop();
      ro.disconnect();
    };
  }, [subscribe, reducedMotion, onScreen, colour, swingRef, swayRef]);

  if (reducedMotion) return null;

  return (
    <div ref={hostRef} className="kc-layer-canvas pointer-events-none absolute inset-0">
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
    </div>
  );
}
