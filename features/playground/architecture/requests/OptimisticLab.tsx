"use client";

import { useMemo, useState } from "react";

import { Select } from "components/hairline/Select/Select";
import { Slider } from "components/hairline/Slider/Slider";
import {
  OPTIMISTIC_COPY,
  OPTIMISTIC_EXPERIMENT,
  OPTIMISTIC_SCENARIOS,
  OPTIMISTIC_SEED,
  OPTIMISTIC_STRATEGY_LABELS,
  type OptimisticScenarioId,
} from "data/architectureLab/requests";
import { OPTIMISTIC_STRATEGIES } from "features/playground/architecture/model/optimistic";
import styles from "features/playground/architecture/Architecture.module.css";
import {
  OPTIMISTIC_DEFAULTS,
  optimisticMoments,
  optimisticMutations,
  type OptimisticSettings,
  optimisticTraces,
} from "features/playground/architecture/requests/optimistic";
import { OptimisticView } from "features/playground/architecture/requests/OptimisticView";
import { announce } from "features/playground/architecture/viz/announcer";
import { usePlayback } from "features/playground/architecture/viz/playback";
import { PlaybackControls } from "features/playground/architecture/viz/PlaybackControls";

const OptimisticLab = () => {
  const [settings, setSettings] = useState<OptimisticSettings>(OPTIMISTIC_DEFAULTS);
  const traces = useMemo(() => optimisticTraces(settings), [settings]);
  const moments = useMemo(() => optimisticMoments(traces), [traces]);
  const playback = usePlayback(moments.length);
  const time = playback.position === 0 ? -1 : moments[playback.position - 1];
  const scenario = OPTIMISTIC_SCENARIOS.find((entry) => entry.id === settings.scenario)!;

  const update = (next: Partial<OptimisticSettings>) => {
    const merged = { ...settings, ...next };
    setSettings(merged);
    playback.finish();
    const finished = optimisticTraces(merged);
    announce(
      OPTIMISTIC_COPY.announce(
        OPTIMISTIC_STRATEGIES.map(
          (strategy) =>
            `${OPTIMISTIC_STRATEGY_LABELS[strategy]}: ${
              finished[strategy].diverged ? OPTIMISTIC_COPY.disagrees : OPTIMISTIC_COPY.agrees
            }`
        ).join(". ")
      )
    );
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={OPTIMISTIC_COPY.scenario}
          size="sm"
          options={OPTIMISTIC_SCENARIOS.map(({ id, label }) => ({ value: id, label }))}
          value={settings.scenario}
          onChange={(event) => update({ scenario: event.target.value as OptimisticScenarioId })}
        />
        {settings.scenario === "seeded" ? (
          <Slider
            label={OPTIMISTIC_SEED.label}
            min={OPTIMISTIC_SEED.min}
            max={OPTIMISTIC_SEED.max}
            value={settings.seed}
            onChange={(seed) => update({ seed })}
          />
        ) : null}
      </div>
      <p className={styles.description}>{scenario.description}</p>
      <PlaybackControls
        playback={playback}
        total={moments.length}
        label={OPTIMISTIC_EXPERIMENT.title}
      />
      <OptimisticView traces={traces} mutations={optimisticMutations(settings)} time={time} />
    </div>
  );
};

export default OptimisticLab;
