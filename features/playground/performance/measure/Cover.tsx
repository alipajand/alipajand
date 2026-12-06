"use client";

import { COVER_TEXT } from "data/performanceLab/lab";
import styles from "features/playground/performance/Performance.module.css";
import { useMotionPaused } from "utils/motion/motionPreference";
import { useReducedMotion } from "utils/motion/reducedMotion";

/** True when the visitor asked for less motion, through the system setting or the site's pause. */
export const useCoverMotion = (): boolean => {
  const reduced = useReducedMotion();
  const paused = useMotionPaused();
  return reduced || paused;
};

/**
 * An opaque panel over a stage while a test moves content in it. The content keeps rendering
 * underneath, so a covered run does the same work as an uncovered one.
 */
export const Cover = ({ active }: { active: boolean }) =>
  active ? (
    <div className={styles.cover}>
      <p>{COVER_TEXT}</p>
    </div>
  ) : null;
