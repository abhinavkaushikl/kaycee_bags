/**
 * The founder's story.
 *
 * Her own words, cut to three paragraphs. Two earlier passes carried more:
 * a numbered ledger of her six chapters with scroll-drawn rules, then six
 * paragraphs of prose. Both said the same thing at greater length; what each
 * chapter gave her now sits in one line of the middle paragraph.
 *
 * Plain prose on one measure, so this is a Server Component: no state, no
 * scroll work, no JavaScript shipped for it.
 */

import Image from 'next/image';

import { PillCta } from '@/components/ui/PillCta';
import { CHAPTERS } from '@/data/bags';

export function FounderStory() {
  return (
    <section
      id="story"
      className="relative scroll-mt-24"
      style={{ background: 'var(--color-ink)' }}
      aria-labelledby="founder-heading"
    >
      <div className="mx-auto max-w-[1400px] px-4 pb-[calc(var(--hud-height)+5rem)] pt-28 md:px-10">
        <div className="max-w-[58rem]">
          <p className="kc-eyebrow text-white/40">The Kaycei story</p>

          <h2 id="founder-heading" className="kc-display mt-5 text-[13vw] text-white md:text-[8vw]">
            Flight
            <br />
            attendant
            <br />
            to founder
          </h2>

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
                I finished school, earned my B.Com, and could have settled for a life of
                numbers. My heart was in fashion, so I followed it &mdash; design school,
                styling, modelling, a few brands, and Bollywood along the way.
              </p>
              <p className="kc-body text-[15px] text-white/60 md:text-[17px]">
                Then I took to the sky. Years as a cabin attendant, seeing the world one
                country at a time with a bag by my side. Every chapter gave me something: a
                head for business, a trained eye, how to make an entrance, and the knowledge
                that a good bag goes everywhere with you.
              </p>
              <p className="kc-body text-[15px] text-white/60 md:text-[17px]">
                Then came my boldest move: a brand of my own. A bag full of air and full of
                attitude &mdash; puffy, glossy, impossible to ignore. I make them for women
                and teenagers writing their own next chapter, and for the little ones watching
                them do it. Never be afraid to take up a little space.
              </p>
            </div>
          </div>

          <figure className="mt-16 border-t border-white/12 pt-10">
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
