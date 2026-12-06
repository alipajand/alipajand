import { createScheduler, type Scheduler } from "features/playground/architecture/model/scheduler";

export interface OutboxOptions {
  latencyMs: number;
  /** Each change carries a key the server remembers, so a resend after a lost reply is harmless. */
  idempotencyKeys: boolean;
}

export type OperationStatus = "queued" | "sending" | "done";

export interface Operation {
  id: number;
  label: string;
  key: string;
  status: OperationStatus;
  attempts: number;
}

export interface ServerItem {
  id: number;
  label: string;
  key: string;
}

export type OutboxEventKind =
  | "queued"
  | "send"
  | "stored"
  | "duplicate-ignored"
  | "request-lost"
  | "reply-lost"
  | "acknowledged"
  | "offline"
  | "online";

export interface OutboxEvent {
  step: number;
  time: number;
  kind: OutboxEventKind;
  operation: number | null;
}

export interface OutboxSnapshot {
  time: number;
  online: boolean;
  operations: readonly Operation[];
  server: readonly ServerItem[];
  /** What the visitor sees: confirmed items plus queued ones shown optimistically. */
  visible: readonly { label: string; pending: boolean }[];
  duplicates: number;
  events: readonly OutboxEvent[];
}

export interface Outbox {
  add: (label: string) => void;
  setOnline: (online: boolean) => void;
  advance: (ms: number) => void;
  snapshot: () => OutboxSnapshot;
}

/**
 * Changes made offline wait in an outbox and are sent one at a time, in order, once the
 * connection is back. The network is modelled per message: a request is lost if the connection
 * is down when it would arrive, and so is a reply, which is the case that makes a change go
 * through twice without idempotency keys.
 */
export const createOutbox = (
  options: OutboxOptions,
  scheduler: Scheduler = createScheduler()
): Outbox => {
  let online = true;
  let nextOperation = 1;
  const operations: Operation[] = [];
  const server: ServerItem[] = [];
  const events: OutboxEvent[] = [];
  let sending: Operation | null = null;

  const log = (kind: OutboxEventKind, operation: number | null = null) =>
    events.push({ step: events.length + 1, time: scheduler.now(), kind, operation });

  const pump = () => {
    if (!online || sending) return;
    const next = operations.find((operation) => operation.status === "queued");
    if (!next) return;
    sending = next;
    next.status = "sending";
    next.attempts += 1;
    log("send", next.id);
    const half = options.latencyMs / 2;

    scheduler.schedule(half, () => {
      if (!online) {
        log("request-lost", next.id);
        requeue(next);
        return;
      }
      const existing = options.idempotencyKeys
        ? server.find((item) => item.key === next.key)
        : undefined;
      if (existing) log("duplicate-ignored", next.id);
      else {
        server.push({ id: server.length + 1, label: next.label, key: next.key });
        log("stored", next.id);
      }
      scheduler.schedule(half, () => {
        if (!online) {
          log("reply-lost", next.id);
          requeue(next);
          return;
        }
        next.status = "done";
        sending = null;
        log("acknowledged", next.id);
        pump();
      });
    });
  };

  const requeue = (operation: Operation) => {
    operation.status = "queued";
    sending = null;
  };

  return {
    add: (label) => {
      const id = nextOperation++;
      operations.push({ id, label, key: `change-${id}`, status: "queued", attempts: 0 });
      log("queued", id);
      pump();
    },
    setOnline: (next) => {
      if (next === online) return;
      online = next;
      log(online ? "online" : "offline");
      pump();
    },
    advance: (ms) => {
      scheduler.advanceBy(ms);
    },
    snapshot: () => {
      const labels = new Set(server.map((item) => item.key));
      return {
        time: scheduler.now(),
        online,
        operations: operations.map((operation) => ({ ...operation })),
        server: server.map((item) => ({ ...item })),
        visible: [
          ...server.map((item) => ({ label: item.label, pending: false })),
          ...operations
            .filter((operation) => operation.status !== "done" && !labels.has(operation.key))
            .map((operation) => ({ label: operation.label, pending: true })),
        ],
        duplicates: server.length - labels.size,
        events: events.map((event) => ({ ...event })),
      };
    },
  };
};
