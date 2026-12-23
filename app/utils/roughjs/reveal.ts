import type { Drawable, Op } from "roughjs/bin/core";

type Point = [number, number];

const BEZIER_STEPS = 12;

const flattenOps = (ops: Op[]): Point[][] => {
  const subpaths: Point[][] = [];
  let current: Point[] = [];

  for (const op of ops) {
    const d = op.data;
    if (op.op === "move") {
      current = [[d[0], d[1]]];
      subpaths.push(current);
    } else if (op.op === "lineTo") {
      current.push([d[0], d[1]]);
    } else if (op.op === "bcurveTo") {
      const [x0, y0] = current[current.length - 1] ?? [d[0], d[1]];
      const [c1x, c1y, c2x, c2y, x1, y1] = d;
      for (let i = 1; i <= BEZIER_STEPS; i++) {
        const t = i / BEZIER_STEPS;
        const m = 1 - t;
        const x =
          m * m * m * x0 +
          3 * m * m * t * c1x +
          3 * m * t * t * c2x +
          t * t * t * x1;
        const y =
          m * m * m * y0 +
          3 * m * m * t * c1y +
          3 * m * t * t * c2y +
          t * t * t * y1;
        current.push([x, y]);
      }
    }
  }

  return subpaths.filter((sp) => sp.length > 1);
};

const polylineLength = (points: Point[]): number => {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
    );
  }
  return length;
};

export type StrokeStyle = { color: string; width: number };

/**
 * Strokes the first `progress` fraction of a rough drawable's path, by arc
 * length, so the line appears to be traced by a pen.
 */
export const strokeReveal = (
  ctx: CanvasRenderingContext2D,
  drawable: Drawable,
  progress: number,
  style: StrokeStyle,
) => {
  const set = drawable.sets.find((s) => s.type === "path");
  if (!set) return;
  const subpaths = flattenOps(set.ops);
  if (subpaths.length === 0) return;

  let remaining = Math.max(0, Math.min(1, progress)) * subpaths.reduce(
    (sum, sp) => sum + polylineLength(sp),
    0,
  );

  ctx.strokeStyle = style.color;
  ctx.lineWidth = style.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const sp of subpaths) {
    if (remaining <= 0) break;
    ctx.beginPath();
    ctx.moveTo(sp[0][0], sp[0][1]);

    for (let i = 1; i < sp.length; i++) {
      const [px, py] = sp[i - 1];
      const [x, y] = sp[i];
      const segment = Math.hypot(x - px, y - py);
      if (remaining >= segment) {
        ctx.lineTo(x, y);
        remaining -= segment;
      } else {
        const t = segment === 0 ? 0 : remaining / segment;
        ctx.lineTo(px + (x - px) * t, py + (y - py) * t);
        remaining = 0;
        break;
      }
    }

    ctx.stroke();
  }
};

/**
 * Draws a rough hachure fill (its `fillSketch` set) clipped to `clipPath`.
 */
export const drawFill = (
  ctx: CanvasRenderingContext2D,
  drawable: Drawable,
  clipPath: string,
  style: StrokeStyle,
) => {
  const set = drawable.sets.find((s) => s.type === "fillSketch");
  if (!set) return;
  const subpaths = flattenOps(set.ops);

  ctx.save();
  ctx.clip(new Path2D(clipPath));
  ctx.strokeStyle = style.color;
  ctx.lineWidth = style.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const sp of subpaths) {
    ctx.beginPath();
    ctx.moveTo(sp[0][0], sp[0][1]);
    for (let i = 1; i < sp.length; i++) ctx.lineTo(sp[i][0], sp[i][1]);
    ctx.stroke();
  }

  ctx.restore();
};

// Clips the current path to the half-plane of the canvas that a diagonal
// sweep front has already passed, advancing in `angleDeg` direction.
export const sweepClip = (
  ctx: CanvasRenderingContext2D,
  progress: number,
  angleDeg: number,
  size: number,
) => {
  const angle = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const margin = 40;

  const corners: Point[] = [
    [-margin, -margin],
    [size + margin, -margin],
    [size + margin, size + margin],
    [-margin, size + margin],
  ];
  const projections = corners.map(([x, y]) => x * ux + y * uy);
  const min = Math.min(...projections);
  const max = Math.max(...projections);
  const threshold = min + Math.max(0, Math.min(1, progress)) * (max - min);

  // Sutherland-Hodgman clip of the margin-expanded canvas rect against
  // `x * ux + y * uy <= threshold`.
  const output: Point[] = [];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    const da = a[0] * ux + a[1] * uy - threshold;
    const db = b[0] * ux + b[1] * uy - threshold;
    if (da <= 0) output.push(a);
    if ((da <= 0 && db > 0) || (da > 0 && db <= 0)) {
      const t = da / (da - db);
      output.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }

  ctx.beginPath();
  if (output.length > 0) {
    ctx.moveTo(output[0][0], output[0][1]);
    for (let i = 1; i < output.length; i++) ctx.lineTo(output[i][0], output[i][1]);
    ctx.closePath();
  }
  ctx.clip();
};
