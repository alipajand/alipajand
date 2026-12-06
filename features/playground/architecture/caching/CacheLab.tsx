"use client";

import { useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { RadioGroup } from "components/hairline/RadioGroup/RadioGroup";
import { Slider } from "components/hairline/Slider/Slider";
import {
  CACHE_COPY,
  CACHE_EXPERIMENT,
  CACHE_LATENCY,
  CACHE_POLICY_DESCRIPTIONS,
  CACHE_POLICY_LABELS,
  CACHE_POLICY_LEGEND,
  CACHE_STALE_TIME,
} from "data/architectureLab/caching";
import { LAB_RESET_LABEL } from "data/playground";
import {
  CACHE_DEFAULTS,
  type CacheSettings,
  createCache,
} from "features/playground/architecture/caching/cache";
import { CacheView } from "features/playground/architecture/caching/CacheView";
import { CACHE_POLICIES, CACHE_VIEWERS } from "features/playground/architecture/model/cache";
import styles from "features/playground/architecture/Architecture.module.css";
import { announce } from "features/playground/architecture/viz/announcer";
import { ClockControls } from "features/playground/architecture/viz/ClockControls";
import { useClock, useSimulation } from "features/playground/architecture/viz/playback";

const CacheLab = () => {
  const [settings, setSettings] = useState<CacheSettings>(CACHE_DEFAULTS);
  const [running, setRunning] = useState(false);
  const { snapshot, act, reset } = useSimulation(() => createCache(CACHE_DEFAULTS));
  useClock(running, (ms) => act((cache) => cache.advance(ms)));

  const restart = (next: CacheSettings) => {
    setSettings(next);
    setRunning(false);
    reset(() => createCache(next));
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <RadioGroup
          orientation="horizontal"
          legend={CACHE_POLICY_LEGEND}
          name="cache-policy"
          options={CACHE_POLICIES.map((value) => ({ value, label: CACHE_POLICY_LABELS[value] }))}
          value={settings.policy}
          onChange={(policy) => {
            restart({ ...settings, policy });
            announce(CACHE_COPY.announce(CACHE_POLICY_LABELS[policy]));
          }}
        />
        <Slider
          label={CACHE_STALE_TIME.label}
          min={CACHE_STALE_TIME.min}
          max={CACHE_STALE_TIME.max}
          unit={CACHE_STALE_TIME.unit}
          value={settings.staleSeconds}
          onChange={(staleSeconds) => restart({ ...settings, staleSeconds })}
        />
        <Slider
          label={CACHE_LATENCY.label}
          min={CACHE_LATENCY.min}
          max={CACHE_LATENCY.max}
          step={CACHE_LATENCY.step}
          unit={CACHE_LATENCY.unit}
          value={settings.latencyMs}
          onChange={(latencyMs) => restart({ ...settings, latencyMs })}
        />
      </div>
      <p className={styles.description}>{CACHE_POLICY_DESCRIPTIONS[settings.policy]}</p>
      <div className={styles.buttonRow} role="group" aria-label={CACHE_COPY.actions}>
        {CACHE_VIEWERS.map((viewer) =>
          snapshot.viewers[viewer].mounted ? (
            <span key={viewer} className={styles.buttonPair}>
              <Button
                size="sm"
                variant="outline"
                onClick={() => act((cache) => cache.unmount(viewer))}
              >
                {CACHE_COPY.unmount(viewer)}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => act((cache) => cache.refetch(viewer))}
              >
                {CACHE_COPY.refetch(viewer)}
              </Button>
            </span>
          ) : (
            <Button
              key={viewer}
              size="sm"
              variant="solid"
              onClick={() => act((cache) => cache.mount(viewer))}
            >
              {CACHE_COPY.mount(viewer)}
            </Button>
          )
        )}
        <Button size="sm" variant="outline" onClick={() => act((cache) => cache.changeServer())}>
          {CACHE_COPY.changeServer}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={settings.policy === "none" || snapshot.entry === null}
          onClick={() => act((cache) => cache.invalidate())}
        >
          {CACHE_COPY.invalidate}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={snapshot.inFlight.length === 0}
          onClick={() => act((cache) => cache.cancel())}
        >
          {CACHE_COPY.cancel}
        </Button>
        <Button size="sm" variant="quiet" onClick={() => restart(settings)}>
          {LAB_RESET_LABEL}
        </Button>
      </div>
      <ClockControls
        label={CACHE_EXPERIMENT.title}
        time={snapshot.time}
        running={running}
        onRunningChange={setRunning}
        onAdvance={(ms) => act((cache) => cache.advance(ms))}
      />
      <CacheView snapshot={snapshot} />
    </div>
  );
};

export default CacheLab;
