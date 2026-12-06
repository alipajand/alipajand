"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Switch } from "components/hairline/Switch/Switch";
import { ToastRegion } from "components/hairline/Toast/Toast";
import { LAB_RESET_LABEL } from "data/playground";
import {
  DELETION_COPY,
  DELETION_EXPERIMENT,
  DELETION_ITEMS,
  DELETION_OPTIONS,
} from "data/architectureLab/resilience";
import styles from "features/playground/architecture/Architecture.module.css";
import { createDeletions } from "features/playground/architecture/model/deletion";
import {
  deletionLabel,
  DeletionView,
} from "features/playground/architecture/resilience/DeletionView";
import { announce } from "features/playground/architecture/viz/announcer";
import { ClockControls } from "features/playground/architecture/viz/ClockControls";
import { useClock, useSimulation } from "features/playground/architecture/viz/playback";

const create = () => createDeletions(DELETION_ITEMS, DELETION_OPTIONS);

const DeletionLab = () => {
  const { snapshot, act, reset } = useSimulation(create);
  const [paused, setPaused] = useState(false);
  const [dismissed, setDismissed] = useState<readonly string[]>([]);
  const busy = snapshot.deletions.length > 0;
  useClock(busy && !paused, (ms) => act((model) => model.advance(ms)));

  const seen = useRef(0);
  useEffect(() => {
    for (const event of snapshot.events.slice(seen.current)) {
      if (event.kind === "rejected") announce(DELETION_COPY.restored(deletionLabel(event.item)));
    }
    seen.current = snapshot.events.length;
  }, [snapshot.events]);

  const toasts = snapshot.deletions
    .filter((deletion) => deletion.status === "pending" && !dismissed.includes(deletion.id))
    .map((deletion) => ({
      id: deletion.id,
      message: DELETION_COPY.toast(deletionLabel(deletion.id)),
      action: {
        label: DELETION_COPY.undo,
        onAction: () => act((model) => model.undo(deletion.id)),
      },
    }));

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Switch
          label={DELETION_COPY.failNext}
          description={DELETION_COPY.failHint}
          checked={snapshot.failNext}
          onChange={(event) => {
            const fail = event.target.checked;
            act((model) => model.failNext(fail));
          }}
        />
        <Button
          size="sm"
          variant="quiet"
          onClick={() => {
            setDismissed([]);
            reset();
          }}
        >
          {LAB_RESET_LABEL}
        </Button>
      </div>
      <ClockControls
        label={DELETION_EXPERIMENT.title}
        time={snapshot.time}
        running={busy && !paused}
        onRunningChange={(running) => setPaused(!running)}
        onAdvance={(ms) => act((model) => model.advance(ms))}
      />
      <DeletionView
        snapshot={snapshot}
        onDelete={(id) => {
          setDismissed((current) => current.filter((item) => item !== id));
          act((model) => model.remove(id));
        }}
      />
      <ToastRegion
        placement="inline"
        toasts={toasts}
        onDismiss={(id) => setDismissed((current) => [...current, id])}
      />
    </div>
  );
};

export default DeletionLab;
