"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Switch } from "components/hairline/Switch/Switch";
import { announce } from "components/lab/announcer";
import {
  SCATTER_COPY,
  SCATTER_COUNT,
  SCATTER_NOISE,
  SCATTER_NOISE_VALUES,
  SCATTER_SEED,
} from "data/visualizationLab/distribution";
import { COMMON } from "data/visualizationLab/lab";
import {
  BRUSH_HEIGHT,
  BRUSH_TOP,
  byWeight,
  pointText,
  SCATTER_DEFAULTS,
  SCATTER_HEIGHT,
  SCATTER_MARGIN,
  scatterDomains,
  type ScatterSettings,
  scatterSummary,
  ScatterView,
  selectionCsv,
  selectionText,
} from "features/playground/visualization/distribution/ScatterView";
import {
  createScatter,
  type ScatterFrame,
  scatterFrame,
} from "features/playground/visualization/model/distribution";
import { nearestIndex } from "features/playground/visualization/model/explore";
import { interpolateMarks } from "features/playground/visualization/model/transition";
import styles from "features/playground/visualization/Visualization.module.css";
import { plotAreaStyle } from "features/playground/visualization/viz/figure";
import { useChartWidth, useTransition } from "features/playground/visualization/viz/hooks";
import {
  CsvActions,
  RangeBrush,
  SeriesCursor,
  Tooltip,
} from "features/playground/visualization/viz/interactive";
import { lerp } from "utils/motion/interpolate";

const interpolateFrame = (from: ScatterFrame, to: ScatterFrame) => {
  const points = interpolateMarks(from.points, to.points, {
    enter: (mark) => ({ ...mark, opacity: 0 }),
    exit: (mark) => ({ ...mark, opacity: 0 }),
  });
  return (t: number): ScatterFrame => ({
    xHigh: lerp(from.xHigh, to.xHigh, t),
    yHigh: lerp(from.yHigh, to.yHigh, t),
    slope: lerp(from.slope, to.slope, t),
    intercept: lerp(from.intercept, to.intercept, t),
    fit: lerp(from.fit, to.fit, t),
    points: points(t),
  });
};

const ScatterLab = () => {
  const ref = useRef<HTMLDivElement>(null);
  const width = useChartWidth(ref);
  const [settings, setSettings] = useState<ScatterSettings>(SCATTER_DEFAULTS);
  const latest = useRef(settings);
  useEffect(() => {
    latest.current = settings;
  });
  const [cursor, setCursor] = useState<number | null>(null);
  const quiet = useRef(0);
  useEffect(() => () => window.clearTimeout(quiet.current), []);
  const points = useMemo(
    () =>
      createScatter(
        SCATTER_SEED,
        SCATTER_COUNT,
        SCATTER_NOISE_VALUES[settings.noise],
        settings.outliers
      ),
    [settings.noise, settings.outliers]
  );
  const ordered = useMemo(() => byWeight(points), [points]);
  const target = useMemo(() => scatterFrame(points, settings.fit), [points, settings.fit]);
  const frame = useTransition(target, interpolateFrame);
  const domain = scatterDomains(target).x;
  const span = domain[1] - domain[0] || 1;
  const area = plotAreaStyle(width, SCATTER_HEIGHT, SCATTER_MARGIN);
  const plotHeight = SCATTER_HEIGHT - SCATTER_MARGIN.top - SCATTER_MARGIN.bottom;
  const brushArea = {
    ...area,
    top: `${((SCATTER_MARGIN.top + plotHeight + BRUSH_TOP) / SCATTER_HEIGHT) * 100}%`,
    height: `${(BRUSH_HEIGHT / SCATTER_HEIGHT) * 100}%`,
  };
  const toKb = (fraction: number) => Math.round(domain[0] + fraction * span);

  const update = (next: ScatterSettings) => {
    setSettings(next);
    setCursor(null);
    const sample = createScatter(
      SCATTER_SEED,
      SCATTER_COUNT,
      SCATTER_NOISE_VALUES[next.noise],
      next.outliers
    );
    announce(scatterSummary(sample, next.outliers));
  };

  const focused = cursor !== null ? ordered[cursor] : undefined;
  const scaleX = (value: number) => (value - domain[0]) / span;

  return (
    <div ref={ref} className={styles.stack}>
      <ScatterView
        points={points}
        settings={settings}
        frame={frame}
        width={width}
        cursor={cursor}
        controls={
          <div className={styles.controlRow}>
            <SegmentedControl
              legend={SCATTER_COPY.noise}
              name="scatter-noise"
              value={settings.noise}
              options={SCATTER_NOISE.map((value) => ({
                value,
                label: SCATTER_COPY.noiseLabels[value],
              }))}
              onChange={(noise) => update({ ...settings, noise })}
            />
            <Switch
              label={SCATTER_COPY.outliers}
              checked={settings.outliers}
              onChange={(event) => update({ ...settings, outliers: event.currentTarget.checked })}
            />
            <Switch
              label={SCATTER_COPY.fit}
              checked={settings.fit}
              onChange={(event) => setSettings({ ...settings, fit: event.currentTarget.checked })}
            />
          </div>
        }
        tableActions={
          <CsvActions
            header={SCATTER_COPY.csvHeader}
            rows={selectionCsv(points, { from: 0, to: Infinity })}
            filename="all-pages.csv"
          />
        }
        selectionActions={
          <CsvActions
            header={SCATTER_COPY.csvHeader}
            rows={selectionCsv(points, settings.range)}
            filename={SCATTER_COPY.fileName}
          />
        }
        overlay={
          <>
            <SeriesCursor
              label={COMMON.explore(SCATTER_COPY.chart)}
              index={cursor}
              length={ordered.length}
              valueText={(index) => pointText(ordered[index])}
              onMove={setCursor}
              indexAt={(fraction) =>
                Math.max(
                  0,
                  nearestIndex(
                    ordered.map((point) => point.x),
                    domain[0] + fraction * span
                  )
                )
              }
              style={area}
            />
            {focused ? (
              <Tooltip
                x={scaleX(focused.x)}
                y={1 - focused.y / (scatterDomains(target).y[1] || 1)}
                style={area}
                lines={pointText(focused).split(": ")}
              />
            ) : null}
          </>
        }
        brush={
          <RangeBrush
            range={{ from: scaleX(settings.range.from), to: scaleX(settings.range.to) }}
            style={brushArea}
            label={SCATTER_COPY.brush}
            startLabel={SCATTER_COPY.brushStart}
            endLabel={SCATTER_COPY.brushEnd}
            valueText={(fraction) => SCATTER_COPY.kb(toKb(fraction))}
            step={10 / span}
            minSpan={50 / span}
            onChange={({ from, to }) => {
              const range = { from: toKb(from), to: toKb(to) };
              setCursor(null);
              setSettings({ ...latest.current, range });
              window.clearTimeout(quiet.current);
              quiet.current = window.setTimeout(() => announce(selectionText(points, range)), 700);
            }}
          />
        }
      />
    </div>
  );
};

export default ScatterLab;
