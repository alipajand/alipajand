export type LifecycleStatus = "idle" | "loading" | "success" | "error" | "cancelled";

export type LifecycleEvent =
  "start" | "resolve" | "reject" | "timeout" | "cancel" | "retry" | "reset";

export const LIFECYCLE_STATUSES: readonly LifecycleStatus[] = [
  "idle",
  "loading",
  "success",
  "error",
  "cancelled",
];

export const LIFECYCLE_EVENTS: readonly LifecycleEvent[] = [
  "start",
  "resolve",
  "reject",
  "timeout",
  "cancel",
  "retry",
  "reset",
];

export const LIFECYCLE_TRANSITIONS: Readonly<
  Record<LifecycleStatus, Partial<Record<LifecycleEvent, LifecycleStatus>>>
> = {
  idle: { start: "loading" },
  loading: { resolve: "success", reject: "error", timeout: "error", cancel: "cancelled" },
  success: { start: "loading", reset: "idle" },
  error: { retry: "loading", reset: "idle" },
  cancelled: { start: "loading", reset: "idle" },
};

export interface LifecycleEntry {
  step: number;
  event: LifecycleEvent;
  from: LifecycleStatus;
  to: LifecycleStatus;
  requestId: number;
  attempt: number;
}

export interface LifecycleState {
  status: LifecycleStatus;
  requestId: number;
  attempt: number;
  /** The request whose result is on screen; it survives a refetch, so data stays visible. */
  shownRequestId: number | null;
  failure: "rejected" | "timed-out" | null;
  history: readonly LifecycleEntry[];
}

export const INITIAL_LIFECYCLE: LifecycleState = {
  status: "idle",
  requestId: 0,
  attempt: 0,
  shownRequestId: null,
  failure: null,
  history: [],
};

export const allowedEvents = (status: LifecycleStatus): LifecycleEvent[] =>
  LIFECYCLE_EVENTS.filter((event) => LIFECYCLE_TRANSITIONS[status][event] !== undefined);

/**
 * The request lifecycle as an explicit state machine. An event that isn't valid in the current
 * state returns the same object, so a stray "resolve" after a cancel can't put data on screen.
 */
export const transition = (state: LifecycleState, event: LifecycleEvent): LifecycleState => {
  const to = LIFECYCLE_TRANSITIONS[state.status][event];
  if (!to) return state;
  if (event === "reset") return { ...INITIAL_LIFECYCLE, history: [] };

  const requestId = event === "start" ? state.requestId + 1 : state.requestId;
  const attempt = event === "start" ? 1 : event === "retry" ? state.attempt + 1 : state.attempt;
  const failure = event === "reject" ? "rejected" : event === "timeout" ? "timed-out" : null;
  const entry: LifecycleEntry = {
    step: state.history.length + 1,
    event,
    from: state.status,
    to,
    requestId,
    attempt,
  };
  return {
    status: to,
    requestId,
    attempt,
    shownRequestId: event === "resolve" ? requestId : state.shownRequestId,
    failure: to === "error" ? failure : null,
    history: [...state.history, entry],
  };
};

export const runLifecycle = (events: readonly LifecycleEvent[]): LifecycleState =>
  events.reduce(transition, INITIAL_LIFECYCLE);
