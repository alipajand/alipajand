import { percentile, summarize, type Summary } from "features/playground/performance/model/stats";

/** A frame slower than this is one a visitor can feel as a hitch, whatever the refresh rate. */
export const LONG_FRAME_MS = 50;

export const frameIntervals = (timestamps: readonly number[]): number[] =>
  timestamps.slice(1).map((time, index) => time - timestamps[index]);

/**
 * The display's frame interval, estimated from the fastest tenth of the intervals: on a busy run
 * most frames are late, but the quickest ones still show the refresh rate. Snaps to common rates
 * so 16.4 ms and 16.9 ms both read as 60 Hz.
 */
export const estimateRefreshInterval = (intervals: readonly number[]): number | null => {
  const positive = intervals.filter((value) => value > 0).sort((a, b) => a - b);
  if (positive.length === 0) return null;
  const fast = percentile(positive, 0.1);
  const rates = [30, 50, 60, 75, 90, 100, 120, 144, 165, 240];
  const nearest = rates.reduce((best, rate) =>
    Math.abs(1000 / rate - fast) < Math.abs(1000 / best - fast) ? rate : best
  );
  return Math.abs(1000 / nearest - fast) / (1000 / nearest) < 0.15 ? 1000 / nearest : fast;
};

export interface FrameReport {
  frames: number;
  durationMs: number;
  fps: number;
  refreshMs: number | null;
  /** Frames the display had time to show but the page did not produce. */
  dropped: number;
  longFrames: number;
  summary: Summary | null;
}

export const analyzeFrames = (timestamps: readonly number[]): FrameReport => {
  const intervals = frameIntervals(timestamps);
  const durationMs = timestamps.length > 1 ? timestamps[timestamps.length - 1] - timestamps[0] : 0;
  const refreshMs = estimateRefreshInterval(intervals);
  const dropped = refreshMs
    ? intervals.reduce(
        (total, interval) => total + Math.max(0, Math.round(interval / refreshMs) - 1),
        0
      )
    : 0;
  return {
    frames: intervals.length,
    durationMs,
    fps: durationMs > 0 ? (intervals.length * 1000) / durationMs : 0,
    refreshMs,
    dropped,
    longFrames: intervals.filter((interval) => interval > LONG_FRAME_MS).length,
    summary: summarize(intervals),
  };
};
