"use client";

import { useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Select } from "components/hairline/Select/Select";
import {
  MOTION_EASING_LABEL,
  MOTION_PLAY_LABEL,
  MOTION_REDUCED_NOTE,
  MOTION_RESET_LABEL,
} from "data/designSystem/foundations";
import styles from "features/playground/design-system/examples/Examples.module.css";
import { useReducedMotion } from "utils/motion/reducedMotion";
import {
  DURATION,
  type DurationToken,
  EASING,
  type EasingToken,
  easingVar,
} from "utils/motion/tokens";

const EASING_OPTIONS = (Object.keys(EASING) as EasingToken[]).map((token) => ({
  value: token,
  label: `--ease-${token}`,
}));

/** Each duration token moves a marker across the same track with the chosen curve. */
export const MotionDemo = () => {
  const reduce = useReducedMotion();
  const [played, setPlayed] = useState(false);
  const [easing, setEasing] = useState<EasingToken>("standard");
  return (
    <div className={styles.stack}>
      <div className={styles.controls}>
        <Select
          label={MOTION_EASING_LABEL}
          size="sm"
          options={EASING_OPTIONS}
          value={easing}
          onChange={(event) => setEasing(event.target.value as EasingToken)}
        />
        <Button size="sm" onClick={() => setPlayed((current) => !current)}>
          {played ? MOTION_RESET_LABEL : MOTION_PLAY_LABEL}
        </Button>
      </div>
      <ul className={styles.lanes}>
        {(Object.keys(DURATION) as DurationToken[]).map((token) => (
          <li key={token}>
            <code>{token}</code>
            <span className={styles.track} data-moved={played}>
              <span
                className={styles.marker}
                style={{
                  transitionDuration: `var(--duration-${token})`,
                  transitionTimingFunction: easingVar(easing),
                }}
                aria-hidden="true"
              />
            </span>
          </li>
        ))}
      </ul>
      {reduce ? <p className={styles.mute}>{MOTION_REDUCED_NOTE}</p> : null}
    </div>
  );
};
