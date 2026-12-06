/**
 * @jest-environment node
 */
import {
  analyzeFrames,
  estimateRefreshInterval,
  frameIntervals,
} from "features/playground/performance/model/frames";

const steady = (count: number, interval: number) =>
  Array.from({ length: count + 1 }, (_, index) => index * interval);

describe("frame analysis", () => {
  it("turns timestamps into intervals", () => {
    expect(frameIntervals([0, 16, 40])).toEqual([16, 24]);
  });

  it("recognises common refresh rates from slightly noisy intervals", () => {
    expect(estimateRefreshInterval([16.4, 16.9, 16.7, 33.4])).toBeCloseTo(1000 / 60);
    expect(estimateRefreshInterval([8.2, 8.4, 8.3])).toBeCloseTo(1000 / 120);
    expect(estimateRefreshInterval([])).toBeNull();
  });

  it("reports a steady 60 Hz run as no dropped and no long frames", () => {
    const report = analyzeFrames(steady(120, 1000 / 60));
    expect(report.frames).toBe(120);
    expect(report.dropped).toBe(0);
    expect(report.longFrames).toBe(0);
    expect(report.fps).toBeCloseTo(60);
  });

  it("counts the frames a 100 ms stall swallowed", () => {
    const frame = 1000 / 60;
    const timestamps = [...steady(30, frame)];
    const stallEnd = timestamps[timestamps.length - 1] + 100;
    timestamps.push(stallEnd, stallEnd + frame, stallEnd + 2 * frame);
    const report = analyzeFrames(timestamps);
    expect(report.dropped).toBe(5);
    expect(report.longFrames).toBe(1);
    expect(report.summary?.max).toBeCloseTo(100);
  });

  it("returns an empty report for fewer than two frames", () => {
    expect(analyzeFrames([5])).toMatchObject({ frames: 0, durationMs: 0, fps: 0, summary: null });
  });
});
