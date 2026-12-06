import type { ReactNode } from "react";

import {
  formatCad,
  formatCompact,
  formatMonthKey,
  formatSignedCad,
} from "data/visualizationLab/lab";
import {
  CASH_FLOW_COPY,
  CASH_FLOW_EXPERIMENT,
  CASH_SERIES_LABELS,
} from "data/visualizationLab/time";
import {
  type CashFlowRow,
  cashFlowTotals,
  CASH_SERIES,
  type CashSeries,
  extremeBy,
} from "features/playground/visualization/model/cashFlow";
import {
  type CashFlowSettings,
  type CashFrame,
  seriesPoints,
  shownSeries,
  windowRows,
} from "features/playground/visualization/model/cashFlowChart";
import { linePath } from "features/playground/visualization/model/paths";
import { numericScale, windowScale } from "features/playground/visualization/model/scales";
import styles from "features/playground/visualization/Visualization.module.css";
import {
  AxisLeft,
  ChartFigure,
  ChartTable,
  Hatches,
  hatchFill,
  Legend,
  Marker,
  type Margin,
  Plot,
  seriesClass,
} from "features/playground/visualization/viz/figure";
import { chartSeriesStyle } from "utils/theme/palette";

export const CASH_HEIGHT = 300;
export const CASH_MARGIN: Margin = { top: 26, right: 72, bottom: 34, left: 58 };
const ID = CASH_FLOW_EXPERIMENT.id;
const SERIES_INDEX: Record<CashSeries, number> = { income: 0, expenses: 1 };

export const cashValueText = (row: CashFlowRow, settings: CashFlowSettings): string =>
  CASH_FLOW_COPY.point(
    row.month,
    settings.mode === "net"
      ? [CASH_FLOW_COPY.netValue(row.net)]
      : [
          ...shownSeries(settings).map((series) =>
            CASH_FLOW_COPY.value(CASH_SERIES_LABELS[series], row[series])
          ),
          CASH_FLOW_COPY.netValue(row.net),
        ]
  );

export const cashSummary = (rows: readonly CashFlowRow[], settings: CashFlowSettings): string => {
  const shown = windowRows(rows, settings.range);
  return CASH_FLOW_COPY.summary(
    shown.length,
    shown[0].month,
    shown[shown.length - 1].month,
    cashFlowTotals(shown),
    extremeBy(
      shown.filter((row) => row.net < 0),
      (row) => row.net,
      "min"
    )
  );
};

export const cashCsv = (rows: readonly CashFlowRow[], settings: CashFlowSettings) =>
  windowRows(rows, settings.range).map((row) => [
    row.month,
    settings.mode === "net" || settings.visible.income ? row.income : null,
    settings.mode === "net" || settings.visible.expenses ? row.expenses : null,
    row.net,
  ]);

interface CashFlowViewProps {
  rows: readonly CashFlowRow[];
  settings: CashFlowSettings;
  /** What is on screen, which differs from the settings' frame while a transition runs. */
  frame: CashFrame;
  width: number;
  cursor?: number | null;
  overlay?: ReactNode;
  tableActions?: ReactNode;
}

