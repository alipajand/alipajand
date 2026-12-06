"use client";

import { useMemo, useRef, useState } from "react";

import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Switch } from "components/hairline/Switch/Switch";
import { announce } from "components/lab/announcer";
import { COMMON } from "data/visualizationLab/lab";
import {
  CANDLE_COPY,
  CANDLE_DATA,
  CANDLE_DEFAULTS,
  CANDLE_RANGE_LABELS,
  CANDLE_RANGE_SESSIONS,
  CANDLE_RANGES,
} from "data/visualizationLab/time";
import {
  candleView,
  createCandles,
  movingAverage,
} from "features/playground/visualization/model/candles";
import { windowIndexAt, windowScale } from "features/playground/visualization/model/scales";
import { interpolateNumbers } from "features/playground/visualization/model/transition";
import {
  AVERAGE_WINDOW,
  CANDLE_HEIGHT,
  CANDLE_MARGIN,
  candleCsv,
  type CandleSettings,
  candleSummary,
  candleText,
  CandleView,
} from "features/playground/visualization/time/CandleView";
import styles from "features/playground/visualization/Visualization.module.css";
import { plotAreaStyle } from "features/playground/visualization/viz/figure";
import { useChartWidth, useTransition } from "features/playground/visualization/viz/hooks";
import {
  CsvActions,
  SeriesCursor,
  Tooltip,
} from "features/playground/visualization/viz/interactive";

const CANDLES = createCandles(CANDLE_DATA.seed, CANDLE_DATA.start, CANDLE_DATA.sessions);
const AVERAGES = movingAverage(CANDLES, AVERAGE_WINDOW);

const CandleLab = () => {
  const ref = useRef<HTMLDivElement>(null);
  const width = useChartWidth(ref);
  const [settings, setSettings] = useState<CandleSettings>(CANDLE_DEFAULTS);
  const [cursor, setCursor] = useState<number | null>(null);
  const target = useMemo(
    () =>
      candleView(
        CANDLES,
        CANDLE_RANGE_SESSIONS[settings.range],
        settings.average ? AVERAGES : undefined
      ),
    [settings.range, settings.average]
  );
  const view = useTransition(target, interpolateNumbers);
  const area = plotAreaStyle(width, CANDLE_HEIGHT, CANDLE_MARGIN);
  const plotWidth = width - CANDLE_MARGIN.left - CANDLE_MARGIN.right;
  const scale = windowScale(target.start, target.end, plotWidth);
  const first = target.start;

  return (
    <div ref={ref} className={styles.stack}>
      <div className={styles.controlRow}>
        <SegmentedControl
          legend={CANDLE_COPY.range}
          name="candle-range"
          value={settings.range}
          options={CANDLE_RANGES.map((value) => ({ value, label: CANDLE_RANGE_LABELS[value] }))}
          onChange={(range) => {
            setSettings({ ...settings, range });
            setCursor(null);
            announce(candleSummary(CANDLES, range));
          }}
        />
        <Switch
          label={CANDLE_COPY.average}
          checked={settings.average}
          onChange={(event) => setSettings({ ...settings, average: event.currentTarget.checked })}
        />
      </div>
      <CandleView
        candles={CANDLES}
        averages={AVERAGES}
        settings={settings}
        view={view}
        width={width}
        cursor={cursor}
        tableActions={
          <CsvActions
            header={CANDLE_COPY.csvHeader}
            rows={candleCsv(CANDLES, AVERAGES, settings.range)}
            filename={CANDLE_COPY.fileName}
          />
        }
        overlay={
          <>
            <SeriesCursor
              label={COMMON.explore(CANDLE_COPY.chart)}
              index={cursor === null ? null : cursor - first}
              length={target.end - first}
              valueText={(index) => candleText(CANDLES, AVERAGES, first + index)}
              onMove={(index) => setCursor(index === null ? null : first + index)}
              indexAt={(fraction) =>
                windowIndexAt(scale, fraction * plotWidth, CANDLES.length) - first
              }
              style={area}
            />
            {cursor !== null ? (
              <Tooltip
                x={scale.x(cursor + 0.5) / plotWidth}
                y={0.2}
                style={area}
                lines={candleText(CANDLES, AVERAGES, cursor).split(/: |, /)}
              />
            ) : null}
          </>
        }
      />
    </div>
  );
};

export default CandleLab;
