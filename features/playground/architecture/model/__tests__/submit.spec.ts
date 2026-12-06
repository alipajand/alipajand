/**
 * @jest-environment node
 */
import { type SubmitScenario, simulateSubmit } from "features/playground/architecture/model/submit";

const DOUBLE_CLICK_LOST_REPLY: SubmitScenario = {
  clicks: [0, 120],
  latencyMs: 400,
  timeoutMs: 1000,
  maxRetries: 2,
  loseFirstResponse: true,
};

describe("simulateSubmit", () => {
  it("creates an order per click and per retry without a guard", () => {
    const trace = simulateSubmit(DOUBLE_CLICK_LOST_REPLY, "none");
    expect(trace.orders).toEqual([1, 2, 3]);
  });

  it("still duplicates the order on a retry when the button is only locked", () => {
    const trace = simulateSubmit(DOUBLE_CLICK_LOST_REPLY, "lock");
    expect(trace.events.filter((event) => event.kind === "ignored")).toHaveLength(1);
    expect(trace.orders).toEqual([1, 2]);
    expect(trace.confirmed).toBe(2);
  });

  it("creates one order when retries reuse an idempotency key", () => {
    const trace = simulateSubmit(DOUBLE_CLICK_LOST_REPLY, "key");
    expect(trace.orders).toEqual([1]);
    expect(trace.confirmed).toBe(1);
    expect(trace.events.find((event) => event.kind === "replay")).toMatchObject({
      key: "order-1",
      attempt: 2,
      order: 1,
    });
  });

  it("gives up after the last retry when nothing answers in time", () => {
    const trace = simulateSubmit(
      { clicks: [0], latencyMs: 3000, timeoutMs: 500, maxRetries: 1, loseFirstResponse: false },
      "key"
    );
    expect(
      trace.events
        .map((event) => event.kind)
        .filter((kind) => kind !== "create" && kind !== "replay")
    ).toEqual(["click", "send", "timeout", "retry", "send", "timeout", "gave-up"]);
    expect(trace.confirmed).toBeNull();
    expect(trace.orders).toEqual([1]);
  });

  it("allows a second order after the first one is confirmed", () => {
    const trace = simulateSubmit(
      {
        clicks: [0, 1000],
        latencyMs: 400,
        timeoutMs: 800,
        maxRetries: 0,
        loseFirstResponse: false,
      },
      "key"
    );
    expect(trace.orders).toEqual([1, 2]);
  });
});
