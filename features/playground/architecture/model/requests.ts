import { createScheduler } from "features/playground/architecture/model/scheduler";

/**
 * naive: every response is written to the screen when it arrives.
 * latest-only: each request has an id; a response is dropped unless it belongs to the latest one.
 * abort: starting a request aborts the one in flight, so its response never arrives.
 */
export type RacePolicy = "naive" | "latest-only" | "abort";

export const RACE_POLICIES: readonly RacePolicy[] = ["naive", "latest-only", "abort"];

export type UserAction =
  { at: number; type: "query"; query: string } | { at: number; type: "cancel" };

export interface ServerReply {
  latency: number;
  outcome: "ok" | "error";
}

/** Decides how long one attempt takes and whether it fails. Must be a pure function of its input. */
export type SimulatedServer = (call: {
  query: string;
  attempt: number;
  sentAt: number;
}) => ServerReply;

export interface RaceOptions {
  policy: RacePolicy;
  /** Per attempt. null waits forever. */
  timeoutMs: number | null;
  /** Further attempts after a timeout or an error. */
  maxRetries: number;
  /** Delay before retry n is retryDelayMs × 2^(n-1). */
  retryDelayMs: number;
}

export type RequestStatus =
  "in-flight" | "waiting-retry" | "applied" | "discarded" | "aborted" | "failed";

export interface AttemptRecord {
  attempt: number;
  sentAt: number;
  endedAt: number | null;
  result: "ok" | "error" | "timeout" | "aborted" | null;
}

export interface RequestRecord {
  id: number;
  query: string;
  issuedAt: number;
  status: RequestStatus;
  attempts: AttemptRecord[];
}

export type RaceEventKind =
  | "issue"
  | "send"
  | "response"
  | "server-error"
  | "timeout"
  | "retry-scheduled"
  | "abort"
  | "apply"
  | "discard"
  | "fail"
  | "cancel";

export interface RaceEvent {
  time: number;
  kind: RaceEventKind;
  requestId: number | null;
  query: string | null;
  attempt: number | null;
}

export interface RaceScreen {
  input: string;
  status: "idle" | "loading" | "success" | "error";
  /** The query whose results are on screen. */
  shownQuery: string | null;
  results: readonly string[];
  errorQuery: string | null;
}

export interface RaceFrame {
  time: number;
  event: RaceEvent;
  screen: RaceScreen;
  requests: readonly RequestRecord[];
}

export interface RaceTrace {
  options: RaceOptions;
  frames: readonly RaceFrame[];
  final: RaceScreen;
  requests: readonly RequestRecord[];
  /** The screen shows results that don't match the input. */
  mismatch: boolean;
  stats: { sent: number; applied: number; discarded: number; aborted: number; retries: number };
}

const copyRequests = (requests: readonly RequestRecord[]): RequestRecord[] =>
  requests.map((request) => ({
    ...request,
    attempts: request.attempts.map((attempt) => ({ ...attempt })),
  }));

export const isMismatch = (screen: RaceScreen): boolean =>
  screen.status === "success" && screen.shownQuery !== screen.input;

/**
 * Replays a series of user actions against a simulated server on a virtual clock and records
 * every event with the screen state after it. The same actions, server and options always give
 * the same trace.
 */
