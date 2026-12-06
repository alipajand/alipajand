import { createScheduler, type Scheduler } from "features/playground/architecture/model/scheduler";

export interface DeletionOptions {
  /** How long Undo is offered before the delete is sent. */
  undoMs: number;
  latencyMs: number;
}

export type DeletionStatus = "pending" | "sending";

export interface DeletionItem {
  id: string;
  label: string;
}

export type DeletionEventKind = "hide" | "undo" | "send" | "deleted" | "rejected" | "too-late";

export interface DeletionEvent {
  step: number;
  time: number;
  kind: DeletionEventKind;
  item: string;
}

export interface DeletionSnapshot {
  time: number;
  /** Items the visitor sees. */
  visible: readonly DeletionItem[];
  /** Items the server still has. */
  server: readonly DeletionItem[];
  deletions: readonly { id: string; status: DeletionStatus; sendAt: number }[];
  failNext: boolean;
  events: readonly DeletionEvent[];
}

export interface Deletions {
  remove: (id: string) => void;
  undo: (id: string) => boolean;
  /** The server will refuse the next delete it receives. */
  failNext: (fail: boolean) => void;
  advance: (ms: number) => void;
  snapshot: () => DeletionSnapshot;
}

/**
 * Optimistic deletion with an undo window. The item disappears at once; the request goes out
 * only when the window closes, so Undo never has to reverse a server change. If the server
 * refuses, the item comes back in its original position.
 */
export const createDeletions = (
  items: readonly DeletionItem[],
  options: DeletionOptions,
  scheduler: Scheduler = createScheduler()
): Deletions => {
  let server = [...items];
  const pending = new Map<string, { status: DeletionStatus; sendAt: number; timer: number }>();
  const events: DeletionEvent[] = [];
  let failNext = false;

  const log = (kind: DeletionEventKind, item: string) =>
    events.push({ step: events.length + 1, time: scheduler.now(), kind, item });

  const send = (id: string) => {
    const entry = pending.get(id);
    if (!entry) return;
    entry.status = "sending";
    const fail = failNext;
    failNext = false;
    log("send", id);
    scheduler.schedule(options.latencyMs, () => {
      if (fail) {
        pending.delete(id);
        log("rejected", id);
        return;
      }
      server = server.filter((item) => item.id !== id);
      pending.delete(id);
      log("deleted", id);
    });
  };

  return {
    remove: (id) => {
      if (pending.has(id) || !server.some((item) => item.id === id)) return;
      const timer = scheduler.schedule(options.undoMs, () => send(id));
      pending.set(id, { status: "pending", sendAt: scheduler.now() + options.undoMs, timer });
      log("hide", id);
    },
    undo: (id) => {
      const entry = pending.get(id);
      if (!entry) return false;
      if (entry.status !== "pending") {
        log("too-late", id);
        return false;
      }
      scheduler.cancel(entry.timer);
      pending.delete(id);
      log("undo", id);
      return true;
    },
    failNext: (fail) => {
      failNext = fail;
    },
    advance: (ms) => {
      scheduler.advanceBy(ms);
    },
    snapshot: () => ({
      time: scheduler.now(),
      visible: server.filter((item) => !pending.has(item.id)),
      server: [...server],
      deletions: [...pending].map(([id, entry]) => ({
        id,
        status: entry.status,
        sendAt: entry.sendAt,
      })),
      failNext,
      events: events.map((event) => ({ ...event })),
    }),
  };
};
