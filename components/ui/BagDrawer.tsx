'use client';

/**
 * The full bag line-up, as a drawer off the right edge.
 *
 * The colourway rail only ever shows three. This is the rest: every bag, with
 * a preview that swaps as you run down the rows. Seven of them have a pinned
 * act and jump straight to it through the curtain; the other thirteen open a
 * quick look, so no row is a dead end.
 *
 * Its own scroll area is marked `data-lenis-prevent`, otherwise Lenis would
 * swallow the wheel and scroll the page behind it.
 */

import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useState } from 'react';

import { BAGS, CHAPTERS, chapterIndex, type Bag } from '@/data/bags';
import { useMotion } from '@/components/providers/MotionProvider';
import { SPRINGS } from '@/physics.config';
import { ArrowUpRight } from './icons';

const EASE = [0.16, 1, 0.3, 1] as const;

const spring = {
  type: 'spring' as const,
  stiffness: SPRINGS.heavy.stiffness,
  damping: SPRINGS.heavy.stiffness * SPRINGS.heavy.damping * 0.14,
  mass: 0.8,
};

const hasAct = (bag: Bag) => CHAPTERS.some((c) => c.slug === bag.slug);

type Props = {
  open: boolean;
  pinned: boolean;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  onClose: () => void;
  onQuickLook: (bag: Bag) => void;
};

export function BagDrawer({
  open,
  pinned,
  onPointerEnter,
  onPointerLeave,
  onClose,
  onQuickLook,
}: Props) {
  const { navigateTo, lenis, reducedMotion } = useMotion();
  const [hovered, setHovered] = useState<Bag>(BAGS[0]);

  // Pinned open takes the page scroll; a hover peek leaves it alone.
  useEffect(() => {
    const l = lenis();
    if (!l) return;
    if (pinned) l.stop();
    else l.start();
  }, [pinned, lenis]);

  useEffect(() => {
    if (!pinned) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pinned, onClose]);

  const pick = (bag: Bag) => {
    onClose();
    if (hasAct(bag)) navigateTo(`#chapter-${bag.slug}`);
    else onQuickLook(bag);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          key="drawer"
          aria-label="All bags"
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          initial={reducedMotion ? false : { x: '100%' }}
          animate={{ x: 0 }}
          exit={reducedMotion ? undefined : { x: '100%' }}
          transition={spring}
          className="kc-layer-hud fixed right-0 top-0 flex h-[100dvh] w-full max-w-[400px] flex-col"
          style={{
            background: 'rgb(14 11 31 / 0.82)',
            backdropFilter: 'blur(28px) saturate(1.3)',
            WebkitBackdropFilter: 'blur(28px) saturate(1.3)',
            boxShadow: 'inset 1px 0 0 rgb(255 255 255 / 0.12), -30px 0 80px -40px rgb(0 0 0 / 0.8)',
          }}
        >
          {/* Preview. Swaps to whichever row the cursor is on. */}
          <div className="shrink-0 p-3 pb-0">
            <div
              className="relative overflow-hidden p-1.5"
              style={{ borderRadius: '1.75rem', background: 'rgb(255 255 255 / 0.08)' }}
            >
              <div
                className="relative flex h-[172px] items-center justify-center overflow-hidden transition-colors duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  borderRadius: 'calc(1.75rem - 0.375rem)',
                  background: hovered.theme.bg,
                  boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.2)',
                }}
              >
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={hovered.slug}
                    initial={reducedMotion ? false : { opacity: 0, scale: 0.86, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94 }}
                    transition={spring}
                    className="px-6 py-4"
                  >
                    <Image
                      src={hovered.frontImg}
                      alt=""
                      width={hovered.intrinsic[0]}
                      height={hovered.intrinsic[1]}
                      sizes="320px"
                      className="h-[136px] w-auto select-none object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.3)]"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="flex items-end justify-between px-2 pb-3 pt-4">
              <div className="min-w-0">
                <p className="kc-display truncate text-[22px] leading-none text-white">
                  {hovered.nameTop} {hovered.nameBottom}
                </p>
                <p className="kc-eyebrow mt-2 text-white/45">
                  {hovered.colour}
                  {hasAct(hovered) ? ` · Act ${chapterIndex(hovered.slug)}` : ' · Quick look'}
                </p>
              </div>
              {pinned && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close bag list"
                  className="kc-eyebrow shrink-0 rounded-full px-3 py-1.5 text-white/55 ring-1 ring-inset ring-white/20 transition-colors duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-white"
                >
                  Close
                </button>
              )}
            </div>
          </div>

          {/* The list. Lenis must keep its hands off this one. */}
          <ul
            data-lenis-prevent
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-6"
          >
            {BAGS.map((bag, i) => {
              const act = hasAct(bag);
              return (
                <motion.li
                  key={bag.slug}
                  initial={reducedMotion ? false : { opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ ...spring, delay: reducedMotion ? 0 : 0.04 + i * 0.012 }}
                >
                  <button
                    type="button"
                    onPointerEnter={() => setHovered(bag)}
                    onFocus={() => setHovered(bag)}
                    onClick={() => pick(bag)}
                    className="group flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-white/[0.07]"
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                      style={{ background: bag.theme.bg }}
                    >
                      <Image
                        src={bag.frontImg}
                        alt=""
                        width={88}
                        height={88}
                        sizes="44px"
                        className="h-full w-full object-contain p-1"
                      />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium tracking-[-0.02em] text-white">
                        {bag.nameTop} {bag.nameBottom}
                      </span>
                      <span className="kc-eyebrow mt-1 block text-white/40">
                        {act ? `Act ${chapterIndex(bag.slug)}` : 'Quick look'}
                      </span>
                    </span>

                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-px group-hover:scale-105"
                      aria-hidden="true"
                    >
                      <ArrowUpRight size={12} />
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export { EASE };
