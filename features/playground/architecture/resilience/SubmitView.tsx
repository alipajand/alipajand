import {
  SUBMIT_COPY,
  SUBMIT_EVENT_TEXT,
  SUBMIT_GUARD_LABELS,
} from "data/architectureLab/resilience";
import styles from "features/playground/architecture/Architecture.module.css";
import {
  SUBMIT_GUARDS,
  type SubmitGuard,
  type SubmitTrace,
} from "features/playground/architecture/model/submit";
import { EventLog } from "features/playground/architecture/viz/EventLog";

interface SubmitViewProps {
  traces: Record<SubmitGuard, SubmitTrace>;
  /** Show events up to this time. */
  time: number;
}

export const SubmitView = ({ traces, time }: SubmitViewProps) => (
  <div className={styles.screens} data-columns="3">
    {SUBMIT_GUARDS.map((guard) => {
      const events = traces[guard].events.filter((event) => event.time <= time);
      const orders = events.filter((event) => event.kind === "create").length;
      const finished = time >= (traces[guard].events.at(-1)?.time ?? 0);
      const wrong = orders > 1;
      return (
        <section
          key={guard}
          className={styles.screen}
          data-wrong={finished && wrong ? "" : undefined}
          aria-labelledby={`submit-${guard}`}
        >
          <h4 id={`submit-${guard}`} className={styles.screenTitle}>
            {SUBMIT_GUARD_LABELS[guard]}
          </h4>
          <p className={styles.big}>{SUBMIT_COPY.orders(orders)}</p>
          {finished ? (
            <p className={styles.verdict} data-tone={wrong ? "warning" : "ok"}>
              {wrong ? SUBMIT_COPY.duplicate(orders) : SUBMIT_COPY.ok}
            </p>
          ) : null}
          <EventLog
            name={`submit-${guard}`}
            title={SUBMIT_COPY.eventsTitle(SUBMIT_GUARD_LABELS[guard])}
            entries={events.map((event, index) => ({
              id: index,
              time: `${(event.time / 1000).toFixed(2)} s`,
              text: SUBMIT_EVENT_TEXT[event.kind](event),
              tone:
                event.kind === "create" && (event.order ?? 0) > 1
                  ? "warning"
                  : event.kind === "replay" || event.kind === "ignored"
                    ? "ok"
                    : undefined,
            }))}
          />
        </section>
      );
    })}
  </div>
);
