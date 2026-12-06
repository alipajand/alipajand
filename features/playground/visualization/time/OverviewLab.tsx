"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { announce } from "components/lab/announcer";
import { COMMON, formatDay } from "data/visualizationLab/lab";
import { AGGREGATION_LABELS, DAILY_DATA, OVERVIEW_COPY } from "data/visualizationLab/time";
import type { ScaleKind } from "features/playground/visualization/model/scales";
import {
  AGGREGATIONS,
  aggregateDaily,
  bucketNear,
  bucketsIn,
  createDailyEvents,
  DAY_MS,
  panWindow,
  seriesExtent,
  type TimeWindow,
  zoomWindow,
} from "features/playground/visualization/model/timeSeries";
import { interpolateNumbers } from "features/playground/visualization/model/transition";
import {
  bucketText,
  OVERVIEW_HEIGHT,
  OVERVIEW_MARGIN,
  overviewCsv,
  overviewDefaults,
  overviewRange,
  type OverviewSettings,
  OverviewView,
  resolvedAggregation,
  STRIP_HEIGHT,
  STRIP_MARGIN,
} from "features/playground/visualization/time/OverviewView";
import styles from "features/playground/visualization/Visualization.module.css";
import { plotAreaStyle } from "features/playground/visualization/viz/figure";
import {
  startDrag,
  useChartWidth,
  useTransition,
  useWheelZoom,
} from "features/playground/visualization/viz/hooks";
import {
  CsvActions,
  RangeBrush,
  SeriesCursor,
  Tooltip,
} from "features/playground/visualization/viz/interactive";
import { DURATION } from "utils/motion/tokens";

const POINTS = createDailyEvents(DAILY_DATA.seed, DAILY_DATA);
const EXTENT = seriesExtent(POINTS);
const TOTAL = EXTENT.end - EXTENT.start;
const MIN_SPAN = 14 * DAY_MS;
const SCALES = ["linear", "log"] as const satisfies readonly ScaleKind[];
const AGGREGATION_OPTIONS = ["auto", ...AGGREGATIONS] as const;

const toFraction = (time: number) => (time - EXTENT.start) / TOTAL;
const toTime = (fraction: number) => EXTENT.start + fraction * TOTAL;
const snap = (time: number) => EXTENT.start + Math.round((time - EXTENT.start) / DAY_MS) * DAY_MS;

