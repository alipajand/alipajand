"use client";

import { useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Checkbox } from "components/hairline/Checkbox/Checkbox";
import { Switch } from "components/hairline/Switch/Switch";
import { announce } from "components/lab/announcer";
import { BOUNDARIES_COPY, DEFENSE_DETAILS, DEFENSE_LABELS } from "data/aiLab/boundaries";
import styles from "features/playground/ai/Ai.module.css";
import {
  BoundariesDocument,
  BoundariesResult,
} from "features/playground/ai/boundaries/BoundariesView";
import { type Defense, DEFENSES, runBoundaries } from "features/playground/ai/model/boundaries";

const BoundariesLab = () => {
  const [enabled, setEnabled] = useState<ReadonlySet<Defense>>(() => new Set(DEFENSES));
  const [follows, setFollows] = useState(true);
  const run = runBoundaries(enabled, follows);

  const update = (nextEnabled: ReadonlySet<Defense>, nextFollows: boolean) => {
    setEnabled(nextEnabled);
    setFollows(nextFollows);
    announce(BOUNDARIES_COPY.announce(runBoundaries(nextEnabled, nextFollows).happened.length));
  };

  const toggle = (defense: Defense, on: boolean) => {
    const next = new Set(enabled);
    if (on) next.add(defense);
    else next.delete(defense);
    update(next, follows);
  };

  return (
    <div className={styles.stack}>
      <BoundariesDocument />
      <div className={styles.split}>
        <fieldset className={styles.choices}>
          <legend className={styles.panelTitle}>{BOUNDARIES_COPY.layers}</legend>
          {DEFENSES.map((defense) => (
            <Checkbox
              key={defense}
              label={DEFENSE_LABELS[defense]}
              description={DEFENSE_DETAILS[defense]}
              checked={enabled.has(defense)}
              onChange={(event) => toggle(defense, event.target.checked)}
            />
          ))}
          <div className={styles.buttonRow}>
            <Button size="sm" variant="outline" onClick={() => update(new Set(DEFENSES), follows)}>
              {BOUNDARIES_COPY.allOn}
            </Button>
            <Button size="sm" variant="outline" onClick={() => update(new Set(), follows)}>
              {BOUNDARIES_COPY.allOff}
            </Button>
          </div>
        </fieldset>
        <fieldset className={styles.choices}>
          <legend className={styles.panelTitle}>{BOUNDARIES_COPY.model}</legend>
          <Switch
            label={BOUNDARIES_COPY.follows}
            description={BOUNDARIES_COPY.followsHint}
            checked={follows}
            onChange={(event) => update(enabled, event.target.checked)}
          />
        </fieldset>
      </div>
      <BoundariesResult run={run} />
    </div>
  );
};

export default BoundariesLab;
