export interface Summary {
  count: number;
  median: number;
  p95: number;
  min: number;
  max: number;
  mean: number;
}

/**
 * Nearest-rank percentile: the smallest sample with at least `p` of the samples at or below it.
 * It always returns a value that was observed, which matters with five trials: p95 of five
 * samples is the slowest one, not an interpolation between two.
 */
export const percentile = (sorted: readonly number[], p: number): number => {
  if (sorted.length === 0) throw new Error("percentile of an empty sample");
  const rank = Math.ceil(Math.min(Math.max(p, 0), 1) * sorted.length);
  return sorted[Math.max(rank, 1) - 1];
};

export const median = (sorted: readonly number[]): number => {
  if (sorted.length === 0) throw new Error("median of an empty sample");
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

export const summarize = (samples: readonly number[]): Summary | null => {
  const finite = samples.filter(Number.isFinite);
  if (finite.length === 0) return null;
  const sorted = [...finite].sort((a, b) => a - b);
  return {
    count: sorted.length,
    median: median(sorted),
    p95: percentile(sorted, 0.95),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean: sorted.reduce((total, value) => total + value, 0) / sorted.length,
  };
};

/** Drops the first `warmUp` trials, which pay for JIT compilation and cold caches. */
export const withoutWarmUp = <T>(trials: readonly T[], warmUp: number): T[] =>
  trials.slice(Math.max(0, warmUp));

export interface Bin {
  start: number;
  end: number;
  count: number;
}

/**
 * Equal-width bins from `min` to `max`. A value equal to `max` falls in the last bin; values
 * outside the range are counted in the nearest edge bin, so no sample disappears.
 */
export const histogram = (
  samples: readonly number[],
  binCount: number,
  range?: { min: number; max: number }
): Bin[] => {
  const finite = samples.filter(Number.isFinite);
  if (finite.length === 0 || binCount < 1) return [];
  const min = range?.min ?? Math.min(...finite);
  const max = range?.max ?? Math.max(...finite);
  const width = max > min ? (max - min) / binCount : 1;
  const bins: Bin[] = Array.from({ length: binCount }, (_, index) => ({
    start: min + index * width,
    end: min + (index + 1) * width,
    count: 0,
  }));
  for (const value of finite) {
    const index = Math.min(binCount - 1, Math.max(0, Math.floor((value - min) / width)));
    bins[index].count += 1;
  }
  return bins;
};

/** How many times slower `value` is than `baseline`, or null when the baseline is zero. */
export const timesSlower = (value: number, baseline: number): number | null =>
  baseline > 0 ? value / baseline : null;
