/**
 * @jest-environment node
 */
import { SUBSCRIPTION } from "data/aiLab/documents";
import {
  applyReview,
  type AuditEvent,
  calculate,
  deriveReview,
  initialEvents,
  ledger,
  type ReviewAction,
} from "features/playground/ai/model/review";

const fields = SUBSCRIPTION.fields;

const run = (...actions: ReviewAction[]): readonly AuditEvent[] =>
  actions.reduce<readonly AuditEvent[]>((events, action) => {
    const result = applyReview(fields, events, action);
    if (!result.ok) throw new Error(`${action.type} failed: ${result.error.code}`);
    return result.events;
  }, initialEvents(fields));

const reviewEverything: ReviewAction[] = [
  { type: "accept", field: "annualCommitment" },
  { type: "accept", field: "currency" },
  { type: "correct", field: "termMonths", input: "24" },
  { type: "not-stated", field: "noticeDays" },
];

describe("contract review", () => {
  it("starts with every field suggested and the extractor's values in the log", () => {
    const events = initialEvents(fields);
    const state = deriveReview(fields, events);
    expect(state.reviewed).toBe(0);
    expect(state.total).toBe(4);
    expect(Object.values(state.decisions).every((d) => d.status === "suggested")).toBe(true);
    expect(events.map((event) => [event.actor, event.kind, event.value])).toEqual([
      ["extractor", "suggested", "48,000"],
      ["extractor", "suggested", "CAD"],
      ["extractor", "suggested", "12"],
      ["extractor", "suggested", null],
    ]);
  });

  it("refuses to commit until every field has been reviewed", () => {
    const events = run({ type: "accept", field: "annualCommitment" });
    expect(applyReview(fields, events, { type: "commit" })).toEqual({
      ok: false,
      error: { code: "incomplete", remaining: 3 },
    });
  });

  it("rejects an invalid correction without writing an event", () => {
    const events = initialEvents(fields);
    expect(
      applyReview(fields, events, { type: "correct", field: "termMonths", input: "two years" })
    ).toEqual({ ok: false, error: { code: "invalid", validation: "not-a-number" } });
  });

  it("does not accept a field with nothing to accept, or mark a required field not stated", () => {
    const events = initialEvents(fields);
    expect(applyReview(fields, events, { type: "accept", field: "noticeDays" })).toEqual({
      ok: false,
      error: { code: "nothing-to-accept" },
    });
    expect(applyReview(fields, events, { type: "not-stated", field: "termMonths" })).toEqual({
      ok: false,
      error: { code: "required" },
    });
  });

  it("writes no duplicate event when the same decision is repeated", () => {
    const events = run({ type: "accept", field: "currency" });
    expect(applyReview(fields, events, { type: "accept", field: "currency" })).toEqual({
      ok: false,
      error: { code: "unchanged" },
    });
  });

  it("undoes by appending, so the log keeps what was undone", () => {
    const events = run(
      { type: "correct", field: "termMonths", input: "24" },
      { type: "correct", field: "termMonths", input: "18" },
      { type: "undo" }
    );
    const state = deriveReview(fields, events);
    expect(state.decisions.termMonths).toMatchObject({ status: "corrected", canonical: "24" });
    expect(events.at(-1)).toMatchObject({ kind: "reverted", revertsSeq: 6, field: "termMonths" });
    expect(events.filter((event) => event.kind === "corrected")).toHaveLength(2);
  });

  it("walks undo back one decision at a time and then has nothing left", () => {
    const events = run({ type: "accept", field: "currency" }, { type: "undo" });
    expect(deriveReview(fields, events).decisions.currency.status).toBe("suggested");
    expect(applyReview(fields, events, { type: "undo" })).toEqual({
      ok: false,
      error: { code: "nothing-to-undo" },
    });
  });

  it("commits reviewed values with their provenance and then locks the review", () => {
    const events = run(...reviewEverything, { type: "commit" });
    expect(deriveReview(fields, events)).toMatchObject({ committed: true, undoable: null });
    const entries = ledger(fields, events);
    expect(entries.map(({ field, value, provenance }) => [field, value, provenance.kind])).toEqual([
      ["annualCommitment", "48,000", "source"],
      ["currency", "CAD", "source"],
      ["termMonths", "24", "reviewer"],
      ["noticeDays", null, "not-stated"],
    ]);
    expect(entries[2].provenance).toEqual({ kind: "reviewer", suggestion: "12" });
    for (const action of [{ type: "undo" }, { type: "accept", field: "currency" }] as const) {
      expect(applyReview(fields, events, action)).toEqual({
        ok: false,
        error: { code: "committed" },
      });
    }
  });

  it("writes nothing to the ledger before the commit", () => {
    expect(ledger(fields, run(...reviewEverything))).toEqual([]);
  });

  it("never calculates money from a suggestion", () => {
    expect(calculate(deriveReview(fields, initialEvents(fields)))).toEqual({
      status: "waiting",
      missing: ["annualCommitment", "currency", "termMonths"],
    });
    const partial = run({ type: "accept", field: "annualCommitment" });
    expect(calculate(deriveReview(fields, partial))).toEqual({
      status: "waiting",
      missing: ["currency", "termMonths"],
    });
  });

  it("calculates payments and the term total from reviewed values", () => {
    expect(calculate(deriveReview(fields, run(...reviewEverything)))).toEqual({
      status: "ready",
      installments: { count: 12, regular: 400_000, final: 400_000 },
      total: 9_600_000,
      currency: "CAD",
    });
    const corrected = run(...reviewEverything, {
      type: "correct",
      field: "annualCommitment",
      input: "50,000",
    });
    const calculation = calculate(deriveReview(fields, corrected));
    expect(calculation).toMatchObject({
      installments: { regular: 416_666, final: 416_674 },
      total: 10_000_000,
    });
  });
});
