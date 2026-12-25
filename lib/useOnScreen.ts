'use client';

/**
 * Is this element anywhere near the viewport?
 *
 * Used to stop work that has no reason to run. Every chapter and charm act is
 * mounted at once, so without this the page runs thirteen verlet solvers and
 * thirteen canvas repaints every frame, twelve of them for things nobody can
 * see.
 *
 * IntersectionObserver rather than a scroll handler: it costs nothing per
 * frame, and it keeps working while ScrollTrigger has the element pinned to
 * `position: fixed`.
 */

import { useEffect, useRef, useState } from 'react';

export function useOnScreen<T extends Element>(
  /** Grow the viewport by this much, so work spins up just before it is seen. */
  margin = '20%',
) {
  const ref = useRef<T>(null);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);

  return { ref, onScreen };
}
