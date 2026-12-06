"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Select } from "components/hairline/Select/Select";
import { announce } from "components/lab/announcer";
import { useClock, useSimulation } from "components/lab/playback";
import { COMMON } from "data/aiLab/lab";
import {
  STRUCTURED_COPY,
  STRUCTURED_SCENARIO_LABELS,
  STRUCTURED_SCRIPTS,
  type StructuredScenario,
} from "data/aiLab/streaming";
import styles from "features/playground/ai/Ai.module.css";
import { createStreamSession } from "features/playground/ai/model/stream";
import { finishStructured } from "features/playground/ai/model/structured";
import { StructuredView } from "features/playground/ai/streaming/StructuredView";
import { createScheduler } from "utils/scheduler";

const SCENARIOS = Object.keys(STRUCTURED_SCENARIO_LABELS) as StructuredScenario[];

const build = (scenario: StructuredScenario, finished: boolean) => () => {
  const scheduler = createScheduler();
  const session = createStreamSession({
    scheduler,
    script: STRUCTURED_SCRIPTS[scenario],
    fault: "none",
  });
  if (finished) {
    session.start();
    scheduler.runAll();
  }
  return {
    scheduler,
    session,
    snapshot: () => ({ ...session.snapshot(), pending: scheduler.pending() }),
  };
};

const StructuredLab = () => {
  const [scenario, setScenario] = useState<StructuredScenario>("valid");
  const { snapshot, act, reset } = useSimulation(build(scenario, true));
  const { message } = snapshot;
  const lastStatus = useRef(message.status);

  useClock(snapshot.pending > 0, (ms) => act((model) => model.scheduler.advanceBy(ms)), 50);

  useEffect(() => {
    if (message.status === lastStatus.current) return;
    lastStatus.current = message.status;
    if (message.status === "cancelled") announce(STRUCTURED_COPY.announceStopped);
    if (message.status !== "done") return;
    const outcome = finishStructured(message.text, message.finishReason ?? "stop");
    announce(
      outcome.status === "valid"
        ? STRUCTURED_COPY.announceValid
        : outcome.status === "cut-off"
          ? STRUCTURED_COPY.announceCutOff
          : STRUCTURED_COPY.announceRejected
    );
  }, [message]);

  const open = message.status === "waiting" || message.status === "streaming";

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={STRUCTURED_COPY.scenario}
          size="sm"
          value={scenario}
          options={SCENARIOS.map((value) => ({ value, label: STRUCTURED_SCENARIO_LABELS[value] }))}
          onChange={(event) => {
            const next = event.target.value as StructuredScenario;
            setScenario(next);
            lastStatus.current = "idle";
            reset(build(next, false));
          }}
        />
      </div>
      <div className={styles.buttonRow}>
        <Button
          size="sm"
          variant="solid"
          disabled={open}
          onClick={() => act((model) => model.session.start())}
        >
          {message.status === "idle" ? STRUCTURED_COPY.run : STRUCTURED_COPY.runAgain}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!open}
          onClick={() => act((model) => model.session.cancel())}
        >
          {COMMON.cancel}
        </Button>
      </div>
      <StructuredView message={message} />
    </div>
  );
};

export default StructuredLab;
