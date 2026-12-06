import { formatMs } from "data/architectureLab/lab";
import { OPTIMISTIC_COPY, OPTIMISTIC_STRATEGY_LABELS } from "data/architectureLab/requests";
import {
  OPTIMISTIC_STRATEGIES,
  type OptimisticTrace,
  type PlannedMutation,
} from "features/playground/architecture/model/optimistic";
import styles from "features/playground/architecture/Architecture.module.css";
import type { OptimisticTraces } from "features/playground/architecture/requests/optimistic";
import { EventLog } from "features/playground/architecture/viz/EventLog";

const Column = ({ trace, time }: { trace: OptimisticTrace; time: number }) => {
  const frames = trace.frames.filter((frame) => frame.time <= time);
  const last = frames.at(-1);
  const shown = last?.shown ?? trace.initial;
  const server = last?.server ?? trace.initial;
  const pending = last?.pending ?? [];
  const settled = frames.length === trace.frames.length;
  const verdict = !settled
    ? OPTIMISTIC_COPY.settling
    : trace.diverged
      ? OPTIMISTIC_COPY.disagrees
      : OPTIMISTIC_COPY.agrees;
  return (
    <section
      className={styles.screen}
      data-wrong={settled && trace.diverged ? "" : undefined}
      aria-label={OPTIMISTIC_STRATEGY_LABELS[trace.strategy]}
    >
      <h4 className={styles.screenTitle}>{OPTIMISTIC_STRATEGY_LABELS[trace.strategy]}</h4>
      <dl className={styles.facts}>
        <div>
          <dt>{OPTIMISTIC_COPY.shown}</dt>
          <dd className={styles.big}>{shown}</dd>
        </div>
        <div>
          <dt>{OPTIMISTIC_COPY.server}</dt>
          <dd>{server}</dd>
        </div>
        <div>
          <dt>{OPTIMISTIC_COPY.pending}</dt>
          <dd className={styles.mono}>
            {pending.length ? pending.map((id) => `#${id}`).join(" ") : OPTIMISTIC_COPY.none}
          </dd>
        </div>
      </dl>
      <p
        className={styles.verdict}
        data-tone={!settled ? undefined : trace.diverged ? "warning" : "ok"}
      >
        {verdict}
      </p>
      <EventLog
        name={`optimistic-${trace.strategy}`}
        entries={frames.map((frame, index) => ({
          id: index,
          time: formatMs(frame.time),
          text: `${OPTIMISTIC_COPY[frame.kind](frame.mutation, frame.value)} → ${frame.shown}`,
          tone: frame.kind === "reject" ? "warning" : undefined,
        }))}
      />
    </section>
  );
};

export const OptimisticView = ({
  traces,
  mutations,
  time,
}: {
  traces: OptimisticTraces;
  mutations: readonly PlannedMutation[];
  time: number;
}) => (
  <div className={styles.stack}>
    <div className={styles.plan}>
      <p className={styles.panelNote}>{OPTIMISTIC_COPY.planTitle}</p>
      <ol>
        {mutations.map((mutation, index) => (
          <li key={index}>{OPTIMISTIC_COPY.plan(index + 1, mutation)}</li>
        ))}
      </ol>
    </div>
    <div className={styles.screens} data-columns="2">
      {OPTIMISTIC_STRATEGIES.map((strategy) => (
        <Column key={strategy} trace={traces[strategy]} time={time} />
      ))}
    </div>
  </div>
);
