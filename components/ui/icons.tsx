/**
 * The four glyphs this page needs, drawn inline at a single stroke weight.
 *
 * Pulling an icon package for an arrow and a pause bar would ship a few hundred
 * KB to render eight shapes, and every set's default stroke is heavier than the
 * reference. `strokeWidth` is standardised at 1.5 across all of them.
 */

type IconProps = {
  className?: string;
  size?: number;
};

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export function ArrowUpRight({ className, size = 14 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      {...base}
    >
      <path d="M7 17 17 7" />
      <path d="M8.5 7H17v8.5" />
    </svg>
  );
}

export function Play({ className, size = 14 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      {...base}
    >
      <path d="M8 5.5 18 12 8 18.5z" />
    </svg>
  );
}

export function Pause({ className, size = 14 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      {...base}
    >
      <path d="M9.5 5.5v13M14.5 5.5v13" />
    </svg>
  );
}

/**
 * Two bars that become an X. The halves are positioned absolutely by the nav
 * so they can rotate about a shared centre rather than collapsing.
 */
export function MenuBars({ open }: { open: boolean }) {
  return (
    <span className="relative block h-3 w-4" aria-hidden="true">
      <span
        className="absolute left-0 block h-px w-full bg-current transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          top: '25%',
          transform: open ? 'translateY(3px) rotate(45deg)' : 'none',
        }}
      />
      <span
        className="absolute left-0 block h-px w-full bg-current transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          top: '75%',
          transform: open ? 'translateY(-3px) rotate(-45deg)' : 'none',
        }}
      />
    </span>
  );
}
