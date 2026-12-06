import { Fragment } from "react";

import type { LabDocument } from "data/aiLab/documents";
import {
  COMMON,
  FIELD_LABELS,
  formatSeconds,
  SIGNAL_LABELS,
  VALIDATION_MESSAGES,
} from "data/aiLab/lab";
import {
  ERROR_LABELS,
  NORMALIZATION_RULES,
  PIPELINE_COPY,
  RUN_STATUS_LABELS,
  STAGE_DESCRIPTIONS,
  STAGE_LABELS,
  STAGE_STATUS_LABELS,
} from "data/aiLab/pipeline";
import styles from "features/playground/ai/Ai.module.css";
import { ConfidenceTag } from "features/playground/ai/ConfidenceTag";
import { Log } from "features/playground/ai/Log";
import { classify } from "features/playground/ai/model/extraction";
import {
  createPipeline,
  type PipelineSnapshot,
  STAGES,
} from "features/playground/ai/model/pipeline";
import { createScheduler } from "utils/scheduler";

/** The trace a finished run leaves, for the server rendering and the island's first frame. */
export const finishedPipeline = (document: LabDocument): PipelineSnapshot => {
  const scheduler = createScheduler();
  const pipeline = createPipeline({ scheduler, document, fault: "none" });
  pipeline.start();
  scheduler.runAll();
  return pipeline.snapshot();
};

const Uncertain = ({
  text,
  ranges,
}: {
  text: string;
  ranges: readonly (readonly [number, number])[];
}) => {
  const pieces: { text: string; uncertain: boolean }[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    pieces.push({ text: text.slice(cursor, start), uncertain: false });
    pieces.push({ text: text.slice(start, end), uncertain: true });
    cursor = end;
  }
  pieces.push({ text: text.slice(cursor), uncertain: false });
  return (
    <>
      {pieces.map((piece, index) =>
        piece.uncertain ? (
          <span key={index} className={styles.uncertain}>
            {piece.text}
          </span>
        ) : (
          <Fragment key={index}>{piece.text}</Fragment>
        )
      )}
    </>
  );
};

