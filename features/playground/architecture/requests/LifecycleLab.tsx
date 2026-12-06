"use client";

import { useState } from "react";

import { Button } from "components/hairline/Button/Button";
import {
  LIFECYCLE_COPY,
  LIFECYCLE_EVENT_LABELS,
  LIFECYCLE_STATUS_LABELS,
} from "data/architectureLab/requests";
import {
  allowedEvents,
  INITIAL_LIFECYCLE,
  LIFECYCLE_EVENTS,
  transition,
} from "features/playground/architecture/model/lifecycle";
import styles from "features/playground/architecture/Architecture.module.css";
import { LifecycleView } from "features/playground/architecture/requests/LifecycleView";
import { announce } from "features/playground/architecture/viz/announcer";

const LifecycleLab = () => {
  const [state, setState] = useState(INITIAL_LIFECYCLE);
  const allowed = new Set(allowedEvents(state.status));

  return (
    <div className={styles.stack}>
      <div className={styles.buttonRow} role="group" aria-label={LIFECYCLE_COPY.controls}>
        {LIFECYCLE_EVENTS.map((event) => (
          <Button
            key={event}
            size="sm"
            variant={event === "start" ? "solid" : "outline"}
            disabled={!allowed.has(event)}
            onClick={() => {
              const next = transition(state, event);
              setState(next);
              announce(
                LIFECYCLE_COPY.announce(
                  LIFECYCLE_EVENT_LABELS[event],
                  LIFECYCLE_STATUS_LABELS[next.status]
                )
              );
            }}
          >
            {LIFECYCLE_EVENT_LABELS[event]}
          </Button>
        ))}
      </div>
      <LifecycleView state={state} />
    </div>
  );
};

export default LifecycleLab;
