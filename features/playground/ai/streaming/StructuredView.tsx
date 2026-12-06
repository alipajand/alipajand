import { Fragment } from "react";

import {
  ISSUE_LABELS,
  PROGRESS_LABELS,
  STRUCTURED_COPY,
  STRUCTURED_FIELD_LABELS,
  STRUCTURED_SCRIPTS,
  type StructuredScenario,
} from "data/aiLab/streaming";
import styles from "features/playground/ai/Ai.module.css";
import { createStreamSession, type Message } from "features/playground/ai/model/stream";
import { finishStructured, structuredProgress } from "features/playground/ai/model/structured";
import { createScheduler } from "utils/scheduler";

export const finishedStructured = (scenario: StructuredScenario): Message => {
  const scheduler = createScheduler();
  const session = createStreamSession({
    scheduler,
    script: STRUCTURED_SCRIPTS[scenario],
    fault: "none",
  });
  session.start();
  scheduler.runAll();
  return session.snapshot().message;
};

type StructuredVerdict =
  | { tone: "ok" | "warning"; text: string; issues?: readonly string[] }
  | { tone: null; text: string };

const structuredVerdict = (message: Message): StructuredVerdict => {
  if (message.status === "cancelled") return { tone: "warning", text: STRUCTURED_COPY.cancelled };
  if (message.status !== "done") return { tone: null, text: STRUCTURED_COPY.pending };
  const outcome = finishStructured(message.text, message.finishReason ?? "stop");
  switch (outcome.status) {
    case "valid":
      return { tone: "ok", text: STRUCTURED_COPY.valid };
    case "cut-off":
      return { tone: "warning", text: STRUCTURED_COPY.cutOff };
    case "malformed":
      return { tone: "warning", text: STRUCTURED_COPY.malformed(outcome.error) };
    case "invalid":
      return {
        tone: "warning",
        text: STRUCTURED_COPY.invalid,
        issues: outcome.issues.map((issue) =>
          STRUCTURED_COPY.issue(issue.key ?? issue.name ?? "", ISSUE_LABELS[issue.code])
        ),
      };
  }
};

export const StructuredView = ({ message }: { message: Message }) => {
  const progress = structuredProgress(message.text);
  const verdict = structuredVerdict(message);
  const streaming = message.status === "waiting" || message.status === "streaming";
  return (
    <div className={styles.split}>
      <section className={styles.panel} aria-labelledby="structured-fields" aria-busy={streaming}>
        <h4 className={styles.panelTitle} id="structured-fields">
          {STRUCTURED_COPY.fields}
        </h4>
        <dl className={styles.facts}>
          {progress.fields.map((field) => (
            <Fragment key={field.key}>
              <dt>
                {STRUCTURED_FIELD_LABELS[field.key]}
                <br />
                <span
                  className={styles.tag}
                  data-tone={field.progress === "complete" ? "high" : "missing"}
                >
                  {PROGRESS_LABELS[field.progress]}
                </span>
              </dt>
              <dd className={styles.mono}>
                {Array.isArray(field.display) ? (
                  field.display.length ? (
                    <ul className={styles.list}>
                      {field.display.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    "—"
                  )
                ) : (
                  (field.display ?? "—")
                )}
              </dd>
            </Fragment>
          ))}
        </dl>
      </section>
      <div className={styles.stack}>
        <section className={styles.panel} aria-labelledby="structured-verdict">
          <h4 className={styles.panelTitle} id="structured-verdict">
            {STRUCTURED_COPY.verdict}
          </h4>
          <p className={styles.verdict} data-tone={verdict.tone ?? undefined}>
            {verdict.text}
          </p>
          {"issues" in verdict && verdict.issues?.length ? (
            <ul className={styles.list}>
              {verdict.issues.map((issue, index) => (
                <li key={index} className={styles.mono}>
                  {issue}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
        <section className={styles.panel} aria-labelledby="structured-raw">
          <h4 className={styles.panelTitle} id="structured-raw">
            {STRUCTURED_COPY.raw}
          </h4>
          <pre
            className={`${styles.code} ${styles.scroll}`}
            role="region"
            aria-labelledby="structured-raw"
            tabIndex={0}
          >
            {message.text || STRUCTURED_COPY.rawEmpty}
          </pre>
        </section>
      </div>
    </div>
  );
};
