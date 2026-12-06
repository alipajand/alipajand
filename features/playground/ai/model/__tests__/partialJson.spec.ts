/**
 * @jest-environment node
 */
import { parsePartialJson, toPlain } from "features/playground/ai/model/partialJson";

const DOCUMENT = JSON.stringify({
  name: 'Larkspur "Data" \\ Services é',
  amount: -48000.5e2,
  ok: true,
  none: null,
  no: false,
  list: ["a", 1, [2, { deep: "x" }], {}],
});

describe("partial JSON parser", () => {
  it("parses every prefix of a valid document without failing", () => {
    for (let end = 0; end <= DOCUMENT.length; end += 1) {
      const result = parsePartialJson(DOCUMENT.slice(0, end));
      expect(result.ok).toBe(true);
    }
  });

  it("agrees with JSON.parse once the document is complete", () => {
    const result = parsePartialJson(DOCUMENT);
    expect(result.ok && result.value?.complete).toBe(true);
    expect(result.ok && toPlain(result.value)).toEqual(JSON.parse(DOCUMENT));
  });

  it("never changes a value once it is marked complete", () => {
    const seen = new Map<string, unknown>();
    for (let end = 1; end <= DOCUMENT.length; end += 1) {
      const result = parsePartialJson(DOCUMENT.slice(0, end));
      if (!result.ok || result.value?.kind !== "object") continue;
      for (const entry of result.value.entries) {
        if (!entry.value?.complete) continue;
        const plain = JSON.stringify(toPlain(entry.value));
        if (seen.has(entry.key)) expect(plain).toBe(seen.get(entry.key));
        seen.set(entry.key, plain);
      }
    }
    expect(seen.size).toBe(6);
  });

  it("shows a string while it arrives and holds back a number until it ends", () => {
    const string = parsePartialJson('{"name":"Lark');
    expect(string).toEqual({
      ok: true,
      value: {
        kind: "object",
        complete: false,
        entries: [{ key: "name", value: { kind: "string", value: "Lark", complete: false } }],
      },
    });
    const number = parsePartialJson('{"n":48');
    expect(number.ok && number.value?.kind === "object" && number.value.entries[0].value).toEqual({
      kind: "number",
      value: 48,
      complete: false,
    });
  });

  it("hides a key until its closing quote arrives", () => {
    const result = parsePartialJson('{"a":1,"ven');
    expect(result.ok && result.value?.kind === "object" && result.value.entries).toEqual([
      { key: "a", value: { kind: "number", value: 1, complete: true } },
    ]);
  });

  it("waits out a half-received escape sequence", () => {
    for (const prefix of ['"a\\', '"a\\u00']) {
      expect(parsePartialJson(prefix)).toEqual({
        ok: true,
        value: { kind: "string", value: "a", complete: false },
      });
    }
  });

  it("reports text that can never become JSON", () => {
    for (const bad of ["{a", '{"a" 1}', "[1 2]", "tru x", "01", '"\\q"', '{"a":1}}', '"\\uZZZZ"']) {
      expect(parsePartialJson(bad).ok).toBe(false);
    }
  });

  it("returns nothing for empty input", () => {
    expect(parsePartialJson("  ")).toEqual({ ok: true, value: null });
    expect(toPlain(null)).toBeUndefined();
  });
});
