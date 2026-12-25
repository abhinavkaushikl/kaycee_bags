'use client';

/**
 * The colourway rail and the drawer it opens, sharing one piece of state.
 *
 * Hovering the rail peeks the drawer out; it stays while the cursor is on
 * either of them, and retracts shortly after leaving both — the delay is what
 * stops it flickering in the gap between the two. Clicking "All bags" pins it
 * open until dismissed, and a pinned drawer takes the page scroll.
 *
 * Touch devices never fire the hover path, so the chip is the way in there.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import type { Bag } from '@/data/bags';
import { ColourwayRail } from './ColourwayRail';
import { BagDrawer } from './BagDrawer';
import { QuickLook } from './QuickLook';

/** Grace period when the cursor leaves, in ms. */
const RETRACT_DELAY = 260;

export function BagBrowser() {
  const [peeking, setPeeking] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [quickLook, setQuickLook] = useState<Bag | null>(null);
  const timer = useRef(0);

  const cancelRetract = useCallback(() => {
    window.clearTimeout(timer.current);
  }, []);

  const enter = useCallback(() => {
    cancelRetract();
    setPeeking(true);
  }, [cancelRetract]);

  const leave = useCallback(() => {
    cancelRetract();
    timer.current = window.setTimeout(() => setPeeking(false), RETRACT_DELAY);
  }, [cancelRetract]);

  const close = useCallback(() => {
    cancelRetract();
    setPeeking(false);
    setPinned(false);
  }, [cancelRetract]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <>
      <ColourwayRail
        onPointerEnter={enter}
        onPointerLeave={leave}
        drawerOpen={peeking || pinned}
        onToggleDrawer={() => {
          cancelRetract();
          setPinned((v) => !v);
          setPeeking(false);
        }}
      />

      <BagDrawer
        open={peeking || pinned}
        pinned={pinned}
        onPointerEnter={enter}
        onPointerLeave={leave}
        onClose={close}
        onQuickLook={setQuickLook}
      />

      <QuickLook bag={quickLook} onClose={() => setQuickLook(null)} />
    </>
  );
}
