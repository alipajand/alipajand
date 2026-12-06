"use client";

import { useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Switch } from "components/hairline/Switch/Switch";
import { LAB_RESET_LABEL } from "data/playground";
import { OFFLINE_COPY, OFFLINE_EXPERIMENT, OFFLINE_ITEMS } from "data/architectureLab/resilience";
import styles from "features/playground/architecture/Architecture.module.css";
import {
  createListOutbox,
  lostReplyOutbox,
} from "features/playground/architecture/resilience/outbox";
import { OfflineView } from "features/playground/architecture/resilience/OfflineView";
import { announce } from "features/playground/architecture/viz/announcer";
import { ClockControls } from "features/playground/architecture/viz/ClockControls";
import { useClock, useSimulation } from "features/playground/architecture/viz/playback";

const OfflineLab = () => {
  const [keys, setKeys] = useState(true);
  const [paused, setPaused] = useState(false);
  const { snapshot, act, reset } = useSimulation(() => createListOutbox(true));
  const busy =
    snapshot.online && snapshot.operations.some((operation) => operation.status !== "done");
  useClock(busy && !paused, (ms) => act((outbox) => outbox.advance(ms)));
  const next = OFFLINE_ITEMS[snapshot.operations.length];

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Switch
          label={OFFLINE_COPY.online}
          checked={snapshot.online}
          onChange={(event) => {
            const online = event.target.checked;
            act((outbox) => outbox.setOnline(online));
            announce(online ? OFFLINE_COPY.online : OFFLINE_COPY.offlineNotice);
          }}
        />
        <Switch
          label={OFFLINE_COPY.keys}
          description={OFFLINE_COPY.keysHint}
          checked={keys}
          onChange={(event) => {
            const enabled = event.target.checked;
            setKeys(enabled);
            reset(() => createListOutbox(enabled));
          }}
        />
      </div>
      <div className={styles.buttonRow}>
        <Button
          size="sm"
          variant="solid"
          disabled={next === undefined}
          onClick={() => act((outbox) => outbox.add(next))}
        >
          {next === undefined ? OFFLINE_COPY.full : OFFLINE_COPY.add(next)}
        </Button>
        <Button
          size="sm"
          variant="outline"
          aria-describedby="offline-drop-hint"
          onClick={() => {
            setPaused(false);
            reset(() => lostReplyOutbox(keys, OFFLINE_ITEMS[0]));
          }}
        >
          {OFFLINE_COPY.dropReply}
        </Button>
        <Button size="sm" variant="quiet" onClick={() => reset(() => createListOutbox(keys))}>
          {LAB_RESET_LABEL}
        </Button>
      </div>
      <p id="offline-drop-hint" className={styles.panelNote}>
        {OFFLINE_COPY.dropReplyHint}
      </p>
      <ClockControls
        label={OFFLINE_EXPERIMENT.title}
        time={snapshot.time}
        running={busy && !paused}
        onRunningChange={(running) => setPaused(!running)}
        onAdvance={(ms) => act((outbox) => outbox.advance(ms))}
      />
      <OfflineView snapshot={snapshot} />
    </div>
  );
};

export default OfflineLab;
