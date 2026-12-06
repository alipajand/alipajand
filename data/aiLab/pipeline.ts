import type {
  Normalization,
  PipelineEventKind,
  PipelineFault,
  RunStatus,
  StageError,
  StageId,
  StageStatus,
} from "features/playground/ai/model/pipeline";

export const PIPELINE_EXPERIMENT = {
  id: "extraction-pipeline",
  title: "From upload to the review queue",
  summary:
    "Pick a synthetic document and run it through upload, OCR, normalization, extraction, schema validation and confidence classification. The run stops at the review queue: nothing is saved until a person has checked it.",
  notes: [
    "Each stage has its own state, so the screen can say which one is slow or failed instead of showing one spinner for the whole job. A document with a text layer skips OCR, and the trace says so.",
    "Retries are per stage. A timed-out extraction is retried once after a backoff; when the automatic attempts run out, the run fails with its reason, and Retry resumes from the failed stage with the earlier stages' output kept.",
    "Work handed to a worker can't be recalled. Cancel changes what the client does with the answer: a stage that finishes after a cancel, or for a run that has been replaced, is logged as ignored instead of applied.",
    "Normalization is code, not the model: amounts become integer cents, number words become numbers, and an OCR repair is recorded with the original characters so a reviewer can see what was changed.",
    "The persist stage writes confirmed values only, so the run ends at the review queue. LedgerGuard keeps the same line: an extracted value stays a suggestion until a person verifies or corrects it.",
  ],
};

export const STAGE_LABELS: Readonly<Record<StageId, string>> = {
  upload: "Upload",
  ocr: "OCR",
  normalize: "Normalize",
  extract: "Extract",
  validate: "Validate",
  classify: "Classify",
  review: "Human review",
  persist: "Save confirmed values",
};

export const STAGE_DESCRIPTIONS: Readonly<Record<StageId, string>> = {
  upload: "Store the file and record its page count and whether it has a text layer.",
  ocr: "Read scanned pages into text, marking characters the engine is unsure of.",
  normalize: "Turn amounts, codes and number words into canonical values, in code.",
  extract: "The model proposes a value and a source span for each schema field.",
  validate: "Parse every value with the schema's typed guards.",
  classify: "Give each value a confidence class with its reasons.",
  review: "A person confirms, corrects or marks each value not stated.",
  persist: "Write only confirmed values, each with its provenance.",
};

export const STAGE_STATUS_LABELS: Readonly<Record<StageStatus, string>> = {
  waiting: "Waiting",
  running: "Running",
  done: "Done",
  skipped: "Skipped",
  failed: "Failed",
  cancelled: "Cancelled",
  blocked: "Waiting for a person",
};

export const RUN_STATUS_LABELS: Readonly<Record<RunStatus, string>> = {
  idle: "Not started",
  running: "Running",
  failed: "Failed",
  cancelled: "Cancelled",
  "awaiting-review": "In the review queue",
};

export const FAULT_LABELS: Readonly<Record<PipelineFault, string>> = {
  none: "No fault",
  timeout: "Extraction times out once",
  crash: "Extraction worker keeps failing",
};

export const ERROR_LABELS: Readonly<Record<StageError, string>> = {
  timeout: "timed out",
  crash: "worker crashed",
};

export const NORMALIZATION_RULES: Readonly<Record<Normalization["rule"], string>> = {
  amount: "Amount to cents",
  "currency-code": "Currency code",
  "number-words": "Number words",
  "ocr-repair": "OCR repair, l read as 1",
};

const eventText: Readonly<Record<PipelineEventKind, string>> = {
  "run-started": "run started",
  started: "started",
  finished: "finished",
  skipped: "skipped, the file has a text layer",
  failed: "failed",
  retrying: "retrying after backoff",
  "run-failed": "run failed, automatic attempts used up",
  cancelled: "run cancelled",
  resumed: "resumed by Retry",
  ignored: "result arrived for a run that is no longer current, ignored",
  "awaiting-review": "waiting for a person",
};

export const PIPELINE_COPY = {
  document: "Document",
  fault: "Fault",
  run: "Run pipeline",
  runAgain: "Run again",
  status: "Run status",
  stages: "Stages",
  attempt: (attempt: number) => `attempt ${attempt}`,
  output: "Stage output",
  noOutput: "Runs when the stage finishes.",
  ocrSkipped: "Skipped: the PDF already has a text layer.",
  ocrLines: "Text read from the scan",
  uncertainNote: "Underlined characters were marked uncertain by OCR.",
  textLines: "Text layer",
  normalizations: "Normalized values",
  normalizationHeaders: {
    field: "Field",
    raw: "As written",
    normalized: "Normalized",
    rule: "Rule",
  },
  candidates: "Proposed values",
  candidateHeaders: { field: "Field", value: "Value", source: "Source" },
  noSource: "no source found",
  validation: "Schema check",
  validationOk: "passes",
  classification: "Confidence",
  queue: (count: number) =>
    `${count} suggestions waiting for a person. High confidence still means a person confirms it.`,
  persisted: "Nothing saved yet: no value has been confirmed.",
  reviewLink: { label: "Review the subscription agreement", href: "#contract-review" },
  log: "Run log",
  logEntry: (run: number, stage: string | null, text: string, attempt?: number) =>
    `Run ${run}: ${stage ? `${stage} ` : ""}${text}${attempt ? ` (attempt ${attempt})` : ""}`,
  eventText,
  staticNote: "This is the finished trace for the first document, computed from the same model.",
  announceStatus: (status: string) => `Pipeline: ${status}.`,
};
