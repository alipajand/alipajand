/**
 * @jest-environment node
 */
import { createRecords, type PerfRecord } from "features/playground/performance/model/dataset";
import {
  matches,
  searchRecords,
  simulateTyping,
  type TypingInputs,
  typingSchedule,
  withinOneEdit,
} from "features/playground/performance/model/search";

const record = (text: string): PerfRecord => ({
  id: 1,
  title: text,
  vendor: "",
  status: "open",
  amountCents: 0,
  text: text.toLowerCase(),
});

describe("query modes", () => {
  const row = record("Reconcile overdue invoice northwind");

  it("matches a substring only as typed", () => {
    expect(matches(row, "overdue inv", "substring")).toBe(true);
    expect(matches(row, "invoice overdue", "substring")).toBe(false);
  });

  it("matches words in any order", () => {
    expect(matches(row, "invoice overdue", "words")).toBe(true);
    expect(matches(row, "invoice refund", "words")).toBe(false);
  });

  it("allows one typo per word of four letters or more in fuzzy mode", () => {
    expect(matches(row, "invoce", "fuzzy")).toBe(true);
    expect(matches(row, "reconcle nrthwind", "fuzzy")).toBe(true);
    expect(matches(row, "invxxe", "fuzzy")).toBe(false);
    expect(matches(row, "inv", "fuzzy")).toBe(true);
    expect(matches(row, "inx", "fuzzy")).toBe(false);
  });

  it("measures edit distance of at most one", () => {
    expect(withinOneEdit("ledger", "ledger")).toBe(true);
    expect(withinOneEdit("ledger", "ledgr")).toBe(true);
    expect(withinOneEdit("ledger", "lodger")).toBe(true);
    expect(withinOneEdit("ledger", "ledgerss")).toBe(false);
    expect(withinOneEdit("ledger", "lxdgxr")).toBe(false);
  });

  it("returns the total and at most the limit of rows, in dataset order", () => {
    const records = createRecords(5000);
    const result = searchRecords(records, "invoice", "words", 50);
    expect(result.rows).toHaveLength(50);
    expect(result.total).toBe(records.filter((r) => r.text.includes("invoice")).length);
    const ids = result.rows.map((r) => r.id);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    expect(searchRecords(records, "  ", "fuzzy").total).toBe(5000);
  });
});

describe("simulateTyping", () => {
  const inputs: TypingInputs = {
    keystrokes: typingSchedule(8, 100),
    searchMs: 180,
    inputMs: 4,
    renderMs: 12,
  };

  it("delays every keystroke behind the search when it runs inside the keystroke", () => {
    const run = simulateTyping("immediate", inputs);
    expect(run.searchesRun).toBe(8);
    expect(run.worstInputDelay).toBeGreaterThan(inputs.searchMs);
    expect(run.longestMainTask).toBeGreaterThanOrEqual(inputs.searchMs + inputs.renderMs);
  });

  it("runs one search for a burst of typing when debounced", () => {
    const run = simulateTyping("debounced", inputs);
    expect(run.searchesRun).toBe(1);
    expect(run.worstInputDelay).toBe(inputs.inputMs);
    expect(run.finalResultsAt).toBe(700 + 200 + 180 + 12);
  });

  it("shows keystrokes first when deferred but still blocks while a search runs", () => {
    const run = simulateTyping("deferred", inputs);
    expect(run.searchesDiscarded).toBeGreaterThan(0);
    expect(run.worstInputDelay).toBeLessThan(simulateTyping("immediate", inputs).worstInputDelay);
    expect(run.worstInputDelay).toBeGreaterThan(inputs.inputMs);
    expect(run.keystrokes[run.keystrokes.length - 1].resultsAt).not.toBeNull();
  });

  it("never makes a keystroke wait for a search in a worker", () => {
    const run = simulateTyping("worker", inputs);
    expect(run.worstInputDelay).toBeLessThanOrEqual(inputs.inputMs + inputs.renderMs);
    expect(run.longestMainTask).toBeLessThanOrEqual(inputs.inputMs + inputs.renderMs);
    expect(run.spans.filter((span) => span.lane === "main" && span.kind === "search")).toEqual([]);
    expect(run.finalResultsAt).not.toBe(0);
  });

  it("drops worker answers that a newer keystroke has made stale", () => {
    const run = simulateTyping("worker", inputs);
    const rendered = run.keystrokes.filter((k) => k.resultsAt !== null).length;
    expect(rendered + run.searchesDiscarded).toBe(run.searchesRun);
    expect(run.searchesRun).toBeLessThan(inputs.keystrokes.length);
  });

  it("ends every strategy with results for the final query", () => {
    for (const strategy of ["immediate", "debounced", "deferred", "worker"] as const) {
      const run = simulateTyping(strategy, inputs);
      expect(run.keystrokes[run.keystrokes.length - 1].resultsAt).toBe(run.finalResultsAt);
      expect(run.finalResultsAt).toBeGreaterThan(700);
    }
  });

  it("gives the same timeline for the same inputs", () => {
    expect(simulateTyping("deferred", inputs)).toEqual(simulateTyping("deferred", inputs));
  });

  it("costs nothing extra when searches are cheaper than the gap between keystrokes", () => {
    const cheap = { ...inputs, searchMs: 10 };
    for (const strategy of ["immediate", "deferred", "worker"] as const) {
      const run = simulateTyping(strategy, cheap);
      expect(run.searchesDiscarded).toBe(0);
      expect(run.keystrokes.every((k) => k.resultsAt !== null)).toBe(true);
    }
  });
});
