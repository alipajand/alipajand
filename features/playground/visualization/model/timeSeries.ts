import { utcDay, utcMonday, utcMonth } from "d3-time";

import { createSampler } from "features/playground/visualization/model/random";

export const DAY_MS = 86_400_000;

export interface DailyPoint {
  time: number;
  /** Null where nothing was recorded, which is not the same as zero. */
  value: number | null;
}

export interface DailyOptions {
  start: string;
  days: number;
  /** Day offsets, from the first day, with no data. */
  gaps: readonly [number, number][];
}

/**
 * Two years of invented daily event counts. Weekends are quieter, the trend rises, a few days
 * spike to many times the usual level (which is what a log scale is for), December 25 records
 * zero events, and one stretch has no data at all.
 */
export const createDailyEvents = (seed: number, { start, days, gaps }: DailyOptions) => {
  const sample = createSampler(seed);
  const first = Date.parse(`${start}T00:00:00Z`);
  return Array.from({ length: days }, (_, index): DailyPoint => {
    const time = first + index * DAY_MS;
    const date = new Date(time);
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
    const base = (120 + (140 * index) / days) * (weekend ? 0.55 : 1);
    let value = Math.max(0, Math.round(base * (1 + 0.16 * sample.normal())));
    if (sample.uniform() < 0.015) value = Math.round(value * (4 + sample.uniform() * 22));
    if (date.getUTCMonth() === 11 && date.getUTCDate() === 25) value = 0;
    const missing = gaps.some(([from, to]) => index >= from && index <= to);
    return { time, value: missing ? null : value };
  });
};

export const AGGREGATIONS = ["day", "week", "month"] as const;
export type Aggregation = (typeof AGGREGATIONS)[number];

const INTERVALS = { day: utcDay, week: utcMonday, month: utcMonth } as const;

export interface Bucket {
  start: number;
  end: number;
  /** Mean per recorded day, so a week and a month read in the same unit as a day. */
  mean: number | null;
  peak: number | null;
  recorded: number;
  days: number;
}

/**
 * Groups days into calendar buckets. The value is the mean per recorded day: summing would make
 * the partial first and last weeks look like drops, and a bucket with no recorded days stays
 * null instead of becoming zero.
 */
export const aggregateDaily = (points: readonly DailyPoint[], by: Aggregation): Bucket[] => {
  const interval = INTERVALS[by];
  const buckets = new Map<number, DailyPoint[]>();
  for (const point of points) {
    const key = interval.floor(new Date(point.time)).getTime();
    const list = buckets.get(key);
    if (list) list.push(point);
    else buckets.set(key, [point]);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([start, days]) => {
      const values = days.flatMap((day) => (day.value === null ? [] : [day.value]));
      return {
        start,
        end: interval.offset(new Date(start), 1).getTime(),
        mean: values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null,
        peak: values.length ? Math.max(...values) : null,
        recorded: values.length,
        days: days.length,
      };
    });
};

export type TimeWindow = { start: number; end: number };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Keeps a range inside the data and at least `minSpan` wide, preserving its width if it can. */
export const clampWindow = (range: TimeWindow, extent: TimeWindow, minSpan: number): TimeWindow => {
  const total = extent.end - extent.start;
  const span = clamp(range.end - range.start, Math.min(minSpan, total), total);
  const start = clamp(range.start, extent.start, extent.end - span);
  return { start, end: start + span };
};

/** Zooms by `factor` (below 1 zooms in) around a point given as a fraction of the range. */
export const zoomWindow = (
  range: TimeWindow,
  factor: number,
  anchor: number,
  extent: TimeWindow,
  minSpan: number
): TimeWindow => {
  const span = range.end - range.start;
  const at = range.start + span * clamp(anchor, 0, 1);
  const start = at - (at - range.start) * factor;
  return clampWindow({ start, end: start + span * factor }, extent, minSpan);
};

export const panWindow = (range: TimeWindow, delta: number, extent: TimeWindow): TimeWindow =>
  clampWindow(
    { start: range.start + delta, end: range.end + delta },
    extent,
    range.end - range.start
  );

/** Moves one edge of a brush, never past the other edge less the minimum span. */
export const moveEdge = (
  range: TimeWindow,
  edge: "start" | "end",
  time: number,
  extent: TimeWindow,
  minSpan: number
): TimeWindow =>
  edge === "start"
    ? { start: clamp(time, extent.start, range.end - minSpan), end: range.end }
    : { start: range.start, end: clamp(time, range.start + minSpan, extent.end) };

export const bucketsIn = (buckets: readonly Bucket[], range: TimeWindow): Bucket[] =>
  buckets.filter((bucket) => bucket.end > range.start && bucket.start < range.end);

export interface WindowSummary {
  buckets: number;
  mean: number | null;
  peak: { start: number; value: number } | null;
  missingDays: number;
  zeroDays: number;
}

export const summarizeWindow = (
  points: readonly DailyPoint[],
  range: TimeWindow
): WindowSummary => {
  const days = points.filter((point) => point.time >= range.start && point.time < range.end);
  const recorded = days.filter((day) => day.value !== null) as { time: number; value: number }[];
  const peak = recorded.reduce<WindowSummary["peak"]>(
    (best, day) => (!best || day.value > best.value ? { start: day.time, value: day.value } : best),
    null
  );
  return {
    buckets: days.length,
    mean: recorded.length
      ? recorded.reduce((sum, day) => sum + day.value, 0) / recorded.length
      : null,
    peak,
    missingDays: days.length - recorded.length,
    zeroDays: recorded.filter((day) => day.value === 0).length,
  };
};

/** Which aggregation keeps a range to a readable number of points. */
export const suggestedAggregation = (range: TimeWindow): Aggregation => {
  const days = (range.end - range.start) / DAY_MS;
  return days <= 120 ? "day" : days <= 480 ? "week" : "month";
};

export const seriesExtent = (points: readonly DailyPoint[]): TimeWindow =>
  points.length
    ? { start: points[0].time, end: points[points.length - 1].time + DAY_MS }
    : { start: 0, end: DAY_MS };

/** Index of the bucket whose middle is nearest `time`; -1 when there are none. */
export const bucketNear = (buckets: readonly Bucket[], time: number): number => {
  let best = -1;
  let distance = Infinity;
  buckets.forEach((bucket, index) => {
    const gap = Math.abs((bucket.start + bucket.end) / 2 - time);
    if (gap < distance) {
      best = index;
      distance = gap;
    }
  });
  return best;
};
