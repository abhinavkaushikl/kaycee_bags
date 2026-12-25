'use client';

/**
 * The charm chapter: one pinned act per pair, back to back.
 *
 * The first act owns the `#charms` anchor, so the nav lands on the opening
 * frame rather than halfway through the sequence.
 */

import { PAIRS } from '@/data/charms';
import { CharmAct } from './CharmAct';

export function CharmStory() {
  return (
    <>
      {PAIRS.map((pair, i) => (
        <CharmAct
          key={`${pair.left}-${pair.right}`}
          pair={pair}
          anchorId={i === 0 ? 'charms' : undefined}
          index={String(i + 1).padStart(2, '0')}
        />
      ))}
    </>
  );
}
