import type { ReactNode } from "react";

import {
  SCATTER_COPY,
  SCATTER_EXPERIMENT,
  SCATTER_GROUP_LABELS,
  type ScatterNoise,
} from "data/visualizationLab/distribution";
import { formatNumber } from "data/visualizationLab/lab";
import {
  inRange,
  leastSquares,
  type Range,
  SCATTER_GROUPS,
  type ScatterFrame,
  type ScatterGroup,
  type ScatterPoint,
} from "features/playground/visualization/model/distribution";
import { niceDomain, numericScale } from "features/playground/visualization/model/scales";
import styles from "features/playground/visualization/Visualization.module.css";
import {
  AxisBottom,
  AxisLeft,
  ChartFigure,
  ChartTable,
  type Margin,
  Marker,
  Plot,
  seriesClass,
} from "features/playground/visualization/viz/figure";
import { chartSeriesStyle } from "utils/theme/palette";

export const SCATTER_HEIGHT = 340;
export const SCATTER_MARGIN: Margin = { top: 26, right: 20, bottom: 72, left: 52 };
/** The strip under the x axis that holds the brush. */
export const BRUSH_TOP = 46;
export const BRUSH_HEIGHT = 22;
const ID = SCATTER_EXPERIMENT.id;
export const GROUP_INDEX: Record<ScatterGroup, number> = { a: 0, b: 1, c: 2 };

export interface ScatterSettings {
  noise: ScatterNoise;
  outliers: boolean;
  fit: boolean;
  range: Range;
}

export const SCATTER_DEFAULTS: ScatterSettings = {
  noise: "medium",
  outliers: false,
  fit: true,
  range: { from: 600, to: 1_200 },
};

export const pointText = (point: ScatterPoint) =>
  SCATTER_COPY.point(point.id, SCATTER_GROUP_LABELS[point.group], point.x, point.y, point.outlier);

export const scatterSummary = (points: readonly ScatterPoint[], outliers: boolean) => {
  const fit = leastSquares(points);
  return SCATTER_COPY.summary(points.length, fit?.r ?? null, fit?.slope ?? null, outliers);
};

export const selectionText = (points: readonly ScatterPoint[], range: Range) => {
  const chosen = inRange(points, range);
  return SCATTER_COPY.selection(
    chosen.length,
    Math.min(range.from, range.to),
    Math.max(range.from, range.to),
    chosen.length ? chosen.reduce((sum, point) => sum + point.y, 0) / chosen.length : null
  );
};

export const selectionCsv = (points: readonly ScatterPoint[], range: Range) =>
  byWeight(inRange(points, range)).map((point) => [
    point.id + 1,
    SCATTER_GROUP_LABELS[point.group],
    point.x,
    point.y,
    point.outlier ? "yes" : "no",
  ]);

export const byWeight = (points: readonly ScatterPoint[]) =>
  [...points].sort((a, b) => a.x - b.x || a.id - b.id);

export const scatterDomains = (frame: Pick<ScatterFrame, "xHigh" | "yHigh">) => ({
  x: niceDomain([0, frame.xHigh]),
  y: niceDomain([0, frame.yHigh]),
});

interface ScatterViewProps {
  points: readonly ScatterPoint[];
  settings: ScatterSettings;
  frame: ScatterFrame;
  width: number;
  cursor?: number | null;
  overlay?: ReactNode;
  brush?: ReactNode;
  controls?: ReactNode;
  tableActions?: ReactNode;
  selectionActions?: ReactNode;
}

