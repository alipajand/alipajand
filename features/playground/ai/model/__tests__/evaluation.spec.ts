/**
 * @jest-environment node
 */
import { EVAL_RECORDS } from "data/aiLab/evaluation";
import { evaluate, fieldOutcome, REVIEW_POLICIES } from "features/playground/ai/model/evaluation";

describe("extraction evaluation", () => {
  it("scores a field after the schema normalizes both sides", () => {
    expect(fieldOutcome("annualCommitment", "48,000", "48000.00")).toBe("correct");
    expect(fieldOutcome("annualCommitment", "18,750", "18,570")).toBe("wrong");
    expect(fieldOutcome("noticeDays", null, "30")).toBe("spurious");
    expect(fieldOutcome("currency", "USD", null)).toBe("missed");
    expect(fieldOutcome("noticeDays", null, null)).toBe("correct-absent");
    expect(fieldOutcome("currency", "USD", "dollars")).toBe("wrong");
  });

  it("counts every outcome in the labelled set", () => {
    const result = evaluate(EVAL_RECORDS, "all");
    expect(result).toMatchObject({ documents: 12, schemaValid: 11, fields: 48 });
    expect(result.outcomes).toEqual({
      correct: 34,
      "correct-absent": 3,
      wrong: 4,
      spurious: 1,
      missed: 6,
    });
    expect(Object.values(result.outcomes).reduce((sum, count) => sum + count, 0)).toBe(48);
    expect(result.byField.noticeDays).toEqual({
      correct: 5,
      "correct-absent": 3,
      wrong: 1,
      spurious: 1,
      missed: 2,
    });
  });

  it("scores a record that failed the schema as missing in every field", () => {
    const failed = EVAL_RECORDS.filter((record) => record.id === "doc-07");
    const result = evaluate(failed, "none");
    expect(result.outcomes.missed).toBe(4);
    expect(result.byConfidence.missing.total).toBe(4);
    expect(result.review.unreviewedGaps).toBe(4);
  });

  it("shows that confident fields are wrong too", () => {
    const { byConfidence } = evaluate(EVAL_RECORDS, "all");
    expect(byConfidence.high).toEqual({ total: 33, right: 31, wrong: 2, missed: 0 });
    expect(byConfidence.review).toEqual({ total: 6, right: 3, wrong: 3, missed: 0 });
    expect(byConfidence.missing).toEqual({ total: 9, right: 3, wrong: 0, missed: 6 });
  });

  it("trades review load against errors that reach the record unseen", () => {
    const rows = REVIEW_POLICIES.map((policy) => [policy, evaluate(EVAL_RECORDS, policy).review]);
    expect(rows).toEqual([
      ["all", { reviewed: 48, unreviewedErrors: 0, unreviewedGaps: 0 }],
      ["doubtful", { reviewed: 15, unreviewedErrors: 2, unreviewedGaps: 0 }],
      ["missing-only", { reviewed: 9, unreviewedErrors: 5, unreviewedGaps: 0 }],
      ["none", { reviewed: 0, unreviewedErrors: 5, unreviewedGaps: 6 }],
    ]);
  });
});
