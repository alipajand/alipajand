import { type CubicBezier, EASING, type EasingToken } from "utils/motion/tokens";

export type EasingFunction = (t: number) => number;

const clamp01 = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t);

/** A CSS cubic-bezier() as a function of progress, solved with Newton steps and bisection. */
export const cubicBezier = ([x1, y1, x2, y2]: CubicBezier): EasingFunction => {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  const solveX = (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i += 1) {
      const error = sampleX(t) - x;
      if (Math.abs(error) < 1e-6) return t;
      const slope = slopeX(t);
      if (Math.abs(slope) < 1e-6) break;
      t -= error / slope;
    }
    let low = 0;
    let high = 1;
    t = x;
    while (high - low > 1e-6) {
      if (sampleX(t) < x) low = t;
      else high = t;
      t = (low + high) / 2;
    }
    return t;
  };

  return (progress) => {
    const x = clamp01(progress);
    if (x === 0 || x === 1) return x;
    return sampleY(solveX(x));
  };
};

const EASING_FUNCTIONS = Object.fromEntries(
  Object.entries(EASING).map(([name, curve]) => [name, cubicBezier(curve)])
) as Record<EasingToken, EasingFunction>;

export const linear: EasingFunction = clamp01;

export const easingFunction = (
  easing: EasingToken | EasingFunction = "standard"
): EasingFunction => (typeof easing === "function" ? easing : EASING_FUNCTIONS[easing]);

export const lerp = (from: number, to: number, t: number): number => from + (to - from) * t;

export const interpolateNumber =
  (from: number, to: number) =>
  (t: number): number =>
    lerp(from, to, t);

/**
 * Interpolates two numeric series of any lengths. Points that only exist in `to` grow from the
 * last point of `from`, and points that only exist in `from` collapse onto the last of `to`, so
 * a line chart changing its point count never jumps.
 */
export const interpolateArray = (from: readonly number[], to: readonly number[]) => {
  const length = Math.max(from.length, to.length);
  const start = Array.from({ length }, (_, i) => from[Math.min(i, from.length - 1)] ?? 0);
  const end = Array.from({ length }, (_, i) => to[Math.min(i, to.length - 1)] ?? 0);
  return (t: number): number[] => {
    if (t >= 1) return [...to];
    return start.map((value, i) => lerp(value, end[i], t));
  };
};

/** Interpolates every numeric field the two records share; other fields come from `to`. */
export const interpolateRecord = <T extends Record<string, unknown>>(from: T, to: T) => {
  const keys = Object.keys(to).filter(
    (key) => typeof from[key] === "number" && typeof to[key] === "number"
  );
  return (t: number): T => {
    const next: Record<string, unknown> = { ...to };
    keys.forEach((key) => {
      next[key] = lerp(from[key] as number, to[key] as number, t);
    });
    return next as T;
  };
};

export interface KeyedTransition<T> {
  enter: T[];
  update: Array<{ from: T; to: T }>;
  exit: T[];
}

/**
 * Splits a data change into entering, updating and exiting items by key, the object-constancy
 * step of an enter/update/exit chart transition. Order follows `next`, then exits in their
 * previous order.
 */
export const keyedTransition = <T>(
  previous: readonly T[],
  next: readonly T[],
  key: (item: T) => string
): KeyedTransition<T> => {
  const before = new Map(previous.map((item) => [key(item), item]));
  const nextKeys = new Set(next.map(key));
  const enter: T[] = [];
  const update: Array<{ from: T; to: T }> = [];
  next.forEach((item) => {
    const match = before.get(key(item));
    if (match === undefined) enter.push(item);
    else update.push({ from: match, to: item });
  });
  const exit = previous.filter((item) => !nextKeys.has(key(item)));
  return { enter, update, exit };
};
