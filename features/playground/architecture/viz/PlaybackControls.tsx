"use client";

import { Button } from "components/hairline/Button/Button";
import { PLAYBACK_LABELS } from "data/architectureLab/lab";
import type { Playback } from "features/playground/architecture/viz/playback";
import styles from "features/playground/architecture/viz/Viz.module.css";

interface PlaybackControlsProps {
  playback: Playback;
  total: number;
  /** Names the group when a page has several. */
  label: string;
}

export const PlaybackControls = ({ playback, total, label }: PlaybackControlsProps) => (
  <div className={styles.playback} role="group" aria-label={`${label}: ${PLAYBACK_LABELS.group}`}>
    <Button
      size="sm"
      variant="outline"
      onClick={playback.playing ? playback.pause : playback.play}
      aria-pressed={playback.playing}
    >
      {playback.playing ? PLAYBACK_LABELS.pause : PLAYBACK_LABELS.play}
    </Button>
    <Button size="sm" variant="outline" onClick={playback.step} disabled={playback.atEnd}>
      {PLAYBACK_LABELS.step}
    </Button>
    <Button size="sm" variant="quiet" onClick={playback.restart} disabled={playback.position === 0}>
      {PLAYBACK_LABELS.restart}
    </Button>
    <span className={styles.position}>{PLAYBACK_LABELS.position(playback.position, total)}</span>
  </div>
);
