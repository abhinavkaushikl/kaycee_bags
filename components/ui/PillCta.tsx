'use client';

/**
 * The house CTA: a fully-rounded pill with the arrow nested inside its own
 * circular chip, flush with the pill's right inner padding.
 *
 * On hover the chip translates diagonally and scales while the pill itself
 * stays put, so the tension is internal. On press the whole thing scales down —
 * transform only, nothing that triggers layout.
 */

import type { ComponentPropsWithoutRef } from 'react';

import { ArrowUpRight } from './icons';
import { Magnetic } from './Magnetic';

type Variant = 'solid' | 'ghost';

type Props = ComponentPropsWithoutRef<'a'> & {
  variant?: Variant;
  /** Set false for dense placements like the nav, where a magnet feels twitchy. */
  magnetic?: boolean;
};

const EASE = 'ease-[cubic-bezier(0.16,1,0.3,1)]';

export function PillCta({
  children,
  variant = 'solid',
  magnetic = true,
  className = '',
  ...rest
}: Props) {
  const solid = variant === 'solid';

  const pill = (
    <a
      {...rest}
      className={[
        'group relative inline-flex items-center gap-3 rounded-full',
        'py-2 pl-6 pr-2 text-[13px] font-medium tracking-[-0.02em]',
        `transition-transform duration-500 ${EASE}`,
        'active:scale-[0.97]',
        solid
          ? 'bg-white text-[var(--color-ink)]'
          : 'text-white ring-1 ring-inset ring-white/35 kc-glass',
        className,
      ].join(' ')}
    >
      <span className="whitespace-nowrap">{children}</span>

      {/* Button-in-button: the arrow never sits naked next to the label. */}
      <span
        className={[
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          `transition-transform duration-500 ${EASE}`,
          'group-hover:translate-x-1 group-hover:-translate-y-px group-hover:scale-105',
          solid ? 'bg-[var(--color-ink)]/8 text-[var(--color-ink)]' : 'bg-white/14 text-white',
        ].join(' ')}
      >
        <ArrowUpRight />
      </span>
    </a>
  );

  return magnetic ? <Magnetic strength={0.6}>{pill}</Magnetic> : pill;
}

/** Same geometry, no link semantics — used for the HUD toggle. */
export function PillButton({
  children,
  className = '',
  ...rest
}: ComponentPropsWithoutRef<'button'>) {
  return (
    <button
      {...rest}
      className={[
        'inline-flex items-center gap-2 rounded-full px-4 py-2',
        'text-[11px] font-medium uppercase tracking-[0.18em] text-white',
        `transition-transform duration-500 ${EASE} active:scale-[0.97]`,
        'kc-glass ring-1 ring-inset ring-white/25',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}
