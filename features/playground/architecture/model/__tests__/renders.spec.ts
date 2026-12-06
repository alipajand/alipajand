/**
 * @jest-environment node
 */
import {
  applyInboxAction,
  type InboxState,
  predictRenders,
  renderTotal,
  rowComponent,
  STATE_STRATEGIES,
  unreadCount,
  visibleMessages,
} from "features/playground/architecture/model/renders";

const STATE: InboxState = {
  filter: "",
  messages: [
    { id: "1", title: "Build failed on main", read: false },
    { id: "2", title: "Review requested: checkout form", read: false },
    { id: "3", title: "Deploy finished for docs", read: true },
    { id: "4", title: "Weekly usage report", read: false },
  ],
};

const rendered = (report: ReturnType<typeof predictRenders>) =>
  [...report].filter(([, outcome]) => outcome.renders > 0).map(([name]) => name);

describe("inbox state", () => {
  it("filters by title, case-insensitively, and counts unread messages", () => {
    const filtered = applyInboxAction(STATE, { type: "filter", value: "F" });
    expect(visibleMessages(filtered).map((message) => message.id)).toEqual(["1", "2", "3"]);
    expect(unreadCount(applyInboxAction(STATE, { type: "toggle", id: "2" }))).toBe(2);
  });
});

describe("predictRenders", () => {
  const typeF = { type: "filter", value: "f" } as const;
  const toggle2 = { type: "toggle", id: "2" } as const;

  it("renders only the input when the filter is local state", () => {
    expect(rendered(predictRenders("local", STATE, typeF))).toEqual(["FilterInput"]);
  });

  it("renders the whole tree from the owner when state is lifted without memoisation", () => {
    const report = predictRenders("lifted", STATE, typeF);
    expect(report.get("App")?.renders).toBe(1);
    expect(report.get(rowComponent("4"))).toEqual({ renders: 0, change: "unmounted" });
    expect(renderTotal(report)).toBe(9);
  });

  it("skips memoised children whose props did not change", () => {
    expect(rendered(predictRenders("memo", STATE, toggle2))).toEqual([
      "App",
      "Header",
      "MessageList",
      rowComponent("2"),
    ]);
  });

  it("re-renders every context consumer, even one that reads an unchanged value", () => {
    const report = predictRenders("context", STATE, typeF);
    expect(report.get("Header")?.renders).toBe(1);
    expect(report.get("Toolbar")?.renders).toBe(0);
    expect(unreadCount(STATE)).toBe(unreadCount(applyInboxAction(STATE, typeF)));
  });

  it("renders only the components whose selected slice changed with an external store", () => {
    expect(rendered(predictRenders("store", STATE, toggle2))).toEqual([
      "Header",
      rowComponent("2"),
    ]);
    expect(rendered(predictRenders("store", STATE, typeF))).toEqual([
      "FilterInput",
      "MessageList",
      "Footer",
    ]);
    const sameRows = { ...STATE, filter: "f" };
    expect(
      rendered(predictRenders("store", sameRows, { type: "filter", value: "F" }))
    ).not.toContain("MessageList");
  });

  it("renders the list twice when it copies derived rows into state from an effect", () => {
    const report = predictRenders("effect", STATE, typeF);
    expect(report.get("MessageList")?.renders).toBe(2);
    expect(report.get(rowComponent("1"))?.renders).toBe(2);
    expect(report.get(rowComponent("4"))).toEqual({ renders: 1, change: "unmounted" });
  });

  it("mounts rows that a filter change brings back", () => {
    const filtered = { ...STATE, filter: "f" };
    for (const strategy of STATE_STRATEGIES.filter((entry) => entry !== "local")) {
      expect(
        predictRenders(strategy, filtered, { type: "filter", value: "" }).get(rowComponent("4"))
      ).toEqual({
        renders: 1,
        change: "mounted",
      });
    }
  });

  it("costs fewer renders with selectors than with context for both actions", () => {
    for (const action of [typeF, toggle2]) {
      expect(renderTotal(predictRenders("store", STATE, action))).toBeLessThan(
        renderTotal(predictRenders("context", STATE, action))
      );
    }
  });
});
