import { type Confidence, CONFIDENCE_ORDER } from "features/playground/ai/model/extraction";
import {
  FIELD_IDS,
  type FieldId,
  parseField,
  schemaFor,
} from "features/playground/ai/model/schema";

export interface LabelledField {
  /** The value a person labelled from the document; null when the document doesn't state it. */
  gold: string | null;
  predicted: string | null;
  confidence: Confidence;
}

export interface EvalRecord {
  id: string;
  /** False when the raw output failed the schema, so none of its fields can be used. */
  schemaValid: boolean;
  fields: Readonly<Record<FieldId, LabelledField>>;
}

export type FieldOutcome = "correct" | "correct-absent" | "wrong" | "spurious" | "missed";

export const FIELD_OUTCOMES: readonly FieldOutcome[] = [
  "correct",
  "correct-absent",
  "wrong",
  "spurious",
  "missed",
];

export type ReviewPolicy = "all" | "doubtful" | "missing-only" | "none";

export const REVIEW_POLICIES: readonly ReviewPolicy[] = ["all", "doubtful", "missing-only", "none"];

const REVIEWED: Readonly<Record<ReviewPolicy, ReadonlySet<Confidence>>> = {
  all: new Set(CONFIDENCE_ORDER),
  doubtful: new Set(["review", "missing"]),
  "missing-only": new Set(["missing"]),
  none: new Set(),
};

const canonical = (field: FieldId, value: string): string => {
  const parsed = parseField(schemaFor(field), value);
  return parsed.ok ? parsed.canonical : `invalid:${value}`;
};

/** Compares after the schema normalizes both sides, so "48000" and "48,000.00" agree. */
export const fieldOutcome = (
  field: FieldId,
  gold: string | null,
  predicted: string | null
): FieldOutcome => {
  if (gold === null) return predicted === null ? "correct-absent" : "spurious";
  if (predicted === null) return "missed";
  return canonical(field, gold) === canonical(field, predicted) ? "correct" : "wrong";
};

/** A record whose output failed the schema contributes nothing; every field falls to review. */
const effective = (record: EvalRecord, field: FieldId): LabelledField =>
  record.schemaValid
    ? record.fields[field]
    : { gold: record.fields[field].gold, predicted: null, confidence: "missing" };

type Counts = Record<FieldOutcome, number>;

const emptyCounts = (): Counts =>
  Object.fromEntries(FIELD_OUTCOMES.map((outcome) => [outcome, 0])) as Counts;

export interface ConfidenceRow {
  total: number;
  right: number;
  wrong: number;
  missed: number;
}

export interface Evaluation {
  documents: number;
  schemaValid: number;
  fields: number;
  outcomes: Counts;
  byField: Readonly<Record<FieldId, Counts>>;
  byConfidence: Readonly<Record<Confidence, ConfidenceRow>>;
  review: {
    reviewed: number;
    /** Wrong or invented values that would be saved without a person seeing them. */
    unreviewedErrors: number;
    /** Values the document states that would be left empty without a person seeing them. */
    unreviewedGaps: number;
  };
}

export const ERROR_OUTCOMES: ReadonlySet<FieldOutcome> = new Set(["wrong", "spurious"]);

/**
 * Scores the labelled set and shows what a review policy would let through. Every number
 * describes this synthetic fixture, so it says nothing about any real model; the point is the
 * method: exact-match scoring after normalization, errors split by kind, and review load set
 * against the errors that would reach the record unseen.
 */
export const evaluate = (records: readonly EvalRecord[], policy: ReviewPolicy): Evaluation => {
  const outcomes = emptyCounts();
  const byField = Object.fromEntries(FIELD_IDS.map((id) => [id, emptyCounts()])) as Record<
    FieldId,
    Counts
  >;
  const byConfidence = Object.fromEntries(
    CONFIDENCE_ORDER.map((confidence) => [confidence, { total: 0, right: 0, wrong: 0, missed: 0 }])
  ) as Record<Confidence, ConfidenceRow>;
  const review = { reviewed: 0, unreviewedErrors: 0, unreviewedGaps: 0 };

  for (const record of records) {
    for (const id of FIELD_IDS) {
      const field = effective(record, id);
      const outcome = fieldOutcome(id, field.gold, field.predicted);
      outcomes[outcome] += 1;
      byField[id][outcome] += 1;
      const row = byConfidence[field.confidence];
      row.total += 1;
      if (ERROR_OUTCOMES.has(outcome)) row.wrong += 1;
      else if (outcome === "missed") row.missed += 1;
      else row.right += 1;
      if (REVIEWED[policy].has(field.confidence)) review.reviewed += 1;
      else if (ERROR_OUTCOMES.has(outcome)) review.unreviewedErrors += 1;
      else if (outcome === "missed") review.unreviewedGaps += 1;
    }
  }

  return {
    documents: records.length,
    schemaValid: records.filter((record) => record.schemaValid).length,
    fields: records.length * FIELD_IDS.length,
    outcomes,
    byField,
    byConfidence,
    review,
  };
};
