import type { ReactNode } from "react";

import {
  WATERFALL_COPY,
  WATERFALL_EXPERIMENT,
  WATERFALL_SHORT_LABELS,
  WATERFALL_START_BALANCE,
  WATERFALL_STEP_LABELS,
} from "data/visualizationLab/composition";
import { formatCad, formatCompact, formatSignedCad } from "data/visualizationLab/lab";
import {
  type CashFlowMonth,
  completeQuarters,
  openingBalances,
  type Quarter,
  type WaterfallFrame,
  type WaterfallStep,
  waterfallSteps,
} from "features/playground/visualization/model/cashFlow";
import { niceDomain, numericScale } from "features/playground/visualization/model/scales";
import styles from "features/playground/visualization/Visualization.module.css";
import {
  AxisLeft,
  ChartFigure,
  ChartTable,
  Hatches,
  hatchFill,
  type Margin,
  Plot,
  seriesClass,
} from "features/playground/visualization/viz/figure";

export const WATERFALL_HEIGHT = 300;
export const WATERFALL_MARGIN: Margin = { top: 26, right: 16, bottom: 30, left: 58 };
const ID = WATERFALL_EXPERIMENT.id;
const BAR = 0.62;

export const quarterSteps = (
  months: readonly CashFlowMonth[],
  quarter: Quarter
): WaterfallStep[] => {
  const openings = openingBalances(WATERFALL_START_BALANCE, months);
  const first = months.findIndex((month) => month.month === quarter.months[0]);
  return waterfallSteps(
    openings[first],
    months.filter((month) => quarter.months.includes(month.month))
  );
};

export const latestQuarter = (months: readonly CashFlowMonth[]): Quarter => {
  const quarters = completeQuarters(months);
  return quarters[quarters.length - 1];
};

export const stepText = (step: WaterfallStep): string =>
  WATERFALL_COPY.point(WATERFALL_STEP_LABELS[step.key], step.kind, step.value, step.end);

export const waterfallSummary = (steps: readonly WaterfallStep[], quarter: string): string => {
  const outflows = steps.filter((step) => step.kind === "decrease");
  const largest = outflows.reduce(
    (best, step) => (step.value < best.value ? step : best),
    outflows[0]
  );
  return WATERFALL_COPY.summary(
    WATERFALL_COPY.quarterLabel(quarter),
    steps[0].value,
    steps[steps.length - 1].value,
    { label: WATERFALL_STEP_LABELS[largest.key], value: largest.value }
  );
};

export const waterfallCsv = (steps: readonly WaterfallStep[]) =>
  steps.map((step) => [step.key, step.kind === "total" ? null : step.value, step.end]);

const signedCompact = (value: number) =>
  `${value < 0 ? "−" : "+"}$${formatCompact(Math.abs(value))}`;

interface WaterfallViewProps {
  steps: readonly WaterfallStep[];
  quarter: string;
  frame: WaterfallFrame;
  width: number;
  cursor?: number | null;
  overlay?: ReactNode;
  controls?: ReactNode;
  tableActions?: ReactNode;
}

