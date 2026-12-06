import type {
  LifecycleEvent,
  LifecycleStatus,
} from "features/playground/architecture/model/lifecycle";
import type {
  OptimisticStrategy,
  PlannedMutation,
} from "features/playground/architecture/model/optimistic";
import type {
  RaceEventKind,
  RaceOptions,
  RacePolicy,
  ServerReply,
  UserAction,
} from "features/playground/architecture/model/requests";

export const LIFECYCLE_EXPERIMENT = {
  id: "request-lifecycle",
  title: "The lifecycle as a state machine",
  summary:
    "Drive one request by hand. Only the transitions the current state allows are enabled, so a response after a cancel, or a retry before a failure, can't happen.",
  evidenceSource: "manually driven state machine, no network",
  notes: [
    "Writing the states down first turns vague flags (isLoading, hasError, data) into one value that can't be in two places at once.",
    "Events that don't apply are ignored, not thrown. A late response after a cancel is a normal event in a browser, so the machine has to absorb it.",
    "A refetch keeps the previous result on screen while loading. Clearing it would flash an empty state on every refresh.",
    "Timeout and server rejection both land in error, but the machine records which one happened: the copy and the retry advice differ.",
  ],
};

export const LIFECYCLE_STATUS_LABELS: Record<LifecycleStatus, string> = {
  idle: "idle",
  loading: "loading",
  success: "success",
  error: "error",
  cancelled: "cancelled",
};

export const LIFECYCLE_EVENT_LABELS: Record<LifecycleEvent, string> = {
  start: "Start request",
  resolve: "Resolve",
  reject: "Reject",
  timeout: "Time out",
  cancel: "Cancel",
  retry: "Retry",
  reset: "Reset",
};

export const LIFECYCLE_COPY = {
  diagram: "Request states",
  current: "now",
  controls: "Send an event",
  screenTitle: "What the screen shows",
  screen: {
    idle: "Nothing requested yet.",
    loading: (attempt: number) => (attempt > 1 ? `Loading, attempt ${attempt}…` : "Loading…"),
    keeping: (id: number) => `Still showing the result of request ${id} while it loads.`,
    success: (id: number) => `Showing the result of request ${id}.`,
    rejected: "The server refused the request. Retry is offered.",
    timedOut: "No answer in time. Retry is offered.",
    cancelled: "Cancelled. Nothing new is shown.",
  },
  transitions: "Transition table",
  transitionHeaders: { from: "From", event: "Event", to: "To" },
  history: "Event history",
  historyEntry: (event: string, from: string, to: string, request: number, attempt: number) =>
    `${event}: ${from} → ${to} (request ${request}, attempt ${attempt})`,
  announce: (event: string, status: string) => `${event}. Now ${status}.`,
};

export const RACE_EXPERIMENT = {
  id: "request-races",
  title: "Overlapping requests",
  summary:
    "A search box sends a request per keystroke. Responses come back in whatever order the server manages. The same keystrokes and the same server replies are played against three ways of handling them.",
  evidenceSource: "virtual clock, scripted or seeded server",
  notes: [
    "Writing every response to the screen as it arrives is the default behaviour of a fetch in an effect without cleanup, and it shows results for a query the visitor has already changed.",
    "Ignoring stale responses by request id is enough for correctness. Aborting with an AbortController also frees the connection and the server's work.",
    "Retries use exponential backoff. Aborting also cancels a stale request's pending retries; ignoring stale responses lets them run and throws the result away.",
    "Jest replays each scenario here, and 200 seeded random ones per policy, and asserts that the guarded policies never settle on results for anything but the current input.",
  ],
};

export const RACE_POLICY_LABELS: Record<RacePolicy, string> = {
  naive: "Write every response",
  "latest-only": "Ignore stale responses",
  abort: "Abort the previous request",
};

export const RACE_POLICY_SHORT: Record<RacePolicy, string> = {
  naive: "Every response",
  "latest-only": "Latest only",
  abort: "Abort previous",
};

export const RACE_SEARCH_WORDS = [
  "react",
  "react-dom",
  "redux",
  "remix",
  "relay",
  "rest",
  "recharts",
  "rollup",
  "rxjs",
];

export type RaceScenarioId = "out-of-order" | "stale-error" | "timeout" | "cancel" | "seeded";

