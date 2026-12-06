"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Select } from "components/hairline/Select/Select";
import { announce } from "components/lab/announcer";
import { useClock, useSimulation } from "components/lab/playback";
import { PIPELINE_DOCUMENTS } from "data/aiLab/documents";
import { COMMON } from "data/aiLab/lab";
import { FAULT_LABELS, PIPELINE_COPY, RUN_STATUS_LABELS } from "data/aiLab/pipeline";
import styles from "features/playground/ai/Ai.module.css";
import { createPipeline, type PipelineFault } from "features/playground/ai/model/pipeline";
import { PipelineView } from "features/playground/ai/pipeline/PipelineView";
import { createScheduler } from "utils/scheduler";

const FAULTS = Object.keys(FAULT_LABELS) as PipelineFault[];

const build = (documentId: string, fault: PipelineFault, finished: boolean) => () => {
  const document = PIPELINE_DOCUMENTS.find((candidate) => candidate.id === documentId)!;
  const scheduler = createScheduler();
  const pipeline = createPipeline({ scheduler, document, fault });
  if (finished) {
    pipeline.start();
    scheduler.runAll();
  }
  return {
    document,
    scheduler,
    pipeline,
    snapshot: () => ({ ...pipeline.snapshot(), pending: scheduler.pending() }),
  };
};

const PipelineLab = () => {
  const [documentId, setDocumentId] = useState(PIPELINE_DOCUMENTS[0].id);
  const [fault, setFault] = useState<PipelineFault>("none");
  const { snapshot, act, reset } = useSimulation(build(documentId, fault, true));
  const document = PIPELINE_DOCUMENTS.find((candidate) => candidate.id === documentId)!;
  const lastStatus = useRef(snapshot.status);

  useClock(snapshot.pending > 0, (ms) => act((model) => model.scheduler.advanceBy(ms)));

  useEffect(() => {
    if (snapshot.status === lastStatus.current) return;
    lastStatus.current = snapshot.status;
    announce(PIPELINE_COPY.announceStatus(RUN_STATUS_LABELS[snapshot.status]));
  }, [snapshot.status]);

  const choose = (nextDocument: string, nextFault: PipelineFault) => {
    setDocumentId(nextDocument);
    setFault(nextFault);
    lastStatus.current = "idle";
    reset(build(nextDocument, nextFault, false));
  };

  const running = snapshot.status === "running";

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={PIPELINE_COPY.document}
          size="sm"
          value={documentId}
          options={PIPELINE_DOCUMENTS.map((candidate) => ({
            value: candidate.id,
            label: `${candidate.title}, ${candidate.vendor}`,
          }))}
          onChange={(event) => choose(event.target.value, fault)}
        />
        <Select
          label={PIPELINE_COPY.fault}
          size="sm"
          value={fault}
          options={FAULTS.map((value) => ({ value, label: FAULT_LABELS[value] }))}
          onChange={(event) => choose(documentId, event.target.value as PipelineFault)}
        />
      </div>
      <div className={styles.buttonRow}>
        <Button
          size="sm"
          variant="solid"
          disabled={running}
          onClick={() => act((model) => model.pipeline.start())}
        >
          {snapshot.run === 0 ? PIPELINE_COPY.run : PIPELINE_COPY.runAgain}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!running}
          onClick={() => act((model) => model.pipeline.cancel())}
        >
          {COMMON.cancel}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={snapshot.status !== "failed"}
          onClick={() => act((model) => model.pipeline.retry())}
        >
          {COMMON.retry}
        </Button>
        <Button size="sm" variant="quiet" onClick={() => choose(documentId, fault)}>
          {COMMON.reset}
        </Button>
      </div>
      <PipelineView document={document} snapshot={snapshot} />
    </div>
  );
};

export default PipelineLab;
