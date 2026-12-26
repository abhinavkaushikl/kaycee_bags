'use client';

/**
 * Where phases 2–4 will land.
 *
 * This exists so phase 1 is a page rather than a fragment: the first act's exit
 * wipe needs somewhere to wipe *to*, the nav's Shop link needs a real anchor,
 * and the scroll-progress bar needs a real document end. Story is a real
 * section now (components/founder), so this only holds #shop.
 * Delete it when phase 4 goes in.
 */

import { BAGS, CHAPTERS } from '@/data/bags';
import { PillCta } from '@/components/ui/PillCta';
import { WhatsAppCta } from '@/components/ui/WhatsAppCta';
import { GENERAL_ORDER_URL, ORDER_NUMBER_DISPLAY } from '@/lib/whatsapp';

const QUEUE = [
  {
    id: 'all-bags',
    phase: '04',
    title: 'All the bags',
    detail: `${BAGS.length - CHAPTERS.length} more cut-outs join these ${CHAPTERS.length} in a Matter.js pile you can drag and throw.`,
  },
];

export function PhaseStub() {
  return (
    <section
      id="shop"
      className="relative"
      style={{ background: 'var(--color-ink)' }}
      aria-label="Coming next"
    >
      <div className="mx-auto min-h-[100dvh] max-w-[1400px] px-4 pb-[calc(var(--hud-height)+6rem)] pt-28 md:px-10">
        <p className="kc-eyebrow text-white/40">
          {CHAPTERS.length} bags down, the rest of the line-up is next
        </p>

        <h2 className="kc-display mt-6 max-w-[14ch] text-[13vw] text-white md:text-[8vw]">
          More to
          <br />
          hang up
        </h2>

        <ul className="mt-20 divide-y divide-white/10 border-t border-white/10">
          {QUEUE.map((item) => (
            <li
              key={item.id}
              id={item.id}
              className="grid scroll-mt-28 grid-cols-1 gap-2 py-8 md:grid-cols-[6rem_1fr_minmax(0,38ch)] md:gap-10"
            >
              <span className="kc-eyebrow pt-1 text-white/35">({item.phase})</span>
              <h3 className="text-[22px] font-medium tracking-[-0.03em] text-white md:text-[28px]">
                {item.title}
              </h3>
              <p className="kc-body text-[14px] text-white/50">{item.detail}</p>
            </li>
          ))}
        </ul>

        <div className="mt-16">
          <p className="kc-body max-w-[46ch] text-[15px] text-white/55">
            Orders go through WhatsApp. Tell us which bag and which colour, and we will take
            it from there.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <WhatsAppCta href={GENERAL_ORDER_URL} label="Order">
              Order on WhatsApp
            </WhatsAppCta>
            <span className="kc-body text-[13px] text-white/35">{ORDER_NUMBER_DISPLAY}</span>
          </div>

          <div className="mt-10">
            <PillCta href="#top" variant="ghost">
              Back to the top
            </PillCta>
          </div>
        </div>
      </div>
    </section>
  );
}
