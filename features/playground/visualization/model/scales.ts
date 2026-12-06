import {
  type ScaleLinear,
  type ScaleLogarithmic,
  scaleLinear,
  scaleLog,
  type ScaleTime,
  scaleUtc,
} from "d3-scale";

export type ScaleKind = "linear" | "log";

export type NumericScale = ScaleLinear<number, number> | ScaleLogarithmic<number, number>;

export interface DomainOptions {
  /** Bars and areas start at zero; lines need not. */
  includeZero?: boolean;
  /** For a log scale: the smallest value drawn. Zero and negatives sit on it. */
  logFloor?: number;
}

const finite = (values: readonly (number | null | undefined)[]): number[] =>
  values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));

/**
 * A domain for a set of values that survives the awkward cases: no values, one repeated value,
 * all zeros, negatives, and (on a log scale) zeros that have no logarithm.
 */
export const valueDomain = (
  values: readonly (number | null | undefined)[],
  kind: ScaleKind = "linear",
  { includeZero = false, logFloor = 1 }: DomainOptions = {}
): [number, number] => {
  const numbers = finite(values);
  if (kind === "log") {
    const positive = numbers.filter((value) => value > 0);
    if (!positive.length) return [logFloor, logFloor * 10];
    const low = Math.max(logFloor, Math.min(...positive));
    const high = Math.max(...positive);
    return high > low ? [low, high] : [low, low * 10];
  }
  if (!numbers.length) return [0, 1];
  let low = Math.min(...numbers);
  let high = Math.max(...numbers);
  if (includeZero) {
    low = Math.min(0, low);
    high = Math.max(0, high);
  }
  if (low === high) return low === 0 ? [0, 1] : low > 0 ? [0, high] : [low, 0];
  return [low, high];
};

/** A linear or log scale, rounded to readable ends. Log values below the floor are clamped. */
export const numericScale = (
  kind: ScaleKind,
  domain: [number, number],
  range: [number, number],
  nice = true
): NumericScale => {
  if (kind === "log") {
    const scale = scaleLog().domain(domain).range(range).clamp(true);
    return nice ? scale.nice() : scale;
  }
  const scale = scaleLinear().domain(domain).range(range);
  return nice ? scale.nice() : scale;
};

/** Rounds a linear domain out to tick-friendly ends, as d3's nice() does. */
export const niceDomain = (domain: [number, number], count = 5): [number, number] =>
  scaleLinear().domain(domain).nice(count).domain() as [number, number];

/** Ticks a log scale can label without crowding: powers of ten, plus 2 and 5 when few. */
export const scaleTicks = (scale: NumericScale, kind: ScaleKind, count = 5): number[] => {
  if (kind === "linear") return (scale as ScaleLinear<number, number>).ticks(count);
  const [low, high] = scale.domain();
  const decades = Math.log10(high) - Math.log10(low);
  const all = (scale as ScaleLogarithmic<number, number>).ticks();
  if (decades > 2.5) return all.filter((tick) => Number.isInteger(Math.log10(tick)));
  return all.filter((tick) => [1, 2, 5].includes(Number(tick.toPrecision(1)[0])));
};

export const timeScale = (
  domain: [Date, Date],
  range: [number, number]
): ScaleTime<number, number> => scaleUtc().domain(domain).range(range);

/**
 * A band scale over a continuous window of indices. Unlike d3's scaleBand its window can be
 * fractional, so a change of range can be animated by moving the window: every band keeps its
 * identity and slides, and bands outside the window are clipped.
 */
export interface WindowScale {
  x: (index: number) => number;
  bandwidth: number;
  start: number;
  end: number;
}

export const windowScale = (start: number, end: number, width: number): WindowScale => {
  const span = Math.max(1e-6, end - start);
  const bandwidth = width / span;
  return { x: (index) => (index - start) * bandwidth, bandwidth, start, end };
};

/** The index under a pixel position, clamped to the data. */
export const windowIndexAt = (scale: WindowScale, px: number, length: number): number =>
  Math.min(length - 1, Math.max(0, Math.floor(scale.start + px / scale.bandwidth)));
