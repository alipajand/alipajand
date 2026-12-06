/**
 * @jest-environment node
 */
import { STRUCTURED_SCRIPTS } from "data/aiLab/streaming";
import {
  finishStructured,
  structuredProgress,
  validateStructured,
} from "features/playground/ai/model/structured";

const textOf = (scenario: keyof typeof STRUCTURED_SCRIPTS) =>
  STRUCTURED_SCRIPTS[scenario]
    .flatMap(({ part }) => (part.type === "text" ? [part.text] : []))
    .join("");

describe("structured output", () => {
  it("reports each field's progress as the JSON arrives", () => {
    const text = textOf("valid");
    const early = structuredProgress(text.slice(0, text.indexOf("Services")));
    expect(early.fields[0]).toEqual({
      key: "vendor",
      progress: "partial",
      display: "Larkspur Data ",
    });
    expect(early.fields.slice(1).every((field) => field.progress === "waiting")).toBe(true);

    const list = structuredProgress(text.slice(0, text.indexOf("Fees")));
    const obligations = list.fields.find((field) => field.key === "obligations")!;
    expect(obligations).toEqual({
      key: "obligations",
      progress: "partial",
      display: ["Written notice to prevent renewal"],
    });

    const done = structuredProgress(text);
    expect(done.fields.every((field) => field.progress === "complete")).toBe(true);
  });

  it("accepts the valid script and rejects the invalid one with every issue", () => {
    expect(finishStructured(textOf("valid"), "stop")).toMatchObject({ status: "valid" });
    expect(finishStructured(textOf("invalid"), "stop")).toEqual({
      status: "invalid",
      issues: [
        { key: "annual_commitment", code: "wrong-type" },
        { key: null, code: "unexpected-key", name: "confirmed" },
      ],
    });
  });

  it("treats output stopped at the limit as cut off, never as valid", () => {
    const script = STRUCTURED_SCRIPTS["cut-off"];
    expect(script.at(-1)!.part).toEqual({ type: "finish", reason: "length" });
    expect(finishStructured(textOf("cut-off"), "length")).toEqual({ status: "cut-off" });
    expect(finishStructured(textOf("valid"), "length")).toEqual({ status: "cut-off" });
  });

  it("reports malformed text without throwing", () => {
    expect(finishStructured("{oops", "stop")).toMatchObject({ status: "malformed" });
    expect(structuredProgress("{oops").malformed).not.toBeNull();
  });

  it("checks every field's type and allowed values", () => {
    expect(validateStructured([])).toEqual([{ key: null, code: "not-object" }]);
    expect(
      validateStructured({
        vendor: " ",
        annual_commitment: -1,
        currency: "XYZ",
        term_months: 1.5,
        renewal: "never",
        obligations: [1],
      }).map((issue) => [issue.key, issue.code])
    ).toEqual([
      ["vendor", "wrong-type"],
      ["annual_commitment", "wrong-type"],
      ["currency", "not-allowed"],
      ["term_months", "wrong-type"],
      ["renewal", "not-allowed"],
      ["obligations", "wrong-type"],
    ]);
    expect(validateStructured({}).every((issue) => issue.code === "missing")).toBe(true);
  });
});
