/**
 * @jest-environment node
 */
import {
  OPTIMISTIC_STRATEGIES,
  type PlannedMutation,
  simulateOptimistic,
} from "features/playground/architecture/model/optimistic";
import { createRandom, randomBetween } from "features/playground/architecture/model/scheduler";

// "High" fails slowly after "Low" has already been confirmed.
const OVERLAPPING: PlannedMutation[] = [
  { at: 0, value: "High", latency: 900, fails: true },
  { at: 100, value: "Low", latency: 200, fails: false },
];

describe("simulateOptimistic", () => {
  it("shows each change immediately, before the server answers", () => {
    for (const strategy of OPTIMISTIC_STRATEGIES) {
      const trace = simulateOptimistic("Medium", OVERLAPPING, strategy);
      expect(trace.frames.slice(0, 2).map((frame) => frame.shown)).toEqual(["High", "Low"]);
    }
  });

  it("rolls back to a stale snapshot when an older change fails after a newer one", () => {
    const trace = simulateOptimistic("Medium", OVERLAPPING, "snapshot");
    expect(trace.server).toBe("Low");
    expect(trace.shown).toBe("Medium");
    expect(trace.diverged).toBe(true);
  });

  it("drops only the failed change when changes are kept as a pending queue", () => {
    const trace = simulateOptimistic("Medium", OVERLAPPING, "pending");
    expect(trace.shown).toBe("Low");
    expect(trace.diverged).toBe(false);
    expect(trace.frames.at(-1)).toMatchObject({ kind: "reject", mutation: 1, pending: [] });
  });

  it("does not flash an older confirmed value over a newer pending change", () => {
    const mutations: PlannedMutation[] = [
      { at: 0, value: "High", latency: 300, fails: false },
      { at: 100, value: "Low", latency: 600, fails: false },
    ];
    const naive = simulateOptimistic("Medium", mutations, "snapshot");
    const queued = simulateOptimistic("Medium", mutations, "pending");
    const shownAt300 = (trace: typeof naive) =>
      trace.frames.filter((frame) => frame.time <= 300).at(-1)?.shown;
    expect(shownAt300(naive)).toBe("High");
    expect(shownAt300(queued)).toBe("Low");
  });

  it("always ends in agreement with the server for random bursts with the pending queue", () => {
    let snapshotDiverged = 0;
    for (let seed = 1; seed <= 300; seed += 1) {
      const random = createRandom(seed);
      const mutations = Array.from({ length: 4 }, (_, index) => ({
        at: index * randomBetween(random, 20, 200),
        value: ["Low", "Medium", "High", "Urgent"][randomBetween(random, 0, 3)],
        latency: randomBetween(random, 50, 900),
        fails: random() < 0.3,
      }));
      expect(simulateOptimistic("Medium", mutations, "pending").diverged).toBe(false);
      if (simulateOptimistic("Medium", mutations, "snapshot").diverged) snapshotDiverged += 1;
    }
    expect(snapshotDiverged).toBeGreaterThan(0);
  });
});
