'use client';

/**
 * The founder's story.
 *
 * Her own words, cut down but not rewritten. The structure comes from one line
 * of hers — "each chapter gave me something" — which happens to be the device
 * the rest of this page already runs on: numbered chapters, each with its own
 * accent. So the ledger below is not a template, it is her biography sitting in
 * the page's existing furniture.
 *
 * Everything is set to ONE measure (`--story-measure`). The product sections
 * are full-bleed grids because they are catalogues; this is prose, so it holds
 * a single column edge and every element — headline, portrait, ledger rules,
 * closing quote — starts and ends on it. That shared edge is what keeps a long
 * section from reading as a pile of unrelated blocks.
 *
 * One piece of motion, on purpose. The hairline above each chapter draws left
 * to right, scrubbed to scroll, so moving down the page is what writes the
 * timeline. Nothing else here moves: no per-block fade-ups, no hover lifts.
 *
 * Client-side only for that one ScrollTrigger. Under `prefers-reduced-motion`
 * the rules are simply drawn already.
 */

import Image from 'next/image';
import { useEffect, useRef, type CSSProperties } from 'react';

import { gsap, ScrollTrigger } from '@/lib/gsap';
import { useMotion } from '@/components/providers/MotionProvider';
import { PillCta } from '@/components/ui/PillCta';
import { CHAPTERS } from '@/data/bags';

type HerChapter = {
  n: string;
  chapter: string;
  /** What she says this chapter handed her. */
  gave: string;
  /** One of the brand accents already declared in globals.css. */
  accent: string;
  /** The present tense. Reads at full white against the others' half-white. */
  present?: boolean;
};

/**
 * Six chapters, in her order. Every `gave` completes the same sentence of
 * hers — "each chapter gave me…" — so the column reads as one list rather than
 * six separate thoughts. Her phrasing, nothing invented.
 */
const CHAPTERS_OF_HERS: HerChapter[] = [
  { n: '01', chapter: 'Commerce', gave: 'A head for business.', accent: 'var(--color-cobalt)' },
  { n: '02', chapter: 'Fashion design', gave: 'A trained eye.', accent: 'var(--color-hotpink)' },
  {
    n: '03',
    chapter: 'Styling and modelling',
    gave: 'How one great piece changes a whole look.',
    accent: 'var(--color-lavender)',
  },
  { n: '04', chapter: 'Bollywood', gave: 'How to make an entrance.', accent: 'var(--color-butter)' },
  {
    n: '05',
    chapter: 'The sky',
    gave: 'That a good bag goes everywhere with you.',
    accent: 'var(--color-valencia)',
  },
  {
    n: '06',
    chapter: 'Kaycei',
    gave: 'My vision, my rules, my idea.',
    accent: 'var(--color-paper)',
    present: true,
  },
];

