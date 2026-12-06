export type PartialValue =
  | { kind: "string"; value: string; complete: boolean }
  | { kind: "number"; value: number | null; complete: boolean }
  | { kind: "literal"; value: boolean | null; complete: boolean }
  | { kind: "array"; items: readonly PartialValue[]; complete: boolean }
  | {
      kind: "object";
      entries: readonly { key: string; value: PartialValue | null }[];
      complete: boolean;
    };

export type PartialParse =
  { ok: true; value: PartialValue | null } | { ok: false; error: string; at: number };

const ESCAPES: Readonly<Record<string, string>> = {
  '"': '"',
  "\\": "\\",
  "/": "/",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "\t",
};

const LITERALS: readonly [string, boolean | null][] = [
  ["true", true],
  ["false", false],
  ["null", null],
];

class MalformedJson extends Error {
  constructor(
    message: string,
    readonly at: number
  ) {
    super(message);
  }
}

/**
 * Parses a prefix of a JSON document, as it arrives from a stream. Anything cut off by the end
 * of the input comes back marked incomplete instead of failing; only text that can never become
 * valid JSON is an error. A number is complete only once something follows it, because "48"
 * may still become "480"; an object key appears only once its closing quote has arrived.
 */
export const parsePartialJson = (text: string): PartialParse => {
  let i = 0;
  const atEnd = () => i >= text.length;
  const skipSpace = () => {
    while (!atEnd() && /\s/.test(text[i])) i += 1;
  };
  const fail = (message: string): never => {
    throw new MalformedJson(message, i);
  };

  const parseString = (): PartialValue & { kind: "string" } => {
    i += 1;
    let value = "";
    while (!atEnd()) {
      const char = text[i];
      if (char === '"') {
        i += 1;
        return { kind: "string", value, complete: true };
      }
      if (char !== "\\") {
        value += char;
        i += 1;
        continue;
      }
      const escape = text[i + 1];
      if (escape === undefined) break;
      if (escape === "u") {
        const hex = text.slice(i + 2, i + 6);
        if (hex.length < 4) break;
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail("Invalid unicode escape");
        value += String.fromCharCode(parseInt(hex, 16));
        i += 6;
        continue;
      }
      if (!(escape in ESCAPES)) fail("Invalid escape");
      value += ESCAPES[escape];
      i += 2;
    }
    i = text.length;
    return { kind: "string", value, complete: false };
  };

  const parseNumber = (): PartialValue => {
    const raw = /^-?\d*(\.\d*)?([eE][+-]?\d*)?/.exec(text.slice(i))![0];
    if (/^-?0\d/.test(raw)) fail("Leading zero");
    i += raw.length;
    const valid = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(raw);
    if (atEnd()) return { kind: "number", value: valid ? Number(raw) : null, complete: false };
    if (!valid) fail("Invalid number");
    return { kind: "number", value: Number(raw), complete: true };
  };

  const parseLiteral = (): PartialValue => {
    const rest = text.slice(i);
    for (const [word, value] of LITERALS) {
      if (rest.startsWith(word)) {
        i += word.length;
        return { kind: "literal", value, complete: true };
      }
      if (word.startsWith(rest)) {
        i = text.length;
        return { kind: "literal", value: null, complete: false };
      }
    }
    return fail("Unexpected token");
  };

  const parseArray = (): PartialValue => {
    i += 1;
    const items: PartialValue[] = [];
    for (;;) {
      skipSpace();
      if (atEnd()) return { kind: "array", items, complete: false };
      if (text[i] === "]") {
        i += 1;
        return { kind: "array", items, complete: true };
      }
      if (items.length) {
        if (text[i] !== ",") fail("Expected , or ]");
        i += 1;
      }
      const item = parseValue();
      if (!item) return { kind: "array", items, complete: false };
      items.push(item);
      if (!item.complete) return { kind: "array", items, complete: false };
    }
  };

  const parseObject = (): PartialValue => {
    i += 1;
    const entries: { key: string; value: PartialValue | null }[] = [];
    for (;;) {
      skipSpace();
      if (atEnd()) return { kind: "object", entries, complete: false };
      if (text[i] === "}") {
        i += 1;
        return { kind: "object", entries, complete: true };
      }
      if (entries.length) {
        if (text[i] !== ",") fail("Expected , or }");
        i += 1;
        skipSpace();
        if (atEnd()) return { kind: "object", entries, complete: false };
      }
      if (text[i] !== '"') fail("Expected a key");
      const key = parseString();
      if (!key.complete) return { kind: "object", entries, complete: false };
      skipSpace();
      if (atEnd()) {
        entries.push({ key: key.value, value: null });
        return { kind: "object", entries, complete: false };
      }
      if (text[i] !== ":") fail("Expected :");
      i += 1;
      const value = parseValue();
      entries.push({ key: key.value, value });
      if (!value?.complete) return { kind: "object", entries, complete: false };
    }
  };

  function parseValue(): PartialValue | null {
    skipSpace();
    if (atEnd()) return null;
    const char = text[i];
    if (char === '"') return parseString();
    if (char === "{") return parseObject();
    if (char === "[") return parseArray();
    if (char === "-" || /\d/.test(char)) return parseNumber();
    return parseLiteral();
  }

  try {
    const value = parseValue();
    skipSpace();
    if (!atEnd()) fail("Unexpected text after the value");
    return { ok: true, value };
  } catch (error) {
    if (error instanceof MalformedJson) return { ok: false, error: error.message, at: error.at };
    throw error;
  }
};

/** The plain value of a complete parse; incomplete parts are left out. */
export const toPlain = (value: PartialValue | null): unknown => {
  if (!value || !value.complete) return undefined;
  switch (value.kind) {
    case "array":
      return value.items.map(toPlain);
    case "object":
      return Object.fromEntries(value.entries.map((entry) => [entry.key, toPlain(entry.value)]));
    default:
      return value.value;
  }
};
