import type { ReactNode } from "react";

import {
  formatCompact,
  formatDay,
  formatMonthOfTime,
  formatNumber,
} from "data/visualizationLab/lab";
import {
  CANDLE_COPY,
  CANDLE_EXPERIMENT,
  CANDLE_RANGE_LABELS,
  CANDLE_RANGE_SESSIONS,
  type CandleRange,
} from "data/visualizationLab/time";
import {
  type Candle,
  type CandleView as CandleWindow,
  dailyChange,
  direction,
  summarizeCandles,
} from "features/playground/visualization/model/candles";
import { linePath } from "features/playground/visualization/model/paths";
import { numericScale, windowScale } from "features/playground/visualization/model/scales";
import styles from "features/playground/visualization/Visualization.module.css";
import {
  AxisLeft,
  ChartFigure,
  ChartTable,
  LegendSwatch,
  type Margin,
  Plot,
  seriesClass,
} from "features/playground/visualization/viz/figure";
import { chartSeriesStyle } from "utils/theme/palette";

export const CANDLE_HEIGHT = 340;
export const CANDLE_MARGIN: Margin = { top: 26, right: 20, bottom: 30, left: 60 };
const VOLUME_HEIGHT = 64;
const PANEL_GAP = 18;
export const AVERAGE_WINDOW = 20;
const ID = CANDLE_EXPERIMENT.id;

export interface CandleSettings {
  range: CandleRange;
  average: boolean;
}

export const windowCandles = (candles: readonly Candle[], range: CandleRange) =>
  candles.slice(Math.max(0, candles.length - CANDLE_RANGE_SESSIONS[range]));

export const candleText = (
  candles: readonly Candle[],
  averages: readonly (number | null)[],
  index: number
): string =>
  CANDLE_COPY.point(
    candles[index].time,
    candles[index],
    dailyChange(candles, index),
    averages[index]
  );

export const candleSummary = (candles: readonly Candle[], range: CandleRange): string => {
  const shown = windowCandles(candles, range);
  const summary = summarizeCandles(shown);
  if (!summary) return "";
  return CANDLE_COPY.summary(
    shown.length,
    summary.first.time,
    summary.last.time,
    summary.change,
    summary.high,
    summary.low,
    summary.upDays
  );
};

export const candleCsv = (
  candles: readonly Candle[],
  averages: readonly (number | null)[],
  range: CandleRange
) => {
  const offset = candles.length - windowCandles(candles, range).length;
  return windowCandles(candles, range).map((candle, index) => [
    new Date(candle.time).toISOString().slice(0, 10),
    candle.open,
    candle.high,
    candle.low,
    candle.close,
    candle.volume,
    averages[offset + index],
  ]);
};

/** The plot heights: prices on top, volume underneath on the same time axis. */
export const candlePanels = () => {
  const inner = CANDLE_HEIGHT - CANDLE_MARGIN.top - CANDLE_MARGIN.bottom;
  const price = inner - VOLUME_HEIGHT - PANEL_GAP;
  return { inner, price, volumeTop: price + PANEL_GAP };
};

interface CandleViewProps {
  candles: readonly Candle[];
  averages: readonly (number | null)[];
  settings: CandleSettings;
  view: CandleWindow;
  width: number;
  cursor?: number | null;
  overlay?: ReactNode;
  tableActions?: ReactNode;
}

