"use client";

import { useMemo, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Slider } from "components/hairline/Slider/Slider";
import { announce } from "components/lab/announcer";
import {
  BIN_RULE_LABELS,
  HISTOGRAM_COPY,
  HISTOGRAM_SIZE_LABELS,
  HISTOGRAM_SIZES,
} from "data/visualizationLab/distribution";
import { COMMON } from "data/visualizationLab/lab";
import {
  binText,
  HISTOGRAM_DEFAULTS,
  HISTOGRAM_HEIGHT,
  HISTOGRAM_MARGIN,
  histogramCsv,
  type HistogramSettings,
  histogramSummary,
  HistogramView,
} from "features/playground/visualization/distribution/HistogramView";
import {
  BIN_RULES,
  binCount,
  createLatencies,
  histogram,
  type HistogramFrame,
  histogramFrame,
  summarize,
} from "features/playground/visualization/model/distribution";
import { interpolateMarks } from "features/playground/visualization/model/transition";
import styles from "features/playground/visualization/Visualization.module.css";
import { plotAreaStyle } from "features/playground/visualization/viz/figure";
import { useChartWidth, useTransition } from "features/playground/visualization/viz/hooks";
import {
  CsvActions,
  SeriesCursor,
  Tooltip,
} from "features/playground/visualization/viz/interactive";
import { lerp } from "utils/motion/interpolate";

const SCALES = ["linear", "log"] as const;

const interpolateFrame = (from: HistogramFrame, to: HistogramFrame) => {
  const bins = interpolateMarks(from.bins, to.bins, {
    enter: (mark) => ({ ...mark, count: 0 }),
    exit: (mark) => ({ ...mark, count: 0 }),
  });
  return (t: number): HistogramFrame => ({
    low: lerp(from.low, to.low, t),
    high: lerp(from.high, to.high, t),
    peak: lerp(from.peak, to.peak, t),
    bins: bins(t),
  });
};

const HistogramLab = () => {
  const ref = useRef<HTMLDivElement>(null);
  const width = useChartWidth(ref);
  const [settings, setSettings] = useState<HistogramSettings>(HISTOGRAM_DEFAULTS);
  const [cursor, setCursor] = useState<number | null>(null);
  const values = useMemo(
    () => createLatencies(settings.seed, Number(settings.size)),
    [settings.seed, settings.size]
  );
  const summary = useMemo(() => summarize(values), [values]);
  const { bins, excluded } = useMemo(
    () => histogram(values, binCount(values, settings.rule, settings.fixed), settings.scale),
    [values, settings.rule, settings.fixed, settings.scale]
  );
  const frame = useTransition(
    useMemo(() => histogramFrame(bins), [bins]),
    interpolateFrame
  );
  const area = plotAreaStyle(width, HISTOGRAM_HEIGHT, HISTOGRAM_MARGIN);
  const total = summary?.count ?? 0;
  const active = cursor !== null && cursor < bins.length ? cursor : null;

  const update = (next: HistogramSettings) => {
    setSettings(next);
    setCursor(null);
    const sample = createLatencies(next.seed, Number(next.size));
    const result = histogram(sample, binCount(sample, next.rule, next.fixed), next.scale);
    announce(histogramSummary(result.bins, summarize(sample), next.rule));
  };

  const xOf = (value: number) =>
    settings.scale === "log"
      ? (Math.log10(value) - Math.log10(frame.low)) /
        (Math.log10(frame.high) - Math.log10(frame.low))
      : (value - frame.low) / (frame.high - frame.low || 1);

  return (
    <div ref={ref} className={styles.stack}>
      <HistogramView
        bins={bins}
        excluded={excluded}
        summary={summary}
        settings={settings}
        frame={frame}
        width={width}
        cursor={active}
        controls={
          <>
            <div className={styles.controlRow}>
              <SegmentedControl
                legend={HISTOGRAM_COPY.rule}
                name="histogram-rule"
                value={settings.rule}
                options={BIN_RULES.map((value) => ({ value, label: BIN_RULE_LABELS[value] }))}
                onChange={(rule) => update({ ...settings, rule })}
              />
              <SegmentedControl
                legend={HISTOGRAM_COPY.size}
                name="histogram-size"
                value={settings.size}
                options={HISTOGRAM_SIZES.map((value) => ({
                  value,
                  label: HISTOGRAM_SIZE_LABELS[value],
                }))}
                onChange={(size) => update({ ...settings, size })}
              />
              <SegmentedControl
                legend={HISTOGRAM_COPY.scale}
                name="histogram-scale"
                value={settings.scale}
                options={SCALES.map((value) => ({ value, label: COMMON.scaleLabels[value] }))}
                onChange={(scale) => update({ ...settings, scale })}
              />
            </div>
            <div className={styles.controlRow}>
              {settings.rule === "fixed" ? (
                <Slider
                  label={HISTOGRAM_COPY.bins}
                  min={5}
                  max={120}
                  value={settings.fixed}
                  onChange={(fixed) => {
                    setSettings({ ...settings, fixed });
                    setCursor(null);
                  }}
                />
              ) : null}
              <Button size="sm" onClick={() => update({ ...settings, seed: settings.seed + 1 })}>
                {HISTOGRAM_COPY.reseed}
              </Button>
            </div>
          </>
        }
        tableActions={
          <CsvActions
            header={HISTOGRAM_COPY.csvHeader}
            rows={histogramCsv(bins, total)}
            filename={HISTOGRAM_COPY.fileName}
          />
        }
        overlay={
          <>
            <SeriesCursor
              label={COMMON.explore(HISTOGRAM_COPY.chart)}
              index={active}
              length={bins.length}
              valueText={(index) => binText(bins[index], total)}
              onMove={setCursor}
              indexAt={(fraction) => {
                const found = bins.findIndex((entry) => xOf(entry.x1) >= fraction);
                return found < 0 ? bins.length - 1 : found;
              }}
              style={area}
            />
            {active !== null ? (
              <Tooltip
                x={xOf((bins[active].x0 + bins[active].x1) / 2)}
                y={0.25}
                style={area}
                lines={binText(bins[active], total).split(": ")}
              />
            ) : null}
          </>
        }
      />
    </div>
  );
};

export default HistogramLab;
