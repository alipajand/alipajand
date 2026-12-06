"use client";

import { useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { announce } from "components/lab/announcer";
import { RUN_LABELS } from "data/performanceLab/lab";
import { DEVICE_COPY } from "data/performanceLab/method";
import {
  readEnvironment,
  supportsEntryType,
  supportsWorkers,
  usedHeapBytes,
} from "features/playground/performance/measure/environment";
import { useLabRun } from "features/playground/performance/measure/runs";
import { sampleFrames } from "features/playground/performance/measure/timing";
import {
  estimateRefreshInterval,
  frameIntervals,
} from "features/playground/performance/model/frames";
import {
  DeviceView,
  supportRows,
  type DeviceFacts,
} from "features/playground/performance/method/DeviceView";
import styles from "features/playground/performance/Performance.module.css";
import { useReducedMotion } from "utils/motion/reducedMotion";

const DeviceLab = () => {
  const run = useLabRun();
  const [refreshHz, setRefreshHz] = useState<number | null>(null);
  const reducedMotion = useReducedMotion();
  const [environment] = useState(readEnvironment);
  const [support] = useState(() =>
    supportRows(supportsEntryType, supportsWorkers(), usedHeapBytes() !== null)
  );

  const facts: DeviceFacts = {
    browser: environment.browser,
    platform: environment.platform,
    cores: environment.cores ? DEVICE_COPY.cores(environment.cores) : DEVICE_COPY.notReported,
    memory: environment.memoryGb
      ? DEVICE_COPY.memory(environment.memoryGb)
      : DEVICE_COPY.notReported,
    motion: DEVICE_COPY.motion(reducedMotion),
    refresh: refreshHz ? DEVICE_COPY.refresh(refreshHz) : DEVICE_COPY.notRead,
  };

  const measure = async () => {
    const signal = run.start();
    if (!signal) return;
    try {
      const times = await sampleFrames(1000, signal);
      const interval = estimateRefreshInterval(frameIntervals(times));
      if (interval && !signal.aborted) {
        setRefreshHz(1000 / interval);
        announce(DEVICE_COPY.refreshAnnouncement(1000 / interval));
      }
    } finally {
      run.finish();
    }
  };

  return (
    <div className={styles.stack}>
      <div className={styles.buttonRow}>
        <Button
          size="sm"
          onClick={measure}
          loading={run.running}
          loadingLabel={DEVICE_COPY.measuringRefresh}
          disabled={run.blocked}
        >
          {DEVICE_COPY.measureRefresh}
        </Button>
        {run.blocked ? <p className={styles.note}>{RUN_LABELS.busy}</p> : null}
      </div>
      <DeviceView facts={facts} support={support} />
    </div>
  );
};

export default DeviceLab;