export interface RaceScenario {
  id: RaceScenarioId;
  label: string;
  description: string;
  actions: readonly UserAction[];
  script?: Readonly<Record<string, readonly ServerReply[]>>;
  options: Omit<RaceOptions, "policy">;
}

const ok = (latency: number): ServerReply => ({ latency, outcome: "ok" });
const fail = (latency: number): ServerReply => ({ latency, outcome: "error" });
const type = (word: string, gap: number): UserAction[] =>
  Array.from(word, (_, index) => ({
    at: index * gap,
    type: "query" as const,
    query: word.slice(0, index + 1),
  }));

export const RACE_SCENARIOS: readonly RaceScenario[] = [
  {
    id: "out-of-order",
    label: "Slow response arrives last",
    description:
      "Typing “react”, one letter every 100 ms. The request for “re” takes 900 ms and lands after the one for “react”.",
    actions: type("react", 100),
    script: { r: [ok(200)], re: [ok(900)], rea: [ok(300)], reac: [ok(250)], react: [ok(200)] },
    options: { timeoutMs: null, maxRetries: 0, retryDelayMs: 200 },
  },
  {
    id: "stale-error",
    label: "Old failure after new success",
    description:
      "“re” fails slowly after “rest” has already succeeded. Writing every response replaces good results with an error.",
    actions: [
      { at: 0, type: "query", query: "re" },
      { at: 150, type: "query", query: "rest" },
    ],
    script: { re: [fail(900)], rest: [ok(250)] },
    options: { timeoutMs: null, maxRetries: 0, retryDelayMs: 200 },
  },
  {
    id: "timeout",
    label: "Timeout and retry",
    description:
      "The first attempt for “relay” hangs. It times out at 800 ms, waits 200 ms, retries, and the second attempt answers.",
    actions: [{ at: 0, type: "query", query: "relay" }],
    script: { relay: [ok(3000), ok(400)] },
    options: { timeoutMs: 800, maxRetries: 2, retryDelayMs: 200 },
  },
  {
    id: "cancel",
    label: "Cancel while loading",
    description:
      "Typing “rest”, then cancelling at 500 ms. Every request in flight is aborted and nothing they return may reach the screen.",
    actions: [...type("rest", 120), { at: 500, type: "cancel" }],
    script: { r: [ok(700)], re: [ok(700)], res: [ok(700)], rest: [ok(700)] },
    options: { timeoutMs: null, maxRetries: 0, retryDelayMs: 200 },
  },
  {
    id: "seeded",
    label: "Seeded random server",
    description:
      "Typing “redux”, one letter every 60 ms, against a server whose latency and failures come from the seed. Change the seed to replay a different, but repeatable, run.",
    actions: type("redux", 60),
    options: { timeoutMs: 700, maxRetries: 1, retryDelayMs: 150 },
  },
];

export const RACE_SEED = { label: "Seed", min: 1, max: 99, initial: 7 } as const;
export const RACE_FAILURE = {
  label: "Failure rate",
  min: 0,
  max: 50,
  step: 5,
  initial: 20,
  unit: "%",
} as const;
export const RACE_LATENCY = { min: 50, max: 900 } as const;

export const RACE_COPY = {
  scenario: "Scenario",
  input: "Input",
  showing: "Showing results for",
  nothing: "nothing",
  status: "Status",
  statusLabels: { idle: "idle", loading: "loading", success: "results", error: "error" },
  mismatch: "Results don't match the input",
  match: "Results match the input",
  results: (count: number) => `${count} ${count === 1 ? "result" : "results"}`,
  errorFor: (query: string) => `error from “${query}”`,
  detail: "Timeline for",
  timeline: (policy: string) => `Requests over time: ${policy}`,
  request: (query: string, id: number) => `#${id} “${query}”`,
  legend: {
    solid: "Applied to the screen",
    outline: "Arrived, discarded",
    hatched: "Failed or timed out",
    dashed: "Aborted",
  },
  headers: { row: "Request", bar: "Attempt", start: "Sent", end: "Ended" },
  attempt: (attempt: number, result: string) => `attempt ${attempt}: ${result}`,
  stats: (sent: number, discarded: number, aborted: number) =>
    `${sent} sent · ${discarded} discarded · ${aborted} aborted`,
  options: (timeout: number | null, retries: number) =>
    `Timeout ${timeout === null ? "off" : `${timeout} ms`} · ${retries} ${retries === 1 ? "retry" : "retries"}`,
  announce: (policy: string, verdict: string) => `${policy}: ${verdict}.`,
};

