import type { ReactNode } from "react";

import {
  COMMON,
  formatCompact,
  formatDay,
  formatMonthOfTime,
  formatNumber,
} from "data/visualizationLab/lab";
import { AGGREGATION_LABELS, OVERVIEW_COPY, OVERVIEW_EXPERIMENT } from "data/visualizationLab/time";
import { linePath } from "features/playground/visualization/model/paths";
import {
  numericScale,
  type ScaleKind,
  scaleTicks,
  timeScale,
  valueDomain,
} from "features/playground/visualization/model/scales";
import {
  type Aggregation,
  aggregateDaily,
  type Bucket,
  bucketsIn,
  DAY_MS,
  type DailyPoint,
  seriesExtent,
  suggestedAggregation,
  summarizeWindow,
  type TimeWindow,
} from "features/playground/visualization/model/timeSeries";
import styles from "features/playground/visualization/Visualization.module.css";
import {
  AxisBottom,
  AxisLeft,
  ChartFigure,
  ChartTable,
  type Margin,
  Plot,
  seriesClass,
} from "features/playground/visualization/viz/figure";

export const OVERVIEW_HEIGHT = 260;
export const OVERVIEW_MARGIN: Margin = { top: 26, right: 20, bottom: 34, left: 52 };
export const STRIP_HEIGHT = 64;
export const STRIP_MARGIN: Margin = { top: 6, right: 20, bottom: 20, left: 52 };
const ID = OVERVIEW_EXPERIMENT.id;
const DEFAULT_DAYS = 365;
const LOG_FLOOR = 1;

export interface OverviewSettings {
  window: TimeWindow;
  aggregation: Aggregation | "auto";
  scale: ScaleKind;
}

export const overviewDefaults = (points: readonly DailyPoint[]): OverviewSettings => {
  const extent = seriesExtent(points);
  return {
    window: { start: Math.max(extent.start, extent.end - DEFAULT_DAYS * DAY_MS), end: extent.end },
    aggregation: "auto",
    scale: "linear",
  };
};

export const resolvedAggregation = (settings: OverviewSettings): Aggregation =>
  settings.aggregation === "auto" ? suggestedAggregation(settings.window) : settings.aggregation;

export const bucketText = (bucket: Bucket, aggregation: Aggregation): string =>
  OVERVIEW_COPY.point(
    bucket.start,
    bucket.end,
    aggregation,
    bucket.mean,
    bucket.recorded,
    bucket.days
  );

export const overviewRange = (window: TimeWindow): string =>
  OVERVIEW_COPY.range(window.start, window.end, Math.round((window.end - window.start) / DAY_MS));

export const overviewSummary = (points: readonly DailyPoint[], window: TimeWindow): string => {
  const summary = summarizeWindow(points, window);
  return OVERVIEW_COPY.summary(
    window.start,
    window.end,
    summary.mean,
    summary.peak,
    summary.missingDays,
    summary.zeroDays
  );
};

export const overviewCsv = (buckets: readonly Bucket[]) =>
  buckets.map((bucket) => [
    new Date(bucket.start).toISOString().slice(0, 10),
    bucket.mean === null ? null : Math.round(bucket.mean * 10) / 10,
    bucket.recorded,
    bucket.days,
  ]);

const timeTicks = (window: TimeWindow, width: number) => {
  const scale = timeScale([new Date(window.start), new Date(window.end)], [0, width]);
  const long = window.end - window.start > 200 * DAY_MS;
  return scale.ticks(Math.max(2, Math.floor(width / 110))).map((date) => ({
    value: date.getTime(),
    position: scale(date),
    label: long
      ? formatMonthOfTime(date.getTime())
      : formatDay(date.getTime()).replace(/ \d{4}$/, ""),
  }));
};

/** Bands where nothing was recorded, so a gap reads as missing data rather than as zero. */
const GapBands = ({
  buckets,
  x,
  height,
  labelled,
}: {
  buckets: readonly Bucket[];
  x: (time: number) => number;
  height: number;
  labelled: boolean;
}) => (
  <>
    {buckets
      .filter((bucket) => bucket.mean === null)
      .map((bucket) => {
        const left = x(bucket.start);
        const width = Math.max(1, x(bucket.end) - left);
        return (
          <g key={bucket.start}>
            <rect className={styles.gapBand} x={left} width={width} y={0} height={height} />
            {labelled && width > 18 ? (
              <text className={styles.labelMuted} x={left + width / 2} y={12} textAnchor="middle">
                {OVERVIEW_COPY.missing}
              </text>
            ) : null}
          </g>
        );
      })}
  </>
);

interface OverviewViewProps {
  points: readonly DailyPoint[];
  settings: OverviewSettings;
  /** The window on screen, which trails the settings while a zoom animates. */
  shown: TimeWindow;
  width: number;
  cursor?: number | null;
  overlay?: ReactNode;
  /** The interactive brush; without it the selection is drawn into the overview. */
  brush?: ReactNode;
  controls?: ReactNode;
  tableActions?: ReactNode;
}

