'use client';

/**
 * A small dot that follows the pointer on a spring, and a ring that trails it.
 *
 * Deliberately *not* a replacement cursor: the real one stays visible, so
 * nothing about hit targets, text selection or accessibility changes. It only
 * renders on devices with a fine pointer, and never under reduced motion.
 */

import { useEffect, useRef, useState } from 'react';

import { gsap } from '@/lib/gsap';
import { useMotion } from '@/components/providers/MotionProvider';
import { SPRINGS } from '@/physics.config';

export function SpringCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const [fine, setFine] = useState(false);
  const { subscribe, reducedMotion } = useMotion();

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)');
    const apply = () => setFine(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || !fine || reducedMotion) return;

    const toX = gsap.quickTo(ring, 'x', { duration: SPRINGS.floaty.catchUp, ease: 'kaycei' });
    const toY = gsap.quickTo(ring, 'y', { duration: SPRINGS.floaty.catchUp, ease: 'kaycei' });
    // Same trap as the chapter's sway: `scale` is a shorthand resetTo cannot
    // apply, so the axes are driven separately.
    const toScaleX = gsap.quickTo(ring, 'scaleX', { duration: 0.4, ease: 'overshoot' });
    const toScaleY = gsap.quickTo(ring, 'scaleY', { duration: 0.4, ease: 'overshoot' });

    // The shared frame already eases the pointer, so this lags it twice —
    // which is exactly the trailing feel wanted.
    const stop = subscribe(({ pointerPx, speed }) => {
      toX(pointerPx.x);
      toY(pointerPx.y);
      const s = 1 + speed * 0.5;
      toScaleX(s);
      toScaleY(s);
    });

    const over = (e: PointerEvent) => {
      const interactive = (e.target as Element)?.closest?.('a, button, [role="button"]');
      gsap.to(ring, { opacity: interactive ? 0.95 : 0.4, duration: 0.3, ease: 'kaycei' });
    };
    window.addEventListener('pointerover', over, { passive: true });

    return () => {
      stop();
      window.removeEventListener('pointerover', over);
      gsap.killTweensOf(ring);
    };
  }, [subscribe, fine, reducedMotion]);

  if (!fine || reducedMotion) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="kc-layer-hud pointer-events-none fixed left-0 top-0 h-7 w-7 rounded-full opacity-40 mix-blend-difference"
      style={{
        marginLeft: '-0.875rem',
        marginTop: '-0.875rem',
        border: '1px solid white',
        willChange: 'transform',
      }}
    />
  );
}
