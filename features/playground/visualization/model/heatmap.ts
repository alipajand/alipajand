import { createSampler } from "features/playground/visualization/model/random";

/** Monday first, as the rest of the lab's weeks are. */
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

/** Error counts per weekday (rows) and hour (columns); null where nothing was recorded. */
export type HourlyMatrix = (number | null)[][];

/**
 * Four invented weeks of errors summed by weekday and hour: a working-day curve, a deploy
 * window on Tuesday and Thursday afternoons that spikes, quiet nights, and one hour on Sunday
 * with no data because the collector was down.
 */
export const createHourlyErrors = (seed: number): HourlyMatrix => {
  const sample = createSampler(seed);
  return WEEKDAYS.map((day) =>
    Array.from({ length: 24 }, (_, hour) => {
      if (day === 6 && hour === 3) return null;
      const working = day < 5;
      const daylight = Math.max(0, Math.sin(((hour - 6) / 16) * Math.PI));
      let rate = 3 + daylight * (working ? 42 : 14);
      if ((day === 1 || day === 3) && (hour === 14 || hour === 15)) rate *= 3.4;
      return Math.max(0, Math.round(rate * 4 * (1 + sample.normal() * 0.12)));
    })
  );
};

export const BUCKET_HOURS = ["1", "3", "6"] as const;
export type BucketHours = (typeof BUCKET_HOURS)[number];

/** Sums hours into wider buckets. A bucket is null only if every hour in it is null. */
export const bucketHours = (matrix: HourlyMatrix, hours: number): HourlyMatrix =>
  matrix.map((row) =>
    Array.from({ length: Math.ceil(row.length / hours) }, (_, bucket) => {
      const slice = row.slice(bucket * hours, bucket * hours + hours);
      const known = slice.filter((value): value is number => value !== null);
      return known.length ? known.reduce((sum, value) => sum + value, 0) : null;
    })
  );

export const ROW_ORDERS = ["weekday", "total"] as const;
export type RowOrder = (typeof ROW_ORDERS)[number];

/** Row indices in display order: by weekday, or by total with the busiest day first. */
export const rowOrder = (matrix: HourlyMatrix, order: RowOrder): number[] => {
  const rows = matrix.map((_, index) => index);
  if (order === "weekday") return rows;
  const total = (row: (number | null)[]) =>
    row.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  return rows.sort((a, b) => total(matrix[b]) - total(matrix[a]) || a - b);
};

/**
 * Equal-width thresholds from zero to the maximum, one per shade. Linear steps keep "twice as
 * dark" meaning roughly "twice as many"; the legend prints every boundary.
 */
export const shadeThresholds = (matrix: HourlyMatrix, shades: number): number[] => {
  const max = Math.max(0, ...matrix.flat().filter((value): value is number => value !== null));
  if (max === 0) return Array.from({ length: shades - 1 }, (_, index) => index + 1);
  return Array.from({ length: shades - 1 }, (_, index) => Math.ceil((max * (index + 1)) / shades));
};

/** The shade index for a value: 0 for the lowest band. */
export const shadeOf = (value: number, thresholds: readonly number[]): number => {
  let index = 0;
  while (index < thresholds.length && value >= thresholds[index]) index += 1;
  return index;
};

export interface MatrixPeak {
  row: number;
  column: number;
  value: number;
}

export const matrixPeak = (matrix: HourlyMatrix): MatrixPeak | null => {
  let best: MatrixPeak | null = null;
  matrix.forEach((row, rowIndex) =>
    row.forEach((value, column) => {
      if (value !== null && (!best || value > best.value)) {
        best = { row: rowIndex, column, value };
      }
    })
  );
  return best;
};

export const matrixTotal = (matrix: HourlyMatrix): number =>
  matrix.flat().reduce<number>((sum, value) => sum + (value ?? 0), 0);
