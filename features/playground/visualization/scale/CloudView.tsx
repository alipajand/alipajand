import type { ReactNode } from "react";

import {
  CLOUD_COPY,
  CLOUD_EXPERIMENT,
  type CloudSize,
  CLUSTER_LABELS,
} from "data/visualizationLab/scale";
import { formatNumber, formatPercent } from "data/visualizationLab/lab";
import { shadeOf } from "features/playground/visualization/model/heatmap";
import type { ClusterSummary } from "features/playground/visualization/model/pointCloud";
import styles from "features/playground/visualization/Visualization.module.css";
import { ChartFigure, ChartTable, Plot } from "features/playground/visualization/viz/figure";

export const CLOUD_HEIGHT = 420;
export const CLOUD_MARGIN = { top: 10, right: 12, bottom: 26, left: 40 };
export const CLOUD_DEFAULTS: { size: CloudSize } = { size: "50000" };
export const GRID_COLUMNS = 40;
export const GRID_ROWS = 24;
const ID = CLOUD_EXPERIMENT.id;
const SHADES = 7;

export const cloudSummary = (total: number, clusters: readonly ClusterSummary[]) =>
  CLOUD_COPY.summary(
    total,
    clusters.map((cluster) => ({ label: CLUSTER_LABELS[cluster.cluster], share: cluster.share }))
  );

export const densityCsv = (grid: readonly (readonly number[])[]) =>
  grid.flatMap((row, rowIndex) =>
    row.map((count, column) => [
      (column * 100) / GRID_COLUMNS,
      ((column + 1) * 100) / GRID_COLUMNS,
      100 - ((rowIndex + 1) * 100) / GRID_ROWS,
      100 - (rowIndex * 100) / GRID_ROWS,
      count,
    ])
  );

/**
 * The server's drawing: counts per grid cell, shaded by equal-width steps from zero. Each shade is
 * one path of cells rather than a rectangle per cell, which keeps the page's HTML small.
 */
export const DensityGrid = ({
  grid,
  width,
}: {
  grid: readonly (readonly number[])[];
  width: number;
}) => {
  const peak = Math.max(1, ...grid.flat());
  const thresholds = Array.from({ length: SHADES - 1 }, (_, index) =>
    Math.ceil((peak * (index + 1)) / SHADES)
  );
  const cellWidth = width / GRID_COLUMNS;
  const cellHeight = CLOUD_HEIGHT / GRID_ROWS;
  const paths = Array.from({ length: SHADES }, () => [] as string[]);
  grid.forEach((row, rowIndex) =>
    row.forEach((count, column) => {
      if (!count) return;
      paths[shadeOf(count, thresholds)].push(
        `M${column * cellWidth} ${rowIndex * cellHeight}h${cellWidth}v${cellHeight}h${-cellWidth}z`
      );
    })
  );
  return (
    <Plot id={ID} width={width} height={CLOUD_HEIGHT}>
      {paths.map((cells, shade) =>
        cells.length ? (
          <path
            key={shade}
            className={`${styles.densityCell} ${styles[`shade${shade}` as "shade0"]}`}
            d={cells.join("")}
          />
        ) : null
      )}
    </Plot>
  );
};

interface CloudViewProps {
  total: number;
  clusters: readonly ClusterSummary[];
  /** The drawing: the density grid on the server, the canvas once loaded. */
  children: ReactNode;
  controls?: ReactNode;
  readout?: ReactNode;
  tableActions?: ReactNode;
}

export const CloudView = ({
  total,
  clusters,
  children,
  controls,
  readout,
  tableActions,
}: CloudViewProps) => (
  <div className={styles.stack}>
    {controls}
    <ChartFigure
      id={ID}
      title={CLOUD_EXPERIMENT.title}
      summary={cloudSummary(total, clusters)}
      meta={CLOUD_COPY.meta(total)}
      table={
        <ChartTable
          id={`${ID}-table`}
          caption={CLOUD_COPY.tableCaption}
          columns={CLOUD_COPY.headers.map((header, index) => ({ header, numeric: index > 0 }))}
          rows={clusters.map((cluster) => [
            CLUSTER_LABELS[cluster.cluster],
            formatNumber(cluster.count),
            formatPercent(cluster.share),
            `${formatNumber(cluster.x, 1)}, ${formatNumber(cluster.y, 1)}`,
          ])}
        />
      }
      tableActions={tableActions}
    >
      <div className={styles.stack}>
        {children}
        {readout}
      </div>
    </ChartFigure>
  </div>
);
