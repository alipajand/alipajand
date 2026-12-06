import type { ExtractedField } from "features/playground/ai/model/extraction";
import type { FieldId } from "features/playground/ai/model/schema";
import type { Scheduler } from "utils/scheduler";

export type StageId =
  "upload" | "ocr" | "normalize" | "extract" | "validate" | "classify" | "review" | "persist";

export const STAGES: readonly StageId[] = [
  "upload",
  "ocr",
  "normalize",
  "extract",
  "validate",
  "classify",
  "review",
  "persist",
];

export type StageStatus =
  "waiting" | "running" | "done" | "skipped" | "failed" | "cancelled" | "blocked";

export type RunStatus = "idle" | "running" | "failed" | "cancelled" | "awaiting-review";

/** Faults the visitor can inject; both hit the extraction worker, the slowest external call. */
export type PipelineFault = "none" | "timeout" | "crash";

export type StageError = "timeout" | "crash";

export interface OcrLine {
  page: number;
  text: string;
  /** Character ranges the OCR engine marked as low confidence. */
  uncertain?: readonly (readonly [number, number])[];
}

export interface Normalization {
  field: FieldId;
  raw: string;
  normalized: string;
  rule: "amount" | "currency-code" | "number-words" | "ocr-repair";
}

export interface PipelineDocument {
  id: string;
  textLayer: boolean;
  pages: number;
  lines: readonly OcrLine[];
  normalizations: readonly Normalization[];
  fields: readonly ExtractedField[];
}

export const STAGE_DURATION_MS: Readonly<Record<StageId, number>> = {
  upload: 400,
  ocr: 1600,
  normalize: 400,
  extract: 1800,
  validate: 300,
  classify: 300,
  review: 0,
  persist: 0,
};

const EXTRACT_TIMEOUT_MS = 2500;
const CRASH_AFTER_MS = 700;
const RETRY_BACKOFF_MS = 1000;
/** Automatic attempts per stage; after that the run fails and waits for a person to retry. */
export const AUTOMATIC_ATTEMPTS = 2;

export interface StageState {
  status: StageStatus;
  attempts: number;
  error?: StageError;
}

export type PipelineEventKind =
  | "run-started"
  | "started"
  | "finished"
  | "skipped"
  | "failed"
  | "retrying"
  | "run-failed"
  | "cancelled"
  | "resumed"
  | "ignored"
  | "awaiting-review";

export interface PipelineEvent {
  at: number;
  run: number;
  kind: PipelineEventKind;
  stage?: StageId;
  attempt?: number;
  error?: StageError;
}

export interface PipelineSnapshot {
  run: number;
  status: RunStatus;
  stages: Readonly<Record<StageId, StageState>>;
  events: readonly PipelineEvent[];
  startedAt: number | null;
  now: number;
}

export interface Pipeline {
  start: () => void;
  cancel: () => boolean;
  retry: () => boolean;
  snapshot: () => PipelineSnapshot;
}

const freshStages = (): Record<StageId, StageState> =>
  Object.fromEntries(STAGES.map((id) => [id, { status: "waiting", attempts: 0 }])) as Record<
    StageId,
    StageState
  >;

/**
 * One document's trip from upload to the review queue, on a virtual clock. Work that has been
 * handed to a worker can't be recalled: cancelling or restarting only changes what the client
 * does with the answer. Every completion carries the run it belongs to, and one that arrives for
 * a run that is no longer current is logged as ignored instead of being applied.
 */
export const createPipeline = ({
  scheduler,
  document,
  fault,
}: {
  scheduler: Scheduler;
  document: PipelineDocument;
  fault: PipelineFault;
}): Pipeline => {
  let run = 0;
  let status: RunStatus = "idle";
  let stages = freshStages();
  const events: PipelineEvent[] = [];
  let startedAt: number | null = null;
  let crashing = fault === "crash";

  const log = (event: Omit<PipelineEvent, "at" | "run">, forRun = run) => {
    events.push({ at: scheduler.now(), run: forRun, ...event });
  };

  const isCurrent = (token: number) => token === run && status === "running";

  const outcome = (stage: StageId, attempt: number): "ok" | StageError => {
    if (stage !== "extract") return "ok";
    if (fault === "timeout" && attempt === 1) return "timeout";
    return crashing ? "crash" : "ok";
  };

  const enter = (index: number, token: number) => {
    const stage = STAGES[index];
    if (stage === "review") {
      stages.review = { status: "blocked", attempts: 0 };
      status = "awaiting-review";
      log({ kind: "awaiting-review", stage });
      return;
    }
    if (stage === "ocr" && document.textLayer) {
      stages.ocr = { status: "skipped", attempts: 0 };
      log({ kind: "skipped", stage });
      enter(index + 1, token);
      return;
    }
    const attempt = stages[stage].attempts + 1;
    stages[stage] = { status: "running", attempts: attempt };
    log({ kind: "started", stage, attempt });
    const result = outcome(stage, attempt);
    const delay =
      result === "timeout"
        ? EXTRACT_TIMEOUT_MS
        : result === "crash"
          ? CRASH_AFTER_MS
          : STAGE_DURATION_MS[stage];

    scheduler.schedule(delay, () => {
      if (!isCurrent(token)) {
        log({ kind: "ignored", stage, attempt }, token);
        return;
      }
      if (result === "ok") {
        stages[stage] = { status: "done", attempts: attempt };
        log({ kind: "finished", stage, attempt });
        enter(index + 1, token);
        return;
      }
      stages[stage] = { status: "failed", attempts: attempt, error: result };
      log({ kind: "failed", stage, attempt, error: result });
      if (attempt < AUTOMATIC_ATTEMPTS) {
        log({ kind: "retrying", stage, attempt: attempt + 1 });
        scheduler.schedule(RETRY_BACKOFF_MS, () => {
          if (isCurrent(token)) enter(index, token);
        });
        return;
      }
      status = "failed";
      log({ kind: "run-failed", stage, attempt, error: result });
    });
  };

  return {
    start: () => {
      run += 1;
      status = "running";
      stages = freshStages();
      crashing = fault === "crash";
      startedAt = scheduler.now();
      log({ kind: "run-started" });
      enter(0, run);
    },
    cancel: () => {
      if (status !== "running") return false;
      status = "cancelled";
      for (const id of STAGES) {
        if (stages[id].status === "running") stages[id] = { ...stages[id], status: "cancelled" };
      }
      log({ kind: "cancelled" });
      return true;
    },
    /** Resumes from the failed stage; finished stages keep their output, as a queued job would. */
    retry: () => {
      if (status !== "failed") return false;
      const index = STAGES.findIndex((id) => stages[id].status === "failed");
      run += 1;
      status = "running";
      crashing = false;
      log({ kind: "resumed", stage: STAGES[index] });
      enter(index, run);
      return true;
    },
    snapshot: () => ({
      run,
      status,
      stages: Object.fromEntries(STAGES.map((id) => [id, { ...stages[id] }])) as Record<
        StageId,
        StageState
      >,
      events: [...events],
      startedAt,
      now: scheduler.now(),
    }),
  };
};
