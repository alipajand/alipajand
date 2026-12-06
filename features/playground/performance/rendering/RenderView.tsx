import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { RENDER_COPY, RENDER_VARIANT_LABELS } from "data/performanceLab/rendering";
import {
  CELL_COUNT,
  predictRenders,
  RENDER_VARIANTS,
} from "features/playground/performance/model/renders";
import styles from "features/playground/performance/Performance.module.css";
import { TableScroll } from "features/playground/performance/viz/Tables";

export const PredictionTable = () => (
  <TableScroll caption={RENDER_COPY.predictionCaption} captionId="render-prediction-caption">
    <thead>
      <tr>
        <th scope="col">{RENDER_COPY.predictionHeaders.variant}</th>
        <th scope="col">{RENDER_COPY.predictionHeaders.parent}</th>
        <th scope="col">{RENDER_COPY.predictionHeaders.item}</th>
      </tr>
    </thead>
    <tbody>
      {RENDER_VARIANTS.map((variant) => {
        const parent = predictRenders(variant, "parent");
        const item = predictRenders(variant, "item");
        return (
          <tr key={variant}>
            <th scope="row">{RENDER_VARIANT_LABELS[variant]}</th>
            <td className={styles.number}>
              {RENDER_COPY.cell(parent.board, parent.cells, parent.summary)}
            </td>
            <td className={styles.number}>
              {RENDER_COPY.cell(item.board, item.cells, item.summary)}
            </td>
          </tr>
        );
      })}
    </tbody>
  </TableScroll>
);

/** The board before anything has committed twice: every cell at its first render. */
export const StaticBoard = () => (
  <div className={styles.board}>
    <ol className={styles.cells} aria-label={RENDER_COPY.gridLabel}>
      {Array.from({ length: CELL_COUNT }, (_, id) => {
        const done = id % 3 === 0;
        return (
          <li key={id} className={styles.cellItem}>
            <span className={styles.cell} data-done={done ? "" : undefined}>
              <VisuallyHidden>{RENDER_COPY.cellName(id, done)}</VisuallyHidden>
              <span>1</span>
            </span>
          </li>
        );
      })}
    </ol>
    <p className={styles.boardSummary}>
      {RENDER_COPY.summaryText(Math.ceil(CELL_COUNT / 3), CELL_COUNT)}
    </p>
  </div>
);
