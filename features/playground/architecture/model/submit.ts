import { createScheduler } from "features/playground/architecture/model/scheduler";

/**
 * none: every click sends a request, and a timed-out request is sent again as a new one.
 * lock: clicks are ignored while a submission is in flight, but a retry is still a new request.
 * key: the lock, plus one idempotency key per submission that every retry reuses, so the server
 * can recognise a retry of work it has already done.
 */
export type SubmitGuard = "none" | "lock" | "key";

export const SUBMIT_GUARDS: readonly SubmitGuard[] = ["none", "lock", "key"];

export interface SubmitScenario {
  /** When the visitor clicks Submit, in ms. */
  clicks: readonly number[];
  latencyMs: number;
  timeoutMs: number;
  maxRetries: number;
  /** The response to the first request is lost on the way back, after the server has acted. */
  loseFirstResponse: boolean;
}

export type SubmitEventKind =
  | "click"
  | "ignored"
  | "send"
  | "create"
  | "replay"
  | "response"
  | "lost"
  | "timeout"
  | "retry"
  | "gave-up";

export interface SubmitEvent {
  time: number;
  kind: SubmitEventKind;
  submission: number | null;
  attempt: number | null;
  key: string | null;
  order: number | null;
}

export interface SubmitTrace {
  guard: SubmitGuard;
  events: readonly SubmitEvent[];
  /** Orders the server created. One click's worth of intent should create one. */
  orders: readonly number[];
  confirmed: number | null;
}

/** Plays a submit button against a server that charges once per request it doesn't recognise. */
export const simulateSubmit = (scenario: SubmitScenario, guard: SubmitGuard): SubmitTrace => {
  const scheduler = createScheduler();
  const events: SubmitEvent[] = [];
  const orders: number[] = [];
  const seenKeys = new Map<string, number>();
  let inFlight = false;
  let submissions = 0;
  let requests = 0;
  let confirmed: number | null = null;

  const log = (
    kind: SubmitEventKind,
    submission: number | null = null,
    attempt: number | null = null,
    key: string | null = null,
    order: number | null = null
  ) => events.push({ time: scheduler.now(), kind, submission, attempt, key, order });

  const send = (submission: number, attempt: number, key: string | null) => {
    requests += 1;
    const lose = scenario.loseFirstResponse && requests === 1;
    let answered = false;
    log("send", submission, attempt, key);

    scheduler.schedule(scenario.latencyMs / 2, () => {
      const known = key === null ? undefined : seenKeys.get(key);
      if (known !== undefined) {
        log("replay", submission, attempt, key, known);
        respond(known);
        return;
      }
      const order = orders.length + 1;
      orders.push(order);
      if (key !== null) seenKeys.set(key, order);
      log("create", submission, attempt, key, order);
      respond(order);
    });

    function respond(order: number) {
      scheduler.schedule(scenario.latencyMs / 2, () => {
        if (lose) {
          log("lost", submission, attempt, key, order);
          return;
        }
        if (answered) return;
        answered = true;
        scheduler.cancel(timeout);
        confirmed = order;
        inFlight = false;
        log("response", submission, attempt, key, order);
      });
    }

    const timeout = scheduler.schedule(scenario.timeoutMs, () => {
      if (answered) return;
      answered = true;
      log("timeout", submission, attempt, key);
      if (attempt > scenario.maxRetries) {
        inFlight = false;
        log("gave-up", submission, attempt, key);
        return;
      }
      log("retry", submission, attempt + 1, key);
      send(submission, attempt + 1, key);
    });
  };

  for (const at of [...scenario.clicks].sort((a, b) => a - b)) {
    scheduler.schedule(at, () => {
      log("click");
      if (guard !== "none" && inFlight) {
        log("ignored");
        return;
      }
      submissions += 1;
      inFlight = true;
      send(submissions, 1, guard === "key" ? `order-${submissions}` : null);
    });
  }

  scheduler.runAll();
  return { guard, events, orders, confirmed };
};
