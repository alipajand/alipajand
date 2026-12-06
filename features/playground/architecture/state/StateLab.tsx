"use client";

import { useState, useSyncExternalStore } from "react";

import { Button } from "components/hairline/Button/Button";
import { RadioGroup } from "components/hairline/RadioGroup/RadioGroup";
import { LAB_RESET_LABEL } from "data/playground";
import {
  INBOX_COPY,
  INBOX_MESSAGES,
  RENDER_TREE_HINT,
  RENDER_TREE_LABEL,
  renderCountLabel,
  STATE_STRATEGY_DESCRIPTIONS,
  STATE_STRATEGY_LABELS,
  STATE_STRATEGY_LEGEND,
  stateStrategyAnnouncement,
} from "data/architectureLab/state";
import {
  STATE_STRATEGIES,
  type StateStrategy,
} from "features/playground/architecture/model/renders";
import styles from "features/playground/architecture/Architecture.module.css";
import { Inbox } from "features/playground/architecture/state/Inbox";
import {
  createRenderRegistry,
  type RenderRegistry,
  RenderRegistryContext,
} from "features/playground/architecture/state/renderRegistry";
import { describeRenderChange, inboxRenderTree } from "features/playground/architecture/state/tree";
import { announce } from "features/playground/architecture/viz/announcer";
import { RenderTree } from "features/playground/architecture/viz/RenderTree";

const INITIAL = { filter: "", messages: INBOX_MESSAGES };
const OPTIONS = STATE_STRATEGIES.map((value) => ({ value, label: STATE_STRATEGY_LABELS[value] }));

const RenderCounts = ({
  registry,
  strategy,
}: {
  registry: RenderRegistry;
  strategy: StateStrategy;
}) => {
  const snapshot = useSyncExternalStore(
    registry.subscribe,
    registry.getSnapshot,
    registry.getSnapshot
  );
  return (
    <div className={styles.treePanel}>
      <p className={styles.panelNote}>{RENDER_TREE_HINT}</p>
      <RenderTree
        label={RENDER_TREE_LABEL}
        nodes={inboxRenderTree(strategy, snapshot)}
        describeChange={describeRenderChange}
        countLabel={renderCountLabel}
      />
    </div>
  );
};

const StateLab = () => {
  const [strategy, setStrategy] = useState<StateStrategy>("lifted");
  const [run, setRun] = useState(() => ({ id: 0, registry: createRenderRegistry() }));

  const restart = (next: StateStrategy) => {
    setStrategy(next);
    setRun((current) => ({ id: current.id + 1, registry: createRenderRegistry() }));
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <RadioGroup
          orientation="horizontal"
          legend={STATE_STRATEGY_LEGEND}
          name="state-strategy"
          options={OPTIONS}
          value={strategy}
          onChange={(next) => {
            restart(next);
            announce(stateStrategyAnnouncement(STATE_STRATEGY_LABELS[next]));
          }}
        />
        <Button size="sm" variant="quiet" onClick={() => restart(strategy)}>
          {LAB_RESET_LABEL}
        </Button>
      </div>
      <p className={styles.description}>{STATE_STRATEGY_DESCRIPTIONS[strategy]}</p>
      <div className={styles.split}>
        <section
          className={styles.inbox}
          aria-label={INBOX_COPY.label}
          onPointerDownCapture={run.registry.mark}
          onKeyDownCapture={run.registry.mark}
        >
          <RenderRegistryContext value={run.registry}>
            <Inbox key={run.id} strategy={strategy} initial={INITIAL} />
          </RenderRegistryContext>
        </section>
        <RenderCounts registry={run.registry} strategy={strategy} />
      </div>
    </div>
  );
};

export default StateLab;
