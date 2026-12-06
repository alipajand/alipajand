import {
  bin,
  quantileSorted,
  thresholdFreedmanDiaconis,
  thresholdScott,
  thresholdSturges,
} from "d3-array";

import { createSampler } from "features/playground/visualization/model/random";
import type { ScaleKind } from "features/playground/visualization/model/scales";

/**
 * Invented response times in milliseconds: most requests are quick, a second group waits on a
 * slower dependency, and a few hit a cold path. The mix gives two peaks and a long tail.
 */
export const createLatencies = (seed: number, count: number): Float64Array => {
  const sample = createSampler(seed);
  const values = new Float64Array(count);
  for (let index = 0; index < count; index += 1) {
    const pick = sample.uniform();
    const value =
      pick < 0.84
        ? sample.logNormal(120, 0.33)
        : pick < 0.97
          ? sample.logNormal(390, 0.28)
          : sample.logNormal(1_500, 0.5);
    values[index] = Math.round(value * 10) / 10;
  }
  return values;
};

export const BIN_RULES = ["sturges", "scott", "freedman-diaconis", "fixed"] as const;
export type BinRule = (typeof BIN_RULES)[number];

export interface HistogramBin {
  x0: number;
  x1: number;
  count: number;
}

const RULES = {
  sturges: thresholdSturges,
  scott: thresholdScott,
  "freedman-diaconis": thresholdFreedmanDiaconis,
} as const;

/** How many bins a rule asks for, capped so a bar never gets thinner than a few pixels. */
export const binCount = (values: ArrayLike<number>, rule: BinRule, fixed: number, cap = 120) => {
  if (!values.length) return 0;
  if (rule === "fixed") return Math.min(cap, Math.max(1, fixed));
  const list = Array.from(values);
  let low = Infinity;
  let high = -Infinity;
  for (const value of list) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return Math.min(cap, Math.max(1, RULES[rule](list, low, high)));
};

/**
 * Bins with d3-array. On a log scale the bins are equal in log space and converted back, so
 * each bar is the same width on screen; values at or below zero have no logarithm and are left
 * out, and the caller reports how many.
 */
export const histogram = (
  values: ArrayLike<number>,
  count: number,
  scale: ScaleKind
): { bins: HistogramBin[]; excluded: number } => {
  const list = Array.from(values);
  const usable = scale === "log" ? list.filter((value) => value > 0) : list;
  if (!usable.length || count < 1) return { bins: [], excluded: list.length - usable.length };
  const mapped = scale === "log" ? usable.map(Math.log10) : usable;
  let low = Infinity;
  let high = -Infinity;
  for (const value of mapped) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  if (low === high) high = low + 1;
  const step = (high - low) / count;
  const thresholds = Array.from({ length: count - 1 }, (_, index) => low + step * (index + 1));
  const bins = bin<number, number>().domain([low, high]).thresholds(thresholds)(mapped);
  const back = (value: number) => (scale === "log" ? 10 ** value : value);
  return {
    bins: bins.map((entry) => ({
      x0: back(entry.x0 ?? low),
      x1: back(entry.x1 ?? high),
      count: entry.length,
    })),
    excluded: list.length - usable.length,
  };
};

export interface Summary {
  count: number;
  min: number;
  median: number;
  mean: number;
  p95: number;
  p99: number;
  max: number;
}

export const summarize = (values: ArrayLike<number>): Summary | null => {
  if (!values.length) return null;
  const sorted = Array.from(values).sort((a, b) => a - b);
  let sum = 0;
  for (const value of sorted) sum += value;
  return {
    count: sorted.length,
    min: sorted[0],
    median: quantileSorted(sorted, 0.5) ?? sorted[0],
    mean: sum / sorted.length,
    p95: quantileSorted(sorted, 0.95) ?? sorted[0],
    p99: quantileSorted(sorted, 0.99) ?? sorted[0],
    max: sorted[sorted.length - 1],
  };
};

export const SCATTER_GROUPS = ["a", "b", "c"] as const;
export type ScatterGroup = (typeof SCATTER_GROUPS)[number];