export const CandleView = ({
  candles,
  averages,
  settings,
  view,
  width,
  cursor = null,
  overlay,
  tableActions,
}: CandleViewProps) => {
  const margin = CANDLE_MARGIN;
  const plotWidth = width - margin.left - margin.right;
  const { inner, price, volumeTop } = candlePanels();
  const x = windowScale(view.start, view.end, plotWidth);
  const y = numericScale("linear", [view.low, view.high], [price, 0], false);
  const volume = numericScale("linear", [0, view.volume], [VOLUME_HEIGHT, 0], false);
  const body = Math.max(1, Math.min(14, x.bandwidth * 0.62));
  const shown = windowCandles(candles, settings.range);
  const offset = candles.length - shown.length;
  const visible = candles
    .map((candle, index) => ({ candle, index }))
    .filter(({ index }) => index + 1 > view.start - 1 && index < view.end + 1);
  const average = chartSeriesStyle(1);
  const monthStarts = candles.flatMap((candle, index) =>
    index === 0 ||
    new Date(candle.time).getUTCMonth() !== new Date(candles[index - 1].time).getUTCMonth()
      ? [{ index, time: candle.time }]
      : []
  );
  const yTicks = y.ticks(5).map((value) => ({
    value,
    position: y(value),
    label: formatNumber(value, 0),
  }));

  return (
    <ChartFigure
      id={ID}
      title={CANDLE_EXPERIMENT.title}
      summary={candleSummary(candles, settings.range)}
      meta={CANDLE_COPY.meta(
        `${formatDay(shown[0].time)} to ${formatDay(shown[shown.length - 1].time)}: ${CANDLE_RANGE_LABELS[settings.range]}, ${shown.length} sessions.`
      )}
      legend={
        <ul className={styles.legend} aria-label={CANDLE_COPY.legend}>
          <li>
            <svg className={styles.swatch} viewBox="0 0 28 14" aria-hidden="true" focusable="false">
              <line className={styles.stroke} x1={14} x2={14} y1={0} y2={14} />
              <rect className={styles.markHollow} x={9} y={3} width={10} height={8} />
            </svg>
            {CANDLE_COPY.up}
          </li>
          <li>
            <svg className={styles.swatch} viewBox="0 0 28 14" aria-hidden="true" focusable="false">
              <line className={styles.stroke} x1={14} x2={14} y1={0} y2={14} />
              <rect className={styles.mark} x={9} y={3} width={10} height={8} />
            </svg>
            {CANDLE_COPY.down}
          </li>
          {settings.average ? (
            <li>
              <LegendSwatch index={1} kind="line" />
              {CANDLE_COPY.averageLegend}
            </li>
          ) : null}
        </ul>
      }
      table={
        <ChartTable
          id={`${ID}-table`}
          caption={CANDLE_COPY.tableCaption(shown.length)}
          columns={CANDLE_COPY.headers.map((header, index) => ({ header, numeric: index > 0 }))}
          rows={shown.map((candle, index) => [
            formatDay(candle.time),
            formatNumber(candle.open, 2),
            formatNumber(candle.high, 2),
            formatNumber(candle.low, 2),
            formatNumber(candle.close, 2),
            formatNumber(candle.volume),
            averages[offset + index] === null ? "" : formatNumber(averages[offset + index]!, 2),
          ])}
        />
      }
      tableActions={tableActions}
    >
      <Plot id={ID} width={width} height={CANDLE_HEIGHT} overlay={overlay}>
        <clipPath id={`${ID}-clip`}>
          <rect x={0} y={-margin.top} width={plotWidth} height={CANDLE_HEIGHT} />
        </clipPath>
        <g transform={`translate(${margin.left},${margin.top})`}>
          <AxisLeft ticks={yTicks} x={0} gridTo={plotWidth} label={CANDLE_COPY.price} />
          <g transform={`translate(0,${volumeTop})`}>
            <AxisLeft
              ticks={[0, view.volume / 2].map((value) => ({
                value,
                position: volume(value),
                label: formatCompact(Math.round(value / 1_000) * 1_000),
              }))}
              x={0}
              gridTo={plotWidth}
            />
            <text className={styles.labelMuted} x={4} y={-4}>
              {CANDLE_COPY.volume}
            </text>
          </g>
          <g clipPath={`url(#${ID}-clip)`}>
            {cursor !== null ? (
              <rect
                className={styles.cursorBand}
                x={x.x(cursor)}
                width={x.bandwidth}
                y={0}
                height={inner}
              />
            ) : null}
            {visible.map(({ candle, index }) => {
              const center = x.x(index + 0.5);
              const top = y(Math.max(candle.open, candle.close));
              const bottom = y(Math.min(candle.open, candle.close));
              const way = direction(candle);
              const filled = way === "down";
              return (
                <g key={candle.time}>
                  <line
                    className={styles.stroke}
                    x1={center}
                    x2={center}
                    y1={y(candle.high)}
                    y2={y(candle.low)}
                  />
                  <rect
                    className={filled ? styles.mark : styles.markHollow}
                    x={center - body / 2}
                    width={body}
                    y={top}
                    height={Math.max(1, bottom - top)}
                  />
                  <rect
                    className={filled ? styles.mark : styles.markHollow}
                    x={center - body / 2}
                    width={body}
                    y={volumeTop + volume(candle.volume)}
                    height={Math.max(0, VOLUME_HEIGHT - volume(candle.volume))}
                  />
                </g>
              );
            })}
            {settings.average ? (
              <path
                className={`${seriesClass(1)} ${styles.seriesLine}`}
                d={linePath(
                  visible.map(({ index }) => ({
                    x: x.x(index + 0.5),
                    y: averages[index] === null ? null : y(averages[index]!),
                  }))
                )}
                strokeDasharray={average.dash}
              />
            ) : null}
          </g>
          <g className={styles.axis} aria-hidden="true">
            <line x1={0} x2={plotWidth} y1={inner} y2={inner} className={styles.axisLine} />
            {monthStarts.map(({ index, time }) => {
              const left = x.x(index);
              if (left < 0 || left > plotWidth - 24) return null;
              return (
                <g key={time} transform={`translate(${left},${inner})`}>
                  <line y2={5} className={styles.axisLine} />
                  <text y={18} textAnchor="start">
                    {formatMonthOfTime(time)}
                  </text>
                </g>
              );
            })}
          </g>
        </g>
      </Plot>
    </ChartFigure>
  );
};
