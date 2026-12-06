import { EVENT_LOG_EMPTY, EVENT_LOG_TITLE } from "data/architectureLab/lab";
import styles from "features/playground/architecture/viz/Viz.module.css";

export interface EventLogEntry {
  id: string | number;
  time?: string;
  text: string;
  /** Marks entries that show the bug or the guard in action. */
  tone?: "warning" | "ok";
}

interface EventLogProps {
  entries: readonly EventLogEntry[];
  title?: string;
  /** Distinguishes several logs on one page. */
  name: string;
}

/**
 * A scrolling log that stays pinned to its newest entry without script: the column runs in
 * reverse, so the browser keeps the end in view as entries are added.
 */
export const EventLog = ({ entries, title = EVENT_LOG_TITLE, name }: EventLogProps) => (
  <div className={styles.log}>
    <p className={styles.logTitle} id={`${name}-log-title`}>
      {title}
    </p>
    <div
      className={styles.logScroll}
      role="region"
      aria-labelledby={`${name}-log-title`}
      tabIndex={0}
    >
      {entries.length === 0 ? (
        <p className={styles.logEmpty}>{EVENT_LOG_EMPTY}</p>
      ) : (
        <ol className={styles.logList}>
          {entries.map((entry) => (
            <li key={entry.id} data-tone={entry.tone}>
              {entry.time ? <span className={styles.logTime}>{entry.time}</span> : null}
              <span>{entry.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  </div>
);
