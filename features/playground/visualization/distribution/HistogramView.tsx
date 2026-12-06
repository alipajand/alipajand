import type { ReactNode } from "react";

import {
  BIN_RULE_LABELS,
  HISTOGRAM_COPY,
  HISTOGRAM_EXPERIMENT,
  HISTOGRAM_SEED,
  type HistogramSize,
} from "data/visualizationLab/distribution";
import { formatCompact, formatNumber, formatPercent } from "data/visualizationLab/lab";
import type {
  BinRule,
  HistogramBin,
  HistogramFrame,
  Summary,
} from "features/playground/visualization/model/distribution";
import {
  numericScale,
  type ScaleKind,
  scaleTicks,
} from "features/playground/visualization/model/scales";
import styles from "features/playground/visualization/Visualization.module.css";
import {
  AxisBottom,
  AxisLeft,
  ChartFigure,
  ChartTable,
  type Margin,
  Plot,
} from "features/playground/visualization/viz/figure";

export const HISTOGRAM_HEIGHT = 300;
export const HISTOGRAM_MARGIN: Margin = { top: 54, right: 20, bottom: 44, left: 58 };
const ID = HISTOGRAM_EXPERIMENT.id;

export interface HistogramSettings {
  rule: BinRule;
  fixed: number;
  size: HistogramSize;
  scale: ScaleKind;
  seed: number;
}

export const HISTOGRAM_DEFAULTS: HistogramSettings = {
  rule: "freedman-diaconis",
  fixed: 40,
  size: "2000",
  scale: "log",
  seed: HISTOGRAM_SEED,
};

export const binText = (bin: HistogramBin, total: number) =>
  HISTOGRAM_COPY.bin(bin.x0, bin.x1, bin.count, total ? bin.count / total : 0);

export const histogramSummary = (
  bins: readonly HistogramBin[],
  summary: Summary | null,
  rule: BinRule
): string => {
  if (!summary) return "";
  const tallest = bins.reduce<HistogramBin | null>(
    (best, entry) => (!best || entry.count > best.count ? entry : best),
    null
  );
  return HISTOGRAM_COPY.summary(
    summary.count,
    bins.length,
    BIN_RULE_LABELS[rule],
    summary.median,
    summary.p95,
    summary.p99,
    tallest ? { from: tallest.x0, to: tallest.x1 } : null
  );
};

export const histogramCsv = (bins: readonly HistogramBin[], total: number) =>
  bins.map((entry) => [
    Math.round(entry.x0 * 10) / 10,
    Math.round(entry.x1 * 10) / 10,
    entry.count,
    total ? Math.round((entry.count / total) * 10_000) / 10_000 : 0,
  ]);

const ms = (value: number) => formatNumber(value, value < 10 ? 1 : 0);

interface HistogramViewProps {
  bins: readonly HistogramBin[];
  excluded: number;
  summary: Summary | null;
  settings: HistogramSettings;
  frame: HistogramFrame;
  width: number;
  cursor?: number | null;
  overlay?: ReactNode;
  controls?: ReactNode;
  tableActions?: ReactNode;
}

export const HistogramView = ({
  bins,
  excluded,
  summary,
  settings,
  frame,
  width,
  cursor = null,
  overlay,
  controls,
  tableActions,
}: HistogramViewProps) => {
  const margin = HISTOGRAM_MARGIN;
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = HISTOGRAM_HEIGHT - margin.top - margin.bottom;
  const x = numericScale(settings.scale, [frame.low, frame.high], [0, plotWidth], false);
  const y = numericScale("linear", [0, frame.peak], [plotHeight, 0]);
  const total = summary?.count ?? 0;
  const markers = summary
    ? [
        { label: HISTOGRAM_COPY.median, value: summary.median },
        { label: HISTOGRAM_COPY.p95, value: summary.p95 },
        { label: HISTOGRAM_COPY.p99, value: summary.p99 },
      ]
    : [];
  const active = cursor !== null ? bins[cursor] : undefined;

  return (
    <div className={styles.stack}>
      {controls}
      {summary ? (
        <dl className={styles.metrics} aria-label={HISTOGRAM_COPY.metrics}>
          {(
            [
              [HISTOGRAM_COPY.median, summary.median],
              [HISTOGRAM_COPY.mean, summary.mean],
              [HISTOGRAM_COPY.p95, summary.p95],
              [HISTOGRAM_COPY.p99, summary.p99],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{ms(value)} ms</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <ChartFigure
        id={ID}
        title={HISTOGRAM_EXPERIMENT.title}
        summary={[histogramSummary(bins, summary, settings.rule), HISTOGRAM_COPY.excluded(excluded)]
          .filter(Boolean)
          .join(" ")}
        meta={HISTOGRAM_COPY.meta(Number(settings.size), settings.seed)}
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={HISTOGRAM_COPY.tableCaption(bins.length)}
            columns={HISTOGRAM_COPY.headers.map((header, index) => ({
              header,
              numeric: index > 0,
            }))}
            rows={bins.map((entry) => [
              `${ms(entry.x0)}–${ms(entry.x1)}`,
              formatNumber(entry.count),
              formatPercent(total ? entry.count / total : 0),
            ])}
          />
        }
        tableActions={tableActions}
      >
        <Plot id={ID} width={width} height={HISTOGRAM_HEIGHT} overlay={overlay}>
          <g transform={`translate(${margin.left},${margin.top})`}>
            <AxisLeft
              ticks={y.ticks(5).map((value) => ({
                value,
                position: y(value),
                label: formatCompact(value),
              }))}
              x={0}
              gridTo={plotWidth}
              label={HISTOGRAM_COPY.axis}
            />
            {frame.bins.map((entry, index) => {
              const left = x(entry.x0);
              const top = y(entry.count);
              return (
                <rect
                  key={entry.key}
                  className={`${styles.mark} ${index === cursor ? styles.selected : ""}`}
                  x={left + 0.5}
                  width={Math.max(0.5, x(entry.x1) - left - 1)}
                  y={top}
                  height={Math.max(0, plotHeight - top)}
                />
              );
            })}
            {markers.map((marker, index) => {
              const at = x(marker.value);
              if (at < 0 || at > plotWidth) return null;
              const flip = at > plotWidth * 0.75;
              return (
                <g key={marker.label}>
                  <line
                    className={styles.connector}
                    x1={at}
                    x2={at}
                    y1={-16 - index * 12}
                    y2={plotHeight}
                  />
                  <text
                    className={styles.directLabel}
                    x={flip ? at - 4 : at + 4}
                    y={-20 - index * 12}
                    textAnchor={flip ? "end" : "start"}
                  >
                    {marker.label} {ms(marker.value)} ms
                  </text>
                </g>
              );
            })}
            {active ? (
              <rect
                className={styles.crosshair}
                fill="none"
                x={x(active.x0)}
                width={Math.max(1, x(active.x1) - x(active.x0))}
                y={0}
                height={plotHeight}
              />
            ) : null}
            <AxisBottom
              ticks={scaleTicks(x, settings.scale, Math.max(3, Math.floor(plotWidth / 90))).map(
                (value) => ({ value, position: x(value), label: formatCompact(value) })
              )}
              y={plotHeight}
              x0={0}
              x1={plotWidth}
              label={HISTOGRAM_COPY.xAxis}
            />
          </g>
        </Plot>
      </ChartFigure>
    </div>
  );
};
