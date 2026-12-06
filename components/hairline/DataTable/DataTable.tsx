"use client";

import { type FocusEvent, type ReactNode, useId, useState } from "react";

import styles from "components/hairline/DataTable/DataTable.module.css";
import {
  nextSort,
  type SortDirection,
  type SortState,
  sortRows,
} from "components/hairline/DataTable/sortRows";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { tableSortedBy } from "data/pageChrome";

type ColumnKey<Row> = Extract<keyof Row, string>;

export interface DataTableColumn<Row> {
  key: ColumnKey<Row>;
  header: string;
  /** end: numbers and dates, so digits line up. */
  align?: "start" | "end";
  sortable?: boolean;
  /** Custom cell content. Defaults to the row's value for `key`. */
  cell?: (row: Row) => ReactNode;
}

export interface DataTableProps<Row> {
  /** Names the table; screen readers read it on entering. */
  caption: string;
  hideCaption?: boolean;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  /** The field that identifies a row. */
  rowKey: ColumnKey<Row>;
  /** Controlled sort. Pass `onSortChange` with it. */
  sort?: SortState<ColumnKey<Row>> | null;
  defaultSort?: SortState<ColumnKey<Row>> | null;
  onSortChange?: (sort: SortState<ColumnKey<Row>>) => void;
  /** Shown in place of the body when there are no rows, such as an EmptyState. */
  empty?: ReactNode;
  size?: "sm" | "md";
  className?: string;
}

const SortMark = ({ direction }: { direction?: SortDirection }) => (
  <svg viewBox="0 0 8 12" className={styles.indicator} aria-hidden="true" focusable="false">
    <path d="M1 4.5 4 1.5l3 3" data-on={direction !== "descending" ? "" : undefined} />
    <path d="M1 7.5l3 3 3-3" data-on={direction !== "ascending" ? "" : undefined} />
  </svg>
);

// Chrome leaves a focused control in place when any sliver of it shows inside a scrolling box,
// so a sort button at the clipped edge could take focus while almost entirely hidden.
const revealFocused = (event: FocusEvent<HTMLDivElement>) => {
  const scroller = event.currentTarget;
  if (event.target === scroller) return;
  const box = event.target.getBoundingClientRect();
  const left = scroller.getBoundingClientRect().left + scroller.clientLeft;
  const right = left + scroller.clientWidth;
  if (box.left < left) scroller.scrollLeft -= left - box.left;
  else if (box.right > right) scroller.scrollLeft += Math.min(box.right - right, box.left - left);
};

/**
 * A real <table> with a caption, column headers and optional sorting. Sortable headers are
 * buttons, the sorted column carries aria-sort, and the caption says how the rows are ordered.
 * Wide tables scroll inside a focusable region instead of widening the page.
 */
export const DataTable = <Row,>({
  caption,
  hideCaption = false,
  columns,
  rows,
  rowKey,
  sort,
  defaultSort = null,
  onSortChange,
  empty,
  size = "md",
  className,
}: DataTableProps<Row>) => {
  const id = useId();
  const [own, setOwn] = useState<SortState<ColumnKey<Row>> | null>(defaultSort);
  const active = sort === undefined ? own : sort;
  const sorted = sortRows(rows, active);
  const sortedColumn = columns.find((column) => column.key === active?.key);

  const toggle = (key: ColumnKey<Row>) => {
    const next = nextSort(active, key);
    if (sort === undefined) setOwn(next);
    onSortChange?.(next);
  };

  return (
    <div
      className={[styles.scroller, className ?? ""].join(" ").trim()}
      role="region"
      aria-labelledby={`${id}-caption`}
      tabIndex={0}
      onFocus={revealFocused}
    >
      <table className={[styles.table, size === "sm" ? styles.sm : ""].join(" ").trim()}>
        <caption
          id={`${id}-caption`}
          className={hideCaption ? styles.hiddenCaption : styles.caption}
        >
          {caption}
          {active && sortedColumn ? (
            <VisuallyHidden>{tableSortedBy(sortedColumn.header, active.direction)}</VisuallyHidden>
          ) : null}
        </caption>
        <thead>
          <tr>
            {columns.map((column) => {
              const direction = active?.key === column.key ? active.direction : undefined;
              return (
                <th
                  key={column.key}
                  scope="col"
                  className={column.align === "end" ? styles.end : undefined}
                  aria-sort={direction}
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      className={styles.sort}
                      onClick={() => toggle(column.key)}
                    >
                      {column.header}
                      <SortMark direction={direction} />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && empty ? (
            <tr>
              <td colSpan={columns.length}>{empty}</td>
            </tr>
          ) : (
            sorted.map((row) => (
              <tr key={String(row[rowKey])}>
                {columns.map((column) => (
                  <td key={column.key} className={column.align === "end" ? styles.end : undefined}>
                    {column.cell ? column.cell(row) : String(row[column.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};
