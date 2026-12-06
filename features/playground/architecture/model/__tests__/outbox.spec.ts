/**
 * @jest-environment node
 */
import { createOutbox } from "features/playground/architecture/model/outbox";

describe("createOutbox", () => {
  it("sends at once while online", () => {
    const outbox = createOutbox({ latencyMs: 200, idempotencyKeys: true });
    outbox.add("Milk");
    outbox.advance(200);
    const snapshot = outbox.snapshot();
    expect(snapshot.server.map((item) => item.label)).toEqual(["Milk"]);
    expect(snapshot.operations[0].status).toBe("done");
  });

  it("queues changes offline, shows them as pending, and replays them in order on reconnect", () => {
    const outbox = createOutbox({ latencyMs: 200, idempotencyKeys: true });
    outbox.setOnline(false);
    outbox.add("Milk");
    outbox.add("Eggs");
    outbox.advance(5000);
    expect(outbox.snapshot().visible).toEqual([
      { label: "Milk", pending: true },
      { label: "Eggs", pending: true },
    ]);
    outbox.setOnline(true);
    outbox.advance(200);
    expect(outbox.snapshot().server.map((item) => item.label)).toEqual(["Milk"]);
    outbox.advance(200);
    expect(outbox.snapshot().server.map((item) => item.label)).toEqual(["Milk", "Eggs"]);
    expect(outbox.snapshot().visible.every((item) => !item.pending)).toBe(true);
  });

  it("resends a change whose reply was lost, and stores it once with idempotency keys", () => {
    const outbox = createOutbox({ latencyMs: 200, idempotencyKeys: true });
    outbox.add("Milk");
    outbox.advance(150);
    outbox.setOnline(false);
    outbox.advance(100);
    expect(outbox.snapshot().events.map((event) => event.kind)).toContain("reply-lost");
    outbox.setOnline(true);
    outbox.advance(400);
    const snapshot = outbox.snapshot();
    expect(snapshot.server).toHaveLength(1);
    expect(snapshot.duplicates).toBe(0);
    expect(snapshot.operations[0]).toMatchObject({ status: "done", attempts: 2 });
    expect(snapshot.events.map((event) => event.kind)).toContain("duplicate-ignored");
  });

  it("stores the change twice when the resend carries no key the server can recognise", () => {
    const outbox = createOutbox({ latencyMs: 200, idempotencyKeys: false });
    outbox.add("Milk");
    outbox.advance(150);
    outbox.setOnline(false);
    outbox.advance(100);
    outbox.setOnline(true);
    outbox.advance(400);
    expect(outbox.snapshot().server.map((item) => item.label)).toEqual(["Milk", "Milk"]);
    expect(outbox.snapshot().duplicates).toBe(1);
  });

  it("requeues a request that never reached the server", () => {
    const outbox = createOutbox({ latencyMs: 200, idempotencyKeys: false });
    outbox.add("Milk");
    outbox.setOnline(false);
    outbox.advance(200);
    expect(outbox.snapshot().events.at(-1)?.kind).toBe("request-lost");
    outbox.setOnline(true);
    outbox.advance(200);
    expect(outbox.snapshot().server).toHaveLength(1);
  });

  it("ignores a repeated online or offline switch", () => {
    const outbox = createOutbox({ latencyMs: 200, idempotencyKeys: true });
    outbox.setOnline(true);
    expect(outbox.snapshot().events).toEqual([]);
  });
});
