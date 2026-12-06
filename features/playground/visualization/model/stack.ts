import {
  stack,
  stackOffsetExpand,
  stackOffsetNone,
  stackOffsetWiggle,
  stackOrderDescending,
  stackOrderInsideOut,
  stackOrderNone,
} from "d3-shape";

export const STACK_OFFSETS = ["amount", "share", "stream"] as const;
export type StackOffset = (typeof STACK_OFFSETS)[number];

export const STACK_ORDERS = ["listed", "largest"] as const;
export type StackOrder = (typeof STACK_ORDERS)[number];

export interface StackLayer<K extends string> {
  key: K;
  /** Position in the stack from the bottom, after ordering. */
  position: number;
  points: { index: number; y0: number; y1: number; value: number }[];
}

const OFFSETS = { amount: stackOffsetNone, share: stackOffsetExpand, stream: stackOffsetWiggle };

/**
 * Stacks one value per key per row with d3-shape. A streamgraph is ordered inside-out whatever
 * the order setting, since wiggle only reads well with the largest layers in the middle. Keys
 * left out of `keys` are not stacked, so hiding a series re-stacks the rest.
 */
export const stackLayers = <K extends string>(
  rows: readonly Record<K, number>[],
  keys: readonly K[],
  offset: StackOffset,
  order: StackOrder
): StackLayer<K>[] => {
  if (!keys.length || !rows.length) return [];
  const generator = stack<Record<K, number>, K>()
    .keys(keys)
    .offset(OFFSETS[offset])
    .order(
      offset === "stream"
        ? stackOrderInsideOut
        : order === "largest"
          ? stackOrderDescending
          : stackOrderNone
    );
  return generator(rows as Record<K, number>[]).map((series) => ({
    key: series.key,
    position: series.index,
    points: series.map(([y0, y1], index) => ({
      index,
      y0: Number.isFinite(y0) ? y0 : 0,
      y1: Number.isFinite(y1) ? y1 : 0,
      value: rows[index][series.key],
    })),
  }));
};

export const stackExtent = (layers: readonly StackLayer<string>[]): [number, number] => {
  const values = layers.flatMap((layer) => layer.points.flatMap((point) => [point.y0, point.y1]));
  if (!values.length) return [0, 1];
  const low = Math.min(...values);
  const high = Math.max(...values);
  return high > low ? [low, high] : [low, low + 1];
};

/** Each key's share of the total across all rows, largest first. */
export const shares = <K extends string>(
  rows: readonly Record<K, number>[],
  keys: readonly K[]
) => {
  const totals = keys.map((key) => ({
    key,
    total: rows.reduce((sum, row) => sum + row[key], 0),
  }));
  const all = totals.reduce((sum, entry) => sum + entry.total, 0);
  return totals
    .map((entry) => ({ ...entry, share: all ? entry.total / all : 0 }))
    .sort((a, b) => b.total - a.total);
};

export interface StackFrameLayer {
  key: string;
  y0: number[];
  y1: number[];
}

export interface StackFrame {
  low: number;
  high: number;
  layers: StackFrameLayer[];
}

/**
 * Every key is stacked whether shown or not, hidden ones with zero values, so each frame has
 * the same layers in the same order of points: a hidden layer collapses to nothing, and any
 * change of offset, order or visibility animates by moving numbers.
 */
export const stackFrame = <K extends string>(
  rows: readonly Record<K, number>[],
  keys: readonly K[],
  visible: Readonly<Record<K, boolean>>,
  offset: StackOffset,
  order: StackOrder
): StackFrame => {
  const masked = rows.map(
    (row) =>
      Object.fromEntries(keys.map((key) => [key, visible[key] ? row[key] : 0])) as Record<K, number>
  );
  const layers = stackLayers(masked, keys, offset, order);
  const byKey = new Map(layers.map((layer) => [layer.key, layer]));
  const [low, high] = layers.length ? stackExtent(layers) : [0, 1];
  return {
    low: offset === "amount" ? Math.min(0, low) : offset === "share" ? 0 : low,
    high: offset === "share" ? 1 : high,
    layers: keys.map((key) => {
      const points = byKey.get(key)?.points ?? rows.map(() => ({ y0: 0, y1: 0 }));
      return {
        key,
        y0: points.map((point) => point.y0),
        y1: points.map((point) => point.y1),
      };
    }),
  };
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const interpolateStackFrame = (from: StackFrame, to: StackFrame) => (t: number) => ({
  low: lerp(from.low, to.low, t),
  high: lerp(from.high, to.high, t),
  layers: to.layers.map((layer, index) => {
    const before = from.layers[index];
    return {
      key: layer.key,
      y0: layer.y0.map((value, point) => lerp(before?.y0[point] ?? value, value, t)),
      y1: layer.y1.map((value, point) => lerp(before?.y1[point] ?? value, value, t)),
    };
  }),
});
