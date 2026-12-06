import type { CSSProperties } from "react";

import { LIST_COPY } from "data/performanceLab/lists";
import { formatAmount, type PerfRecord } from "features/playground/performance/model/dataset";
import { ROW_HEIGHT } from "features/playground/performance/model/virtualization";
import styles from "features/playground/performance/Performance.module.css";

/** Highlighting large amounts is the value every rendered row reads in the update test. */
const LARGE_AMOUNT_CENTS = 1_000_000;

/**
 * Exactly NODES_PER_ROW elements per row, a row and four cells with text only, so the element
 * count the lab measures can be checked against the model.
 */
export const ListRow = ({
  record,
  highlight,
  offset,
}: {
  record: PerfRecord;
  highlight: boolean;
  /** Absolute position in a windowed list; omitted in normal flow. */
  offset?: number;
}) => (
  <div
    role="row"
    aria-rowindex={record.id + 1}
    className={styles.listRow}
    data-highlight={highlight && record.amountCents >= LARGE_AMOUNT_CENTS ? "" : undefined}
    style={offset === undefined ? undefined : ({ "--offset": `${offset}px` } as CSSProperties)}
  >
    <span role="cell" className={styles.number}>
      {record.id}
    </span>
    <span role="cell">{record.title}</span>
    <span role="cell">{record.vendor}</span>
    <span role="cell" className={styles.number}>
      {formatAmount(record.amountCents)}
    </span>
  </div>
);

export const ListHeader = () => (
  <div role="rowgroup" className={styles.listHead}>
    <div role="row" aria-rowindex={1} className={styles.listRow}>
      <span role="columnheader">{LIST_COPY.columns.id}</span>
      <span role="columnheader">{LIST_COPY.columns.title}</span>
      <span role="columnheader">{LIST_COPY.columns.vendor}</span>
      <span role="columnheader">{LIST_COPY.columns.amount}</span>
    </div>
  </div>
);

export const rowOffset = (index: number) => index * ROW_HEIGHT;
