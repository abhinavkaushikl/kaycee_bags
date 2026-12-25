'use client';

/**
 * Which chapter owns the screen right now, and what colour the page chrome
 * should therefore be.
 *
 * Each chapter reports in from its own ScrollTrigger. The theme is written to
 * the document element as custom properties and *tweened* between values, so
 * the nav, HUD and progress fill drift to the next colourway rather than
 * snapping — colour changes on this page are always wipes.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { gsap } from '@/lib/gsap';
import { useMotion } from './MotionProvider';
import { BAGS, CHAPTERS, type BagTheme } from '@/data/bags';

type ChapterContextValue = {
  activeSlug: string;
  setActiveSlug: (slug: string) => void;
  theme: BagTheme;
  /** Index of the active chapter, 1-based. 0 when none is on screen. */
  index: number;
};

const FALLBACK = CHAPTERS[0] ?? BAGS[0];

const ChapterContext = createContext<ChapterContextValue | null>(null);

export function ChapterProvider({ children }: { children: ReactNode }) {
  const [activeSlug, setActiveSlug] = useState(FALLBACK.slug);
  const applied = useRef<BagTheme | null>(null);

  const theme = useMemo(
    () => (BAGS.find((b) => b.slug === activeSlug) ?? FALLBACK).theme,
    [activeSlug],
  );

  const index = useMemo(
    () => CHAPTERS.findIndex((b) => b.slug === activeSlug) + 1,
    [activeSlug],
  );

  useEffect(() => {
    const root = document.documentElement;
    const vars = {
      '--bag-bg': theme.bg,
      '--bag-frame': theme.frame,
      '--bag-ink': theme.ink,
      '--bag-accent': theme.accent,
    };

    // First paint sets the vars outright; after that every change is a tween so
    // the chrome wipes between colourways instead of cutting.
    if (!applied.current) {
      gsap.set(root, vars);
    } else {
      gsap.to(root, { ...vars, duration: 0.9, ease: 'kaycei', overwrite: 'auto' });
    }
    applied.current = theme;
  }, [theme]);

  const value = useMemo<ChapterContextValue>(
    () => ({ activeSlug, setActiveSlug, theme, index }),
    [activeSlug, theme, index],
  );

  return <ChapterContext.Provider value={value}>{children}</ChapterContext.Provider>;
}

export function useChapter() {
  const ctx = useContext(ChapterContext);
  if (!ctx) throw new Error('useChapter must be used inside <ChapterProvider>');
  return ctx;
}

/**
 * Jump to a chapter. Goes through the provider's `navigateTo`, so a long hop
 * gets the curtain rather than scrubbing every pinned act in between.
 */
export function useGoToChapter() {
  const { navigateTo } = useMotion();
  return useCallback((slug: string) => navigateTo(`#chapter-${slug}`), [navigateTo]);
}
