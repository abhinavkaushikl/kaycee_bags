'use client';

/**
 * Quick look at a bag that has no act of its own.
 *
 * Thirteen of the twenty bags are scaffolded but not flagged `chapter: true`,
 * so there is nowhere to jump them to. Rather than leave those rows dead in the
 * drawer, they open here: the cut-out large on its own colourway, its line, and
 * a way through to buy it.
 *
 * Fixed and glass, so the blur costs nothing, and it takes the scroll off Lenis
 * while it is up.
 */

import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect } from 'react';

import type { Bag } from '@/data/bags';
import { useMotion } from '@/components/providers/MotionProvider';
import { SPRINGS } from '@/physics.config';
import { WhatsAppCta } from './WhatsAppCta';
import { bagOrderUrl } from '@/lib/whatsapp';

const spring = {
  type: 'spring' as const,
  stiffness: SPRINGS.snappy.stiffness,
  damping: SPRINGS.snappy.stiffness * SPRINGS.snappy.damping * 0.12,
  mass: 0.7,
};

export function QuickLook({ bag, onClose }: { bag: Bag | null; onClose: () => void }) {
  const { lenis, reducedMotion } = useMotion();

  useEffect(() => {
    const l = lenis();
    if (!l) return;
    if (bag) l.stop();
    else l.start();
  }, [bag, lenis]);

  useEffect(() => {
    if (!bag) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bag, onClose]);

  return (
    <AnimatePresence>
      {bag && (
        <motion.div
          key="quicklook"
          className="kc-layer-curtain fixed inset-0 flex items-center justify-center p-4 md:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label={`${bag.nameTop} ${bag.nameBottom}`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute inset-0 h-full w-full cursor-default"
            style={{
              background: 'rgb(14 11 31 / 0.78)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
            }}
          />

          {/* Outer shell / inner core, radii stepped to stay concentric. */}
          <motion.div
            className="relative w-full max-w-[940px] p-1.5"
            initial={reducedMotion ? false : { scale: 0.94, y: 18 }}
            animate={{ scale: 1, y: 0 }}
            exit={reducedMotion ? undefined : { scale: 0.96, y: 10, opacity: 0 }}
            transition={spring}
            style={{
              background: 'rgb(255 255 255 / 0.1)',
              borderRadius: '2rem',
              boxShadow: '0 40px 90px -40px rgb(0 0 0 / 0.7)',
            }}
          >
            <div
              className="grid grid-cols-1 overflow-hidden md:grid-cols-[1.1fr_1fr]"
              style={{
                background: bag.theme.bg,
                borderRadius: 'calc(2rem - 0.375rem)',
                boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.2)',
              }}
            >
              <div className="relative flex min-h-[220px] items-center justify-center p-6 md:min-h-[420px] md:p-10">
                <Image
                  src={bag.frontImg}
                  alt={bag.alt}
                  width={bag.intrinsic[0]}
                  height={bag.intrinsic[1]}
                  sizes="(max-width: 768px) 80vw, 420px"
                  className="h-auto w-full max-w-[380px] select-none drop-shadow-[0_30px_50px_rgba(0,0,0,0.3)]"
                />
              </div>

              <div className="flex flex-col justify-between gap-8 p-6 md:p-10">
                <div>
                  <span
                    className="kc-eyebrow inline-block rounded-full px-3 py-1"
                    style={{ background: 'rgb(255 255 255 / 0.18)', color: bag.theme.ink }}
                  >
                    {bag.colour}
                  </span>

                  <h2
                    className="kc-display mt-5 text-[13vw] leading-[0.82] md:text-[3.4vw]"
                    style={{ color: bag.theme.ink }}
                  >
                    {bag.nameTop}
                    <br />
                    {bag.nameBottom}
                  </h2>

                  <p
                    className="kc-body mt-5 max-w-[34ch] text-[14px]"
                    style={{ color: bag.theme.ink, opacity: 0.85 }}
                  >
                    {bag.line}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <WhatsAppCta
                    href={bagOrderUrl(bag)}
                    label={`Order the ${bag.nameTop.toLowerCase()}`}
                    magnetic={false}
                  >
                    Shop {bag.nameTop.toLowerCase()}
                  </WhatsAppCta>
                  <button
                    type="button"
                    onClick={onClose}
                    className="kc-eyebrow rounded-full px-4 py-2 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:opacity-100"
                    style={{ color: bag.theme.ink, opacity: 0.6 }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