export const WaterfallView = ({
  steps,
  quarter,
  frame,
  width,
  cursor = null,
  overlay,
  controls,
  tableActions,
}: WaterfallViewProps) => {
  const margin = WATERFALL_MARGIN;
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = WATERFALL_HEIGHT - margin.top - margin.bottom;
  const band = plotWidth / Math.max(1, frame.steps.length);
  const y = numericScale("linear", niceDomain([frame.low, frame.high]), [plotHeight, 0], false);
  const yTicks = y
    .ticks(5)
    .map((value) => ({ value, position: y(value), label: formatCompact(value) }));
  const label = WATERFALL_COPY.quarterLabel(quarter);

  return (
    <div className={styles.stack}>
      {controls}
      <ChartFigure
        id={ID}
        title={`${WATERFALL_EXPERIMENT.title}, ${label}`}
        summary={waterfallSummary(steps, quarter)}
        meta={WATERFALL_COPY.meta(label)}
        legend={
          <ul className={styles.legend} aria-label={WATERFALL_COPY.legend}>
            <li>
              <svg
                className={styles.swatch}
                viewBox="0 0 28 14"
                aria-hidden="true"
                focusable="false"
              >
                <rect className={styles.mark} x={3} y={1} width={22} height={12} />
              </svg>
              {WATERFALL_COPY.increase}
            </li>
            <li>
              <svg
                className={styles.swatch}
                viewBox="0 0 28 14"
                aria-hidden="true"
                focusable="false"
              >
                <Hatches prefix={`${ID}-legend`} />
                <rect
                  className={`${seriesClass(1)} ${styles.seriesFill}`}
                  style={{ fill: hatchFill(`${ID}-legend`, 1) }}
                  x={3}
                  y={1}
                  width={22}
                  height={12}
                />
              </svg>
              {WATERFALL_COPY.decrease}
            </li>
            <li>
              <svg
                className={styles.swatch}
                viewBox="0 0 28 14"
                aria-hidden="true"
                focusable="false"
              >
                <rect className={styles.markHollow} x={3} y={1} width={22} height={12} />
              </svg>
              {WATERFALL_COPY.total}
            </li>
          </ul>
        }
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={WATERFALL_COPY.tableCaption(label)}
            columns={WATERFALL_COPY.headers.map((header, index) => ({
              header,
              numeric: index > 0,
            }))}
            rows={steps.map((step) => [
              WATERFALL_STEP_LABELS[step.key],
              step.kind === "total" ? "" : formatSignedCad(step.value),
              formatCad(step.end),
            ])}
          />
        }
        tableActions={tableActions}
      >
        <Plot id={ID} width={width} height={WATERFALL_HEIGHT} overlay={overlay}>
          <Hatches prefix={ID} />
          <g transform={`translate(${margin.left},${margin.top})`}>
            <AxisLeft ticks={yTicks} x={0} gridTo={plotWidth} label={WATERFALL_COPY.axis} />
            {cursor !== null ? (
              <rect
                className={styles.cursorBand}
                x={cursor * band}
                width={band}
                y={0}
                height={plotHeight}
              />
            ) : null}
            {frame.steps.map((step, index) => {
              const left = index * band + (band * (1 - BAR)) / 2;
              const top = y(Math.max(step.start, step.end));
              const height = Math.max(1, y(Math.min(step.start, step.end)) - top);
              const next = frame.steps[index + 1];
              const className =
                step.kind === "total"
                  ? styles.markHollow
                  : step.kind === "increase"
                    ? styles.mark
                    : `${seriesClass(1)} ${styles.seriesFill}`;
              const above = step.kind === "decrease" ? false : true;
              return (
                <g key={step.key}>
                  <rect
                    className={className}
                    style={step.kind === "decrease" ? { fill: hatchFill(ID, 1) } : undefined}
                    x={left}
                    width={band * BAR}
                    y={top}
                    height={height}
                  />
                  {next ? (
                    <line
                      className={styles.connector}
                      x1={left + band * BAR}
                      x2={(index + 1) * band + (band * (1 - BAR)) / 2}
                      y1={y(step.end)}
                      y2={y(step.end)}
                    />
                  ) : null}
                  <text
                    className={styles.directLabel}
                    x={index * band + band / 2}
                    y={above ? top - 6 : top + height + 14}
                    textAnchor="middle"
                  >
                    {step.kind === "total"
                      ? `$${formatCompact(step.value)}`
                      : signedCompact(step.value)}
                  </text>
                </g>
              );
            })}
            <g className={styles.axis} aria-hidden="true">
              <line
                x1={0}
                x2={plotWidth}
                y1={plotHeight}
                y2={plotHeight}
                className={styles.axisLine}
              />
              {frame.steps.map((step, index) => (
                <text
                  key={step.key}
                  x={index * band + band / 2}
                  y={plotHeight + 18}
                  textAnchor="middle"
                >
                  {WATERFALL_SHORT_LABELS[step.key]}
                </text>
              ))}
            </g>
          </g>
        </Plot>
      </ChartFigure>
    </div>
  );
};
