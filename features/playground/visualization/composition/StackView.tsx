import type { ReactNode } from "react";

import { CATEGORY_LABELS, STACK_COPY, STACK_EXPERIMENT } from "data/visualizationLab/composition";
import { formatCad, formatCompact, formatMonthKey, formatPercent } from "data/visualizationLab/lab";
import {
  type CashFlowMonth,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
} from "features/playground/visualization/model/cashFlow";
import { areaPath } from "features/playground/visualization/model/paths";
import { numericScale } from "features/playground/visualization/model/scales";
import {
  shares,
  type StackFrame,
  type StackOffset,
  type StackOrder,
} from "features/playground/visualization/model/stack";
import styles from "features/playground/visualization/Visualization.module.css";
import {
  AxisLeft,
  ChartFigure,
  ChartTable,
  Hatches,
  hatchFill,
  Legend,
  type Margin,
  Plot,
  seriesClass,
} from "features/playground/visualization/viz/figure";

export const STACK_HEIGHT = 300;
export const STACK_MARGIN: Margin = { top: 26, right: 84, bottom: 30, left: 58 };
const ID = STACK_EXPERIMENT.id;

export interface StackSettings {
  offset: StackOffset;
  order: StackOrder;
  visible: Record<ExpenseCategory, boolean>;
}

export const STACK_DEFAULTS: StackSettings = {
  offset: "amount",
  order: "listed",
  visible: { payroll: true, rent: true, software: true, other: true },
};

export const CATEGORY_INDEX: Record<ExpenseCategory, number> = {
  payroll: 0,
  rent: 1,
  software: 2,
  other: 3,
};

export type ExpenseRow = Record<ExpenseCategory, number>;

export const expenseRows = (months: readonly CashFlowMonth[]): ExpenseRow[] =>
  months.map((month) => ({ ...month.expenses }));

const shownCategories = (settings: StackSettings) =>
  EXPENSE_CATEGORIES.filter((category) => settings.visible[category]);

export const stackPointText = (month: CashFlowMonth, settings: StackSettings): string => {
  const shown = shownCategories(settings);
  const total = shown.reduce((sum, category) => sum + month.expenses[category], 0);
  return STACK_COPY.point(
    month.month,
    shown.map((category) => ({
      label: CATEGORY_LABELS[category],
      value: month.expenses[category],
      share: total ? month.expenses[category] / total : 0,
    })),
    total
  );
};

export const stackSummary = (months: readonly CashFlowMonth[], settings: StackSettings): string => {
  const shown = shownCategories(settings);
  const list = shares(expenseRows(months), shown);
  return STACK_COPY.summary(
    months.length,
    list.reduce((sum, entry) => sum + entry.total, 0),
    list.map((entry) => ({ label: CATEGORY_LABELS[entry.key], share: entry.share })),
    EXPENSE_CATEGORIES.length - shown.length
  );
};

export const stackCsv = (months: readonly CashFlowMonth[]) =>
  months.map((month) => [
    month.month,
    ...EXPENSE_CATEGORIES.map((category) => month.expenses[category]),
    EXPENSE_CATEGORIES.reduce((sum, category) => sum + month.expenses[category], 0),
  ]);

interface StackViewProps {
  months: readonly CashFlowMonth[];
  settings: StackSettings;
  frame: StackFrame;
  width: number;
  cursor?: number | null;
  overlay?: ReactNode;
  controls?: ReactNode;
  tableActions?: ReactNode;
}

export const StackView = ({
  months,
  settings,
  frame,
  width,
  cursor = null,
  overlay,
  controls,
  tableActions,
}: StackViewProps) => {
  const margin = STACK_MARGIN;
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = STACK_HEIGHT - margin.top - margin.bottom;
  const step = plotWidth / Math.max(1, months.length - 1);
  const x = (index: number) => index * step;
  const y = numericScale("linear", [frame.low, frame.high], [plotHeight, 0], false);
  const yTicks =
    settings.offset === "stream"
      ? []
      : y.ticks(5).map((value) => ({
          value,
          position: y(value),
          label: settings.offset === "share" ? formatPercent(value, 0) : formatCompact(value),
        }));
  const shown = shownCategories(settings);
  const labelEvery = Math.max(1, Math.ceil(months.length / Math.max(1, plotWidth / 70)));
  const last = months.length - 1;

  return (
    <div className={styles.stack}>
      {controls}
      <ChartFigure
        id={ID}
        title={STACK_EXPERIMENT.title}
        summary={stackSummary(months, settings)}
        meta={STACK_COPY.meta(months[0].month, months[last].month)}
        legend={
          <Legend
            items={shown.map((category) => ({
              label: CATEGORY_LABELS[category],
              index: CATEGORY_INDEX[category],
            }))}
            kind="area"
            prefix={ID}
            label={STACK_COPY.categories}
          />
        }
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={STACK_COPY.tableCaption}
            columns={STACK_COPY.headers.map((header, index) => ({ header, numeric: index > 0 }))}
            rows={stackCsv(months).map(([month, ...values]) => [
              formatMonthKey(String(month)),
              ...values.map((value) => formatCad(Number(value))),
            ])}
          />
        }
        tableActions={tableActions}
      >
        {settings.offset === "stream" ? (
          <p className={styles.mute}>{STACK_COPY.streamNote}</p>
        ) : null}
        <Plot id={ID} width={width} height={STACK_HEIGHT} overlay={overlay}>
          <Hatches prefix={ID} />
          <g transform={`translate(${margin.left},${margin.top})`}>
            <AxisLeft
              ticks={yTicks}
              x={0}
              gridTo={plotWidth}
              label={STACK_COPY.axis[settings.offset]}
            />
            {frame.layers.map((layer) => {
              const index = CATEGORY_INDEX[layer.key as ExpenseCategory];
              const thick = layer.y1.some(
                (value, point) => Math.abs(value - layer.y0[point]) > 1e-9
              );
              if (!thick) return null;
              return (
                <path
                  key={layer.key}
                  className={`${seriesClass(index)} ${styles.seriesFill}`}
                  style={{ fill: hatchFill(ID, index) }}
                  d={areaPath(
                    layer.y0.map((value, point) => ({
                      x: x(point),
                      y0: y(value),
                      y1: y(layer.y1[point]),
                    }))
                  )}
                />
              );
            })}
            {frame.layers.map((layer) => {
              const top = y(layer.y1[last]);
              const bottom = y(layer.y0[last]);
              if (bottom - top < 13) return null;
              return (
                <text
                  key={layer.key}
                  className={styles.directLabel}
                  x={plotWidth + 8}
                  y={(top + bottom) / 2}
                  dy="0.32em"
                >
                  {CATEGORY_LABELS[layer.key as ExpenseCategory]}
                </text>
              );
            })}
            {cursor !== null ? (
              <line
                className={styles.crosshair}
                x1={x(cursor)}
                x2={x(cursor)}
                y1={0}
                y2={plotHeight}
              />
            ) : null}
            <g className={styles.axis} aria-hidden="true">
              <line
                x1={0}
                x2={plotWidth}
                y1={plotHeight}
                y2={plotHeight}
                className={styles.axisLine}
              />
              {months.map((month, index) =>
                (last - index) % labelEvery === 0 ? (
                  <text
                    key={month.month}
                    x={x(index)}
                    y={plotHeight + 18}
                    textAnchor={index === 0 ? "start" : index === last ? "end" : "middle"}
                  >
                    {formatMonthKey(month.month).replace(" 20", " ’")}
                  </text>
                ) : null
              )}
            </g>
          </g>
        </Plot>
      </ChartFigure>
    </div>
  );
};
