'use client';

/**
 * The floating glass pill nav.
 *
 * Detached from the top edge rather than glued to it, centred, sized to its
 * content. Below the mobile breakpoint it collapses to a single glass button
 * whose bars morph into an X and open a full-bleed overlay; the links inside
 * rise out of a mask on a stagger rather than appearing all at once.
 */

import { useEffect, useId, useState } from 'react';

import { useMotion } from '@/components/providers/MotionProvider';
import { MenuBars } from './icons';
import { PillCta } from './PillCta';
import { Magnetic } from './Magnetic';

const LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'Bags', href: '#chapter-valencia-orange' },
  { label: 'Charms', href: '#charms' },
  { label: 'Kids', href: '#kids' },
  { label: 'Story', href: '#story' },
  { label: 'Shop', href: '#shop' },
] as const;

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

export function GlassNav() {
  const [open, setOpen] = useState(false);
  const { lenis } = useMotion();
  const panelId = useId();

  // The overlay owns the scroll while it is up.
  useEffect(() => {
    const l = lenis();
    if (!l) return;
    if (open) l.stop();
    else l.start();
  }, [open, lenis]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <header className="kc-layer-hud pointer-events-none fixed inset-x-0 top-0 flex justify-center px-4 pt-6">
        <nav
          aria-label="Primary"
          className="kc-glass pointer-events-auto flex w-max items-center gap-1 rounded-full py-2 pl-5 pr-2 ring-1 ring-inset ring-white/20"
        >
          <a
            href="#top"
            className="pr-3 text-[15px] font-extrabold tracking-[-0.06em] text-white"
          >
            KAYCEI
          </a>

          <ul className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  className="relative block rounded-full px-3 py-1.5 text-[13px] font-medium tracking-[-0.02em] text-white/75 transition-colors duration-500 hover:text-white"
                  style={{ transitionTimingFunction: EASE }}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <span className="mx-2 hidden h-5 w-px bg-white/18 md:block" aria-hidden="true" />

          <a
            href="#login"
            className="hidden rounded-full px-3 py-1.5 text-[13px] font-medium tracking-[-0.02em] text-white/75 transition-colors duration-500 hover:text-white md:block"
            style={{ transitionTimingFunction: EASE }}
          >
            Login
          </a>

          <span className="hidden md:block">
            <PillCta href="#shop" magnetic={false} className="py-1.5 pl-5 pr-1.5 text-[12px]">
              Get your bag
            </PillCta>
          </span>

          {/* Mobile trigger */}
          <Magnetic strength={0.4} className="md:hidden">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls={panelId}
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/14 text-white transition-transform duration-500 active:scale-95"
              style={{ transitionTimingFunction: EASE }}
            >
              <MenuBars open={open} />
            </button>
          </Magnetic>
        </nav>
      </header>

      {/* Full-bleed overlay. Fixed, so the blur is safe. */}
      <div
        id={panelId}
        hidden={!open}
        className="kc-layer-preloader fixed inset-0 md:hidden"
        style={{
          background: 'rgb(14 11 31 / 0.8)',
          backdropFilter: 'blur(28px) saturate(1.3)',
          WebkitBackdropFilter: 'blur(28px) saturate(1.3)',
          opacity: open ? 1 : 0,
          transition: `opacity 600ms ${EASE}`,
        }}
      >
        <div className="flex min-h-[100dvh] flex-col justify-end px-6 pb-28">
          <ul>
            {LINKS.map((l, i) => (
              /* Each link rides up out of an invisible box on a stagger. */
              <li key={l.label} className="overflow-hidden">
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="kc-display block py-1 text-[16vw] text-white"
                  style={{
                    transform: open ? 'translateY(0)' : 'translateY(3rem)',
                    opacity: open ? 1 : 0,
                    transition: `transform 800ms ${EASE} ${120 + i * 55}ms, opacity 800ms ${EASE} ${120 + i * 55}ms`,
                  }}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <div
            className="mt-10 flex items-center gap-3"
            style={{
              transform: open ? 'translateY(0)' : 'translateY(2rem)',
              opacity: open ? 1 : 0,
              transition: `transform 800ms ${EASE} 420ms, opacity 800ms ${EASE} 420ms`,
            }}
          >
            <PillCta href="#shop" magnetic={false} onClick={() => setOpen(false)}>
              Get your bag
            </PillCta>
            <a href="#login" className="kc-body text-sm text-white/70">
              Login
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
