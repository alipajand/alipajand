import {
  type FieldId,
  type FieldSchema,
  parseField,
  type ParseResult,
  schemaFor,
} from "features/playground/ai/model/schema";

/**
 * Confidence is a class with stated reasons, never a percentage: a score from a model is not a
 * calibrated probability, and printing one invites people to trust it like one.
 */
export type Confidence = "high" | "review" | "missing";

export const CONFIDENCE_ORDER: readonly Confidence[] = ["high", "review", "missing"];

/** What the extractor observed about a value, which decides how much a reviewer should doubt it. */
export type Signal =
  "verbatim" | "ocr-uncertain" | "conflicting" | "inferred" | "not-found" | "invalid";

const DOUBTFUL: ReadonlySet<Signal> = new Set(["ocr-uncertain", "conflicting", "inferred"]);

export interface SourceSpan {
  page: number;
  clause: string;
  text: string;
  /** Start and end offsets of the extracted words inside `text`. */
  match: readonly [number, number];
}

export interface ExtractedField {
  id: FieldId;
  /** The value as the extractor wrote it, before the schema parses it; null when nothing was found. */
  raw: string | null;
  sources: readonly SourceSpan[];
  signals: readonly Signal[];
}

export interface Classification {
  confidence: Confidence;
  reasons: readonly Signal[];
  parsed: ParseResult;
}

export const classify = (
  field: ExtractedField,
  schema: FieldSchema = schemaFor(field.id)
): Classification => {
  const parsed = parseField(schema, field.raw);
  if (field.raw === null) return { confidence: "missing", reasons: ["not-found"], parsed };
  if (!parsed.ok) {
    return {
      confidence: "review",
      reasons: ["invalid", ...field.signals.filter((signal) => signal !== "verbatim")],
      parsed,
    };
  }
  const doubts = field.signals.filter((signal) => DOUBTFUL.has(signal));
  return doubts.length
    ? { confidence: "review", reasons: doubts, parsed }
    : { confidence: "high", reasons: ["verbatim"], parsed };
};

export const splitSpan = (span: SourceSpan): [string, string, string] => [
  span.text.slice(0, span.match[0]),
  span.text.slice(span.match[0], span.match[1]),
  span.text.slice(span.match[1]),
];

/** Every span must point at words that exist in its sentence; fixtures are checked against this. */
export const spanIsValid = (span: SourceSpan): boolean =>
  span.match[0] >= 0 && span.match[1] > span.match[0] && span.match[1] <= span.text.length;
