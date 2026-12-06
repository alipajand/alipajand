"use client";

import { useMemo, useState } from "react";

import { Select } from "components/hairline/Select/Select";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Slider } from "components/hairline/Slider/Slider";
import {
  RACE_COPY,
  RACE_EXPERIMENT,
  RACE_FAILURE,
  RACE_POLICY_SHORT,
  RACE_SCENARIOS,
  RACE_SEED,
  type RaceScenarioId,
} from "data/architectureLab/requests";
import {
  isMismatch,
  RACE_POLICIES,
  type RacePolicy,
} from "features/playground/architecture/model/requests";
import styles from "features/playground/architecture/Architecture.module.css";
import {
  RACE_DEFAULTS,
  raceMoments,
  raceScenario,
  type RaceSettings,
  raceTraces,
} from "features/playground/architecture/requests/race";
import { RaceView } from "features/playground/architecture/requests/RaceView";
import { announce } from "features/playground/architecture/viz/announcer";
import { usePlayback } from "features/playground/architecture/viz/playback";
import { PlaybackControls } from "features/playground/architecture/viz/PlaybackControls";

const RaceLab = () => {
  const [settings, setSettings] = useState<RaceSettings>(RACE_DEFAULTS);
  const [detail, setDetail] = useState<RacePolicy>("naive");
  const traces = useMemo(() => raceTraces(settings), [settings]);
  const moments = useMemo(() => raceMoments(traces), [traces]);
  const playback = usePlayback(moments.length);
  const scenario = raceScenario(settings.scenario);
  const time = playback.position === 0 ? -1 : moments[playback.position - 1];

  const update = (next: Partial<RaceSettings>) => {
    const merged = { ...settings, ...next };
    setSettings(merged);
    playback.finish();
    const finished = raceTraces(merged);
    announce(
      RACE_POLICIES.map((policy) =>
        RACE_COPY.announce(
          RACE_POLICY_SHORT[policy],
          isMismatch(finished[policy].final) ? RACE_COPY.mismatch : RACE_COPY.match
        )
      ).join(" ")
    );
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={RACE_COPY.scenario}
          size="sm"
          options={RACE_SCENARIOS.map(({ id, label }) => ({ value: id, label }))}
          value={settings.scenario}
          onChange={(event) => update({ scenario: event.target.value as RaceScenarioId })}
        />
        {settings.scenario === "seeded" ? (
          <>
            <Slider
              label={RACE_SEED.label}
              min={RACE_SEED.min}
              max={RACE_SEED.max}
              value={settings.seed}
              onChange={(seed) => update({ seed })}
            />
            <Slider
              label={RACE_FAILURE.label}
              min={RACE_FAILURE.min}
              max={RACE_FAILURE.max}
              step={RACE_FAILURE.step}
              unit={RACE_FAILURE.unit}
              value={settings.failure}
              onChange={(failure) => update({ failure })}
            />
          </>
        ) : null}
      </div>
      <p className={styles.description}>
        {scenario.description}{" "}
        <span className={styles.mute}>
          {RACE_COPY.options(scenario.options.timeoutMs, scenario.options.maxRetries)}
        </span>
      </p>
      <PlaybackControls playback={playback} total={moments.length} label={RACE_EXPERIMENT.title} />
      <SegmentedControl
        legend={RACE_COPY.detail}
        name="race-detail"
        options={RACE_POLICIES.map((value) => ({ value, label: RACE_POLICY_SHORT[value] }))}
        value={detail}
        onChange={setDetail}
      />
      <RaceView traces={traces} time={time} detail={detail} />
    </div>
  );
};

export default RaceLab;
