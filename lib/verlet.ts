/**
 * A small verlet rope.
 *
 * Position-based dynamics: each point stores where it is and where it was, and
 * velocity is the difference between the two. There is no velocity array to
 * keep in sync, so pinning a point is just "write its position" — which is what
 * makes it easy to hang one end off a moving bag.
 *
 * Distance constraints are relaxed over several passes per frame; more passes
 * means a stiffer rope. `solve` is pure arithmetic on flat arrays and allocates
 * nothing per frame, so it can run on the shared ticker without producing
 * garbage.
 *
 * Used by the chapter strap and, in phase 3, by the charm ropes.
 */

export type RopeOptions = {
  segments: number;
  /** Rest length between neighbouring points, in px. */
  segmentLength: number;
  gravity: number;
  /** Velocity retained per frame. Below 1 so the rope settles. */
  friction: number;
  iterations: number;
};

export class Rope {
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly px: Float32Array;
  readonly py: Float32Array;
  /** Points that are driven rather than simulated. */
  readonly pinned: Uint8Array;

  constructor(
    public opts: RopeOptions,
    startX: number,
    startY: number,
  ) {
    const n = opts.segments;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.pinned = new Uint8Array(n);

    for (let i = 0; i < n; i++) {
      this.x[i] = this.px[i] = startX;
      this.y[i] = this.py[i] = startY + i * opts.segmentLength;
    }
    this.pinned[0] = 1;
  }

  get length() {
    return this.opts.segments;
  }

  /** Drive a point directly. Its stored previous position follows, so pinning
   *  a point to a moving target does not inject fake velocity into the rope. */
  pin(i: number, x: number, y: number) {
    this.x[i] = x;
    this.y[i] = y;
    this.px[i] = x;
    this.py[i] = y;
    this.pinned[i] = 1;
  }

  /** Nudge every free point. Used for scroll sway and cursor drag. */
  push(fx: number, fy: number) {
    const { x, y, pinned } = this;
    for (let i = 0; i < x.length; i++) {
      if (pinned[i]) continue;
      x[i] += fx;
      y[i] += fy;
    }
  }

  /** Pull free points near (cx, cy) toward the cursor, falling off with distance. */
  attract(cx: number, cy: number, radius: number, strength: number) {
    const { x, y, pinned } = this;
    const r2 = radius * radius;
    for (let i = 0; i < x.length; i++) {
      if (pinned[i]) continue;
      const dx = cx - x[i];
      const dy = cy - y[i];
      const d2 = dx * dx + dy * dy;
      if (d2 > r2 || d2 === 0) continue;
      const falloff = (1 - d2 / r2) * strength;
      x[i] += dx * falloff;
      y[i] += dy * falloff;
    }
  }

  /**
   * One step. `dtScale` is the frame's delta relative to 1/60s, so the rope
   * behaves the same on a 120Hz display as on a 60Hz one.
   */
  solve(dtScale = 1) {
    const { x, y, px, py, pinned, opts } = this;
    const n = x.length;
    const g = opts.gravity * dtScale;
    const f = opts.friction;

    for (let i = 0; i < n; i++) {
      if (pinned[i]) continue;
      const vx = (x[i] - px[i]) * f;
      const vy = (y[i] - py[i]) * f;
      px[i] = x[i];
      py[i] = y[i];
      x[i] += vx;
      y[i] += vy + g;
    }

    const rest = opts.segmentLength;
    for (let pass = 0; pass < opts.iterations; pass++) {
      for (let i = 0; i < n - 1; i++) {
        const j = i + 1;
        const dx = x[j] - x[i];
        const dy = y[j] - y[i];
        const dist = Math.hypot(dx, dy) || 0.0001;
        const diff = (dist - rest) / dist;
        const ox = dx * 0.5 * diff;
        const oy = dy * 0.5 * diff;

        // A pinned neighbour takes none of the correction, so the free end
        // absorbs all of it rather than dragging the anchor.
        const aFree = !pinned[i];
        const bFree = !pinned[j];
        if (aFree && bFree) {
          x[i] += ox;
          y[i] += oy;
          x[j] -= ox;
          y[j] -= oy;
        } else if (aFree) {
          x[i] += ox * 2;
          y[i] += oy * 2;
        } else if (bFree) {
          x[j] -= ox * 2;
          y[j] -= oy * 2;
        }
      }
    }
  }

  /** Axis-aligned extent of the rope, for dirty-rect clearing. */
  bounds(pad = 0) {
    const { x, y } = this;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < x.length; i++) {
      if (x[i] < minX) minX = x[i];
      if (x[i] > maxX) maxX = x[i];
      if (y[i] < minY) minY = y[i];
      if (y[i] > maxY) maxY = y[i];
    }
    return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
  }

  /** Paint the rope as a smooth stroke through its points. */
  stroke(ctx: CanvasRenderingContext2D, thickness: number, colour: string) {
    const { x, y } = this;
    const n = x.length;
    if (n < 2) return;

    ctx.beginPath();
    ctx.moveTo(x[0], y[0]);
    // Quadratics through the midpoints keep the line smooth without sampling.
    for (let i = 1; i < n - 1; i++) {
      ctx.quadraticCurveTo(x[i], y[i], (x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2);
    }
    ctx.lineTo(x[n - 1], y[n - 1]);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = thickness;
    ctx.strokeStyle = colour;
    ctx.stroke();
  }
}
