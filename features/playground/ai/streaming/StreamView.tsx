import {
  ANSWER_QUESTION,
  STREAM_COPY,
  STREAM_STATUS_LABELS,
  WIRE_LABELS,
} from "data/aiLab/streaming";
import { COMMON, formatSeconds } from "data/aiLab/lab";
import styles from "features/playground/ai/Ai.module.css";
import { Log } from "features/playground/ai/Log";
import { ANSWER_SCRIPT } from "data/aiLab/streaming";
import {
  createStreamSession,
  screenUpdates,
  type StreamSnapshot,
  visibleText,
} from "features/playground/ai/model/stream";
import { createScheduler } from "utils/scheduler";

export const FRAME_MS = 16;

export const finishedStream = (): StreamSnapshot => {
  const scheduler = createScheduler();
  const session = createStreamSession({ scheduler, script: ANSWER_SCRIPT, fault: "none" });
  session.start();
  scheduler.runAll();
  return session.snapshot();
};

interface StreamViewProps {
  snapshot: StreamSnapshot;
  reduced: boolean;
}

export const StreamView = ({ snapshot, reduced }: StreamViewProps) => {
  const { message } = snapshot;
  const finished = message.status !== "waiting" && message.status !== "streaming";
  const text = visibleText(message.text, reduced, finished);
  return (
    <div className={styles.stack}>
      <dl className={styles.facts}>
        <dt>{STREAM_COPY.question}</dt>
        <dd>{ANSWER_QUESTION}</dd>
        <dt>{STREAM_COPY.status}</dt>
        <dd>
          <b>{STREAM_STATUS_LABELS[message.status]}</b>
        </dd>
      </dl>
      <div className={styles.split}>
        <section className={styles.panel} aria-labelledby="stream-answer">
          <h4 className={styles.panelTitle} id="stream-answer">
            {STREAM_COPY.answer}
          </h4>
          {message.status === "idle" ? (
            <p className={styles.mute}>{STREAM_COPY.empty}</p>
          ) : (
            <p className={styles.answer} aria-busy={!finished}>
              {text || (message.status === "waiting" ? STREAM_COPY.waiting : "")}
            </p>
          )}
          {message.status === "cancelled" ? (
            <p className={styles.verdict} data-tone="warning">
              {STREAM_COPY.stopped}
            </p>
          ) : null}
          {message.status === "error" ? (
            <p className={styles.verdict} data-tone="warning">
              {STREAM_COPY.lost}
            </p>
          ) : null}
          <h5 className={styles.panelTitle}>{STREAM_COPY.sources}</h5>
          {message.sources.length === 0 ? (
            <p className={styles.mute}>{STREAM_COPY.noSources}</p>
          ) : (
            <ol className={styles.list}>
              {message.sources.map((source) => (
                <li key={source.id} className={styles.clause}>
                  <span className={styles.clauseMeta}>
                    [{source.id}] {source.label}
                  </span>
                  {source.excerpt}
                </li>
              ))}
            </ol>
          )}
        </section>
        <div className={styles.stack}>
          {message.tools.map((tool) => (
            <section key={tool.id} className={styles.panel} aria-labelledby={`stream-${tool.id}`}>
              <h4 className={styles.panelTitle} id={`stream-${tool.id}`}>
                {STREAM_COPY.toolCall(tool.name)} · {STREAM_COPY.toolStatus[tool.status]}
              </h4>
              <p className={styles.mute}>{STREAM_COPY.toolInput}</p>
              <pre className={styles.code}>{tool.input}</pre>
              {tool.output ? (
                <>
                  <p className={styles.mute}>{STREAM_COPY.toolOutput}</p>
                  <pre className={styles.code}>{tool.output}</pre>
                </>
              ) : null}
            </section>
          ))}
          {snapshot.appliedAt.length ? (
            <section className={styles.panel} aria-labelledby="stream-rendering">
              <h4 className={styles.panelTitle} id="stream-rendering">
                {STREAM_COPY.rendering}
              </h4>
              <p className={styles.mute}>{STREAM_COPY.partsCount(snapshot.appliedAt.length)}</p>
              <dl className={styles.facts}>
                <dt>{STREAM_COPY.perPart}</dt>
                <dd className={styles.mono}>{screenUpdates(snapshot.appliedAt, 0)}</dd>
                <dt>{STREAM_COPY.perFrame}</dt>
                <dd className={styles.mono}>{screenUpdates(snapshot.appliedAt, FRAME_MS)}</dd>
              </dl>
            </section>
          ) : null}
        </div>
      </div>
      <Log
        name="stream"
        title={STREAM_COPY.wire}
        empty={COMMON.logEmpty}
        entries={snapshot.wire.map((event, index) => ({
          id: index,
          time: formatSeconds(event.at),
          text: STREAM_COPY.wireEntry(
            event.request,
            WIRE_LABELS[event.kind],
            event.index,
            event.from
          ),
          tone: event.kind === "ignored" || event.kind === "disconnected" ? "warning" : undefined,
        }))}
      />
    </div>
  );
};
