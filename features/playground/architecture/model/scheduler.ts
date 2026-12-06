export type TaskId = number;

export interface Scheduler {
  now: () => number;
  schedule: (delay: number, task: () => void) => TaskId;
  cancel: (id: TaskId) => boolean;
  /** Runs every task due at or before `time`, in time order, then sets the clock to `time`. */
  advanceTo: (time: number) => number;
  advanceBy: (ms: number) => number;
  /** Jumps to the next due task and runs every task due at that moment. */
  runNext: () => boolean;
  runAll: (limit?: number) => number;
  nextAt: () => number | null;
  pending: () => number;
}

interface Task {
  id: TaskId;
  at: number;
  run: () => void;
}

/**
 * A virtual clock with a timer queue. Simulations take one instead of reading Date.now or calling
 * setTimeout, so the same inputs always produce the same trace and tests never wait. Tasks due
 * at the same moment run in the order they were scheduled.
 */
export const createScheduler = (start = 0): Scheduler => {
  let clock = start;
  let nextId = 1;
  let queue: Task[] = [];

  const due = (time: number) => {
    let first: Task | null = null;
    for (const task of queue) {
      if (task.at > time) continue;
      if (!first || task.at < first.at || (task.at === first.at && task.id < first.id)) {
        first = task;
      }
    }
    return first;
  };

  const runUntil = (time: number) => {
    let ran = 0;
    for (let task = due(time); task; task = due(time)) {
      const current = task;
      queue = queue.filter((entry) => entry !== current);
      clock = Math.max(clock, current.at);
      current.run();
      ran += 1;
    }
    clock = Math.max(clock, time);
    return ran;
  };

  const nextAt = () => (queue.length ? Math.min(...queue.map((task) => task.at)) : null);

  return {
    now: () => clock,
    schedule: (delay, run) => {
      const id = nextId++;
      queue.push({ id, at: clock + Math.max(0, delay), run });
      return id;
    },
    cancel: (id) => {
      const before = queue.length;
      queue = queue.filter((task) => task.id !== id);
      return queue.length !== before;
    },
    advanceTo: (time) => runUntil(time),
    advanceBy: (ms) => runUntil(clock + Math.max(0, ms)),
    runNext: () => {
      const at = nextAt();
      if (at === null) return false;
      runUntil(at);
      return true;
    },
    runAll: (limit = 10_000) => {
      let ran = 0;
      while (queue.length && ran < limit) {
        const at = nextAt()!;
        ran += runUntil(at);
      }
      if (queue.length) throw new Error(`Scheduler still had ${queue.length} tasks after ${limit}`);
      return ran;
    },
    nextAt,
    pending: () => queue.length,
  };
};

/** Mulberry32: a small seeded generator, so "random" latency is reproducible from the seed. */
export const createRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const randomBetween = (random: () => number, min: number, max: number): number =>
  Math.round(min + random() * (max - min));
