import { createScheduler } from "features/playground/architecture/model/scheduler";

/**
 * snapshot: remember the value before each change and put it back if that change fails; write
 * each response's value to the screen when it arrives.
 * pending: keep the last confirmed server value plus a queue of unconfirmed changes, and show
 * the newest change still pending (or the confirmed value when none is). A failure only removes
 * its own change from the queue, and every response, success or not, can only move the confirmed
 * value forward.
 */
export type OptimisticStrategy = "snapshot" | "pending";

export const OPTIMISTIC_STRATEGIES: readonly OptimisticStrategy[] = ["snapshot", "pending"];

export interface PlannedMutation {
  at: number;
  value: string;
  latency: number;
  fails: boolean;
}

export type OptimisticEventKind = "change" | "confirm" | "reject";

export interface OptimisticFrame {
  time: number;
  kind: OptimisticEventKind;
  mutation: number;
  value: string;
  shown: string;
  server: string;
  pending: readonly number[];
}

export interface OptimisticTrace {
  strategy: OptimisticStrategy;
  initial: string;
  frames: readonly OptimisticFrame[];
  shown: string;
  server: string;
  /** After every response has arrived, the screen disagrees with the server. */
  diverged: boolean;
}

/**
 * Plays a burst of optimistic changes against a server that applies them in the order they were
 * sent and answers after each one's latency. The server rejects a failing change without
 * touching its value; responses carry the value the server holds at that moment.
 */
export const simulateOptimistic = (
  initial: string,
  mutations: readonly PlannedMutation[],
  strategy: OptimisticStrategy
): OptimisticTrace => {
  const scheduler = createScheduler();
  const frames: OptimisticFrame[] = [];
  let server = initial;
  let serverVersion = 0;
  let shown = initial;
  let confirmed = initial;
  let confirmedVersion = 0;
  let pending: { id: number; value: string }[] = [];
  const snapshots = new Map<number, string>();

  const push = (kind: OptimisticEventKind, mutation: number, value: string) =>
    frames.push({
      time: scheduler.now(),
      kind,
      mutation,
      value,
      shown,
      server,
      pending: pending.map((entry) => entry.id),
    });

  const recompute = () => {
    shown = pending.at(-1)?.value ?? confirmed;
  };

  [...mutations]
    .sort((a, b) => a.at - b.at)
    .forEach((mutation, index) => {
      const id = index + 1;
      scheduler.schedule(mutation.at, () => {
        snapshots.set(id, shown);
        pending.push({ id, value: mutation.value });
        shown = mutation.value;
        if (!mutation.fails) {
          server = mutation.value;
          serverVersion += 1;
        }
        const reply = { ok: !mutation.fails, value: server, version: serverVersion };
        push("change", id, mutation.value);

        scheduler.schedule(mutation.latency, () => {
          pending = pending.filter((entry) => entry.id !== id);
          if (strategy === "snapshot") {
            shown = reply.ok ? reply.value : snapshots.get(id)!;
          } else {
            if (reply.version > confirmedVersion) {
              confirmed = reply.value;
              confirmedVersion = reply.version;
            }
            recompute();
          }
          push(reply.ok ? "confirm" : "reject", id, mutation.value);
        });
      });
    });

  scheduler.runAll();
  return { strategy, initial, frames, shown, server, diverged: shown !== server };
};
