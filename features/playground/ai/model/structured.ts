import {
  type PartialValue,
  parsePartialJson,
  toPlain,
} from "features/playground/ai/model/partialJson";
import { CURRENCIES } from "features/playground/ai/model/schema";

export type StructuredKey =
  "vendor" | "annual_commitment" | "currency" | "term_months" | "renewal" | "obligations";

type StructuredType = "text" | "amount" | "currency" | "whole" | "renewal" | "list";

const STRUCTURED_FIELDS: readonly { key: StructuredKey; type: StructuredType }[] = [
  { key: "vendor", type: "text" },
  { key: "annual_commitment", type: "amount" },
  { key: "currency", type: "currency" },
  { key: "term_months", type: "whole" },
  { key: "renewal", type: "renewal" },
  { key: "obligations", type: "list" },
];

const RENEWAL_VALUES = ["automatic", "manual"] as const;

export type FieldProgress = "waiting" | "partial" | "complete";

export interface FieldView {
  key: StructuredKey;
  progress: FieldProgress;
  /** What can be shown so far: a partial string, the finished items of a list, or a number. */
  display: string | readonly string[] | null;
}

const show = (value: PartialValue | null): FieldView["display"] => {
  if (!value) return null;
  switch (value.kind) {
    case "string":
      return value.value;
    case "number":
      return value.complete && value.value !== null ? String(value.value) : null;
    case "array":
      return value.items.flatMap((item) =>
        item.kind === "string" && item.complete ? [item.value] : []
      );
    case "literal":
      return value.complete ? String(value.value) : null;
    default:
      return null;
  }
};

export interface StructuredProgress {
  fields: readonly FieldView[];
  /** Set when the text can never become valid JSON. */
  malformed: string | null;
}

/** How far each field has got while the JSON is still arriving. */
export const structuredProgress = (text: string): StructuredProgress => {
  const parsed = parsePartialJson(text);
  if (!parsed.ok) {
    return {
      fields: STRUCTURED_FIELDS.map(({ key }) => ({ key, progress: "waiting", display: null })),
      malformed: parsed.error,
    };
  }
  const entries = parsed.value?.kind === "object" ? parsed.value.entries : [];
  return {
    malformed: null,
    fields: STRUCTURED_FIELDS.map(({ key }) => {
      const entry = entries.find((candidate) => candidate.key === key);
      if (!entry) return { key, progress: "waiting", display: null };
      return {
        key,
        progress: entry.value?.complete ? "complete" : "partial",
        display: show(entry.value),
      };
    }),
  };
};

export type IssueCode = "missing" | "wrong-type" | "not-allowed" | "unexpected-key" | "not-object";

export interface Issue {
  key: StructuredKey | null;
  code: IssueCode;
  /** The offending key when it isn't one the schema knows. */
  name?: string;
}

const isWhole = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value > 0;

const CHECKS: Record<StructuredType, (value: unknown) => IssueCode | null> = {
  text: (value) => (typeof value === "string" && value.trim() ? null : "wrong-type"),
  amount: (value) =>
    typeof value === "number" && Number.isFinite(value) && value > 0 ? null : "wrong-type",
  currency: (value) =>
    typeof value !== "string"
      ? "wrong-type"
      : (CURRENCIES as readonly string[]).includes(value)
        ? null
        : "not-allowed",
  whole: (value) => (isWhole(value) ? null : "wrong-type"),
  renewal: (value) =>
    typeof value !== "string"
      ? "wrong-type"
      : (RENEWAL_VALUES as readonly string[]).includes(value)
        ? null
        : "not-allowed",
  list: (value) =>
    Array.isArray(value) && value.every((item) => typeof item === "string") ? null : "wrong-type",
};

/**
 * The output is checked as a whole once the stream finishes. Fields that looked fine while
 * streaming are not used if the object as a whole fails, because a partial record is easy to
 * mistake for a complete one.
 */
export const validateStructured = (value: unknown): Issue[] => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return [{ key: null, code: "not-object" }];
  }
  const record = value as Record<string, unknown>;
  const known = new Set<string>(STRUCTURED_FIELDS.map((field) => field.key));
  const issues: Issue[] = STRUCTURED_FIELDS.flatMap(({ key, type }) => {
    if (!(key in record)) return [{ key, code: "missing" as const }];
    const code = CHECKS[type](record[key]);
    return code ? [{ key, code }] : [];
  });
  for (const name of Object.keys(record)) {
    if (!known.has(name)) issues.push({ key: null, code: "unexpected-key", name });
  }
  return issues;
};

export type StructuredOutcome =
  | { status: "valid"; value: Record<StructuredKey, unknown> }
  | { status: "invalid"; issues: readonly Issue[] }
  | { status: "cut-off" }
  | { status: "malformed"; error: string };

/** The verdict on a finished stream; "length" means the model hit its output limit. */
export const finishStructured = (text: string, reason: "stop" | "length"): StructuredOutcome => {
  const parsed = parsePartialJson(text);
  if (!parsed.ok) return { status: "malformed", error: parsed.error };
  if (reason === "length" || !parsed.value?.complete) return { status: "cut-off" };
  const plain = toPlain(parsed.value);
  const issues = validateStructured(plain);
  return issues.length
    ? { status: "invalid", issues }
    : { status: "valid", value: plain as Record<StructuredKey, unknown> };
};
