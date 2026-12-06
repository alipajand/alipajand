import { DAY_MS } from "features/playground/visualization/model/timeSeries";
import { createSampler } from "features/playground/visualization/model/random";

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const cents = (value: number) => Math.round(value * 100) / 100;

/**
 * Invented daily prices for a fictional ticker: a random walk in percentage terms with small
 * overnight gaps, wicks beyond the body, and more volume on days that move further. Weekends
 * are skipped, as on an exchange.
 */
export const createCandles = (seed: number, start: string, sessions: number): Candle[] => {
  const sample = createSampler(seed);
  const candles: Candle[] = [];
  let close = 48;
  let time = Date.parse(`${start}T00:00:00Z`);
  while (candles.length < sessions) {
    const day = new Date(time).getUTCDay();
    if (day !== 0 && day !== 6) {
      const open = close * (1 + sample.normal() * 0.004);
      const next = open * (1 + 0.0006 + sample.normal() * 0.017);
      const high = Math.max(open, next) * (1 + Math.abs(sample.normal()) * 0.007);
      const low = Math.min(open, next) * (1 - Math.abs(sample.normal()) * 0.007);
      const move = Math.abs(next - open) / open;
      const volume = Math.round(sample.logNormal(420_000, 0.3) * (1 + move * 25));
      candles.push({
        time,
        open: cents(open),
        high: cents(high),
        low: cents(low),
        close: cents(next),
        volume,
      });
      close = next;
    }
    time += DAY_MS;
  }
  return candles;
};

/** Simple moving average of the close; null until a full window of sessions exists. */
export const movingAverage = (candles: readonly Candle[], window: number): (number | null)[] => {
  let sum = 0;
  return candles.map((candle, index) => {
    sum += candle.close;
    if (index >= window) sum -= candles[index - window].close;
    return window > 0 && index >= window - 1 ? cents(sum / window) : null;
  });
};

export const direction = (candle: Candle): "up" | "down" | "flat" =>
  candle.close > candle.open ? "up" : candle.close < candle.open ? "down" : "flat";

/** Change from the previous close, as a fraction; null for the first session. */
export const dailyChange = (candles: readonly Candle[], index: number): number | null =>
  index > 0 ? (candles[index].close - candles[index - 1].close) / candles[index - 1].close : null;

export interface PriceSummary {
  first: Candle;
  last: Candle;
  change: number;
  high: Candle;
  low: Candle;
  upDays: number;
}

export const summarizeCandles = (candles: readonly Candle[]): PriceSummary | null => {
  if (!candles.length) return null;
  const first = candles[0];
  const last = candles[candles.length - 1];
  return {
    first,
    last,
    change: (last.close - first.open) / first.open,
    high: candles.reduce((best, candle) => (candle.high > best.high ? candle : best)),
    low: candles.reduce((best, candle) => (candle.low < best.low ? candle : best)),
    upDays: candles.filter((candle) => direction(candle) === "up").length,
  };
};

export type CandleView = {
  /** Fractional index window, as the cash-flow chart uses, so a range change can slide. */
  start: number;
  end: number;
  low: number;
  high: number;
  volume: number;
};

/**
 * The window over the last `sessions` candles with its price and volume domains. The price
 * domain is padded by a twentieth of its height so wicks never touch the frame. Pass the moving
 * average when it is drawn: it lags the price, so after a sharp move it leaves the candles' range
 * and would otherwise run into the axis label above the plot.
 */
export const candleView = (
  candles: readonly Candle[],
  sessions: number,
  averages: readonly (number | null)[] = []
): CandleView => {
  const count = Math.min(candles.length, Math.max(1, sessions));
  const shown = candles.slice(candles.length - count);
  if (!shown.length) return { start: 0, end: 1, low: 0, high: 1, volume: 1 };
  const lines = averages
    .slice(candles.length - count, candles.length)
    .filter((value): value is number => value !== null);
  const low = Math.min(...shown.map((candle) => candle.low), ...lines);
  const high = Math.max(...shown.map((candle) => candle.high), ...lines);
  const pad = (high - low || high || 1) / 20;
  return {
    start: candles.length - count,
    end: candles.length,
    low: low - pad,
    high: high + pad,
    volume: Math.max(1, ...shown.map((candle) => candle.volume)),
  };
};
