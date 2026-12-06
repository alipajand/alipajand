/**
 * @jest-environment node
 */
import {
  type ConflictAction,
  conflictReducer,
  createConflictWorld,
  isStale,
} from "features/playground/architecture/model/conflict";

const run = (actions: readonly ConflictAction[], mode: "overwrite" | "if-match", notify = false) =>
  actions.reduce(conflictReducer, createConflictWorld("Draft", mode, notify));

const BOTH_EDIT: ConflictAction[] = [
  { type: "edit", tab: "A", value: "Draft from A" },
  { type: "edit", tab: "B", value: "Draft from B" },
  { type: "save", tab: "A" },
  { type: "save", tab: "B" },
];

describe("conflictReducer", () => {
  it("silently loses the first save when the last write wins", () => {
    const world = run(BOTH_EDIT, "overwrite");
    expect(world.server).toEqual({ value: "Draft from B", version: 3 });
    expect(world.lostUpdates).toBe(1);
    expect(world.tabs.B.result).toBe("overwrote");
    expect(world.log.map((entry) => entry.kind)).toEqual(["save", "lost-update"]);
  });

  it("refuses a save based on an old version and keeps the draft", () => {
    const world = run(BOTH_EDIT, "if-match");
    expect(world.server).toEqual({ value: "Draft from A", version: 2 });
    expect(world.tabs.B).toMatchObject({ result: "conflict", draft: "Draft from B" });
    expect(world.lostUpdates).toBe(0);
  });

  it("saves after the stale tab reloads", () => {
    const world = run(
      [
        ...BOTH_EDIT,
        { type: "reload", tab: "B" },
        { type: "edit", tab: "B", value: "Merged" },
        { type: "save", tab: "B" },
      ],
      "if-match"
    );
    expect(world.server).toEqual({ value: "Merged", version: 3 });
    expect(isStale(world, "A")).toBe(true);
    expect(isStale(world, "B")).toBe(false);
  });

  it("tells other tabs about a save when notifications are on", () => {
    const world = run([{ type: "save", tab: "A" }], "if-match", true);
    expect(world.log.map((entry) => [entry.tab, entry.kind])).toEqual([
      ["A", "save"],
      ["B", "stale-notice"],
    ]);
    expect(world.log.map((entry) => entry.step)).toEqual([1, 2]);
  });

  it("switches mode and notification without touching the document", () => {
    const start = createConflictWorld("Draft");
    const world = [
      { type: "mode", mode: "overwrite" },
      { type: "notify", notify: true },
    ].reduce((state, action) => conflictReducer(state, action as ConflictAction), start);
    expect(world).toMatchObject({ mode: "overwrite", notify: true, server: start.server });
  });
});