export const RACE_EVENT_TEXT: Record<
  RaceEventKind,
  (query: string, attempt: number | null) => string
> = {
  issue: (query) => `type “${query}”`,
  send: (query, attempt) =>
    `send “${query}”${attempt && attempt > 1 ? `, attempt ${attempt}` : ""}`,
  response: (query) => `response for “${query}”`,
  "server-error": (query) => `server error for “${query}”`,
  timeout: (query) => `“${query}” timed out`,
  "retry-scheduled": (query) => `retry “${query}” after backoff`,
  abort: (query) => `abort “${query}”`,
  apply: (query) => `show results for “${query}”`,
  discard: (query) => `discard stale “${query}”`,
  fail: (query) => `show error for “${query}”`,
  cancel: () => "cancel everything in flight",
};

export const OPTIMISTIC_EXPERIMENT = {
  id: "optimistic-updates",
  title: "Optimistic updates and rollback",
  summary:
    "Changing a ticket's priority updates the screen before the server answers. Quick successive changes overlap, and one of them can fail. Two ways of rolling back are played side by side.",
  evidenceSource: "virtual clock, scripted or seeded server",
  notes: [
    "A snapshot taken when a change starts is only correct if no other change happens before it settles. With overlapping changes, restoring it undoes the newer change on screen while the server keeps it.",
    "Keeping the confirmed server value and a queue of pending changes makes rollback a recomputation: drop the failed change and show the newest one still pending.",
    "Responses carry a version, so a slow, older response can't move the confirmed value backwards.",
    "Jest checks the pending-queue version against 300 seeded random bursts: after every response it always agrees with the server. The snapshot version doesn't.",
  ],
};

export const OPTIMISTIC_STRATEGY_LABELS: Record<OptimisticStrategy, string> = {
  snapshot: "Restore a snapshot",
  pending: "Pending-change queue",
};

export type OptimisticScenarioId = "late-failure" | "overtake" | "seeded";

export interface OptimisticScenario {
  id: OptimisticScenarioId;
  label: string;
  description: string;
  mutations?: readonly PlannedMutation[];
}

export const OPTIMISTIC_INITIAL = "Medium";
export const OPTIMISTIC_VALUES = ["Low", "Medium", "High", "Urgent"] as const;

export const OPTIMISTIC_SCENARIOS: readonly OptimisticScenario[] = [
  {
    id: "late-failure",
    label: "Older change fails late",
    description:
      "Set High, then Low 100 ms later. Low is confirmed at 300 ms; High fails at 900 ms.",
    mutations: [
      { at: 0, value: "High", latency: 900, fails: true },
      { at: 100, value: "Low", latency: 200, fails: false },
    ],
  },
  {
    id: "overtake",
    label: "Older response arrives first",
    description:
      "Set High, then Low. High's confirmation arrives while Low is still pending; writing it to the screen flashes High back.",
    mutations: [
      { at: 0, value: "High", latency: 300, fails: false },
      { at: 100, value: "Low", latency: 600, fails: false },
    ],
  },
  {
    id: "seeded",
    label: "Seeded burst",
    description:
      "Four changes with random gaps, latencies and failures drawn from the seed. Some seeds break the snapshot approach; none break the queue.",
  },
];

export const OPTIMISTIC_SEED = { label: "Seed", min: 1, max: 99, initial: 4 } as const;

export const OPTIMISTIC_COPY = {
  scenario: "Scenario",
  shown: "Screen shows",
  server: "Server has",
  pending: "Pending",
  none: "none",
  agrees: "Screen agrees with the server",
  disagrees: "Screen disagrees with the server",
  settling: "Waiting for responses",
  change: (id: number, value: string) => `#${id} set ${value}`,
  confirm: (id: number, value: string) => `#${id} ${value} confirmed`,
  reject: (id: number, value: string) => `#${id} ${value} rejected`,
  plan: (id: number, mutation: PlannedMutation) =>
    `#${id} at ${mutation.at} ms: set ${mutation.value}, answers after ${mutation.latency} ms${mutation.fails ? ", fails" : ""}`,
  planTitle: "Changes in this run",
  announce: (verdict: string) => `Run finished. ${verdict}.`,
};

export const raceScenarioDescription = (id: RaceScenarioId): string =>
  RACE_SCENARIOS.find((scenario) => scenario.id === id)?.description ?? "";
