'use client';

/**
 * One word of the split headline.
 *
 * Two copies of the word are stacked in a reel: the bag name and the word the
 * flip rolls to. Both are in the DOM from the start, so the slot-machine swap
 * is a transform on existing nodes rather than a mount — scrubbing backwards
 * has to work exactly as well as forwards.
 *
 * The reel holds two cells of identical height, which is what makes the roll a
 * clean `yPercent: -50` with no em arithmetic to get wrong. The mask is one
 * cell tall, slightly looser than the 0.8 line-height so uppercase doesn't
 * clip at the cap.
 *
 * Accessibility: letters are split into spans for the stagger, but each word
 * carries an aria-label of the whole word, so assistive tech reads "VALENCIA"
 * rather than "V, A, L". Still real, live, selectable text.
 */

import { forwardRef } from 'react';

const CELL = '0.9em';

type Props = {
  /** Word shown before the flip. */
  word: string;
  /** Word the slot machine rolls to. */
  flipWord: string;
  /** Which corner this block sits in. */
  position: 'top' | 'bottom';
  /**
   * `back` renders behind the product, `front` in front of it. One word in each
   * layer is what makes the bag sit inside the type.
   */
  layer: 'back' | 'front';
};

function Cell({ text, splitLetters }: { text: string; splitLetters: boolean }) {
  return (
    <span
      className="flex items-center"
      style={{ height: CELL }}
      aria-label={text}
    >
      <span className="kc-display block w-full">
        {text.split('').map((ch, i) => (
          <span
            key={i}
            data-letter={splitLetters ? '' : undefined}
            aria-hidden="true"
            // No will-change here on purpose: one compositing layer per glyph
            // is ~224 layers across the page. GSAP promotes what it tweens.
            className="inline-block"
          >
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}

export const ChapterHeadline = forwardRef<HTMLDivElement, Props>(function ChapterHeadline(
  { word, flipWord, position, layer },
  ref,
) {
  const top = position === 'top';

  // 18vw is the brief's display size, but a long word at 18vw runs off the
  // right edge — and the parallax then pushes it further. Size to whichever of
  // the two words is longer: roughly 0.6em of advance per uppercase glyph,
  // inside 86vw, leaving room for the parallax travel.
  const chars = Math.max(word.length, flipWord.length);
  const vw = Math.min(18, 82 / (chars * 0.62));

  return (
    <div
      ref={ref}
      data-headline={position}
      className={[
        'pointer-events-none absolute w-full px-[4vw] md:px-[3vw]',
        layer === 'back' ? 'kc-layer-canvas' : 'kc-layer-front',
        top
          ? 'top-[11svh] text-left md:top-[13svh]'
          // High enough that the longest flip word clears the body copy block
          // sitting in the bottom-left corner.
          : 'bottom-[44svh] text-right md:bottom-[24svh]',
      ].join(' ')}
      style={{
        color: 'var(--bag-ink)',
        fontSize: `clamp(2.8rem, ${vw}vw, 17rem)`,
      }}
    >
      <span className="block overflow-hidden" style={{ height: CELL }}>
        <span data-reel className="block">
          <Cell text={word} splitLetters />
          <Cell text={flipWord} splitLetters={false} />
        </span>
      </span>
    </div>
  );
});
