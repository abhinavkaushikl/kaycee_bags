/**
 * The children's line.
 *
 * These bags come from the `kids` catalogue line rather than a hand-kept list,
 * so adding a kids SKU to scripts/naming.json and re-running
 * scripts/export-assets.py is all it takes to show up here.
 *
 * Deliberately not a pinned chapter: nine 400vh acts would add ~36 screens of
 * scroll. This is one screen-height section with the cut-outs laid out in a
 * grid, reusing the same type scale, ink canvas and image treatment as the rest
 * of the page.
 *
 * A Server Component — it is images and text with no interactivity, so none of
 * it needs to ship as JavaScript.
 */

import Image from 'next/image';

import { KIDS } from '@/data/bags';
import { PillCta } from '@/components/ui/PillCta';

export function KidsSection() {
  if (KIDS.length === 0) return null;

  return (
    <section
      id="kids"
      className="relative scroll-mt-24"
      style={{ background: 'var(--color-ink)' }}
      aria-label="Kids collection"
    >
      <div className="mx-auto min-h-[100dvh] max-w-[1400px] px-4 pb-24 pt-28 md:px-10">
        <p className="kc-eyebrow text-white/40">
          Kids collection — {KIDS.length} inflatables, bunnies and unicorns
        </p>

        <h2 className="kc-display mt-6 max-w-[12ch] text-[13vw] text-white md:text-[8vw]">
          Small
          <br />
          people
        </h2>

        <p className="kc-body mt-8 max-w-[46ch] text-[14px] text-white/50">
          Inflatable backpacks and slings built for school bags and party bags. Printed
          panels, plush charms, and a wipe-clean surface that survives juice.
        </p>

        <ul className="mt-16 grid grid-cols-2 gap-x-6 gap-y-14 md:grid-cols-3 md:gap-x-10 lg:grid-cols-4">
          {KIDS.map((bag) => (
            <li key={bag.slug} className="group flex flex-col">
              <div
                className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[20px]"
                style={{ background: bag.theme.bg }}
              >
                <Image
                  src={bag.frontImg}
                  alt={bag.alt}
                  width={bag.intrinsic[0]}
                  height={bag.intrinsic[1]}
                  sizes="(max-width: 768px) 45vw, (max-width: 1024px) 30vw, 22vw"
                  className="h-[78%] w-auto select-none object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.28)]"
                />
              </div>

              <h3 className="mt-5 text-[16px] font-medium tracking-[-0.03em] text-white md:text-[18px]">
                {bag.nameTop} {bag.nameBottom}
              </h3>

              <p className="kc-eyebrow mt-2 text-white/35">{bag.colour}</p>

              <p className="kc-body mt-3 text-[13px] text-white/50">{bag.line}</p>
            </li>
          ))}
        </ul>

        <div className="mt-20 flex flex-wrap items-center gap-4">
          <PillCta href="#top">Back to the top</PillCta>
          <span className="kc-body text-[13px] text-white/35">
            Every one of these is a `kids` line SKU in catalog.json.
          </span>
        </div>
      </div>
    </section>
  );
}
