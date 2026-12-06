/**
 * @jest-environment node
 */
import {
  createRandom,
  createScheduler,
  randomBetween,
} from "features/playground/architecture/model/scheduler";

describe("createScheduler", () => {
  it("runs tasks in time order and same-time tasks in the order they were scheduled", () => {
    const scheduler = createScheduler();
    const order: string[] = [];
    scheduler.schedule(30, () => order.push("c"));
    scheduler.schedule(10, () => order.push("a"));
    scheduler.schedule(10, () => order.push("b"));
    expect(scheduler.runAll()).toBe(3);
    expect(order).toEqual(["a", "b", "c"]);
    expect(scheduler.now()).toBe(30);
  });

  it("runs tasks scheduled by a task when they fall inside the same advance", () => {
    const scheduler = createScheduler();
    const times: number[] = [];
    scheduler.schedule(10, () => {
      times.push(scheduler.now());
      scheduler.schedule(5, () => times.push(scheduler.now()));
    });
    scheduler.advanceBy(20);
    expect(times).toEqual([10, 15]);
    expect(scheduler.now()).toBe(20);
  });

  it("leaves later tasks queued and skips cancelled ones", () => {
    const scheduler = createScheduler();
    const ran: number[] = [];
    const cancelled = scheduler.schedule(5, () => ran.push(5));
    scheduler.schedule(50, () => ran.push(50));
    expect(scheduler.cancel(cancelled)).toBe(true);
    expect(scheduler.cancel(cancelled)).toBe(false);
    scheduler.advanceTo(40);
    expect(ran).toEqual([]);
    expect(scheduler.pending()).toBe(1);
    expect(scheduler.nextAt()).toBe(50);
    expect(scheduler.runNext()).toBe(true);
    expect(ran).toEqual([50]);
    expect(scheduler.runNext()).toBe(false);
    expect(scheduler.nextAt()).toBeNull();
  });

  it("refuses to run forever", () => {
    const scheduler = createScheduler();
    const loop = () => scheduler.schedule(1, loop);
    loop();
    expect(() => scheduler.runAll(50)).toThrow(/still had 1 tasks/);
  });
});

describe("createRandom", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = createRandom(7);
    const b = createRandom(7);
    const first = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(first);
    expect(first.every((value) => value >= 0 && value < 1)).toBe(true);
    expect(Array.from({ length: 5 }, createRandom(8))).not.toEqual(first);
  });

  it("draws whole numbers inside a range", () => {
    const random = createRandom(1);
    const values = Array.from({ length: 50 }, () => randomBetween(random, 100, 200));
    expect(values.every((value) => Number.isInteger(value) && value >= 100 && value <= 200)).toBe(
      true
    );
  });
});
