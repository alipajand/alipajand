import {
  NAVIGATION_COPY,
  NAVIGATION_STEP_TEXT,
  SEGMENT_OUTCOME_LABELS,
} from "data/architectureLab/routing";
import styles from "features/playground/architecture/Architecture.module.css";
import type { NavigationPlan } from "features/playground/architecture/model/routing";

export const NavigationView = ({ plan }: { plan: NavigationPlan | null }) => {
  if (!plan) return <p className={styles.mute}>{NAVIGATION_COPY.same}</p>;
  return (
    <div className={styles.split}>
      <section className={styles.panel} aria-labelledby="navigation-segments">
        <h4 id="navigation-segments" className={styles.screenTitle}>
          {NAVIGATION_COPY.segments}
        </h4>
        <ul className={styles.segmentList}>
          {plan.segments.map(({ node, outcome }) => (
            <li key={node.id} className={styles.segment} data-outcome={outcome}>
              <code className={styles.mono}>{node.file}</code>
              <span className={styles.segmentOutcome}>{SEGMENT_OUTCOME_LABELS[outcome]}</span>
              {node.kind === "page" && outcome !== "unmounted" ? (
                <span className={styles.mute}>
                  {node.dynamic ? NAVIGATION_COPY.dynamic : NAVIGATION_COPY.static}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        <p className={styles.panelNote}>{NAVIGATION_COPY.boundaries}</p>
      </section>
      <section className={styles.panel} aria-labelledby="navigation-steps">
        <h4 id="navigation-steps" className={styles.screenTitle}>
          {NAVIGATION_COPY.steps}
        </h4>
        <ol className={styles.plan}>
          {plan.steps.map((step) => (
            <li
              key={`${step.kind}-${step.file ?? ""}`}
              data-tone={step.kind.includes("error") ? "warning" : undefined}
            >
              {NAVIGATION_STEP_TEXT[step.kind](step.file)}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};
