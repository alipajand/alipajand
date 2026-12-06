import styles from "features/playground/ai/Ai.module.css";

export interface LogEntry {
  id: string | number;
  time?: string;
  text: string;
  tone?: "warning";
}

interface LogProps {
  /** Distinguishes several logs on one page. */
  name: string;
  title: string;
  empty: string;
  entries: readonly LogEntry[];
}

/** A scrollable, keyboard-reachable log; it is not a live region, the lab announcer is. */
export const Log = ({ name, title, empty, entries }: LogProps) => (
  <div className={styles.log}>
    <p className={styles.panelTitle} id={`${name}-log`}>
      {title}
    </p>
    <div
      className={`${styles.code} ${styles.scroll} ${styles.pinEnd}`}
      role="region"
      aria-labelledby={`${name}-log`}
      tabIndex={0}
    >
      {entries.length === 0 ? (
        <p className={styles.mute}>{empty}</p>
      ) : (
        <ol className={styles.logList}>
          {entries.map((entry) => (
            <li key={entry.id} data-tone={entry.tone}>
              {entry.time ? <span className={styles.logTime}>{entry.time}</span> : null}
              {entry.text}
            </li>
          ))}
        </ol>
      )}
    </div>
  </div>
);
