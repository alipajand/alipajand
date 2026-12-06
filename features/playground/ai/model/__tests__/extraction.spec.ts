/**
 * @jest-environment node
 */
import { PIPELINE_DOCUMENTS, SUBSCRIPTION } from "data/aiLab/documents";
import { classify, spanIsValid, splitSpan } from "features/playground/ai/model/extraction";

describe("extraction fixtures and classification", () => {
  it("points every source span at words that exist in its sentence", () => {
    for (const document of PIPELINE_DOCUMENTS) {
      for (const field of document.fields) {
        for (const source of field.sources) expect(spanIsValid(source)).toBe(true);
      }
      for (const line of document.lines) {
        for (const [start, end] of line.uncertain ?? []) {
          expect(start).toBeGreaterThanOrEqual(0);
          expect(end).toBeLessThanOrEqual(line.text.length);
        }
      }
    }
  });

  it("classifies the subscription agreement as the review prototype expects", () => {
    const classes = SUBSCRIPTION.fields.map((field) => [field.id, classify(field).confidence]);
    expect(classes).toEqual([
      ["annualCommitment", "high"],
      ["currency", "high"],
      ["termMonths", "review"],
      ["noticeDays", "missing"],
    ]);
  });

  it("sends a value that fails the schema to review with the failure as its first reason", () => {
    const quote = PIPELINE_DOCUMENTS.find((document) => document.id === "services-quote")!;
    const currency = classify(quote.fields.find((field) => field.id === "currency")!);
    expect(currency.confidence).toBe("review");
    expect(currency.reasons).toEqual(["invalid", "inferred"]);
    expect(currency.parsed).toEqual({ ok: false, code: "unknown-currency" });
  });

  it("doubts a value OCR marked uncertain even though it parses", () => {
    const order = PIPELINE_DOCUMENTS.find((document) => document.id === "renewal-order")!;
    const fee = classify(order.fields[0]);
    expect(fee.confidence).toBe("review");
    expect(fee.reasons).toEqual(["ocr-uncertain"]);
    expect(fee.parsed.ok).toBe(true);
  });

  it("splits a sentence around its highlighted words", () => {
    const [before, match, after] = splitSpan(SUBSCRIPTION.fields[0].sources[0]);
    expect(match).toBe("CAD $48,000");
    expect(before + match + after).toBe(SUBSCRIPTION.fields[0].sources[0].text);
  });
});
