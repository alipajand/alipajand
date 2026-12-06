import type { Confidence } from "features/playground/ai/model/extraction";
import type {
  EvalRecord,
  FieldOutcome,
  ReviewPolicy,
} from "features/playground/ai/model/evaluation";

type Row = [gold: string | null, predicted: string | null, confidence: Confidence];

const record = (
  id: string,
  annualCommitment: Row,
  currency: Row,
  termMonths: Row,
  noticeDays: Row,
  schemaValid = true
): EvalRecord => {
  const field = ([gold, predicted, confidence]: Row) => ({ gold, predicted, confidence });
  return {
    id,
    schemaValid,
    fields: {
      annualCommitment: field(annualCommitment),
      currency: field(currency),
      termMonths: field(termMonths),
      noticeDays: field(noticeDays),
    },
  };
};

/*
 * A labelled set written for this lab: twelve invented documents, the values a person read from
 * each, and what a scripted extractor returned. The errors are planted to show each kind of
 * mistake, including confident ones; they are not drawn from any real model's output.
 */
export const EVAL_RECORDS: readonly EvalRecord[] = [
  record(
    "doc-01",
    ["48,000", "48000", "high"],
    ["CAD", "CAD", "high"],
    ["24", "12", "review"],
    [null, null, "missing"]
  ),
  record(
    "doc-02",
    ["31,500", "31,500", "review"],
    ["USD", "USD", "high"],
    ["12", "12", "high"],
    ["60", "60", "high"]
  ),
  record(
    "doc-03",
    ["12,000", "12,000.00", "high"],
    ["USD", null, "missing"],
    ["36", "36", "high"],
    [null, null, "missing"]
  ),
  record(
    "doc-04",
    ["96,000", "96,000", "high"],
    ["EUR", "EUR", "high"],
    ["12", "12", "high"],
    ["90", "90", "high"]
  ),
  record(
    "doc-05",
    ["18,750", "18,570", "high"],
    ["CAD", "CAD", "high"],
    ["12", "12", "high"],
    ["30", "30", "high"]
  ),
  record(
    "doc-06",
    ["7,200", "7,200", "high"],
    ["GBP", "GBP", "high"],
    ["6", "6", "high"],
    ["30", null, "missing"]
  ),
  record(
    "doc-07",
    ["64,000", "64,000", "high"],
    ["CAD", "CAD", "high"],
    ["36", "36", "high"],
    ["60", "60", "high"],
    false
  ),
  record(
    "doc-08",
    ["22,000", "22,000", "high"],
    ["USD", "USD", "high"],
    ["24", "24", "review"],
    ["45", "45", "review"]
  ),
  record(
    "doc-09",
    ["15,000", "15,000", "high"],
    ["CAD", "CAD", "high"],
    ["12", "12", "high"],
    [null, "30", "review"]
  ),
  record(
    "doc-10",
    ["40,000", "4,000", "review"],
    ["USD", "USD", "high"],
    ["12", "12", "high"],
    ["60", "60", "high"]
  ),
  record(
    "doc-11",
    ["9,600", "9,600", "high"],
    ["CAD", "CAD", "high"],
    ["12", "12", "high"],
    [null, null, "missing"]
  ),
  record(
    "doc-12",
    ["120,000", "120,000", "high"],
    ["USD", "USD", "high"],
    ["36", "36", "high"],
    ["90", "60", "high"]
  ),
];

export const EVALUATION_EXPERIMENT = {
  id: "extraction-evaluation",
  title: "Scoring extraction against labelled data",
  summary:
    "Twelve synthetic documents, labelled by hand, scored field by field after the schema normalizes both sides. Choose which confidence classes go to a person and see the review load against the errors that would be saved unseen.",
  evidenceSource: "synthetic labelled set with planted errors",
  notes: [
    "Every number here describes this fixture and nothing else. Claims about a real model need its own labelled set, a fixed version, and a run anyone can repeat.",
    "Exact match after normalization is the right default for values like money and dates: 48000 and 48,000.00 agree, 18,750 and 18,570 don't, and no partial credit hides a transposed digit.",
    "A wrong value and an invented one are different failures. Wrong values come from misreading; invented ones fill a field the document leaves empty, which is why “not stated” must be a value a reviewer can record.",
    "Output that fails the schema is scored as missing in every field rather than partly trusted.",
    "The fixture has wrong values in the high-confidence class on purpose. Any policy that skips review for a class lets its errors through, which is why LedgerGuard never confirms a value automatically, whatever the score.",
  ],
};

export const POLICY_LABELS: Readonly<Record<ReviewPolicy, string>> = {
  all: "Review everything",
  doubtful: "Skip high confidence",
  "missing-only": "Review only missing",
  none: "Review nothing",
};

export const OUTCOME_LABELS: Readonly<Record<FieldOutcome, string>> = {
  correct: "Correct",
  "correct-absent": "Correctly empty",
  wrong: "Wrong value",
  spurious: "Invented value",
  missed: "Missed",
};

export const EVALUATION_COPY = {
  policy: "Review policy",
  summary: "Summary",
  documents: (valid: number, total: number) =>
    `${total} documents, ${valid} with output that passed the schema`,
  fieldsScored: (count: number) => `${count} fields scored`,
  matched: (right: number, total: number) => `${right} of ${total} fields right`,
  reviewed: "Fields a person reviews",
  unseenErrors: "Wrong or invented values saved unseen",
  unseenGaps: "Stated values left empty unseen",
  ofFields: (count: number, total: number) => `${count} of ${total}`,
  byFieldCaption: "Outcome by field, counts out of 12 documents",
  byConfidenceCaption: "Outcome by confidence class",
  confidenceHeaders: {
    class: "Class",
    total: "Fields",
    right: "Right",
    wrong: "Wrong or invented",
    missed: "Missed",
  },
  field: "Field",
  dataset: "Show the labelled set",
  datasetCaption: "Labelled value, extracted value and confidence class per field",
  datasetHeaders: {
    document: "Document",
    field: "Field",
    gold: "Labelled",
    predicted: "Extracted",
    confidence: "Class",
    outcome: "Outcome",
  },
  notStated: "not stated",
  nothing: "nothing",
  schemaFailed: "output failed the schema",
  announce: (policy: string, reviewed: number, errors: number) =>
    `${policy}: ${reviewed} fields reviewed, ${errors} errors saved unseen.`,
};