const StageOutputs = ({
  document,
  snapshot,
}: {
  document: LabDocument;
  snapshot: PipelineSnapshot;
}) => {
  const done = (stage: keyof typeof snapshot.stages) => snapshot.stages[stage].status === "done";
  const classes = document.fields.map((field) => ({ field, ...classify(field) }));
  return (
    <div className={styles.split}>
      {snapshot.stages.ocr.status === "skipped" || done("ocr") ? (
        <div className={styles.panel}>
          <h5 className={styles.panelTitle}>
            {done("ocr") ? PIPELINE_COPY.ocrLines : PIPELINE_COPY.textLines}
          </h5>
          {done("ocr") ? null : <p className={styles.mute}>{PIPELINE_COPY.ocrSkipped}</p>}
          <ul className={styles.list}>
            {document.lines.map((line, index) => (
              <li key={index} className={styles.mono}>
                <Uncertain text={line.text} ranges={line.uncertain ?? []} />
              </li>
            ))}
          </ul>
          {document.lines.some((line) => line.uncertain?.length) && done("ocr") ? (
            <p className={styles.mute}>{PIPELINE_COPY.uncertainNote}</p>
          ) : null}
        </div>
      ) : null}
      {done("normalize") ? (
        <div className={styles.panel}>
          <h5 className={styles.panelTitle}>{PIPELINE_COPY.normalizations}</h5>
          <div
            className={styles.tableScroll}
            role="region"
            aria-label={PIPELINE_COPY.normalizations}
            tabIndex={0}
          >
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{PIPELINE_COPY.normalizationHeaders.field}</th>
                  <th scope="col">{PIPELINE_COPY.normalizationHeaders.raw}</th>
                  <th scope="col">{PIPELINE_COPY.normalizationHeaders.normalized}</th>
                  <th scope="col">{PIPELINE_COPY.normalizationHeaders.rule}</th>
                </tr>
              </thead>
              <tbody>
                {document.normalizations.map((row) => (
                  <tr key={row.field}>
                    <th scope="row">{FIELD_LABELS[row.field]}</th>
                    <td className={styles.mono}>{row.raw}</td>
                    <td className={styles.mono}>{row.normalized}</td>
                    <td>{NORMALIZATION_RULES[row.rule]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      {done("extract") ? (
        <div className={styles.panel}>
          <h5 className={styles.panelTitle}>{PIPELINE_COPY.candidates}</h5>
          <dl className={styles.facts}>
            {classes.map(({ field, parsed }) => (
              <Fragment key={field.id}>
                <dt>{FIELD_LABELS[field.id]}</dt>
                <dd>
                  <span className={styles.mono}>{field.raw ?? "—"}</span>
                  {" · "}
                  {field.sources.length && field.raw !== null
                    ? field.sources.map((source) => `p. ${source.page} ${source.clause}`).join(", ")
                    : PIPELINE_COPY.noSource}
                  {done("validate") ? (
                    <>
                      {" · "}
                      {PIPELINE_COPY.validation}:{" "}
                      {parsed.ok ? PIPELINE_COPY.validationOk : VALIDATION_MESSAGES[parsed.code]}
                    </>
                  ) : null}
                </dd>
              </Fragment>
            ))}
          </dl>
        </div>
      ) : null}
      {done("classify") ? (
        <div className={styles.panel}>
          <h5 className={styles.panelTitle}>{PIPELINE_COPY.classification}</h5>
          <ul className={styles.list}>
            {classes.map(({ field, confidence, reasons }) => (
              <li key={field.id} className={styles.tight}>
                <span>
                  {FIELD_LABELS[field.id]} <ConfidenceTag confidence={confidence} />
                </span>
                <span className={styles.mute}>
                  {reasons.map((reason) => SIGNAL_LABELS[reason]).join("; ")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {snapshot.stages.review.status === "blocked" ? (
        <div className={styles.panel} data-tone="warning">
          <h5 className={styles.panelTitle}>{STAGE_LABELS.review}</h5>
          <p className={styles.text}>{PIPELINE_COPY.queue(document.fields.length)}</p>
          <p className={styles.text}>{PIPELINE_COPY.persisted}</p>
          {document.id === "subscription" ? (
            <p className={styles.text}>
              <a href={PIPELINE_COPY.reviewLink.href}>{PIPELINE_COPY.reviewLink.label}</a>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

interface PipelineViewProps {
  document: LabDocument;
  snapshot: PipelineSnapshot;
}

export const PipelineView = ({ document, snapshot }: PipelineViewProps) => {
  const elapsed = snapshot.startedAt === null ? 0 : snapshot.now - snapshot.startedAt;
  return (
    <div className={styles.stack}>
      <p className={styles.status}>
        {PIPELINE_COPY.status}: <b>{RUN_STATUS_LABELS[snapshot.status]}</b> ·{" "}
        {COMMON.clock(elapsed)} · {document.title}: {document.description}
      </p>
      <ol className={styles.stages} aria-label={PIPELINE_COPY.stages}>
        {STAGES.map((id) => {
          const stage = snapshot.stages[id];
          return (
            <li key={id} className={styles.stage} data-status={stage.status}>
              <span className={styles.stageName}>{STAGE_LABELS[id]}</span>
              <span className={styles.marker} data-status={stage.status}>
                {STAGE_STATUS_LABELS[stage.status]}
                {stage.error ? `: ${ERROR_LABELS[stage.error]}` : ""}
                {stage.attempts > 1 ? ` (${PIPELINE_COPY.attempt(stage.attempts)})` : ""}
              </span>
              <span className={styles.mute}>{STAGE_DESCRIPTIONS[id]}</span>
            </li>
          );
        })}
      </ol>
      <div className={styles.tight}>
        <h4 className={styles.panelTitle}>{PIPELINE_COPY.output}</h4>
        <StageOutputs document={document} snapshot={snapshot} />
      </div>
      <Log
        name="pipeline"
        title={PIPELINE_COPY.log}
        empty={COMMON.logEmpty}
        entries={snapshot.events.map((event, index) => ({
          id: index,
          time: formatSeconds(event.at),
          text: PIPELINE_COPY.logEntry(
            event.run,
            event.stage ? STAGE_LABELS[event.stage] : null,
            PIPELINE_COPY.eventText[event.kind] +
              (event.error ? `: ${ERROR_LABELS[event.error]}` : ""),
            event.kind === "started" || event.kind === "failed" ? event.attempt : undefined
          ),
          tone:
            event.kind === "ignored" || event.kind === "failed" || event.kind === "run-failed"
              ? "warning"
              : undefined,
        }))}
      />
    </div>
  );
};