export function FounderStory() {
  const ledgerRef = useRef<HTMLOListElement>(null);
  const { reducedMotion } = useMotion();

  useEffect(() => {
    const ledger = ledgerRef.current;
    if (!ledger) return;

    const rules = ledger.querySelectorAll<HTMLElement>('[data-rule]');
    if (rules.length === 0) return;

    // Drawn already, no trigger, when the user has asked for less motion.
    if (reducedMotion) {
      gsap.set(rules, { scaleX: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(rules, { scaleX: 0, transformOrigin: 'left center' });

      // Scrubbed: the scrollbar is the clock, so each rule draws inside its own
      // slice of the ledger's travel. `stagger` equal to `duration` means one
      // finishes as the next starts — a line being written, not six fading in.
      gsap.to(rules, {
        scaleX: 1,
        duration: 1,
        stagger: 1,
        scrollTrigger: { trigger: ledger, start: 'top 85%', end: 'bottom 70%', scrub: true },
      });
    }, ledger);

    // This sits below several pinned acts, whose heights settle after their own
    // triggers are built.
    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="story"
      className="relative scroll-mt-24"
      style={
        {
          background: 'var(--color-ink)',
          // The single column edge everything in here lines up to.
          '--story-measure': '58rem',
        } as CSSProperties
      }
      aria-labelledby="founder-heading"
    >
      <div className="mx-auto max-w-[1400px] px-4 pb-[calc(var(--hud-height)+5rem)] pt-28 md:px-10">
        <div className="max-w-[var(--story-measure)]">
          <p className="kc-eyebrow text-white/40">The Kaycei story</p>

          <h2 id="founder-heading" className="kc-display mt-5 text-[13vw] text-white md:text-[8vw]">
            Flight
            <br />
            attendant
            <br />
            to founder
          </h2>

          {/* ---- her, and how she got here ------------------------------ */}

          <div className="mt-12 grid gap-8 sm:grid-cols-[minmax(0,17rem)_1fr] sm:gap-10 md:mt-16 md:grid-cols-[minmax(0,19rem)_1fr] md:gap-12">
            <figure className="m-0">
              <Image
                src="/founder/shumaila-portrait.jpg"
                alt="Shumaila Parveen, founder of Kaycei"
                width={576}
                height={720}
                sizes="(max-width: 640px) 90vw, 19rem"
                className="h-auto w-full rounded-[var(--radius-frame)] object-cover ring-1 ring-inset ring-white/10"
              />
              <figcaption className="kc-eyebrow mt-4 text-white/35">Shumaila Parveen</figcaption>
            </figure>

            <div className="space-y-6 self-start">
              <p className="kc-body text-[15px] text-white/60 md:text-[17px]">
                Kaycei came from one idea that popped into my head and never left. I finished
                school, earned my B.Com, and could have settled for a life of numbers. But my
                heart was always in fashion.
              </p>
              <p className="kc-body text-[15px] text-white/60 md:text-[17px]">
                So I followed it. I studied fashion designing, worked as a stylist, stepped in
                front of the camera as a model. A few brands, and Bollywood became part of the
                journey too.
              </p>
              <p className="kc-body text-[15px] text-white/60 md:text-[17px]">
                Then I took to the sky. Years as a cabin attendant, seeing the world one
                country at a time &mdash; usually with a smile on my face and a bag by my
                side. Flying taught me what none of the other chapters could: a good bag goes
                everywhere with you.
              </p>
            </div>
          </div>

          {/* ---- the ledger --------------------------------------------- */}

          <p className="kc-eyebrow mt-20 text-white/35">Each chapter gave me something</p>

          <ol ref={ledgerRef} className="mt-6">
            {CHAPTERS_OF_HERS.map((c) => (
              <li key={c.n} className="relative py-6">
                {/* The drawn rule. Transform-only, origin left. */}
                <span
                  data-rule
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 block h-px"
                  style={{ background: c.accent, opacity: c.present ? 0.9 : 0.55 }}
                />

                <div className="grid grid-cols-[2.5rem_1fr] gap-x-4 gap-y-1 md:grid-cols-[3rem_minmax(0,17rem)_1fr] md:gap-x-8">
                  <span className="kc-eyebrow pt-1.5 text-white/30">({c.n})</span>

                  <h3
                    className={[
                      'text-[19px] font-medium tracking-[-0.03em] md:text-[23px]',
                      c.present ? 'text-white' : 'text-white/85',
                    ].join(' ')}
                  >
                    {c.chapter}
                  </h3>

                  <p
                    className={[
                      'kc-body col-start-2 text-[14px] md:col-start-3 md:pt-1.5 md:text-[15px]',
                      c.present ? 'text-white/70' : 'text-white/45',
                    ].join(' ')}
                  >
                    {c.gave}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          {/* ---- the idea, and who it is for ---------------------------- */}

          <div className="mt-20 grid gap-6 md:grid-cols-2 md:gap-12">
            <p className="kc-body text-[15px] text-white/60 md:text-[17px]">
              Then came my boldest move yet: a brand of my own. It arrived out of nowhere, the
              way the best ideas do. A bag full of air and full of attitude, puffy and glossy,
              something you wouldn&rsquo;t see on every other arm in the room. That was the
              moment Kaycei was born.
            </p>
            <p className="kc-body text-[15px] text-white/60 md:text-[17px]">
              I make these for women and teenagers who write their own next chapter, and for
              the little ones watching them do it. Be independent. Be beautiful in your own
              way. And never be afraid to take up a little space.
            </p>
          </div>

          {/* ---- the closer --------------------------------------------- */}

          <figure className="mt-20 border-t border-white/12 pt-10">
            <blockquote className="max-w-[26ch] text-[26px] font-medium leading-[1.15] tracking-[-0.04em] text-white md:text-[38px]">
              I spent years in the air. Now I put a little of it in every bag.
            </blockquote>

            <figcaption className="mt-8 flex flex-wrap items-center justify-between gap-6">
              <span>
                <span className="kc-body block text-[14px] text-white/70">
                  Shumaila, founder of Kaycei
                </span>
                <span className="kc-eyebrow mt-2 block text-white/35">
                  A little pop. A lot of style.
                </span>
              </span>

              {/* Forward to the product, derived so it survives a reshuffle. */}
              <PillCta href={`#chapter-${CHAPTERS[0].slug}`}>See the bags</PillCta>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
