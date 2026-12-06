"use client";

import { useReducer } from "react";

import { Button } from "components/hairline/Button/Button";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Switch } from "components/hairline/Switch/Switch";
import { LAB_RESET_LABEL } from "data/playground";
import { CONFLICT_COPY, CONFLICT_INITIAL, SAVE_MODE_LABELS } from "data/architectureLab/resilience";
import styles from "features/playground/architecture/Architecture.module.css";
import {
  type ConflictAction,
  type ConflictWorld,
  conflictReducer,
  createConflictWorld,
  SAVE_MODES,
} from "features/playground/architecture/model/conflict";
import { ConflictView } from "features/playground/architecture/resilience/ConflictView";

type LabAction = ConflictAction | { type: "restart" };

const reducer = (world: ConflictWorld, action: LabAction): ConflictWorld =>
  action.type === "restart"
    ? createConflictWorld(CONFLICT_INITIAL, world.mode, world.notify)
    : conflictReducer(world, action);

const ConflictLab = () => {
  const [world, dispatch] = useReducer(reducer, CONFLICT_INITIAL, (value) =>
    createConflictWorld(value)
  );
  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <SegmentedControl
          legend={CONFLICT_COPY.mode}
          name="conflict-mode"
          options={SAVE_MODES.map((value) => ({ value, label: SAVE_MODE_LABELS[value] }))}
          value={world.mode}
          onChange={(mode) => dispatch({ type: "mode", mode })}
        />
        <Switch
          label={CONFLICT_COPY.notify}
          description={CONFLICT_COPY.notifyHint}
          checked={world.notify}
          onChange={(event) => dispatch({ type: "notify", notify: event.target.checked })}
        />
        <Button size="sm" variant="quiet" onClick={() => dispatch({ type: "restart" })}>
          {LAB_RESET_LABEL}
        </Button>
      </div>
      <ConflictView world={world} dispatch={dispatch} />
    </div>
  );
};

export default ConflictLab;
