/**
 * @jest-environment node
 */
import {
  forcedLayouts,
  operationOrder,
  runThrash,
  type ThrashTarget,
} from "features/playground/performance/model/layout";

/** A fake DOM that counts the layouts a real engine would have to run. */
const fakeLayout = (count: number, costMs = 0, clock?: { time: number }) => {
  const widths = Array.from({ length: count }, () => 50);
  let dirty = true;
  let layouts = 0;
  const target: ThrashTarget = {
    read: (index) => {
      if (dirty) {
        layouts += 1;
        dirty = false;
        if (clock) clock.time += costMs;
      }
      return widths[index];
    },
    write: (index, value) => {
      widths[index] = value;
      dirty = true;
    },
  };
  return { target, layouts: () => layouts, widths };
};

describe("layout thrashing model", () => {
  it("orders operations read-write per element, or all reads then all writes", () => {
    expect(operationOrder("interleaved", 2).map((op) => op.kind)).toEqual([
      "read",
      "write",
      "read",
      "write",
    ]);
    expect(operationOrder("batched", 2).map((op) => op.kind)).toEqual([
      "read",
      "read",
      "write",
      "write",
    ]);
  });

  it("forces one layout per element when reads and writes interleave, one in total when batched", () => {
    for (const count of [1, 10, 500]) {
      expect(forcedLayouts(operationOrder("interleaved", count))).toBe(count);
      expect(forcedLayouts(operationOrder("batched", count))).toBe(1);
    }
  });

  it("makes the runner force the layouts the model predicts", () => {
    for (const strategy of ["interleaved", "batched"] as const) {
      const fake = fakeLayout(200);
      const run = runThrash(strategy, 200, fake.target, () => 0, 1000);
      expect(run).toMatchObject({ completed: 200, stopped: false });
      expect(fake.layouts()).toBe(forcedLayouts(operationOrder(strategy, 200)));
    }
  });

  it("writes the same widths either way", () => {
    const a = fakeLayout(30);
    const b = fakeLayout(30);
    runThrash("interleaved", 30, a.target, () => 0, 1000);
    runThrash("batched", 30, b.target, () => 0, 1000);
    expect(a.widths).toEqual(b.widths);
  });

  it("stops at the time budget instead of finishing a slow interleaved pass", () => {
    const clock = { time: 0 };
    const fake = fakeLayout(1000, 2, clock);
    const run = runThrash("interleaved", 1000, fake.target, () => clock.time, 100);
    expect(run.stopped).toBe(true);
    expect(run.completed).toBe(51);
    expect(run.elapsedMs).toBeLessThanOrEqual(102);
  });
});
