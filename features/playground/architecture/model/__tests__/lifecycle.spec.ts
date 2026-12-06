/**
 * @jest-environment node
 */
import {
  allowedEvents,
  INITIAL_LIFECYCLE,
  LIFECYCLE_STATUSES,
  LIFECYCLE_TRANSITIONS,
  runLifecycle,
  transition,
} from "features/playground/architecture/model/lifecycle";

describe("request lifecycle", () => {
  it("moves through loading to success and keeps the result through a refetch", () => {
    const state = runLifecycle(["start", "resolve", "start"]);
    expect(state.status).toBe("loading");
    expect(state.requestId).toBe(2);
    expect(state.shownRequestId).toBe(1);
    expect(state.history.map((entry) => `${entry.from}>${entry.to}`)).toEqual([
      "idle>loading",
      "loading>success",
      "success>loading",
    ]);
  });

  it("counts attempts across retries and records why the request failed", () => {
    const timedOut = runLifecycle(["start", "timeout"]);
    expect(timedOut).toMatchObject({ status: "error", failure: "timed-out", attempt: 1 });
    const retried = runLifecycle(["start", "reject", "retry", "resolve"]);
    expect(retried).toMatchObject({ status: "success", attempt: 2, failure: null, requestId: 1 });
  });

  it("ignores a response that arrives after the request was cancelled", () => {
    const cancelled = runLifecycle(["start", "cancel"]);
    expect(transition(cancelled, "resolve")).toBe(cancelled);
    expect(cancelled.shownRequestId).toBeNull();
  });

  it("returns the same state for an event that isn't valid", () => {
    expect(transition(INITIAL_LIFECYCLE, "resolve")).toBe(INITIAL_LIFECYCLE);
    expect(transition(INITIAL_LIFECYCLE, "retry")).toBe(INITIAL_LIFECYCLE);
  });

  it("resets to an empty history", () => {
    expect(runLifecycle(["start", "reject", "reset"])).toEqual(INITIAL_LIFECYCLE);
  });

  it("lists exactly the events each state accepts", () => {
    for (const status of LIFECYCLE_STATUSES) {
      expect(allowedEvents(status)).toEqual(Object.keys(LIFECYCLE_TRANSITIONS[status]));
    }
    expect(allowedEvents("loading")).toEqual(["resolve", "reject", "timeout", "cancel"]);
  });
});
