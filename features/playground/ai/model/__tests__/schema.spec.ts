/**
 * @jest-environment node
 */
import {
  formatCents,
  installments,
  parseField,
  schemaFor,
  termTotal,
} from "features/playground/ai/model/schema";

describe("contract schema", () => {
  it("parses money in whole cents whatever the formatting", () => {
    const money = schemaFor("annualCommitment");
    expect(parseField(money, "CAD $48,000")).toEqual({
      ok: true,
      value: 4_800_000,
      canonical: "48,000",
    });
    expect(parseField(money, "48000.5")).toEqual({
      ok: true,
      value: 4_800_050,
      canonical: "48,000.50",
    });
    expect(parseField(money, "1,234.567")).toEqual({ ok: false, code: "too-many-decimals" });
    expect(parseField(money, "forty-eight thousand")).toEqual({
      ok: false,
      code: "not-a-number",
    });
    expect(parseField(money, "0")).toEqual({ ok: false, code: "not-positive" });
    expect(parseField(money, "  ")).toEqual({ ok: false, code: "required" });
    expect(parseField(money, null)).toEqual({ ok: false, code: "required" });
  });

  it("accepts only known currency codes", () => {
    const currency = schemaFor("currency");
    expect(parseField(currency, " cad ")).toEqual({ ok: true, value: "CAD", canonical: "CAD" });
    expect(parseField(currency, "$")).toEqual({ ok: false, code: "unknown-currency" });
  });

  it("keeps months and days whole and in range", () => {
    const months = schemaFor("termMonths");
    const days = schemaFor("noticeDays");
    expect(parseField(months, "24 months")).toEqual({ ok: true, value: 24, canonical: "24" });
    expect(parseField(months, "1.5")).toEqual({ ok: false, code: "not-whole" });
    expect(parseField(months, "0")).toEqual({ ok: false, code: "out-of-range" });
    expect(parseField(months, "121")).toEqual({ ok: false, code: "out-of-range" });
    expect(parseField(days, "0")).toEqual({ ok: true, value: 0, canonical: "0" });
    expect(parseField(days, "60 days")).toEqual({ ok: true, value: 60, canonical: "60" });
    expect(parseField(days, "sixty")).toEqual({ ok: false, code: "not-a-number" });
  });

  it("formats cents without losing or inventing a fraction", () => {
    expect(formatCents(4_800_000)).toBe("48,000");
    expect(formatCents(416_667)).toBe("4,166.67");
    expect(formatCents(5)).toBe("0.05");
  });

  it("splits an amount into payments that add up to the total exactly", () => {
    expect(installments(4_800_000, 12)).toEqual({ count: 12, regular: 400_000, final: 400_000 });
    const uneven = installments(5_000_000, 12);
    expect(uneven).toEqual({ count: 12, regular: 416_666, final: 416_674 });
    expect(uneven.regular * 11 + uneven.final).toBe(5_000_000);
  });

  it("totals the term from the annual amount, rounding half up to the cent", () => {
    expect(termTotal(4_800_000, 24)).toBe(9_600_000);
    expect(termTotal(4_800_000, 18)).toBe(7_200_000);
    expect(termTotal(100, 1)).toBe(8);
    expect(termTotal(6, 1)).toBe(1);
  });
});