const OverviewLab = () => {
  const ref = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const width = useChartWidth(ref);
  const [settings, setSettings] = useState<OverviewSettings>(() => overviewDefaults(POINTS));
  const latest = useRef(settings);
  useEffect(() => {
    latest.current = settings;
  });
  const [instant, setInstant] = useState(false);
  const [cursor, setCursor] = useState<number | null>(null);
  const shown = useTransition(settings.window, interpolateNumbers, DURATION.layout, instant);
  const aggregation = resolvedAggregation(settings);
  const buckets = useMemo(() => aggregateDaily(POINTS, aggregation), [aggregation]);
  const selected = bucketsIn(buckets, settings.window);

  const tell = (next: OverviewSettings) =>
    announce(
      OVERVIEW_COPY.announce(
        overviewRange(next.window),
        AGGREGATION_LABELS[resolvedAggregation(next)]
      )
    );

  const setWindow = (range: TimeWindow, smooth: boolean, say = smooth) => {
    const next = { ...latest.current, window: range };
    latest.current = next;
    setInstant(!smooth);
    setCursor(null);
    setSettings(next);
    if (say) tell(next);
  };

  const quiet = useRef(0);
  useEffect(() => () => window.clearTimeout(quiet.current), []);
  useWheelZoom(cursorRef, (factor, anchor) => {
    setWindow(zoomWindow(latest.current.window, factor, anchor, EXTENT, MIN_SPAN), false);
    window.clearTimeout(quiet.current);
    quiet.current = window.setTimeout(() => tell(latest.current), 600);
  });

  const area = plotAreaStyle(width, OVERVIEW_HEIGHT, OVERVIEW_MARGIN);
  const stripArea = plotAreaStyle(width, STRIP_HEIGHT, STRIP_MARGIN);
  const span = settings.window.end - settings.window.start;
  const active = cursor !== null ? selected[cursor] : undefined;
  const zoom = (factor: number) =>
    setWindow(zoomWindow(settings.window, factor, 0.5, EXTENT, MIN_SPAN), true);

  return (
    <div ref={ref} className={styles.stack}>
      <OverviewView
        points={POINTS}
        settings={settings}
        shown={shown}
        width={width}
        cursor={cursor}
        controls={
          <>
            <div className={styles.controlRow}>
              <SegmentedControl
                legend={OVERVIEW_COPY.aggregation}
                name="overview-aggregation"
                value={settings.aggregation}
                options={AGGREGATION_OPTIONS.map((value) => ({
                  value,
                  label: AGGREGATION_LABELS[value],
                }))}
                onChange={(value) => {
                  const next = { ...settings, aggregation: value };
                  setCursor(null);
                  setSettings(next);
                  tell(next);
                }}
              />
              <SegmentedControl
                legend={COMMON.scale}
                name="overview-scale"
                value={settings.scale}
                options={SCALES.map((value) => ({ value, label: COMMON.scaleLabels[value] }))}
                onChange={(scale) => {
                  setSettings({ ...settings, scale });
                  announce(COMMON.scaleAnnouncement(COMMON.scaleLabels[scale]));
                }}
              />
            </div>
            <div className={styles.buttonRow} role="group" aria-label={COMMON.view}>
              <Button size="sm" onClick={() => zoom(0.5)} disabled={span <= MIN_SPAN}>
                {OVERVIEW_COPY.zoomIn}
              </Button>
              <Button size="sm" onClick={() => zoom(2)} disabled={span >= TOTAL}>
                {OVERVIEW_COPY.zoomOut}
              </Button>
              <Button
                size="sm"
                onClick={() => setWindow(panWindow(settings.window, -span / 2, EXTENT), true)}
                disabled={settings.window.start <= EXTENT.start}
              >
                {OVERVIEW_COPY.panLeft}
              </Button>
              <Button
                size="sm"
                onClick={() => setWindow(panWindow(settings.window, span / 2, EXTENT), true)}
                disabled={settings.window.end >= EXTENT.end}
              >
                {OVERVIEW_COPY.panRight}
              </Button>
              <Button
                size="sm"
                variant="quiet"
                onClick={() => setWindow(EXTENT, true)}
                disabled={span >= TOTAL}
              >
                {OVERVIEW_COPY.showAll}
              </Button>
            </div>
            <p className={styles.mute}>{OVERVIEW_COPY.gestures}</p>
          </>
        }
        tableActions={
          <CsvActions
            header={OVERVIEW_COPY.csvHeader}
            rows={overviewCsv(selected)}
            filename={OVERVIEW_COPY.fileName}
          />
        }
        overlay={
          <>
            <SeriesCursor
              ref={cursorRef}
              label={COMMON.explore(OVERVIEW_COPY.chart)}
              index={cursor}
              length={selected.length}
              valueText={(index) => bucketText(selected[index], aggregation)}
              onMove={setCursor}
              indexAt={(fraction) =>
                Math.max(0, bucketNear(selected, settings.window.start + fraction * span))
              }
              style={area}
              onPointerDown={(event) => {
                const from = settings.window;
                startDrag(
                  event,
                  (delta) => setWindow(panWindow(from, -delta * span, EXTENT), false),
                  () => tell(latest.current)
                );
              }}
            />
            {active ? (
              <Tooltip
                x={((active.start + active.end) / 2 - shown.start) / (shown.end - shown.start)}
                y={0.15}
                style={area}
                lines={bucketText(active, aggregation).split(": ")}
              />
            ) : null}
          </>
        }
        brush={
          <RangeBrush
            range={{ from: toFraction(settings.window.start), to: toFraction(settings.window.end) }}
            style={stripArea}
            label={OVERVIEW_COPY.overview}
            startLabel={OVERVIEW_COPY.brushStart}
            endLabel={OVERVIEW_COPY.brushEnd}
            valueText={(fraction) => formatDay(snap(toTime(fraction)))}
            step={DAY_MS / TOTAL}
            minSpan={MIN_SPAN / TOTAL}
            onChange={({ from, to }) =>
              setWindow({ start: snap(toTime(from)), end: snap(toTime(to)) }, false, false)
            }
            onCommit={() => tell(latest.current)}
          />
        }
      />
    </div>
  );
};

export default OverviewLab;
