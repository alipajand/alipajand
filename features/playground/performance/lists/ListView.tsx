import { formatCount } from "data/performanceLab/lab";
import { LIST_COPY, LIST_STRATEGY_LABELS } from "data/performanceLab/lists";
import { ListHeader, ListRow } from "features/playground/performance/lists/ListRows";
import { createRecords } from "features/playground/performance/model/dataset";
import {
  expectedListNodes,
  isAllowed,
  LIST_SIZES,
  LIST_STRATEGIES,
  renderedRows,
} from "features/playground/performance/model/virtualization";
import styles from "features/playground/performance/Performance.module.css";
import { TableScroll } from "features/playground/performance/viz/Tables";

const PREVIEW_ROWS = 8;

export const ListModelTable = () => (
  <TableScroll caption={LIST_COPY.modelCaption} captionId="list-model-caption">
    <thead>
      <tr>
        <th scope="col">{LIST_COPY.modelHeaders.rows}</th>
        {LIST_STRATEGIES.map((strategy) => (
          <th key={strategy} scope="col">
            {LIST_STRATEGY_LABELS[strategy]}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {LIST_SIZES.map((size) => (
        <tr key={size}>
          <th scope="row" className={styles.number}>
            {formatCount(size)}
          </th>
          {LIST_STRATEGIES.map((strategy) => (
            <td key={strategy} className={styles.number}>
              {isAllowed(strategy, size)
                ? `${formatCount(renderedRows(strategy, size))} rows · ${formatCount(expectedListNodes(strategy, size))} elements`
                : LIST_COPY.refused}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </TableScroll>
);

/** The first rows of the dataset, as the server renders them before any strategy is chosen. */
export const ListPreview = () => {
  const records = createRecords(PREVIEW_ROWS);
  const label = LIST_COPY.listLabel(formatCount(PREVIEW_ROWS));
  return (
    <div className={styles.stack}>
      <p className={styles.note}>{LIST_COPY.previewCaption}</p>
      <div className={styles.listStatic} role="region" aria-label={label} tabIndex={0}>
        <div
          role="table"
          aria-label={label}
          aria-rowcount={PREVIEW_ROWS + 1}
          className={styles.listTable}
        >
          <ListHeader />
          <div role="rowgroup">
            {records.map((record) => (
              <ListRow key={record.id} record={record} highlight={false} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
