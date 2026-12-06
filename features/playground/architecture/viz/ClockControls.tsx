"use client";

import { Button } from "components/hairline/Button/Button";
import { CLOCK_LABELS } from "data/architectureLab/lab";
import styles from "features/playground/architecture/viz/Viz.module.css";

interface ClockControlsProps {
  label: string;
  time: number;
  running: boolean;
  onRunningChange: (running: boolean) => void;
  onAdvance: (ms: number) => void;
  steps?: readonly number[];
}

export const ClockControls = ({
  label,
  time,
  running,
  onRunningChange,
  onAdvance,
  steps = [1, 5],
}: ClockControlsProps) => (
  <div className={styles.playback} role="group" aria-label={`${label}: ${CLOCK_LABELS.group}`}>
    <Button
      size="sm"
      variant="outline"
      onClick={() => onRunningChange(!running)}
      aria-pressed={running}
    >
      {running ? CLOCK_LABELS.pause : CLOCK_LABELS.run}
    </Button>
    {steps.map((seconds) => (
      <Button key={seconds} size="sm" variant="outline" onClick={() => onAdvance(seconds * 1000)}>
        {CLOCK_LABELS.advance(seconds)}
      </Button>
    ))}
    <span className={styles.position}>{CLOCK_LABELS.time(time)}</span>
  </div>
);
