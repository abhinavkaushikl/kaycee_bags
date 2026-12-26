'use client';

/**
 * Wordmark and a counter, held until the first chapter's image is actually
 * decoded rather than for a fixed number of seconds — the point of a preloader
 * is that the bag is ready to drop the moment it lifts.
 *
 * The counter eases toward whatever has loaded so far, so it never sits at a
 * number while nothing happens, and never snaps from 12 to 100. On the way out
 * the panel lifts and hands scroll back to Lenis; the bag's drop belongs to the
 * chapter's own enter beat, which is now at scroll position zero.
 */

import { useEffect, useRef, useState } from 'react';

import { gsap } from '@/lib/gsap';
import { useMotion } from '@/components/providers/MotionProvider';

type Props = {
  /**
   * The hero's optimised source, built with getImageProps in app/page.tsx so
   * this warms the very file the first chapter goes on to render. Pointed at
   * the raw public path it downloaded the full-size PNG a second time, and
   * held the reveal until it arrived.
   */
  heroImage: string;
  heroSrcSet?: string;
  heroSizes?: string;
};

export function Preloader({ heroImage, heroSrcSet, heroSizes }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(false);
  const { setReady, reducedMotion } = useMotion();

  useEffect(() => {
    let cancelled = false;
    // The hand-over runs once. Whichever of the image load and the bail timeout
    // gets there first wins; the other must not build a second timeline against
    // refs this component has already unmounted.
    let handedOver = false;
    let bail = 0;
    const progress = { value: 0 };
    const target = { value: 0 };

    const paint = () => {
      if (counterRef.current) {
        counterRef.current.textContent = String(Math.round(progress.value)).padStart(3, '0');
      }
    };

    // Creep toward 90 on its own so the counter is always alive, then let the
    // real load take it the rest of the way.
    const creep = gsap.to(target, { value: 90, duration: 2.4, ease: 'kaycei' });
    const follow = gsap.to(progress, {
      value: () => target.value,
      duration: 0.6,
      ease: 'kaycei',
      repeat: -1,
      onUpdate: paint,
    });

    const finish = () => {
      if (cancelled || handedOver) return;
      handedOver = true;
      window.clearTimeout(bail);
      creep.kill();
      follow.kill();

      const tl = gsap.timeline({
        onComplete: () => {
          if (cancelled) return;
          setReady(true);
          setDone(true);
        },
      });

      tl.to(progress, { value: 100, duration: 0.45, ease: 'kaycei', onUpdate: paint })
        .to(markRef.current, { yPercent: -120, opacity: 0, duration: 0.55, ease: 'kaycei' }, '-=0.1')
        .to(
          counterRef.current,
          { yPercent: -120, opacity: 0, duration: 0.55, ease: 'kaycei' },
          '<0.06',
        )
        .to(
          panelRef.current,
          { yPercent: -100, duration: 0.85, ease: 'kaycei' },
          '-=0.35',
        );
    };

    if (reducedMotion) {
      setReady(true);
      setDone(true);
      return;
    }

    const img = new window.Image();
    // Both before `src`: the browser picks its candidate the moment src is set.
    if (heroSizes) img.sizes = heroSizes;
    if (heroSrcSet) img.srcset = heroSrcSet;
    img.src = heroImage;
    const settle = () => {
      gsap.to(target, { value: 100, duration: 0.3, ease: 'kaycei', onComplete: finish });
    };
    if (img.complete) settle();
    else {
      img.onload = settle;
      img.onerror = settle;
    }

    // Never trap anyone behind a stalled asset.
    bail = window.setTimeout(settle, 6000);

    return () => {
      cancelled = true;
      window.clearTimeout(bail);
      creep.kill();
      follow.kill();
      gsap.killTweensOf([progress, target]);
    };
  }, [heroImage, heroSrcSet, heroSizes, setReady, reducedMotion]);

  if (done) return null;

  return (
    <div
      ref={panelRef}
      className="kc-layer-preloader fixed inset-0 flex items-end justify-between px-6 pb-10 md:px-10 md:pb-12"
      style={{ background: 'var(--color-ink)' }}
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <span className="block overflow-hidden">
        <span ref={markRef} className="kc-display block text-[18vw] text-white md:text-[12vw]">
          KAYCEI
        </span>
      </span>
      <span className="block overflow-hidden pb-[2vw]">
        <span
          ref={counterRef}
          className="kc-display block text-[8vw] tabular-nums text-white/40 md:text-[4vw]"
        >
          000
        </span>
      </span>
    </div>
  );
}