export interface ScatterPoint {
  id: number;
  x: number;
  y: number;
  group: ScatterGroup;
  outlier: boolean;
}

/**
 * Invented pairs: page weight in kilobytes against load time in seconds, in three groups of
 * pages with different baselines. `noise` widens the scatter around the shared slope; outliers
 * are four pages far off the trend, for seeing how one point moves a least-squares fit.
 */
export const createScatter = (
  seed: number,
  count: number,
  noise: number,
  outliers: boolean
): ScatterPoint[] => {
  const sample = createSampler(seed);
  const centres = { a: 380, b: 900, c: 1_650 };
  const points: ScatterPoint[] = Array.from({ length: count }, (_, id) => {
    const group = SCATTER_GROUPS[id % 3];
    const x = Math.max(40, centres[group] + sample.normal() * 260);
    const y = Math.max(0.2, 0.6 + x * 0.0016 + sample.normal() * noise);
    return { id, x: Math.round(x), y: Math.round(y * 100) / 100, group, outlier: false };
  });
  if (outliers) {
    [
      [260, 6.4],
      [520, 7.1],
      [2_350, 0.9],
      [2_600, 1.2],
    ].forEach(([x, y], index) =>
      points.push({ id: count + index, x, y, group: SCATTER_GROUPS[index % 3], outlier: true })
    );
  }
  return points;
};

export interface Fit {
  slope: number;
  intercept: number;
  /** Pearson's correlation coefficient. */
  r: number;
  n: number;
}

/** Ordinary least squares; null below two points or when every x is the same. */
export const leastSquares = (points: readonly { x: number; y: number }[]): Fit | null => {
  const n = points.length;
  if (n < 2) return null;
  let sx = 0;
  let sy = 0;
  for (const point of points) {
    sx += point.x;
    sy += point.y;
  }
  const mx = sx / n;
  const my = sy / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const point of points) {
    sxx += (point.x - mx) ** 2;
    syy += (point.y - my) ** 2;
    sxy += (point.x - mx) * (point.y - my);
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  return {
    slope,
    intercept: my - slope * mx,
    r: syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy),
    n,
  };
};

export interface Range {
  from: number;
  to: number;
}

export const inRange = <P extends { x: number }>(points: readonly P[], range: Range | null): P[] =>
  range
    ? points.filter(
        (point) =>
          point.x >= Math.min(range.from, range.to) && point.x <= Math.max(range.from, range.to)
      )
    : [];

export interface BinMark {
  key: string;
  x0: number;
  x1: number;
  count: number;
}

export interface HistogramFrame {
  low: number;
  high: number;
  peak: number;
  bins: BinMark[];
}

/** Bins keyed by position, so re-binning morphs bar n into the new bar n. */
export const histogramFrame = (bins: readonly HistogramBin[]): HistogramFrame => ({
  low: bins.length ? bins[0].x0 : 0,
  high: bins.length ? bins[bins.length - 1].x1 : 1,
  peak: Math.max(1, ...bins.map((entry) => entry.count)),
  bins: bins.map((entry, index) => ({ key: String(index), ...entry })),
});

export interface ScatterMark {
  key: string;
  id: number;
  x: number;
  y: number;
  group: ScatterGroup;
  outlier: boolean;
  opacity: number;
}

export interface ScatterFrame {
  xHigh: number;
  yHigh: number;
  slope: number;
  intercept: number;
  /** 0 hides the fitted line, 1 shows it; in between while it fades. */
  fit: number;
  points: ScatterMark[];
}

/** Points keyed by id, so new noise moves each page instead of redrawing the cloud. */
export const scatterFrame = (points: readonly ScatterPoint[], showFit: boolean): ScatterFrame => {
  const fit = leastSquares(points);
  return {
    xHigh: Math.max(1, ...points.map((point) => point.x)),
    yHigh: Math.max(1, ...points.map((point) => point.y)),
    slope: fit?.slope ?? 0,
    intercept: fit?.intercept ?? 0,
    fit: showFit && fit ? 1 : 0,
    points: points.map((point) => ({ key: String(point.id), ...point, opacity: 1 })),
  };
};
