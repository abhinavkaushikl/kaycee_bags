'use client';

/**
 * The strap the bag hangs from, and the ring it hangs on.
 *
 * The rope is pinned at the ring and again at the bag's pivot, so the length
 * between them is simulated while both ends stay exactly where the timeline put
 * them. The pivot only ever moves in Y — rotating the bag about its own pivot
 * does not move the pivot — so the rope can track it from the drop element's
 * GSAP transform instead of measuring the DOM every frame.
 *
 * Scroll velocity sways the free points sideways and the cursor drags the ones
 * near it. Both effects are on the free middle of the rope only, so the ends
 * stay honest.
 */

import { useEffect, useRef } from 'react';

import { gsap } from '@/lib/gsap';
import { Rope } from '@/lib/verlet';
import { useMotion } from '@/components/providers/MotionProvider';
import { useOnScreen } from '@/lib/useOnScreen';
import { PERF, ROPE } from '@/physics.config';

type Props = {
  /** Element carrying the bag's drop/exit translateY. */
  dropRef: React.RefObject<HTMLDivElement | null>;
  /** Pivot position inside the stage, as fractions of the stage box. */
  pivot: { x: number; y: number };
  colour: string;
};

export function Strap({ dropRef, pivot, colour }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { subscribe, reducedMotion } = useMotion();
  // Every chapter is mounted at once. Without this the page runs one verlet
  // solver and one canvas repaint per chapter, every frame, for ropes nobody
  // can see.
  const { ref: hostRef, onScreen } = useOnScreen<HTMLDivElement>();

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent || reducedMotion || !onScreen) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let rope: Rope | null = null;
    // Cached layout. Re-read on resize and a few times a second, never per frame.
    let box = parent.getBoundingClientRect();
    let dropHeight = 0;

    const measure = () => {
      box = parent.getBoundingClientRect();
      dropHeight = dropRef.current?.offsetHeight ?? 0;
    };

    const build = () => {
      measure();
      w = box.width;
      h = box.height;

      const dpr = Math.min(window.devicePixelRatio || 1, PERF.maxDpr);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const anchorX = w * pivot.x;
      const anchorY = 0;
      const span = Math.max(h * pivot.y, 1);
      rope = new Rope(
        {
          segments: ROPE.segments,
          // Deliberately shorter than the span divided by the gaps, so the
          // rope is taut at rest rather than bowing across the top of the frame.
          segmentLength: span / ROPE.segments,
          gravity: ROPE.gravity,
          friction: ROPE.friction,
          iterations: ROPE.constraintIterations,
        },
        anchorX,
        anchorY,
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

        // Where the bag's pivot is right now. The timeline moves the bag with
        // yPercent, so read that and convert — `y` would always be 0 here.
        // Rotation about the pivot never moves the pivot, so this is the whole
        // story: one scalar, no per-frame measuring of the bag itself.
        const dropPct = dropRef.current
          ? (gsap.getProperty(dropRef.current, 'yPercent') as number)
          : 0;
        const dropY = (dropPct / 100) * dropHeight;

        rope.pin(0, w * pivot.x, 0);
        rope.pin(rope.length - 1, w * pivot.x, h * pivot.y + dropY);

        rope.push(velocity * ROPE.scrollSway * 60 * -1, 0);

        // Cursor is in viewport space; the rope is in stage space. Skipped
        // entirely on touch, where there is no cursor to follow.
        if (hasPointer) {
          rope.attract(
            pointerPx.x - box.left,
            pointerPx.y - box.top,
            ROPE.pointerRadius,
            ROPE.pointerPull,
          );
        }

        rope.solve(dt);
      }

      // Clear only what was drawn. The canvas spans the whole stage, so
      // clearing all of it repaints millions of pixels to erase one line.
      const dirty = rope.bounds(ROPE.thickness * 4 + 14);
      ctx.clearRect(dirty.x, dirty.y, dirty.w, dirty.h);
      ctx.clearRect(w * pivot.x - 14, -14, 28, 28);
      rope.stroke(ctx, ROPE.thickness, colour);

      // The ring at the top edge.
      ctx.beginPath();
      ctx.arc(w * pivot.x, 2, 9, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = colour;
      ctx.stroke();
    });

    return () => {
      stop();
      ro.disconnect();
    };
  }, [subscribe, reducedMotion, onScreen, pivot.x, pivot.y, colour, dropRef]);

  if (reducedMotion) return null;

  return (
    <div ref={hostRef} className="kc-layer-canvas pointer-events-none absolute inset-0">
      <canvas
        ref={canvasRef}
        data-strap
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}
