import type { KeyboardEvent, ReactNode, Ref } from "react";

import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import {
  BUCKET_LABELS,
  HEATMAP_COPY,
  HEATMAP_EXPERIMENT,
  WEEKDAY_LABELS,
  WEEKDAY_SHORT,
} from "data/visualizationLab/distribution";
import { formatNumber } from "data/visualizationLab/lab";
import type { Cell } from "features/playground/visualization/model/explore";
import {
  type BucketHours,
  bucketHours,
  type HourlyMatrix,
  matrixPeak,
  matrixTotal,
  type RowOrder,
  rowOrder,
  shadeOf,
  shadeThresholds,
} from "features/playground/visualization/model/heatmap";
import styles from "features/playground/visualization/Visualization.module.css";
import { ChartFigure, ChartTable } from "features/playground/visualization/viz/figure";

const ID = HEATMAP_EXPERIMENT.id;
const SHADES = 7;

export interface HeatmapSettings {
  bucket: BucketHours;
  order: RowOrder;
  values: boolean;
}

export const HEATMAP_DEFAULTS: HeatmapSettings = { bucket: "1", order: "weekday", values: false };

export interface HeatmapModel {
  matrix: HourlyMatrix;
  rows: number[];
  size: number;
  thresholds: number[];
}

export const heatmapModel = (hourly: HourlyMatrix, settings: HeatmapSettings): HeatmapModel => {
  const size = Number(settings.bucket);
  const matrix = bucketHours(hourly, size);
  return {
    matrix,
    rows: rowOrder(matrix, settings.order),
    size,
    thresholds: shadeThresholds(matrix, SHADES),
  };
};

export const heatmapSummary = (model: HeatmapModel): string => {
  const peak = matrixPeak(model.matrix);
  const totals = model.matrix.map((row) =>
    row.reduce<number>((sum, value) => sum + (value ?? 0), 0)
  );
  const busiest = totals.indexOf(Math.max(...totals));
  const quietest = totals.indexOf(Math.min(...totals));
  return HEATMAP_COPY.summary(
    matrixTotal(model.matrix),
    peak
      ? {
          day: WEEKDAY_LABELS[peak.row],
          hours: HEATMAP_COPY.hours(peak.column * model.size, model.size),
          value: peak.value,
        }
      : null,
    WEEKDAY_LABELS[busiest],
    WEEKDAY_LABELS[quietest],
    model.matrix.flat().filter((value) => value === null).length
  );
};

export const heatmapCsv = (model: HeatmapModel) =>
  model.rows.flatMap((day) =>
    model.matrix[day].map((value, column) => [
      WEEKDAY_LABELS[day],
      HEATMAP_COPY.hours(column * model.size, model.size),
      value,
    ])
  );

interface GridControl {
  active: Cell;
  onKeyDown: (event: KeyboardEvent<HTMLTableElement>) => void;
  onCell: (cell: Cell) => void;
  tableRef: Ref<HTMLTableElement>;
}

interface HeatmapViewProps {
  model: HeatmapModel;
  settings: HeatmapSettings;
  /** Present once the island has loaded: the table becomes an ARIA grid with one tab stop. */
  grid?: GridControl;
  controls?: ReactNode;
  tableActions?: ReactNode;
}

export const HeatmapView = ({
  model,
  settings,
  grid,
  controls,
  tableActions,
}: HeatmapViewProps) => {
  const ranges = model.thresholds.map((threshold, index) => [
    index === 0 ? 0 : model.thresholds[index - 1],
    threshold - 1,
  ]);
  ranges.push([
    model.thresholds[model.thresholds.length - 1] ?? 0,
    Math.max(0, ...model.matrix.flat().map((value) => value ?? 0)),
  ]);
  const columns = model.matrix[0]?.length ?? 0;

  return (
    <div className={styles.stack}>
      {controls}
      <ChartFigure
        id={ID}
        title={HEATMAP_EXPERIMENT.title}
        summary={heatmapSummary(model)}
        meta={HEATMAP_COPY.meta(BUCKET_LABELS[settings.bucket])}
        legend={
          <ul className={styles.legend} aria-label={HEATMAP_COPY.legend}>
            {ranges.map(([from, to], index) => (
              <li key={index}>
                <span
                  className={`${styles.heatSwatch} ${styles[`shade${index}` as "shade0"]}`}
                  aria-hidden="true"
                />
                {HEATMAP_COPY.range(from, to)}
              </li>
            ))}
            <li>
              <span className={`${styles.heatSwatch} ${styles.heatEmpty}`} aria-hidden="true" />
              {HEATMAP_COPY.noData}
            </li>
          </ul>
        }
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={HEATMAP_COPY.tableCaption}
            columns={HEATMAP_COPY.headers.map((header, index) => ({ header, numeric: index > 1 }))}
            rows={heatmapCsv(model).map(([day, hours, value]) => [
              String(day),
              String(hours),
              value === null ? HEATMAP_COPY.noData : formatNumber(Number(value)),
            ])}
          />
        }
        tableActions={tableActions}
      >
        <div
          className={styles.tableScroll}
          role="region"
          aria-labelledby={`${ID}-grid-caption`}
          tabIndex={grid ? undefined : 0}
        >
          <table
            ref={grid?.tableRef}
            className={styles.heatmap}
            role={grid ? "grid" : undefined}
            aria-labelledby={`${ID}-grid-caption`}
            aria-describedby={`${ID}-summary`}
            onKeyDown={grid?.onKeyDown}
            data-values={settings.values ? "" : undefined}
          >
            <caption id={`${ID}-grid-caption`} className={styles.caption}>
              {HEATMAP_COPY.grid}
            </caption>
            <thead>
              <tr>
                <td />
                {Array.from({ length: columns }, (_, column) => (
                  <th key={column} scope="col">
                    <span aria-hidden="true">{String(column * model.size).padStart(2, "0")}</span>
                    <VisuallyHidden>
                      {HEATMAP_COPY.hours(column * model.size, model.size)}
                    </VisuallyHidden>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {model.rows.map((day, row) => (
                <tr key={day}>
                  <th scope="row">
                    <span aria-hidden="true">{WEEKDAY_SHORT[day]}</span>
                    <VisuallyHidden>{WEEKDAY_LABELS[day]}</VisuallyHidden>
                  </th>
                  {model.matrix[day].map((value, column) => {
                    const active = grid && grid.active.row === row && grid.active.column === column;
                    const shade = value === null ? null : shadeOf(value, model.thresholds);
                    return (
                      <td
                        key={column}
                        role={grid ? "gridcell" : undefined}
                        tabIndex={grid ? (active ? 0 : -1) : undefined}
                        data-cell={`${row}-${column}`}
                        className={`${styles.heatCell} ${shade === null ? styles.heatEmpty : styles[`shade${shade}` as "shade0"]}`}
                        onClick={grid ? () => grid.onCell({ row, column }) : undefined}
                        onFocus={grid ? () => grid.onCell({ row, column }) : undefined}
                      >
                        {value === null ? (
                          <VisuallyHidden>{HEATMAP_COPY.noData}</VisuallyHidden>
                        ) : settings.values ? (
                          <span className={styles.heatValue}>{formatNumber(value)}</span>
                        ) : (
                          <VisuallyHidden>{formatNumber(value)}</VisuallyHidden>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartFigure>
    </div>
  );
};
