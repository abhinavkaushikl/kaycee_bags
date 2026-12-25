'use client';

import { Fragment } from 'react';

/**
 * Callout labels for the chain close-up.
 *
 * Each one is a hairline leader drawn with a dash offset and a small pill at
 * the end. The chapter timeline scrubs `--draw` from 1 to 0 to draw the line in
 * and fades the pill after it, so the label always arrives after its leader
 * has landed.
 *
 * Positions are fractions of the stage, authored per bag — these point at
 * hardware on the actual photograph, so they move if the crop moves.
 */

export type Callout = {
  /** Where the leader starts, on the product. */
  from: [number, number];
  /** Where the label sits. */
  to: [number, number];
  label: string;
};

export const DEFAULT_CALLOUTS: Callout[] = [
  // TODO: replace with real spec copy once the line sheet is confirmed.
  // Placed in the clear bands: right of the top word, and in the gap between
  // the two headline words. White pills on white display type read as nothing.
  { from: [0.6, 0.27], to: [0.84, 0.19], label: 'Cast clasp' },
  { from: [0.56, 0.44], to: [0.12, 0.45], label: 'Flat curb link' },
  { from: [0.68, 0.5], to: [0.88, 0.45], label: 'Padded seam' },
];

export function Callouts({ items = DEFAULT_CALLOUTS }: { items?: Callout[] }) {
  return (
    <svg
      data-callouts
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="kc-layer-chrome pointer-events-none absolute inset-0 h-full w-full opacity-0"
    >
      {items.map((c, i) => {
        const [x1, y1] = c.from;
        const [x2, y2] = c.to;
        // An elbow rather than a straight diagonal: horizontal run into the label.
        const midX = x2 > x1 ? x2 - 0.04 : x2 + 0.04;
        const d = `M ${x1 * 100} ${y1 * 100} L ${midX * 100} ${y2 * 100} L ${x2 * 100} ${y2 * 100}`;
        return (
          <g key={i}>
            <path
              data-leader
              d={d}
              fill="none"
              stroke="var(--bag-ink)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              strokeOpacity="0.75"
            />
          </g>
        );
      })}
    </svg>
  );
}

/** The labels themselves, in normal DOM so the type renders at real size. */
export function CalloutLabels({ items = DEFAULT_CALLOUTS }: { items?: Callout[] }) {
  return (
    <div className="kc-layer-chrome pointer-events-none absolute inset-0" aria-hidden="true">
      {items.map((c, i) => {
        const flip = c.to[0] > 0.5;
        return (
          <Fragment key={i}>
            {/* Anchor dot. Lives here rather than in the SVG, whose viewBox is
                stretched with preserveAspectRatio="none" and would turn a
                circle into an ellipse. */}
            <span
              className="absolute block"
              style={{ left: `${c.from[0] * 100}%`, top: `${c.from[1] * 100}%` }}
            >
              <span
                data-leader-dot
                className="block h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
                style={{ background: 'var(--bag-ink)' }}
              />
            </span>

            {/* The placement transform sits on the wrapper. GSAP folds any
                transform already on an element into its own values, so the
                animated child has to start with none of its own. */}
            <span
              className="absolute block"
              style={{
                left: `${c.to[0] * 100}%`,
                top: `${c.to[1] * 100}%`,
                transform: `translate(${flip ? '0' : '-100%'}, -50%)`,
              }}
            >
              <span
                data-callout-label
                className="kc-eyebrow block whitespace-nowrap rounded-full px-2.5 py-1 opacity-0"
                style={{
                  // A flat tint, not a backdrop blur: three of these per
                  // chapter is twenty-one blur passes over content that is
                  // being scaled at the same time.
                  background: 'color-mix(in srgb, white 22%, transparent)',
                  color: 'var(--bag-ink)',
                }}
              >
                {c.label}
              </span>
            </span>
          </Fragment>
        );
      })}
    </div>
  );
}
