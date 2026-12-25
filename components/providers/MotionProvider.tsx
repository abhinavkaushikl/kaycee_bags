'use client';

/**
 * The page's only animation clock.
 *
 * Lenis owns smooth scroll, gsap.ticker owns the frame, and ScrollTrigger is
 * told to update from Lenis rather than from its own scroll listener. Every
 * ambient animation on the page subscribes here instead of starting its own
 * requestAnimationFrame — one loop, one place to pause it, one place to kill it.
 *
 * What lives on the shared frame state:
 *   velocity  signed scroll velocity, normalised and clamped to roughly -1..1
 *   progress  0..1 through the whole document
 *   pointer   viewport-normalised cursor, -1..1 on each axis, already eased
 *
 * `paused` genuinely stops ambient motion (the HUD pause button is not a lie):
 * subscribers stop being called and velocity is forced to zero. Scrubbed
 * scroll animation keeps working, because that is the user's own input.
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
import Lenis from 'lenis';

import { gsap, ScrollTrigger } from '@/lib/gsap';
import { LENIS, SPRINGS } from '@/physics.config';

export type FrameState = {
  /** Signed, clamped scroll velocity. Negative is upward. */
  velocity: number;
  /** Unsigned velocity, useful for intensity. */
  speed: number;
  /** 0..1 through the document. */
  progress: number;
  /** Absolute scroll offset in px. */
  scroll: number;
  /** Eased pointer position, -1..1 from viewport centre. */
  pointer: { x: number; y: number };
  /** Raw pointer in px, for hit-testing and magnets. */
  pointerPx: { x: number; y: number };
  /**
   * False until a real pointermove has happened. On a touch device it stays
   * false, and anything that reacts to the cursor has to leave itself alone
   * rather than behave as though the pointer were parked at (0, 0).
   */
  hasPointer: boolean;
  /** Seconds since the previous frame, already clamped. */
  delta: number;
  paused: boolean;
};

type FrameCallback = (state: FrameState) => void;

type MotionContextValue = {
  /** Read-only live frame state. Read it inside a subscription, never in render. */
  frame: FrameState;
  /** Subscribe to the shared ticker. Returns an unsubscribe. */
  subscribe: (cb: FrameCallback) => () => void;
  lenis: () => Lenis | null;
  paused: boolean;
  setPaused: (next: boolean | ((prev: boolean) => boolean)) => void;
  reducedMotion: boolean;
  /** True once the preloader has handed over and chapter timelines may build. */
  ready: boolean;
  setReady: (next: boolean) => void;
  /**
   * Go to a place on the page. Short hops scroll smoothly; long ones drop a
   * curtain, jump behind it and lift it again — see `navigateTo` below.
   */
  navigateTo: (target: string | HTMLElement | number) => void;
};

const MotionContext = createContext<MotionContextValue | null>(null);

/** Scroll velocity above this (px/frame) counts as "full tilt". */
const VELOCITY_NORMALISER = 42;

