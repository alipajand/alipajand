/**
 * @jest-environment node
 */
import { PIPELINE_DOCUMENTS, SUBSCRIPTION } from "data/aiLab/documents";
import {
  AUTOMATIC_ATTEMPTS,
  createPipeline,
  type PipelineFault,
  STAGE_DURATION_MS,
} from "features/playground/ai/model/pipeline";
import { createScheduler } from "utils/scheduler";

const scanned = PIPELINE_DOCUMENTS.find((document) => !document.textLayer)!;

const setup = (fault: PipelineFault = "none", document = SUBSCRIPTION) => {
  const scheduler = createScheduler();
  return { scheduler, pipeline: createPipeline({ scheduler, document, fault }) };
};

const statuses = (pipeline: ReturnType<typeof setup>["pipeline"]) =>
  Object.fromEntries(
    Object.entries(pipeline.snapshot().stages).map(([id, stage]) => [id, stage.status])
  );

describe("extraction pipeline", () => {
  it("does nothing until it is started", () => {
    const { scheduler, pipeline } = setup();
    expect(pipeline.snapshot().status).toBe("idle");
    expect(scheduler.pending()).toBe(0);
  });

  it("skips OCR for a document with a text layer and stops at the review queue", () => {
    const { scheduler, pipeline } = setup();
    pipeline.start();
    scheduler.runAll();
    expect(pipeline.snapshot().status).toBe("awaiting-review");
    expect(statuses(pipeline)).toEqual({
      upload: "done",
      ocr: "skipped",
      normalize: "done",
      extract: "done",
      validate: "done",
      classify: "done",
      review: "blocked",
      persist: "waiting",
    });
  });

  it("runs OCR for a scanned document", () => {
    const { scheduler, pipeline } = setup("none", scanned);
    pipeline.start();
    scheduler.advanceBy(STAGE_DURATION_MS.upload + 1);
    expect(statuses(pipeline).ocr).toBe("running");
    scheduler.runAll();
    expect(statuses(pipeline).ocr).toBe("done");
  });

  it("retries a timed-out extraction once on its own and then succeeds", () => {
    const { scheduler, pipeline } = setup("timeout");
    pipeline.start();
    scheduler.runAll();
    const snapshot = pipeline.snapshot();
    expect(snapshot.status).toBe("awaiting-review");
    expect(snapshot.stages.extract).toEqual({ status: "done", attempts: 2 });
    expect(snapshot.events.map((event) => event.kind)).toContain("retrying");
  });

  it("fails after the automatic attempts and resumes from the failed stage on retry", () => {
    const { scheduler, pipeline } = setup("crash");
    pipeline.start();
    scheduler.runAll();
    let snapshot = pipeline.snapshot();
    expect(snapshot.status).toBe("failed");
    expect(snapshot.stages.extract).toEqual({
      status: "failed",
      attempts: AUTOMATIC_ATTEMPTS,
      error: "crash",
    });
    expect(snapshot.stages.normalize.status).toBe("done");

    expect(pipeline.retry()).toBe(true);
    scheduler.runAll();
    snapshot = pipeline.snapshot();
    expect(snapshot.status).toBe("awaiting-review");
    expect(snapshot.stages.extract.attempts).toBe(AUTOMATIC_ATTEMPTS + 1);
    expect(
      snapshot.events.filter((event) => event.kind === "started" && event.stage === "upload")
    ).toHaveLength(1);
  });

  it("ignores a stage that finishes after the run was cancelled", () => {
    const { scheduler, pipeline } = setup();
    pipeline.start();
    scheduler.advanceBy(STAGE_DURATION_MS.upload + 100);
    expect(pipeline.cancel()).toBe(true);
    scheduler.runAll();
    const snapshot = pipeline.snapshot();
    expect(snapshot.status).toBe("cancelled");
    expect(snapshot.stages.normalize.status).toBe("cancelled");
    expect(snapshot.stages.extract.status).toBe("waiting");
    expect(snapshot.events.at(-1)).toMatchObject({ kind: "ignored", stage: "normalize", run: 1 });
  });

  it("keeps a late result from a cancelled run out of the run that replaced it", () => {
    const { scheduler, pipeline } = setup();
    pipeline.start();
    scheduler.advanceBy(STAGE_DURATION_MS.upload + 100);
    pipeline.cancel();
    pipeline.start();
    scheduler.runAll();
    const snapshot = pipeline.snapshot();
    expect(snapshot.run).toBe(2);
    expect(snapshot.status).toBe("awaiting-review");
    const finished = snapshot.events.filter((event) => event.kind === "finished");
    expect(finished.filter((event) => event.run === 1).map((event) => event.stage)).toEqual([
      "upload",
    ]);
    expect(finished.filter((event) => event.stage === "normalize")).toEqual([
      expect.objectContaining({ run: 2 }),
    ]);
    expect(snapshot.events).toContainEqual(
      expect.objectContaining({ kind: "ignored", run: 1, stage: "normalize" })
    );
  });

  it("drops a pending automatic retry when the run is cancelled during the backoff", () => {
    const { scheduler, pipeline } = setup("timeout");
    pipeline.start();
    while (!pipeline.snapshot().events.some((event) => event.kind === "retrying")) {
      scheduler.runNext();
    }
    pipeline.cancel();
    scheduler.runAll();
    expect(pipeline.snapshot().stages.extract).toEqual({
      status: "failed",
      attempts: 1,
      error: "timeout",
    });
  });

  it("refuses to cancel or retry when there is nothing to cancel or retry", () => {
    const { scheduler, pipeline } = setup();
    expect(pipeline.cancel()).toBe(false);
    expect(pipeline.retry()).toBe(false);
    pipeline.start();
    scheduler.runAll();
    expect(pipeline.cancel()).toBe(false);
    expect(pipeline.retry()).toBe(false);
  });

  it("produces the same trace every time", () => {
    const trace = () => {
      const { scheduler, pipeline } = setup("timeout", scanned);
      pipeline.start();
      scheduler.runAll();
      return pipeline.snapshot().events;
    };
    expect(trace()).toEqual(trace());
  });
});
