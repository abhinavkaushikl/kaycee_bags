'use client';

/**
 * The infinite ticker.
 *
 * The track holds two identical halves and is translated by exactly -50%, so
 * the loop point never shows. For that to hold, one half has to be at least as
 * wide as the viewport — otherwise the tail runs out mid-screen — so the item
 * list is repeated as many times as it takes, measured after mount rather than
 * guessed at.
 *
 * Speed and direction come from scroll velocity: scroll hard and it races,
 * scroll up and it runs backwards. One repeating tween, one timeScale, one
 * transform per frame.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { gsap } from '@/lib/gsap';
import { useMotion } from '@/components/providers/MotionProvider';
import { TICKER } from '@/physics.config';

/** Placeholder metrics — swap the numbers, keep the shape. */
export const TICKER_ITEMS = [
  'BAGS ADOPTED — 12,480', // TODO: replace with live figure
  'CHARMS CLIPPED — 31,902', // TODO: replace with live figure
  'VIBES CHECKED — 47.2%', // TODO: replace with live figure
] as const;

export function Ticker({ items = TICKER_ITEMS }: { items?: readonly string[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const halfRef = useRef<HTMLDivElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const [repeats, setRepeats] = useState(2);
  const { subscribe, reducedMotion, paused } = useMotion();

  // Grow one half until it covers the viewport, then stop.
  useLayoutEffect(() => {
    const half = halfRef.current;
    if (!half) return;

    const fit = () => {
      const unit = half.scrollWidth / repeats;
      if (!unit) return;
      const needed = Math.max(2, Math.ceil(window.innerWidth / unit) + 1);
      if (needed !== repeats) setRepeats(needed);
    };

    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [repeats]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || reducedMotion) return;

    const tween = gsap.to(track, {
      xPercent: -50,
      duration: TICKER.baseDuration,
      ease: 'none', // The one place `none` is correct: a constant-speed marquee.
      repeat: -1,
    });
    tweenRef.current = tween;

    const stop = subscribe(({ velocity, paused: isPaused }) => {
      if (isPaused) return;
      // Sign follows scroll direction, magnitude ramps with speed.
      const scale = gsap.utils.clamp(
        -TICKER.maxMultiplier,
        TICKER.maxMultiplier,
        1 + velocity * TICKER.velocityBoost * 60,
      );
      // Never let it stall dead at the zero crossing.
      tween.timeScale(Math.abs(scale) < 0.08 ? 0.08 : scale);
    });

    return () => {
      stop();
      tween.kill();
      tweenRef.current = null;
    };
  }, [subscribe, reducedMotion, repeats]);

  useEffect(() => {
    const t = tweenRef.current;
    if (!t) return;
    if (paused) t.pause();
    else t.resume();
  }, [paused]);

  const half = (
    <>
      {Array.from({ length: repeats }).flatMap((_, r) =>
        items.map((item, i) => (
          <span key={`${r}-${i}`} className="flex items-center">
            <span className="kc-eyebrow whitespace-nowrap text-white/70">{item}</span>
            <span className="px-4 text-[10px] text-white/30">//</span>
          </span>
        )),
      )}
    </>
  );

  return (
    <div className="relative overflow-hidden" aria-hidden="true">
      <div ref={trackRef} className="flex w-max items-center will-change-transform">
        <div ref={halfRef} className="flex items-center">
          {half}
        </div>
        <div className="flex items-center">{half}</div>
      </div>
    </div>
  );
}
