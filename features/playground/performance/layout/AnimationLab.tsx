"use client";

import { useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Select } from "components/hairline/Select/Select";
import { announce } from "components/lab/announcer";
import { formatMs, RUN_LABELS, STOP_REASONS } from "data/performanceLab/lab";
import {
  ANIMATION_BOX_COUNTS,
  ANIMATION_COPY,
  ANIMATION_EXPERIMENT,
  ANIMATION_PROPERTY_LABELS,
  type AnimatedProperty,
} from "data/performanceLab/layout";
import { Cover, useCoverMotion } from "features/playground/performance/measure/Cover";
import { addResult, stopReason, useLabRun } from "features/playground/performance/measure/runs";
import { sampleFrames } from "features/playground/performance/measure/timing";
import {
  analyzeFrames,
  type FrameReport,
  frameIntervals,
} from "features/playground/performance/model/frames";
import { histogram } from "features/playground/performance/model/stats";
import { AnimationStage } from "features/playground/performance/layout/LayoutView";
import styles from "features/playground/performance/Performance.module.css";
import { FrameChart, Histogram } from "features/playground/performance/viz/Charts";
import { CompareBars, StatsTable } from "features/playground/performance/viz/Tables";

const RUN_MS = 2000;
const BOX = 8;

interface Outcome {
  label: string;
  report: FrameReport;
  intervals: number[];
  stopped: string | null;
}

const PROPERTIES: readonly AnimatedProperty[] = ["left", "transform"];

const AnimationLab = () => {
  const run = useLabRun();
  const cover = useCoverMotion();
  const [property, setProperty] = useState<AnimatedProperty>("left");
  const [boxes, setBoxes] = useState<number>(ANIMATION_BOX_COUNTS[1]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [history, setHistory] = useState<{ label: string; fps: number }[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);

  const start = async () => {
    const stage = stageRef.current;
    const signal = run.start();
    if (!signal || !stage) {
      run.finish();
      return;
    }
    const label = ANIMATION_COPY.runLabel(ANIMATION_PROPERTY_LABELS[property], boxes);
    announce(RUN_LABELS.started(label));
    const travel = Math.max(0, stage.clientWidth - BOX);
    const animations = Array.from(stage.children, (box, index) =>
      box.animate(
        property === "left"
          ? [{ left: "0px" }, { left: `${travel}px` }]
          : [{ transform: "translateX(0)" }, { transform: `translateX(${travel}px)` }],
        {
          duration: 900 + (index % 7) * 60,
          iterations: Infinity,
          direction: "alternate",
          easing: "linear",
        }
      )
    );
    try {
      const times = await sampleFrames(RUN_MS, signal);
      const report = analyzeFrames(times);
      const intervals = frameIntervals(times);
      const reason = stopReason(signal);
      setOutcome({ label, report, intervals, stopped: reason ? STOP_REASONS[reason] : null });
      setHistory((current) => [
        ...current.filter((entry) => entry.label !== label),
        { label, fps: report.fps },
      ]);
      addResult({
        experiment: ANIMATION_EXPERIMENT.title,
        label,
        metric: ANIMATION_COPY.metric,
        unit: "ms",
        warmUp: 0,
        samples: intervals,
        summary: report.summary,
        note: [
          ANIMATION_COPY.summary(report.fps.toFixed(0), report.dropped, report.longFrames),
          reason ? STOP_REASONS[reason] : null,
        ]
          .filter(Boolean)
          .join(" · "),
      });
      announce(ANIMATION_COPY.announce(label, report.fps.toFixed(0)));
    } finally {
      animations.forEach((animation) => animation.cancel());
      run.finish();
    }
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <SegmentedControl
          legend={ANIMATION_COPY.property}
          name="animated-property"
          options={PROPERTIES.map((value) => ({ value, label: ANIMATION_PROPERTY_LABELS[value] }))}
          value={property}
          onChange={setProperty}
        />
        <Select
          label={ANIMATION_COPY.boxes}
          options={ANIMATION_BOX_COUNTS.map((count) => ({
            value: String(count),
            label: String(count),
          }))}
          value={String(boxes)}
          disabled={run.running}
          onChange={(event) => setBoxes(Number(event.target.value))}
        />
      </div>
      <div className={styles.buttonRow}>
        <Button size="sm" variant="solid" disabled={run.running || run.blocked} onClick={start}>
          {ANIMATION_COPY.run}
        </Button>
        {run.running ? (
          <Button size="sm" variant="quiet" onClick={run.stop}>
            {RUN_LABELS.stop}
          </Button>
        ) : null}
      </div>
      {run.blocked ? <p className={styles.note}>{RUN_LABELS.busy}</p> : null}
      <div className={styles.stage}>
        <AnimationStage boxes={boxes} stageRef={stageRef} />
        <Cover active={cover && run.running} />
      </div>
      {outcome ? (
        <div className={styles.stack}>
          <StatsTable
            id="animation-results"
            caption={`${outcome.label}: ${ANIMATION_COPY.metric.toLowerCase()}, in milliseconds.`}
            rows={[
              {
                label: ANIMATION_COPY.metric,
                summary: outcome.report.summary,
                note: ANIMATION_COPY.summary(
                  outcome.report.fps.toFixed(0),
                  outcome.report.dropped,
                  outcome.report.longFrames
                ),
              },
            ]}
            showNote={false}
          />
          {outcome.stopped ? <p className={styles.note}>{outcome.stopped}</p> : null}
          <FrameChart
            id="animation-frames"
            caption={ANIMATION_COPY.frameCaption}
            intervals={outcome.intervals}
            refreshMs={outcome.report.refreshMs}
            refreshLabel={ANIMATION_COPY.refresh(
              outcome.report.refreshMs ? formatMs(outcome.report.refreshMs) : "–"
            )}
            headers={ANIMATION_COPY.frameHeaders}
          />
          <Histogram
            id="animation-histogram"
            caption={ANIMATION_COPY.histogramCaption}
            bins={histogram(outcome.intervals, 12)}
            headers={ANIMATION_COPY.histogramHeaders}
          />
        </div>
      ) : null}
      {history.length > 0 ? (
        <CompareBars
          id="animation-compare"
          caption={ANIMATION_COPY.compareCaption}
          headers={{ label: ANIMATION_COPY.property, value: ANIMATION_COPY.fps }}
          rows={history.map((entry) => ({
            label: entry.label,
            value: entry.fps,
            text: entry.fps.toFixed(0),
          }))}
        />
      ) : null}
    </div>
  );
};

export default AnimationLab;
