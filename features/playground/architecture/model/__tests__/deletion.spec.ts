/**
 * @jest-environment node
 */
import { createDeletions } from "features/playground/architecture/model/deletion";

const ITEMS = [
  { id: "a", label: "Invoice 1041" },
  { id: "b", label: "Invoice 1042" },
  { id: "c", label: "Invoice 1043" },
];
const OPTIONS = { undoMs: 5000, latencyMs: 300 };

describe("createDeletions", () => {
  it("hides the item at once and deletes it on the server after the undo window", () => {
    const deletions = createDeletions(ITEMS, OPTIONS);
    deletions.remove("b");
    expect(deletions.snapshot().visible.map((item) => item.id)).toEqual(["a", "c"]);
    expect(deletions.snapshot().server).toHaveLength(3);
    deletions.advance(5000);
    expect(deletions.snapshot().deletions).toEqual([{ id: "b", status: "sending", sendAt: 5000 }]);
    deletions.advance(300);
    expect(deletions.snapshot().server.map((item) => item.id)).toEqual(["a", "c"]);
  });

  it("restores the item without a request when undone in time", () => {
    const deletions = createDeletions(ITEMS, OPTIONS);
    deletions.remove("a");
    deletions.advance(4000);
    expect(deletions.undo("a")).toBe(true);
    deletions.advance(10_000);
    const snapshot = deletions.snapshot();
    expect(snapshot.visible.map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(snapshot.events.map((event) => event.kind)).toEqual(["hide", "undo"]);
  });

  it("refuses an undo once the request has gone out", () => {
    const deletions = createDeletions(ITEMS, OPTIONS);
    deletions.remove("a");
    deletions.advance(5100);
    expect(deletions.undo("a")).toBe(false);
    expect(deletions.snapshot().events.at(-1)?.kind).toBe("too-late");
  });

  it("brings the item back in place when the server refuses the delete", () => {
    const deletions = createDeletions(ITEMS, OPTIONS);
    deletions.failNext(true);
    expect(deletions.snapshot().failNext).toBe(true);
    deletions.remove("b");
    deletions.advance(5300);
    const snapshot = deletions.snapshot();
    expect(snapshot.visible.map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(snapshot.failNext).toBe(false);
    expect(snapshot.events.at(-1)?.kind).toBe("rejected");
  });

  it("ignores a second delete of the same item and an unknown id", () => {
    const deletions = createDeletions(ITEMS, OPTIONS);
    deletions.remove("a");
    deletions.remove("a");
    deletions.remove("zzz");
    expect(deletions.snapshot().events).toHaveLength(1);
    expect(deletions.undo("zzz")).toBe(false);
  });
});
