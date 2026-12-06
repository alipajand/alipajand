import { Fragment } from "react";

import styles from "features/playground/architecture/viz/Viz.module.css";

export interface StateDiagramProps<S extends string> {
  caption: string;
  /** States in columns, left to right; arrows join each column to the next. */
  columns: readonly (readonly S[])[];
  labels: Readonly<Record<S, string>>;
  current: S;
  currentLabel: string;
}

/**
 * The states of a machine laid out in the order a request usually takes, with the current one
 * filled. The full transition table sits beside it; this is the overview.
 */
export const StateDiagram = <S extends string>({
  caption,
  columns,
  labels,
  current,
  currentLabel,
}: StateDiagramProps<S>) => (
  <figure className={styles.states}>
    <figcaption className={styles.caption}>{caption}</figcaption>
    <ol className={styles.stateColumns}>
      {columns.map((column, index) => (
        <Fragment key={index}>
          {index > 0 ? (
            <li className={styles.stateArrow} aria-hidden="true">
              →
            </li>
          ) : null}
          <li>
            <ul className={styles.stateColumn}>
              {column.map((state) => (
                <li
                  key={state}
                  className={styles.state}
                  data-current={state === current ? "" : undefined}
                  aria-current={state === current ? "step" : undefined}
                >
                  {labels[state]}
                  {state === current ? (
                    <span className={styles.stateNow}>{currentLabel}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </li>
        </Fragment>
      ))}
    </ol>
  </figure>
);
