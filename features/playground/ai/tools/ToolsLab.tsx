"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Select } from "components/hairline/Select/Select";
import { announce } from "components/lab/announcer";
import { useClock, useSimulation } from "components/lab/playback";
import { COMMON } from "data/aiLab/lab";
import { TOOL_SCENARIOS, TOOL_WORLD, TOOLS_COPY, type ToolScenarioId } from "data/aiLab/tools";
import styles from "features/playground/ai/Ai.module.css";
import { createAgentRun } from "features/playground/ai/model/agent";
import { ToolsView } from "features/playground/ai/tools/ToolsView";
import { createScheduler } from "utils/scheduler";

/** The approval card disappears once decided, so focus moves to the calls it affected. */
const focusCalls = () =>
  window.requestAnimationFrame(() => document.getElementById("tool-calls")?.focus());

const scenarioFor = (id: ToolScenarioId) => TOOL_SCENARIOS.find((scenario) => scenario.id === id)!;

const build = (id: ToolScenarioId, finished: boolean) => () => {
  const scheduler = createScheduler();
  const agent = createAgentRun({ scheduler, script: scenarioFor(id).script, world: TOOL_WORLD });
  if (finished) {
    agent.start();
    scheduler.runAll();
  }
  return {
    scheduler,
    agent,
    snapshot: () => ({ ...agent.snapshot(), pending: scheduler.pending() }),
  };
};

const ToolsLab = () => {
  const [scenarioId, setScenarioId] = useState<ToolScenarioId>(TOOL_SCENARIOS[0].id);
  const { snapshot, act, reset } = useSimulation(build(scenarioId, true));
  const lastStatus = useRef(snapshot.status);

  useClock(snapshot.pending > 0, (ms) => act((model) => model.scheduler.advanceBy(ms)));

  useEffect(() => {
    if (snapshot.status === lastStatus.current) return;
    lastStatus.current = snapshot.status;
    if (snapshot.status === "awaiting-approval") {
      const pending = snapshot.calls.find((call) => call.approval === "pending");
      if (pending) announce(TOOLS_COPY.announceApproval(pending.tool));
    } else if (snapshot.status === "done") {
      announce(`${TOOLS_COPY.announceDone} ${snapshot.answer ?? ""}`.trim());
    } else if (snapshot.status === "cancelled") {
      announce(TOOLS_COPY.announceCancelled);
    }
  }, [snapshot]);

  const active = snapshot.status === "running" || snapshot.status === "awaiting-approval";

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={TOOLS_COPY.scenario}
          size="sm"
          value={scenarioId}
          options={TOOL_SCENARIOS.map((scenario) => ({
            value: scenario.id,
            label: scenario.label,
          }))}
          onChange={(event) => {
            const next = event.target.value as ToolScenarioId;
            setScenarioId(next);
            lastStatus.current = "idle";
            reset(build(next, false));
          }}
        />
      </div>
      <div className={styles.buttonRow}>
        <Button
          size="sm"
          variant="solid"
          disabled={active}
          onClick={() => act((model) => model.agent.start())}
        >
          {snapshot.run === 0 ? TOOLS_COPY.run : TOOLS_COPY.runAgain}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!active}
          onClick={() => act((model) => model.agent.cancel())}
        >
          {COMMON.cancel}
        </Button>
        <Button
          size="sm"
          variant="quiet"
          onClick={() => {
            lastStatus.current = "idle";
            reset(build(scenarioId, false));
          }}
        >
          {COMMON.reset}
        </Button>
      </div>
      <ToolsView
        scenario={scenarioFor(scenarioId)}
        snapshot={snapshot}
        actions={{
          approve: (callId) => {
            act((model) => model.agent.approve(callId));
            announce(TOOLS_COPY.announceDecision(true));
            focusCalls();
          },
          reject: (callId) => {
            act((model) => model.agent.reject(callId));
            announce(TOOLS_COPY.announceDecision(false));
            focusCalls();
          },
        }}
      />
    </div>
  );
};

export default ToolsLab;