export const ScatterView = ({
  points,
  settings,
  frame,
  width,
  cursor = null,
  overlay,
  brush,
  controls,
  tableActions,
  selectionActions,
}: ScatterViewProps) => {
  const margin = SCATTER_MARGIN;
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = SCATTER_HEIGHT - margin.top - margin.bottom;
  const domains = scatterDomains(frame);
  const x = numericScale("linear", domains.x, [0, plotWidth], false);
  const y = numericScale("linear", domains.y, [plotHeight, 0], false);
  const fit = leastSquares(points);
  const low = Math.min(settings.range.from, settings.range.to);
  const high = Math.max(settings.range.from, settings.range.to);
  const chosen = byWeight(inRange(points, settings.range));
  const fitAt = (value: number) => y(frame.intercept + frame.slope * value);
  const focused = cursor !== null ? byWeight(points)[cursor] : undefined;

  return (
    <div className={styles.stack}>
      {controls}
      <ChartFigure
        id={ID}
        title={SCATTER_EXPERIMENT.title}
        summary={scatterSummary(points, settings.outliers)}
        meta={SCATTER_COPY.meta(SCATTER_COPY.noiseLabels[settings.noise])}
        legend={
          <ul className={styles.legend} aria-label={SCATTER_COPY.groups}>
            {SCATTER_GROUPS.map((group) => (
              <li key={group}>
                <svg
                  className={styles.swatch}
                  viewBox="0 0 28 14"
                  aria-hidden="true"
                  focusable="false"
                >
                  <g className={seriesClass(GROUP_INDEX[group])}>
                    <Marker
                      shape={chartSeriesStyle(GROUP_INDEX[group]).marker}
                      x={14}
                      y={7}
                      size={4}
                      className={styles.seriesMarker}
                    />
                  </g>
                </svg>
                {SCATTER_GROUP_LABELS[group]}
              </li>
            ))}
          </ul>
        }
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={SCATTER_EXPERIMENT.title}
            columns={SCATTER_COPY.headers.map((header, index) => ({ header, numeric: index > 1 }))}
            rows={byWeight(points).map((point) => [
              `${point.id + 1}${point.outlier ? " (outlier)" : ""}`,
              SCATTER_GROUP_LABELS[point.group],
              formatNumber(point.x),
              formatNumber(point.y, 2),
            ])}
          />
        }
        tableActions={tableActions}
      >
        <p className={styles.status}>
          {fit ? SCATTER_COPY.fitText(fit.slope, fit.intercept, fit.r, fit.n) : ""}
        </p>
        <Plot
          id={ID}
          width={width}
          height={SCATTER_HEIGHT}
          overlay={
            <>
              {overlay}
              {brush}
            </>
          }
        >
          <clipPath id={`${ID}-clip`}>
            <rect x={0} y={0} width={plotWidth} height={plotHeight} />
          </clipPath>
          <g transform={`translate(${margin.left},${margin.top})`}>
            <rect
              className={styles.cursorBand}
              x={x(low)}
              width={Math.max(0, x(high) - x(low))}
              y={0}
              height={plotHeight}
            />
            <AxisLeft
              ticks={y.ticks(5).map((value) => ({
                value,
                position: y(value),
                label: formatNumber(value, value % 1 ? 1 : 0),
              }))}
              x={0}
              gridTo={plotWidth}
              label={SCATTER_COPY.axis}
            />
            <g clipPath={`url(#${ID}-clip)`}>
              {frame.points.map((point) => {
                const index = GROUP_INDEX[point.group];
                const inside = point.x >= low && point.x <= high;
                return (
                  <g
                    key={point.key}
                    className={`${seriesClass(index)} ${inside ? "" : styles.dimmed}`}
                    opacity={point.opacity}
                  >
                    <Marker
                      shape={chartSeriesStyle(index).marker}
                      x={x(point.x)}
                      y={y(point.y)}
                      size={point.outlier ? 5 : 3.2}
                      className={point.outlier ? styles.seriesOutline : styles.seriesMarker}
                    />
                  </g>
                );
              })}
              {frame.fit > 0 ? (
                <line
                  className={styles.stroke}
                  opacity={frame.fit}
                  strokeDasharray="6 4"
                  x1={0}
                  x2={plotWidth}
                  y1={fitAt(domains.x[0])}
                  y2={fitAt(domains.x[1])}
                />
              ) : null}
              {focused ? (
                <circle
                  className={styles.selected}
                  fill="none"
                  cx={x(focused.x)}
                  cy={y(focused.y)}
                  r={9}
                />
              ) : null}
            </g>
            <AxisBottom
              ticks={x.ticks(Math.max(3, Math.floor(plotWidth / 90))).map((value) => ({
                value,
                position: x(value),
                label: formatNumber(value),
              }))}
              y={plotHeight}
              x0={0}
              x1={plotWidth}
              label={SCATTER_COPY.xAxis}
            />
            <g aria-hidden="true">
              <rect
                className={styles.gapBand}
                x={0}
                y={plotHeight + BRUSH_TOP}
                width={plotWidth}
                height={BRUSH_HEIGHT}
              />
              {brush ? null : (
                <rect
                  className={styles.mark}
                  opacity={0.35}
                  x={x(low)}
                  y={plotHeight + BRUSH_TOP}
                  width={Math.max(0, x(high) - x(low))}
                  height={BRUSH_HEIGHT}
                />
              )}
            </g>
          </g>
        </Plot>
        <section className={styles.tableBlock} aria-labelledby={`${ID}-selection`}>
          <p id={`${ID}-selection`} className={styles.status}>
            {selectionText(points, settings.range)}
          </p>
          {selectionActions}
          <ChartTable
            id={`${ID}-selected`}
            caption={SCATTER_COPY.selectionCaption}
            columns={SCATTER_COPY.headers.map((header, index) => ({ header, numeric: index > 1 }))}
            rows={chosen.map((point) => [
              `${point.id + 1}${point.outlier ? " (outlier)" : ""}`,
              SCATTER_GROUP_LABELS[point.group],
              formatNumber(point.x),
              formatNumber(point.y, 2),
            ])}
          />
        </section>
      </ChartFigure>
    </div>
  );
};
