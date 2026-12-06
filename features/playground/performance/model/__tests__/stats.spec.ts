/**
 * @jest-environment node
 */
import {
  histogram,
  median,
  percentile,
  summarize,
  timesSlower,
  withoutWarmUp,
} from "features/playground/performance/model/stats";
import { DEFAULT_PLAN, runTrials } from "features/playground/performance/model/trials";

describe("percentile", () => {
  it("returns an observed sample by nearest rank", () => {
    const sorted = [10, 20, 30, 40, 50];
    expect(percentile(sorted, 0.95)).toBe(50);
    expect(percentile(sorted, 0.5)).toBe(30);
    expect(percentile(sorted, 0)).toBe(10);
    const hundred = Array.from({ length: 100 }, (_, index) => index + 1);
    expect(percentile(hundred, 0.95)).toBe(95);
  });

  it("refuses an empty sample instead of inventing a value", () => {
    expect(() => percentile([], 0.5)).toThrow();
    expect(() => median([])).toThrow();
  });
});

describe("summarize", () => {
  it("reports count, median, p95, min, max and mean", () => {
    expect(summarize([4, 1, 3, 2])).toEqual({
      count: 4,
      median: 2.5,
      p95: 4,
      min: 1,
      max: 4,
      mean: 2.5,
    });
  });

  it("ignores non-finite values and returns null when nothing is left", () => {
    expect(summarize([Number.NaN, Infinity])).toBeNull();
    expect(summarize([5, Number.NaN])?.count).toBe(1);
  });

  it("drops warm-up trials from the front only", () => {
    expect(withoutWarmUp([90, 10, 11], 1)).toEqual([10, 11]);
    expect(withoutWarmUp([1, 2], 0)).toEqual([1, 2]);
  });
});

describe("histogram", () => {
  it("puts every sample in exactly one bin, the maximum in the last", () => {
    const bins = histogram([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5);
    expect(bins.map((bin) => bin.count)).toEqual([2, 2, 2, 2, 3]);
    expect(bins.reduce((total, bin) => total + bin.count, 0)).toBe(11);
  });

  it("clamps samples outside a fixed range into the edge bins", () => {
    const bins = histogram([-5, 50, 500], 2, { min: 0, max: 100 });
    expect(bins.map((bin) => bin.count)).toEqual([1, 2]);
  });

  it("handles a single repeated value", () => {
    expect(histogram([7, 7, 7], 3)[0].count).toBe(3);
  });
});

describe("timesSlower", () => {
  it("returns null rather than infinity for a zero baseline", () => {
    expect(timesSlower(10, 0)).toBeNull();
    expect(timesSlower(30, 10)).toBe(3);
  });
});

describe("runTrials", () => {
  const clock = () => {
    let time = 0;
    return { now: () => time, advance: (ms: number) => (time += ms) };
  };

  it("excludes the warm-up trial from the summary", async () => {
    const { now, advance } = clock();
    const durations = [120, 10, 12, 11, 13, 14];
    const run = await runTrials({
      plan: DEFAULT_PLAN,
      trial: async (index) => {
        advance(durations[index]);
        return durations[index];
      },
      now,
      pause: async () => undefined,
      shouldStop: () => null,
    });
    expect(run.all).toEqual(durations);
    expect(run.samples).toEqual([10, 12, 11, 13, 14]);
    expect(run.summary?.max).toBe(14);
    expect(run.stopped).toBeNull();
  });

  it("stops starting trials once the run is over its budget", async () => {
    const { now, advance } = clock();
    let started = 0;
    const run = await runTrials({
      plan: { trials: 10, warmUp: 1, budgetMs: 1000 },
      trial: async () => {
        started += 1;
        advance(400);
        return 400;
      },
      now,
      pause: async () => undefined,
      shouldStop: () => null,
    });
    expect(started).toBe(3);
    expect(run.stopped).toBe("budget");
  });

  it("ends the run after a trial slower than the per-trial limit", async () => {
    const { now, advance } = clock();
    const run = await runTrials({
      plan: { trials: 5, warmUp: 1, budgetMs: 60_000, trialLimitMs: 2000 },
      trial: async () => {
        advance(2500);
        return 2500;
      },
      now,
      pause: async () => undefined,
      shouldStop: () => null,
    });
    expect(run.all).toEqual([2500]);
    expect(run.samples).toEqual([]);
    expect(run.summary).toBeNull();
    expect(run.stopped).toBe("budget");
  });

  it("stops before the next trial when cancelled", async () => {
    const { now } = clock();
    let cancelled = false;
    const run = await runTrials({
      plan: DEFAULT_PLAN,
      trial: async (index) => {
        if (index === 2) cancelled = true;
        return 5;
      },
      now,
      pause: async () => undefined,
      shouldStop: () => (cancelled ? "cancelled" : null),
    });
    expect(run.all).toHaveLength(3);
    expect(run.stopped).toBe("cancelled");
  });
});