export const OverviewView = ({
  points,
  settings,
  shown,
  width,
  cursor = null,
  overlay,
  brush,
  controls,
  tableActions,
}: OverviewViewProps) => {
  const margin = OVERVIEW_MARGIN;
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = OVERVIEW_HEIGHT - margin.top - margin.bottom;
  const aggregation = resolvedAggregation(settings);
  const buckets = aggregateDaily(points, aggregation);
  const selected = bucketsIn(buckets, settings.window);
  const visible = bucketsIn(buckets, shown);
  const x = timeScale([new Date(shown.start), new Date(shown.end)], [0, plotWidth]);
  const at = (time: number) => x(new Date(time));
  const domain = valueDomain(
    visible.map((bucket) => bucket.mean),
    settings.scale,
    { includeZero: settings.scale === "linear", logFloor: LOG_FLOOR }
  );
  const y = numericScale(settings.scale, domain, [plotHeight, 0]);
  const project = (value: number) =>
    y(settings.scale === "log" ? Math.max(value, y.domain()[0]) : value);
  const yTicks = scaleTicks(y, settings.scale, 5).map((value) => ({
    value,
    position: y(value),
    label: formatCompact(value),
  }));
  const middle = (bucket: Bucket) => at((bucket.start + bucket.end) / 2);
  const active = cursor !== null ? selected[cursor] : undefined;

  const extent = seriesExtent(points);
  const stripWidth = width - STRIP_MARGIN.left - STRIP_MARGIN.right;
  const stripHeight = STRIP_HEIGHT - STRIP_MARGIN.top - STRIP_MARGIN.bottom;
  const weekly = aggregateDaily(points, "week");
  const stripX = timeScale([new Date(extent.start), new Date(extent.end)], [0, stripWidth]);
  const stripAt = (time: number) => stripX(new Date(time));
  const stripY = numericScale(
    "linear",
    valueDomain(
      weekly.map((bucket) => bucket.mean),
      "linear",
      { includeZero: true }
    ),
    [stripHeight, 0]
  );

  return (
    <div className={styles.stack}>
      {controls}
      <ChartFigure
        id={ID}
        title={OVERVIEW_EXPERIMENT.title}
        summary={overviewSummary(points, settings.window)}
        meta={OVERVIEW_COPY.meta(AGGREGATION_LABELS[aggregation], overviewRange(settings.window))}
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={OVERVIEW_COPY.tableCaption(AGGREGATION_LABELS[aggregation])}
            columns={OVERVIEW_COPY.headers.map((header, index) => ({ header, numeric: index > 0 }))}
            rows={selected.map((bucket) => [
              aggregation === "day"
                ? formatDay(bucket.start)
                : `${formatDay(bucket.start)} to ${formatDay(bucket.end - DAY_MS)}`,
              bucket.mean === null
                ? COMMON.noData
                : formatNumber(bucket.mean, aggregation === "day" ? 0 : 1),
              `${bucket.recorded} of ${bucket.days}`,
            ])}
          />
        }
        tableActions={tableActions}
      >
        <Plot id={ID} width={width} height={OVERVIEW_HEIGHT} overlay={overlay}>
          <clipPath id={`${ID}-clip`}>
            <rect x={0} y={-margin.top} width={plotWidth} height={OVERVIEW_HEIGHT} />
          </clipPath>
          <g transform={`translate(${margin.left},${margin.top})`}>
            <AxisLeft ticks={yTicks} x={0} gridTo={plotWidth} label={OVERVIEW_COPY.axis} />
            <g clipPath={`url(#${ID}-clip)`}>
              <GapBands buckets={visible} x={at} height={plotHeight} labelled />
              <g className={seriesClass(0)}>
                <path
                  className={styles.seriesLine}
                  d={linePath(
                    visible.map((bucket) => ({
                      x: middle(bucket),
                      y: bucket.mean === null ? null : project(bucket.mean),
                    }))
                  )}
                />
                {active ? (
                  <>
                    <line
                      className={styles.crosshair}
                      x1={middle(active)}
                      x2={middle(active)}
                      y1={0}
                      y2={plotHeight}
                    />
                    {active.mean !== null ? (
                      <circle
                        className={styles.seriesMarker}
                        cx={middle(active)}
                        cy={project(active.mean)}
                        r={5}
                      />
                    ) : null}
                  </>
                ) : null}
              </g>
            </g>
            <AxisBottom ticks={timeTicks(shown, plotWidth)} y={plotHeight} x0={0} x1={plotWidth} />
          </g>
        </Plot>
        <div className={styles.overview}>
          <svg
            className={styles.svg}
            viewBox={`0 0 ${width} ${STRIP_HEIGHT}`}
            aria-hidden="true"
            focusable="false"
          >
            <g transform={`translate(${STRIP_MARGIN.left},${STRIP_MARGIN.top})`}>
              <GapBands buckets={weekly} x={stripAt} height={stripHeight} labelled={false} />
              <path
                className={styles.strokeMuted}
                d={linePath(
                  weekly.map((bucket) => ({
                    x: stripAt((bucket.start + bucket.end) / 2),
                    y: bucket.mean === null ? null : stripY(bucket.mean),
                  }))
                )}
              />
              {brush ? null : (
                <rect
                  className={styles.cursorBand}
                  x={stripAt(settings.window.start)}
                  width={stripAt(settings.window.end) - stripAt(settings.window.start)}
                  y={0}
                  height={stripHeight}
                  opacity={0.6}
                />
              )}
              <AxisBottom
                ticks={timeTicks(extent, stripWidth).filter((_, index) => index % 2 === 0)}
                y={stripHeight}
                x0={0}
                x1={stripWidth}
              />
            </g>
          </svg>
          {brush}
        </div>
      </ChartFigure>
    </div>
  );
};
