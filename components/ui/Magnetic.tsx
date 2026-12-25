'use client';

/**
 * Pulls its child toward the cursor when the cursor gets close.
 *
 * Deliberately not useState — a magnet that re-renders React on pointermove
 * will drop frames the moment there is more than one on screen. The transform
 * is written straight to the node through a gsap quickTo setter, driven off the
 * shared ticker, so the whole page's magnets cost one loop between them.
 */

import { useEffect, useRef, type ReactNode } from 'react';

import { gsap } from '@/lib/gsap';
import { useMotion } from '@/components/providers/MotionProvider';
import { MAGNET } from '@/physics.config';

type Props = {
  children: ReactNode;
  /** Multiplier on the global strength. 0 disables. */
  strength?: number;
  /** Extra px beyond the element's box that still counts as "near". */
  radius?: number;
  className?: string;
};

export function Magnetic({ children, strength = 1, radius = MAGNET.radius, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { subscribe, reducedMotion } = useMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion || strength === 0) return;

    const toX = gsap.quickTo(el, 'x', { duration: MAGNET.catchUp, ease: 'kaycei' });
    const toY = gsap.quickTo(el, 'y', { duration: MAGNET.catchUp, ease: 'kaycei' });

    // Cached so a magnet isn't calling getBoundingClientRect 60 times a second.
    let box: DOMRect | null = null;
    const measure = () => {
      box = el.getBoundingClientRect();
    };
    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);

    // No scroll listener: that would be a layout read per scroll event. Most
    // magnets sit on fixed chrome or inside a pinned section, so their box is
    // stable; re-reading it four times a second covers the rest.
    let frames = 0;

    const stop = subscribe(({ pointerPx, hasPointer, paused }) => {
      if (paused || !hasPointer) return;
      if (frames++ % 15 === 0) measure();
      if (!box) return;

      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      const dx = pointerPx.x - cx;
      const dy = pointerPx.y - cy;

      // Near = inside the box grown by `radius` on each side.
      const near =
        Math.abs(dx) < box.width / 2 + radius && Math.abs(dy) < box.height / 2 + radius;

      if (near) {
        toX(dx * MAGNET.strength * strength);
        toY(dy * MAGNET.strength * strength);
      } else {
        toX(0);
        toY(0);
      }
    });

    return () => {
      stop();
      ro.disconnect();
      window.removeEventListener('resize', measure);
      gsap.killTweensOf(el);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, [subscribe, reducedMotion, strength, radius]);

  return (
    <div ref={ref} className={className} style={{ willChange: 'transform' }}>
      {children}
    </div>
  );
}
