import type { CSSProperties, ReactNode } from "react";

import { formatMs, STATS_HEADERS, STATS_NOTE } from "data/performanceLab/lab";
import type { Summary } from "features/playground/performance/model/stats";
import styles from "features/playground/performance/Performance.module.css";

/** A table in a keyboard-reachable scroller, since narrow screens may need to scroll it. */
export const TableScroll = ({
  caption,
  captionId,
  children,
}: {
  caption: string;
  captionId: string;
  children: ReactNode;
}) => (
  <div className={styles.tableScroll} role="region" aria-labelledby={captionId} tabIndex={0}>
    <table className={styles.table}>
      <caption id={captionId} className={styles.caption}>
        {caption}
      </caption>
      {children}
    </table>
  </div>
);

export interface StatsRow {
  label: string;
  summary: Summary | null;
  /** Shown in place of the numbers when there is no summary, or after the label. */
  note?: string;
}

export const StatsTable = ({
  id,
  caption,
  rows,
  showNote = true,
}: {
  id: string;
  caption: string;
  rows: readonly StatsRow[];
  showNote?: boolean;
}) => (
  <div className={styles.stack}>
    <TableScroll caption={caption} captionId={`${id}-caption`}>
      <thead>
        <tr>
          <th scope="col">{STATS_HEADERS.run}</th>
          <th scope="col">{STATS_HEADERS.count}</th>
          <th scope="col">{STATS_HEADERS.median}</th>
          <th scope="col">{STATS_HEADERS.p95}</th>
          <th scope="col">{STATS_HEADERS.min}</th>
          <th scope="col">{STATS_HEADERS.max}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            <th scope="row">
              {row.label}
              {row.note && row.summary ? <span className={styles.rowNote}>{row.note}</span> : null}
            </th>
            {row.summary ? (
              <>
                <td className={styles.number}>{row.summary.count}</td>
                <td className={styles.number}>{formatMs(row.summary.median)}</td>
                <td className={styles.number}>{formatMs(row.summary.p95)}</td>
                <td className={styles.number}>{formatMs(row.summary.min)}</td>
                <td className={styles.number}>{formatMs(row.summary.max)}</td>
              </>
            ) : (
              <td colSpan={5}>{row.note}</td>
            )}
          </tr>
        ))}
      </tbody>
    </TableScroll>
    {showNote ? <p className={styles.note}>{STATS_NOTE}</p> : null}
  </div>
);

export interface BarRow {
  label: string;
  value: number;
  text: string;
}

/**
 * Comparison bars as a table: each row's number is text, so the bar only repeats what a screen
 * reader already hears and the table needs no separate alternative.
 */
export const CompareBars = ({
  id,
  caption,
  headers,
  rows,
}: {
  id: string;
  caption: string;
  headers: { label: string; value: string };
  rows: readonly BarRow[];
}) => {
  const max = Math.max(...rows.map((row) => row.value), 0);
  return (
    <TableScroll caption={caption} captionId={`${id}-caption`}>
      <thead>
        <tr>
          <th scope="col">{headers.label}</th>
          <th scope="col">{headers.value}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            <th scope="row" className={styles.barLabel}>
              {row.label}
            </th>
            <td className={styles.barCell}>
              <span
                className={styles.bar}
                aria-hidden="true"
                style={
                  { "--share": max > 0 ? `${(row.value / max) * 100}%` : "0%" } as CSSProperties
                }
              />
              <span className={styles.number}>{row.text}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </TableScroll>
  );
};
