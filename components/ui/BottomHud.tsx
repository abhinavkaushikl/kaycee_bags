'use client';

/**
 * Bottom HUD: pause/play, whole-page scroll progress, ticker.
 *
 * The pause button is real — it stops every ambient subscriber on the shared
 * ticker, the ticker tween and the pendulum sway. Scrubbed scroll animation
 * keeps responding, because that is the user driving, not the page.
 *
 * The progress fill is a scaleX on a pre-laid-out bar, so it never touches
 * layout; the value comes off the shared frame rather than a scroll listener.
 */

import { useEffect, useRef } from 'react';

import { gsap } from '@/lib/gsap';
import { useMotion } from '@/components/providers/MotionProvider';
import { useChapter } from '@/components/providers/ChapterProvider';
import { CHAPTERS } from '@/data/bags';
import { Pause, Play } from './icons';
import { Magnetic } from './Magnetic';
import { Ticker } from './Ticker';

export function BottomHud() {
  const fillRef = useRef<HTMLSpanElement>(null);
  const { subscribe, paused, setPaused, reducedMotion } = useMotion();
  const { index } = useChapter();

  useEffect(() => {
    const fill = fillRef.current;
    if (!fill) return;

    const to = gsap.quickTo(fill, 'scaleX', { duration: 0.35, ease: 'kaycei' });
    gsap.set(fill, { transformOrigin: 'left center', scaleX: 0 });

    // Subscribed rather than listening to scroll: progress is already on the frame.
    return subscribe(({ progress }) => to(progress));
  }, [subscribe]);

  return (
    <div
      className="kc-layer-hud pointer-events-none fixed inset-x-0 bottom-0 px-4 pb-5"
      style={{ height: 'auto' }}
    >
      <div className="pointer-events-auto mx-auto flex max-w-[1400px] items-center gap-3 md:gap-5">
        <Magnetic strength={0.45} radius={40}>
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            aria-pressed={paused}
            aria-label={paused ? 'Resume ambient motion' : 'Pause ambient motion'}
            className="kc-glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ring-1 ring-inset ring-white/25 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95"
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        </Magnetic>

        {/* Progress */}
        <div className="flex min-w-0 shrink-0 items-center gap-3">
          <span className="kc-eyebrow hidden text-white/55 sm:block">
            {String(Math.max(index, 1)).padStart(2, '0')} / {String(CHAPTERS.length).padStart(2, '0')}
          </span>
          <div
            className="relative h-px w-20 overflow-hidden rounded-full bg-white/35 md:w-36"
            role="progressbar"
            aria-label="Page scroll progress"
          >
            <span
              ref={fillRef}
              className="absolute inset-0 block rounded-full"
              style={{ background: 'var(--bag-accent)' }}
            />
          </div>
        </div>

        {/* Ticker takes the rest of the bar. */}
        <div className="min-w-0 flex-1">
          {reducedMotion ? (
            <p className="kc-eyebrow truncate text-white/60">
              BAGS ADOPTED // CHARMS CLIPPED // VIBES CHECKED
            </p>
          ) : (
            <Ticker />
          )}
        </div>
      </div>
    </div>
  );
}