export function MotionProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const subscribers = useRef(new Set<FrameCallback>());
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [ready, setReady] = useState(false);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const frame = useRef<FrameState>({
    velocity: 0,
    speed: 0,
    progress: 0,
    scroll: 0,
    pointer: { x: 0, y: 0 },
    pointerPx: { x: 0, y: 0 },
    hasPointer: false,
    delta: 1 / 60,
    paused: false,
  }).current;

  // Pointer target, eased toward on the shared frame so every consumer gets
  // inertia for free rather than each one re-implementing it.
  const pointerTarget = useRef({ x: 0, y: 0, px: 0, py: 0 });

  const subscribe = useCallback((cb: FrameCallback) => {
    subscribers.current.add(cb);
    return () => {
      subscribers.current.delete(cb);
    };
  }, []);

  const lenis = useCallback(() => lenisRef.current, []);

  /* ---- reduced motion ------------------------------------------------- */
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  /* ---- pointer -------------------------------------------------------- */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!frame.hasPointer) {
        // Start where the pointer actually is, so nothing lurches in from the
        // corner on the first move.
        frame.pointerPx.x = e.clientX;
        frame.pointerPx.y = e.clientY;
        frame.hasPointer = true;
      }
      pointerTarget.current.px = e.clientX;
      pointerTarget.current.py = e.clientY;
      pointerTarget.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [frame]);

  /* ---- lenis + the one ticker ----------------------------------------- */
  useEffect(() => {
    if (reducedMotion) {
      // No smooth scroll, no ambient frame. The page still scrolls natively and
      // ScrollTrigger still scrubs; it just does so without interpolation.
      ScrollTrigger.refresh();
      return;
    }

    const instance = new Lenis({
      lerp: LENIS.lerp,
      wheelMultiplier: LENIS.wheelMultiplier,
      touchMultiplier: LENIS.touchMultiplier,
      syncTouch: LENIS.syncTouch,
    });
    lenisRef.current = instance;

    const onScroll = (e: { scroll: number; velocity: number; progress: number }) => {
      frame.scroll = e.scroll;
      frame.progress = e.progress;
      const raw = e.velocity / VELOCITY_NORMALISER;
      frame.velocity = gsap.utils.clamp(-1, 1, raw);
      frame.speed = Math.abs(frame.velocity);
    };

    instance.on('scroll', onScroll);
    instance.on('scroll', ScrollTrigger.update);

    const tick = (time: number, deltaMs: number) => {
      instance.raf(time * 1000);

      frame.delta = Math.min(deltaMs / 1000, 1 / 30);
      frame.paused = pausedRef.current;

      // Ease the pointer on the shared clock. `catchUp` is a time constant, so
      // the lerp factor has to be derived from delta or it drifts with framerate.
      const k = 1 - Math.exp(-frame.delta / SPRINGS.floaty.catchUp);
      frame.pointer.x += (pointerTarget.current.x - frame.pointer.x) * k;
      frame.pointer.y += (pointerTarget.current.y - frame.pointer.y) * k;
      frame.pointerPx.x += (pointerTarget.current.px - frame.pointerPx.x) * k;
      frame.pointerPx.y += (pointerTarget.current.py - frame.pointerPx.y) * k;

      if (pausedRef.current) {
        frame.velocity = 0;
        frame.speed = 0;
        return;
      }

      for (const cb of subscribers.current) cb(frame);

      // Velocity decays to rest when the wheel stops, so a parked page settles
      // instead of holding its last reading forever.
      frame.velocity *= 0.9;
      frame.speed = Math.abs(frame.velocity);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      instance.off('scroll', onScroll);
      instance.off('scroll', ScrollTrigger.update);
      instance.destroy();
      lenisRef.current = null;
    };
  }, [frame, reducedMotion]);

  /* ---- navigation ------------------------------------------------------- */
  /**
   * Every chapter is pinned and scrubbed, so smooth-scrolling a long distance
   * plays all of them at once — seven acts strobing past in under two seconds.
   * Past a viewport and a half, the page instead fades a curtain in, jumps
   * behind it, and fades back out. The arrival is calm and nothing in between
   * is ever seen mid-scrub.
   */
  const navigateTo = useCallback((target: string | HTMLElement | number) => {
    const l = lenisRef.current;

    let destY: number;
    if (typeof target === 'number') {
      destY = target;
    } else {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (!el) return;
      destY = el.getBoundingClientRect().top + window.scrollY;
    }

    if (!l) {
      // Reduced motion: no Lenis, no curtain, no animation.
      window.scrollTo(0, destY);
      return;
    }

    const distance = Math.abs(destY - window.scrollY);
    const far = window.innerHeight * 1.5;

    if (distance < far) {
      l.scrollTo(destY, { duration: 1.1, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
      return;
    }

    const curtain = curtainRef.current;
    if (!curtain) {
      l.scrollTo(destY, { immediate: true });
      return;
    }

    gsap.killTweensOf(curtain);
    gsap
      .timeline()
      .set(curtain, { pointerEvents: 'auto' })
      .to(curtain, { opacity: 1, duration: 0.4, ease: 'kaycei' })
      .add(() => {
        // Instant, so no pinned timeline in between is ever scrubbed through.
        l.scrollTo(destY, { immediate: true, force: true });
        ScrollTrigger.update();
      })
      .to(curtain, { opacity: 0, duration: 0.55, ease: 'kaycei' }, '+=0.15')
      .set(curtain, { pointerEvents: 'none' });
  }, []);

  /* ---- in-page anchors ------------------------------------------------- */
  // Lenis owns the scroll position, so a native hash jump either does nothing
  // or fights the smoothing and snaps back. Every `href="#..."` on the page is
  // routed through lenis.scrollTo instead — one listener, so nav links, CTAs
  // and anything added later all work without wiring each one up.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;

      const link = (e.target as Element)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!link) return;

      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;

      const target = document.querySelector(hash);
      if (!target) return;

      e.preventDefault();
      navigateTo(hash === '#top' ? 0 : (target as HTMLElement));

      // Keep the URL honest without letting the browser do its own jump.
      history.replaceState(null, '', hash);
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [navigateTo]);

  /* ---- lock scroll while the preloader is up --------------------------- */
  useEffect(() => {
    const l = lenisRef.current;
    if (!l) return;
    if (ready) l.start();
    else l.stop();
  }, [ready]);

  const value = useMemo<MotionContextValue>(
    () => ({
      frame,
      subscribe,
      lenis,
      paused,
      setPaused,
      reducedMotion,
      ready,
      setReady,
      navigateTo,
    }),
    [frame, subscribe, lenis, paused, reducedMotion, ready, navigateTo],
  );

  return (
    <MotionContext.Provider value={value}>
      {children}
      {/* The navigation curtain. Fixed, so its blur and fill cost nothing. */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="kc-layer-curtain pointer-events-none fixed inset-0 flex items-center justify-center opacity-0"
        style={{ background: 'var(--color-ink)' }}
      >
        <span className="kc-display text-[12vw] text-white/10 md:text-[7vw]">KAYCEI</span>
      </div>
    </MotionContext.Provider>
  );
}

export function useMotion() {
  const ctx = useContext(MotionContext);
  if (!ctx) throw new Error('useMotion must be used inside <MotionProvider>');
  return ctx;
}

/**
 * Subscribe to the shared frame for the life of the component.
 * The callback is held in a ref so an inline arrow doesn't resubscribe each render.
 */
export function useFrame(cb: FrameCallback, enabled = true) {
  const { subscribe } = useMotion();
  const ref = useRef(cb);
  ref.current = cb;

  useEffect(() => {
    if (!enabled) return;
    return subscribe((state) => ref.current(state));
  }, [subscribe, enabled]);
}
