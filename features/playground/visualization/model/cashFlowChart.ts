import {
  CASH_SERIES,
  type CashFlowRow,
  type CashSeries,
  lastMonths,
} from "features/playground/visualization/model/cashFlow";
import { niceDomain, valueDomain } from "features/playground/visualization/model/scales";
import {
  interpolateMarks,
  interpolateNumbers,
  type KeyedMark,
} from "features/playground/visualization/model/transition";

export const CASH_FLOW_MODES = ["line", "bar", "net"] as const;
export type CashFlowMode = (typeof CASH_FLOW_MODES)[number];

export const CASH_FLOW_RANGES = ["3", "6", "12"] as const;
export type CashFlowRange = (typeof CASH_FLOW_RANGES)[number];

export type SeriesVisibility = Record<CashSeries, boolean>;

export interface CashFlowSettings {
  mode: CashFlowMode;
  range: CashFlowRange;
  visible: SeriesVisibility;
}

export interface CashMark extends KeyedMark {
  series: CashSeries | "net";
  kind: "bar" | "point";
  index: number;
  /** Left edge and width of a bar inside its month's band, as fractions of the band. */
  offset: number;
  slot: number;
  y0: number;
  y1: number;
  opacity: number;
}

export interface CashView extends Record<string, number> {
  start: number;
  end: number;
  low: number;
  high: number;
}

export interface CashFrame {
  view: CashView;
  marks: CashMark[];
}

const GROUP_WIDTH = 0.72;

/** Which series a mode draws: net always needs both, the others follow the toggles. */
export const shownSeries = ({ mode, visible }: CashFlowSettings): CashSeries[] =>
  mode === "net" ? [...CASH_SERIES] : CASH_SERIES.filter((series) => visible[series]);

export const windowRows = (rows: readonly CashFlowRow[], range: CashFlowRange): CashFlowRow[] =>
  lastMonths(rows, Number(range));

/**
 * The chart's target state in data space. Marks exist for every month, not only the window, so
 * changing the range slides months in and out instead of redrawing them; the y domain comes
 * from the months in the window only.
 */
export const cashFlowFrame = (
  rows: readonly CashFlowRow[],
  settings: CashFlowSettings
): CashFrame => {
  const months = Number(settings.range);
  const start = Math.max(0, rows.length - months);
  const inWindow = rows.slice(start);
  const series = shownSeries(settings);
  const values =
    settings.mode === "net"
      ? inWindow.map((row) => row.net)
      : inWindow.flatMap((row) => series.map((name) => row[name]));
  const [low, high] = niceDomain(valueDomain(values, "linear", { includeZero: true }));
  const view = { start, end: rows.length, low, high };

  const marks: CashMark[] = rows.flatMap((row, index): CashMark[] => {
    if (settings.mode === "net") {
      return [
        {
          key: `${row.month}:bar:income`,
          series: "net",
          kind: "bar",
          index,
          offset: (1 - GROUP_WIDTH) / 2,
          slot: GROUP_WIDTH,
          y0: 0,
          y1: row.net,
          opacity: 1,
        },
      ];
    }
    if (settings.mode === "bar") {
      const slot = GROUP_WIDTH / Math.max(1, series.length);
      return series.map((name, position) => ({
        key: `${row.month}:bar:${name}`,
        series: name,
        kind: "bar",
        index,
        offset: (1 - GROUP_WIDTH) / 2 + position * slot,
        slot,
        y0: 0,
        y1: row[name],
        opacity: 1,
      }));
    }
    return series.map((name) => ({
      key: `${row.month}:point:${name}`,
      series: name,
      kind: "point",
      index,
      offset: 0.5,
      slot: 0,
      y0: row[name],
      y1: row[name],
      opacity: 1,
    }));
  });
  return { view, marks };
};

const collapse = (mark: CashMark): CashMark =>
  mark.kind === "bar" ? { ...mark, y1: mark.y0, opacity: 0 } : { ...mark, opacity: 0 };

/**
 * Interpolates two frames: the window and domain move together, bars grow from and shrink to
 * their baseline, points fade. Positions are interpolated as data and projected every frame,
 * so marks and axis stay in step while the scale changes.
 */
export const interpolateCashFrame = (from: CashFrame, to: CashFrame) => {
  const view = interpolateNumbers(from.view, to.view);
  const marks = interpolateMarks(from.marks, to.marks, { enter: collapse, exit: collapse });
  return (t: number): CashFrame => ({ view: view(t), marks: marks(t) });
};

/** One line per series through its points, in month order; null where it has none. */
export const seriesPoints = (marks: readonly CashMark[], series: CashSeries) =>
  marks
    .filter((mark) => mark.kind === "point" && mark.series === series)
    .sort((a, b) => a.index - b.index);
