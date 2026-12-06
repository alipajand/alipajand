import type { ReactNode } from "react";

import { EvidenceBadge } from "components/hairline/Badge/Badge";
import tableStyles from "components/hairline/DataTable/DataTable.module.css";
import styles from "features/quality/Quality.module.css";
import type { EvidenceKind } from "data/evidence";

export interface QualityColumn {
  header: string;
  align?: "start" | "end";
}

export interface QualityRow {
  key: string;
  /** The first cell names the row and is rendered as its header. */
  cells: readonly ReactNode[];
}

interface QualityTableProps {
  id: string;
  caption: string;
  evidence: EvidenceKind;
  source: string;
  columns: readonly QualityColumn[];
  rows: readonly QualityRow[];
  note?: ReactNode;
}

/** A static table: the server renders every row, wide tables scroll inside a focusable region. */
export const QualityTable = ({
  id,
  caption,
  evidence,
  source,
  columns,
  rows,
  note,
}: QualityTableProps) => {
  const align = (index: number) =>
    columns[index]?.align === "end" ? `${tableStyles.end} ${styles.figureCell}` : undefined;

  return (
    <div className={styles.figure}>
      <div
        className={`${tableStyles.scroller} ${styles.scroller}`}
        role="region"
        aria-labelledby={`${id}-caption`}
        tabIndex={0}
      >
        <table className={`${tableStyles.table} ${styles.table}`} id={id}>
          <caption id={`${id}-caption`} className={`${tableStyles.caption} ${styles.tableCaption}`}>
            <span>{caption}</span> <EvidenceBadge kind={evidence} source={source} />
          </caption>
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th key={column.header} scope="col" className={align(index)}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                {row.cells.map((cell, index) =>
                  index === 0 ? (
                    <th key={index} scope="row" className={align(index)}>
                      {cell}
                    </th>
                  ) : (
                    <td key={index} className={align(index)}>
                      {cell}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note ? <p className={styles.figureNote}>{note}</p> : null}
    </div>
  );
};
