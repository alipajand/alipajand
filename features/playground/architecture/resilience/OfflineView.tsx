import { CLOCK_LABELS } from "data/architectureLab/lab";
import { OFFLINE_COPY, OFFLINE_EVENT_TEXT } from "data/architectureLab/resilience";
import styles from "features/playground/architecture/Architecture.module.css";
import type { OutboxSnapshot } from "features/playground/architecture/model/outbox";
import { EventLog } from "features/playground/architecture/viz/EventLog";

export const OfflineView = ({ snapshot }: { snapshot: OutboxSnapshot }) => {
  const labelOf = (operation: number | null) =>
    snapshot.operations.find((entry) => entry.id === operation)?.label ?? "";
  const queued = snapshot.operations.filter((operation) => operation.status !== "done").length;
  return (
    <div className={styles.stack}>
      {snapshot.online ? null : (
        <p className={styles.verdict} data-tone="warning">
          {OFFLINE_COPY.offlineNotice}
        </p>
      )}
      <div className={styles.screens} data-columns="2">
        <section className={styles.screen} aria-labelledby="offline-visible">
          <h4 id="offline-visible" className={styles.screenTitle}>
            {OFFLINE_COPY.listTitle}
          </h4>
          {snapshot.visible.length === 0 ? (
            <p className={styles.mute}>{OFFLINE_COPY.empty}</p>
          ) : (
            <ul className={styles.facts}>
              {snapshot.visible.map((item, index) => (
                <li key={`${item.label}-${index}`}>
                  {item.label}
                  {item.pending ? <span className={styles.tag}>{OFFLINE_COPY.pending}</span> : null}
                </li>
              ))}
            </ul>
          )}
          <p className={styles.mute}>{OFFLINE_COPY.outbox(queued)}</p>
        </section>
        <section
          className={styles.screen}
          aria-labelledby="offline-server"
          data-wrong={snapshot.duplicates ? "" : undefined}
        >
          <h4 id="offline-server" className={styles.screenTitle}>
            {OFFLINE_COPY.serverTitle}
          </h4>
          {snapshot.server.length === 0 ? (
            <p className={styles.mute}>{OFFLINE_COPY.empty}</p>
          ) : (
            <ul className={styles.facts}>
              {snapshot.server.map((item) => (
                <li key={item.id}>{item.label}</li>
              ))}
            </ul>
          )}
          <p className={styles.verdict} data-tone={snapshot.duplicates ? "warning" : undefined}>
            {OFFLINE_COPY.duplicates(snapshot.duplicates)}
          </p>
          <p className={styles.mute}>{CLOCK_LABELS.time(snapshot.time)}</p>
        </section>
      </div>
      <EventLog
        name="offline"
        entries={snapshot.events.map((event) => ({
          id: event.step,
          time: `${(event.time / 1000).toFixed(1)} s`,
          text: OFFLINE_EVENT_TEXT[event.kind](labelOf(event.operation)),
          tone:
            event.kind === "reply-lost" || event.kind === "request-lost"
              ? "warning"
              : event.kind === "duplicate-ignored"
                ? "ok"
                : undefined,
        }))}
      />
    </div>
  );
};