export const simulateRace = (
  actions: readonly UserAction[],
  server: SimulatedServer,
  options: RaceOptions,
  search: (query: string) => readonly string[]
): RaceTrace => {
  const scheduler = createScheduler();
  const requests: RequestRecord[] = [];
  const frames: RaceFrame[] = [];
  const timers = new Map<number, number[]>();
  let latestId = 0;
  let screen: RaceScreen = {
    input: "",
    status: "idle",
    shownQuery: null,
    results: [],
    errorQuery: null,
  };

  const record = (kind: RaceEventKind, request: RequestRecord | null, attempt: number | null) => {
    frames.push({
      time: scheduler.now(),
      event: {
        time: scheduler.now(),
        kind,
        requestId: request?.id ?? null,
        query: request?.query ?? null,
        attempt,
      },
      screen: { ...screen },
      requests: copyRequests(requests),
    });
  };

  const clearTimers = (request: RequestRecord) => {
    for (const id of timers.get(request.id) ?? []) scheduler.cancel(id);
    timers.set(request.id, []);
  };
  const addTimer = (request: RequestRecord, delay: number, task: () => void) => {
    timers.set(request.id, [...(timers.get(request.id) ?? []), scheduler.schedule(delay, task)]);
  };

  const isLive = (request: RequestRecord) =>
    request.status === "in-flight" || request.status === "waiting-retry";

  const accepts = (request: RequestRecord) => options.policy === "naive" || request.id === latestId;

  const settleFailure = (request: RequestRecord, attempt: AttemptRecord) => {
    const retriesUsed = attempt.attempt - 1;
    if (retriesUsed < options.maxRetries) {
      request.status = "waiting-retry";
      record("retry-scheduled", request, attempt.attempt);
      addTimer(request, options.retryDelayMs * 2 ** retriesUsed, () => send(request));
      return;
    }
    request.status = accepts(request) ? "failed" : "discarded";
    if (accepts(request)) {
      screen = { ...screen, status: "error", errorQuery: request.query };
      record("fail", request, attempt.attempt);
    } else {
      record("discard", request, attempt.attempt);
    }
  };

  function send(request: RequestRecord) {
    const attempt: AttemptRecord = {
      attempt: request.attempts.length + 1,
      sentAt: scheduler.now(),
      endedAt: null,
      result: null,
    };
    request.attempts.push(attempt);
    request.status = "in-flight";
    const reply = server({
      query: request.query,
      attempt: attempt.attempt,
      sentAt: attempt.sentAt,
    });
    record("send", request, attempt.attempt);

    addTimer(request, reply.latency, () => {
      clearTimers(request);
      attempt.endedAt = scheduler.now();
      attempt.result = reply.outcome;
      if (reply.outcome === "error") {
        record("server-error", request, attempt.attempt);
        settleFailure(request, attempt);
        return;
      }
      record("response", request, attempt.attempt);
      if (accepts(request)) {
        request.status = "applied";
        screen = {
          ...screen,
          status: "success",
          shownQuery: request.query,
          results: search(request.query),
          errorQuery: null,
        };
        record("apply", request, attempt.attempt);
      } else {
        request.status = "discarded";
        record("discard", request, attempt.attempt);
      }
    });

    if (options.timeoutMs !== null && options.timeoutMs < reply.latency) {
      addTimer(request, options.timeoutMs, () => {
        clearTimers(request);
        attempt.endedAt = scheduler.now();
        attempt.result = "timeout";
        record("timeout", request, attempt.attempt);
        settleFailure(request, attempt);
      });
    }
  }

  const abort = (request: RequestRecord) => {
    clearTimers(request);
    const open = request.attempts.at(-1);
    if (open && open.endedAt === null) {
      open.endedAt = scheduler.now();
      open.result = "aborted";
    }
    request.status = "aborted";
    record("abort", request, open?.attempt ?? null);
  };

  for (const action of [...actions].sort((a, b) => a.at - b.at)) {
    scheduler.schedule(action.at, () => {
      if (action.type === "cancel") {
        latestId += 1;
        requests.filter(isLive).forEach(abort);
        screen = { ...screen, status: screen.shownQuery === screen.input ? "success" : "idle" };
        record("cancel", null, null);
        return;
      }
      if (options.policy === "abort") requests.filter(isLive).forEach(abort);
      latestId += 1;
      const request: RequestRecord = {
        id: latestId,
        query: action.query,
        issuedAt: scheduler.now(),
        status: "in-flight",
        attempts: [],
      };
      requests.push(request);
      screen = { ...screen, input: action.query, status: "loading", errorQuery: null };
      record("issue", request, null);
      send(request);
    });
  }

  scheduler.runAll();

  const final = frames.at(-1)?.screen ?? screen;
  const attempts = requests.flatMap((request) => request.attempts);
  return {
    options,
    frames,
    final,
    requests: copyRequests(requests),
    mismatch: isMismatch(final),
    stats: {
      sent: attempts.length,
      applied: frames.filter((frame) => frame.event.kind === "apply").length,
      discarded: frames.filter((frame) => frame.event.kind === "discard").length,
      aborted: frames.filter((frame) => frame.event.kind === "abort").length,
      retries: requests.reduce((sum, request) => sum + request.attempts.length - 1, 0),
    },
  };
};

/** Each attempt's latency and outcome, looked up by query and attempt number. */
export const scriptedServer =
  (
    script: Readonly<Record<string, readonly ServerReply[]>>,
    fallback: ServerReply = { latency: 300, outcome: "ok" }
  ): SimulatedServer =>
  ({ query, attempt }) =>
    script[query]?.[attempt - 1] ?? script[query]?.at(-1) ?? fallback;

/**
 * A seeded server: latency and failure come from a hash of the seed, the query and the attempt,
 * so a given call always gets the same reply no matter when it is made.
 */
export const seededServer =
  (seed: number, minLatency: number, maxLatency: number, failureRate: number): SimulatedServer =>
  ({ query, attempt }) => {
    let hash = seed >>> 0;
    for (const char of `${query}#${attempt}`) {
      hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
    }
    const roll = (salt: number) => {
      let t = (hash + salt * 0x9e3779b9) >>> 0;
      t = Math.imul(t ^ (t >>> 16), 0x85ebca6b) >>> 0;
      t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35) >>> 0;
      return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
    };
    return {
      latency: Math.round(minLatency + roll(1) * (maxLatency - minLatency)),
      outcome: roll(2) < failureRate ? "error" : "ok",
    };
  };

/** Typing a word one letter at a time, `gap` ms apart. */
export const typing = (word: string, gap: number, start = 0): UserAction[] =>
  Array.from(word, (_, index) => ({
    at: start + index * gap,
    type: "query" as const,
    query: word.slice(0, index + 1),
  }));
