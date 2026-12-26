import { getImageProps } from 'next/image';

import { CHAPTERS, chapterIndex } from '@/data/bags';
import { ChapterProvider } from '@/components/providers/ChapterProvider';
import { BagChapter } from '@/components/chapter/BagChapter';
import { GlassNav } from '@/components/ui/GlassNav';
import { BagBrowser } from '@/components/ui/BagBrowser';
import { BottomHud } from '@/components/ui/BottomHud';
import { Preloader } from '@/components/Preloader';
import { SpringCursor } from '@/components/SpringCursor';
import { KidsSection } from '@/components/kids/KidsSection';
import { FounderStory } from '@/components/founder/FounderStory';
import { PhaseStub } from '@/components/PhaseStub';

/**
 * Every bag flagged `chapter: true` in data/bags.ts gets its own pinned act.
 * That flag is the page-length dial — each act pins for 400vh, so turning one
 * on adds about four screens of scroll.
 */
const ACTS = CHAPTERS;

export default function Page() {
  const hero = ACTS[0];
  // `sizes` has to match the chapter's own, or the preloader warms a file the
  // page never requests and the hero is fetched twice.
  const { props: heroImg } = getImageProps({
    src: hero.frontImg,
    alt: '',
    width: hero.intrinsic[0],
    height: hero.intrinsic[1],
    sizes: '(max-width: 768px) 78vw, 46vw',
  });

  return (
    <ChapterProvider>
      <Preloader
        heroImage={heroImg.src}
        heroSrcSet={heroImg.srcSet}
        heroSizes={heroImg.sizes}
      />

      <main id="top">
        {ACTS.map((bag, i) => {
          const next = CHAPTERS[i + 1];
          return (
            <BagChapter
              key={bag.slug}
              bag={bag}
              index={chapterIndex(bag.slug)}
              nextIndex={next ? chapterIndex(next.slug) : '02'}
              nextBg={next?.theme.bg ?? '#0E0B1F'}
              priority={i === 0}
              playIntro={i === 0}
            />
          );
        })}

        <KidsSection />

        <FounderStory />

        <PhaseStub />
      </main>

      {/* Persistent chrome, outside main so it survives every chapter. */}
      <GlassNav />
      <BagBrowser />
      <BottomHud />
      <SpringCursor />

      <div className="kc-grain" aria-hidden="true" />
    </ChapterProvider>
  );
}