export const CashFlowView = ({
  rows,
  settings,
  frame,
  width,
  cursor = null,
  overlay,
  tableActions,
}: CashFlowViewProps) => {
  const margin = CASH_MARGIN;
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = CASH_HEIGHT - margin.top - margin.bottom;
  const x = windowScale(frame.view.start, frame.view.end, plotWidth);
  const y = numericScale("linear", [frame.view.low, frame.view.high], [plotHeight, 0], false);
  const yTicks = y.ticks(5).map((value) => ({
    value,
    position: y(value),
    label: formatCompact(value),
  }));
  const visibleCount = Math.max(1, Math.round(frame.view.end - frame.view.start));
  const labelEvery = Math.max(1, Math.ceil(visibleCount / Math.max(1, plotWidth / 64)));
  const shown = windowRows(rows, settings.range);
  const totals = cashFlowTotals(shown);
  const series = shownSeries(settings);
  const legend =
    settings.mode === "net"
      ? [
          { label: CASH_FLOW_COPY.gain, index: 0 },
          { label: CASH_FLOW_COPY.loss, index: 1 },
        ]
      : series.map((name) => ({ label: CASH_SERIES_LABELS[name], index: SERIES_INDEX[name] }));

  return (
    <div className={styles.stack}>
      <dl className={styles.metrics} aria-label={CASH_FLOW_COPY.totals}>
        <div>
          <dt>{CASH_FLOW_COPY.income}</dt>
          <dd>{formatCad(totals.income)}</dd>
        </div>
        <div>
          <dt>{CASH_FLOW_COPY.expenses}</dt>
          <dd>{formatCad(totals.expenses)}</dd>
        </div>
        <div>
          <dt>{CASH_FLOW_COPY.net}</dt>
          <dd>{formatSignedCad(totals.net)}</dd>
        </div>
        <div>
          <dt>{CASH_FLOW_COPY.lossMonths}</dt>
          <dd>{totals.negativeMonths}</dd>
        </div>
      </dl>
      <ChartFigure
        id={ID}
        title={CASH_FLOW_EXPERIMENT.title}
        summary={cashSummary(rows, settings)}
        meta={CASH_FLOW_COPY.meta(
          shown[0].month,
          shown[shown.length - 1].month,
          shown.length,
          rows.length
        )}
        legend={
          <Legend
            items={legend}
            kind={settings.mode === "line" ? "line" : "bar"}
            prefix={settings.mode === "net" ? ID : undefined}
            label={CASH_FLOW_COPY.series}
          />
        }
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={CASH_FLOW_COPY.tableCaption(shown.length)}
            columns={CASH_FLOW_COPY.headers.map((header, index) => ({
              header,
              numeric: index > 0,
            }))}
            rows={shown.map((row) => [
              formatMonthKey(row.month),
              formatCad(row.income),
              formatCad(row.expenses),
              formatSignedCad(row.net),
            ])}
          />
        }
        tableActions={tableActions}
      >
        <Plot id={ID} width={width} height={CASH_HEIGHT} overlay={overlay}>
          <Hatches prefix={ID} />
          <clipPath id={`${ID}-clip`}>
            <rect x={-2} y={-margin.top} width={plotWidth + 4} height={CASH_HEIGHT} />
          </clipPath>
          <g transform={`translate(${margin.left},${margin.top})`}>
            <AxisLeft ticks={yTicks} x={0} gridTo={plotWidth} label={CASH_FLOW_COPY.axis} />
            <g clipPath={`url(#${ID}-clip)`}>
              {cursor !== null ? (
                <rect
                  className={styles.cursorBand}
                  x={x.x(cursor)}
                  width={x.bandwidth}
                  y={0}
                  height={plotHeight}
                />
              ) : null}
              {frame.marks
                .filter((mark) => mark.kind === "bar")
                .map((mark) => {
                  const top = y(Math.max(mark.y0, mark.y1));
                  const loss = mark.series === "net" && mark.y1 < 0;
                  const index = mark.series === "net" ? (loss ? 1 : 0) : SERIES_INDEX[mark.series];
                  return (
                    <rect
                      key={mark.key}
                      className={`${seriesClass(index)} ${styles.seriesFill}`}
                      style={{ fill: hatchFill(ID, index) }}
                      x={x.x(mark.index + mark.offset)}
                      width={Math.max(0, mark.slot * x.bandwidth)}
                      y={top}
                      height={Math.max(0, y(Math.min(mark.y0, mark.y1)) - top)}
                      opacity={mark.opacity}
                    />
                  );
                })}
              {CASH_SERIES.map((name) => {
                const points = seriesPoints(frame.marks, name);
                if (!points.length) return null;
                const style = chartSeriesStyle(SERIES_INDEX[name]);
                const opacity = Math.min(...points.map((point) => point.opacity));
                return (
                  <g key={name} className={seriesClass(SERIES_INDEX[name])} opacity={opacity}>
                    <path
                      className={styles.seriesLine}
                      d={linePath(
                        points.map((point) => ({ x: x.x(point.index + 0.5), y: y(point.y1) }))
                      )}
                      strokeDasharray={style.dash === "none" ? undefined : style.dash}
                    />
                    {points.map((point) => (
                      <Marker
                        key={point.key}
                        shape={style.marker}
                        x={x.x(point.index + 0.5)}
                        y={y(point.y1)}
                        size={point.index === cursor ? 5.5 : 3.5}
                        className={styles.seriesMarker}
                      />
                    ))}
                  </g>
                );
              })}
            </g>
            {settings.mode === "line"
              ? CASH_SERIES.map((name) => {
                  const last = seriesPoints(frame.marks, name).at(-1);
                  return last ? (
                    <text
                      key={name}
                      className={styles.directLabel}
                      x={plotWidth + 8}
                      y={y(last.y1)}
                      dy="0.32em"
                      opacity={last.opacity}
                    >
                      {CASH_SERIES_LABELS[name]}
                    </text>
                  ) : null;
                })
              : null}
            <g className={styles.axis} aria-hidden="true">
              <line
                x1={0}
                x2={plotWidth}
                y1={plotHeight}
                y2={plotHeight}
                className={styles.axisLine}
              />
              {rows.map((row, index) => {
                const center = x.x(index + 0.5);
                if (center < 0 || center > plotWidth) return null;
                if ((rows.length - 1 - index) % labelEvery !== 0) return null;
                return (
                  <text key={row.month} x={center} y={plotHeight + 18} textAnchor="middle">
                    {formatMonthKey(row.month).replace(" 20", " ’")}
                  </text>
                );
              })}
            </g>
          </g>
        </Plot>
      </ChartFigure>
    </div>
  );
};
