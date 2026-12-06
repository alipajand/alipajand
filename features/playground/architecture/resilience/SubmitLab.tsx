"use client";

import { useMemo, useState } from "react";

import { Switch } from "components/hairline/Switch/Switch";
import {
  SUBMIT_COPY,
  SUBMIT_DEFAULTS,
  SUBMIT_EXPERIMENT,
  SUBMIT_GUARD_LABELS,
} from "data/architectureLab/resilience";
import styles from "features/playground/architecture/Architecture.module.css";
import { SUBMIT_GUARDS } from "features/playground/architecture/model/submit";
import {
  submitMoments,
  type SubmitSettings,
  submitTraces,
} from "features/playground/architecture/resilience/submit";
import { SubmitView } from "features/playground/architecture/resilience/SubmitView";
import { announce } from "features/playground/architecture/viz/announcer";
import { usePlayback } from "features/playground/architecture/viz/playback";
import { PlaybackControls } from "features/playground/architecture/viz/PlaybackControls";

const SubmitLab = () => {
  const [settings, setSettings] = useState<SubmitSettings>(SUBMIT_DEFAULTS);
  const traces = useMemo(() => submitTraces(settings), [settings]);
  const moments = useMemo(() => submitMoments(traces), [traces]);
  const playback = usePlayback(moments.length);
  const time = playback.position === 0 ? -1 : moments[playback.position - 1];

  const update = (next: Partial<SubmitSettings>) => {
    const merged = { ...settings, ...next };
    setSettings(merged);
    playback.finish();
    const finished = submitTraces(merged);
    announce(
      SUBMIT_COPY.announce(
        SUBMIT_GUARDS.map(
          (guard) => `${SUBMIT_GUARD_LABELS[guard]} ${finished[guard].orders.length}`
        ).join(", ")
      )
    );
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Switch
          label={SUBMIT_COPY.doubleClick}
          description={SUBMIT_COPY.doubleClickHint}
          checked={settings.doubleClick}
          onChange={(event) => update({ doubleClick: event.target.checked })}
        />
        <Switch
          label={SUBMIT_COPY.lose}
          description={SUBMIT_COPY.loseHint}
          checked={settings.loseFirstResponse}
          onChange={(event) => update({ loseFirstResponse: event.target.checked })}
        />
      </div>
      <PlaybackControls
        label={SUBMIT_EXPERIMENT.title}
        playback={playback}
        total={moments.length}
      />
      <SubmitView traces={traces} time={time} />
    </div>
  );
};

export default SubmitLab;
