'use client';

/**
 * Colourway selector, top-right.
 *
 * Three tiles at a time, windowed around whichever chapter is on screen, so it
 * stays the three-up block from the reference however many chapters exist. The
 * tiles carry `layoutId`s, so when the window slides the thumbnails travel to
 * their new slots instead of re-rendering in place — the one job Framer Motion
 * has on this page.
 *
 * On mobile it drops to a row above the HUD.
 */

import { LayoutGroup, motion } from 'framer-motion';
import Image from 'next/image';

import { CHAPTERS } from '@/data/bags';
import { useChapter, useGoToChapter } from '@/components/providers/ChapterProvider';
import { useMotion } from '@/components/providers/MotionProvider';
import { Magnetic } from './Magnetic';
import { SPRINGS } from '@/physics.config';

const WINDOW = 3;

type RailProps = {
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  /** Whether the full-line-up drawer is showing, for the chip's state. */
  drawerOpen?: boolean;
  onToggleDrawer?: () => void;
};

const spring = {
  type: 'spring' as const,
  stiffness: SPRINGS.snappy.stiffness,
  damping: SPRINGS.snappy.stiffness * SPRINGS.snappy.damping * 0.12,
  mass: 0.6,
};

export function ColourwayRail({
  onPointerEnter,
  onPointerLeave,
  drawerOpen = false,
  onToggleDrawer,
}: RailProps) {
  const { activeSlug } = useChapter();
  const { reducedMotion } = useMotion();
  const goTo = useGoToChapter();

  const active = Math.max(0, CHAPTERS.findIndex((b) => b.slug === activeSlug));
  // Window of three, clamped so it never runs off either end of the line-up.
  const start = Math.min(Math.max(active - 1, 0), Math.max(CHAPTERS.length - WINDOW, 0));
  const visible = CHAPTERS.slice(start, start + WINDOW);

  return (
    <div
      className={[
        'kc-layer-hud pointer-events-none fixed',
        // Desktop: top-right, under the nav. Mobile: a row sitting above the HUD.
        'md:right-6 md:top-6',
        'inset-x-0 bottom-[calc(var(--hud-height)+1.25rem)] flex justify-center md:inset-x-auto md:bottom-auto md:justify-end',
      ].join(' ')}
    >
      <LayoutGroup id="colourways">
        <div
          className="pointer-events-auto flex items-start gap-2 px-4 md:gap-3 md:px-0"
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
        >
          <ul className="flex items-start gap-2 md:gap-3">
          {visible.map((bag) => {
            const isActive = bag.slug === activeSlug;
            return (
              <motion.li
                key={bag.slug}
                layout={!reducedMotion}
                layoutId={reducedMotion ? undefined : `tile-${bag.slug}`}
                transition={spring}
                className="flex w-[64px] flex-col items-center gap-1.5 md:w-[76px]"
              >
                <Magnetic strength={isActive ? 0.5 : 0.3} radius={40}>
                  <motion.button
                    type="button"
                    onClick={() => goTo(bag.slug)}
                    aria-current={isActive ? 'true' : undefined}
                    aria-label={`Jump to ${bag.nameTop} ${bag.nameBottom}`}
                    whileHover={reducedMotion ? undefined : { scale: 1.07 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.95 }}
                    transition={spring}
                    className="block w-full overflow-hidden rounded-[18px] p-[3px] transition-shadow duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{
                      // Outer shell of the double bezel: the active tile gets the
                      // white hairline, the rest a dimmed glass tray.
                      background: isActive
                        ? 'rgb(255 255 255 / 0.9)'
                        : 'rgb(255 255 255 / 0.14)',
                      boxShadow: isActive
                        ? '0 10px 30px -12px rgb(0 0 0 / 0.55)'
                        : '0 6px 18px -12px rgb(0 0 0 / 0.4)',
                    }}
                  >
                    {/* Inner core, radius stepped down to keep the curves concentric. */}
                    <span
                      className="block overflow-hidden rounded-[15px]"
                      style={{ background: bag.theme.bg }}
                    >
                      <Image
                        src={bag.frontImg}
                        alt=""
                        width={152}
                        height={152}
                        sizes="76px"
                        className="h-full w-full object-contain p-1"
                        style={{ opacity: isActive ? 1 : 0.82 }}
                      />
                    </span>
                  </motion.button>
                </Magnetic>

                <span
                  className="kc-eyebrow block max-w-full truncate text-center text-white"
                  style={{ opacity: isActive ? 1 : 0.6 }}
                >
                  {bag.nameTop}
                </span>
              </motion.li>
            );
          })}
          </ul>

          {/* The whole line-up. Also the only way in on touch, where the
              hover path never fires. */}
          <button
            type="button"
            onClick={onToggleDrawer}
            aria-expanded={drawerOpen}
            aria-label="Show all bags"
            className="kc-glass mt-[3px] flex h-[52px] w-[44px] flex-col items-center justify-center gap-1 rounded-[18px] text-white ring-1 ring-inset ring-white/20 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-105 active:scale-95 md:h-[62px] md:w-[52px]"
          >
            <span className="flex flex-col gap-[3px]" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className="block h-px w-4 bg-current opacity-70" />
              ))}
            </span>
            <span className="kc-eyebrow text-[8px] leading-none opacity-70">ALL</span>
          </button>
        </div>
      </LayoutGroup>
    </div>
  );
}
