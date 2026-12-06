import type { CSSProperties, Ref } from "react";

import { formatCount } from "data/performanceLab/lab";
import {
  ANIMATION_COPY,
  THRASH_COPY,
  THRASH_COUNTS,
  THRASH_STRATEGY_LABELS,
} from "data/performanceLab/layout";
import {
  forcedLayouts,
  operationOrder,
  THRASH_STRATEGIES,
} from "features/playground/performance/model/layout";
import styles from "features/playground/performance/Performance.module.css";
import { TableScroll } from "features/playground/performance/viz/Tables";

const ROWS_PER_COLUMN = 40;

export const AnimationStage = ({
  boxes,
  stageRef,
}: {
  boxes: number;
  stageRef?: Ref<HTMLDivElement>;
}) => (
  <div
    ref={stageRef}
    className={styles.animationStage}
    role="img"
    aria-label={ANIMATION_COPY.stageLabel}
  >
    {Array.from({ length: boxes }, (_, index) => (
      <span
        key={index}
        className={styles.box}
        style={
          {
            "--row": index % ROWS_PER_COLUMN,
            "--col": Math.floor(index / ROWS_PER_COLUMN),
          } as CSSProperties
        }
      />
    ))}
  </div>
);

export const ThrashBars = ({
  count,
  contained,
  stageRef,
}: {
  count: number;
  contained: boolean;
  stageRef?: Ref<HTMLDivElement>;
}) => (
  <div
    ref={stageRef}
    className={styles.thrashStage}
    data-contained={contained ? "" : undefined}
    role="img"
    aria-label={THRASH_COPY.stageLabel}
  >
    {Array.from({ length: count }, (_, index) => (
      <span key={index} className={styles.thrashBar} />
    ))}
  </div>
);

const ORDER_COUNT = 6;

/** The read and write sequence for six bars, drawn as a strip per strategy. */
export const OperationOrder = () => (
  <figure className={styles.figure}>
    <figcaption className={styles.figureCaption}>{THRASH_COPY.orderCaption}</figcaption>
    <dl className={styles.orderList}>
      {THRASH_STRATEGIES.map((strategy) => {
        const operations = operationOrder(strategy, ORDER_COUNT);
        return (
          <div key={strategy}>
            <dt>{THRASH_STRATEGY_LABELS[strategy]}</dt>
            <dd>
              <ol className={styles.operations}>
                {operations.map((operation, index) => (
                  <li key={index} data-kind={operation.kind}>
                    {`${operation.kind === "read" ? THRASH_COPY.read : THRASH_COPY.write} ${operation.index + 1}`}
                  </li>
                ))}
              </ol>
            </dd>
          </div>
        );
      })}
    </dl>
  </figure>
);

export const ForcedLayoutTable = () => (
  <TableScroll caption={THRASH_COPY.forcedCaption} captionId="forced-layouts-caption">
    <thead>
      <tr>
        <th scope="col">{THRASH_COPY.forcedHeaders.count}</th>
        {THRASH_STRATEGIES.map((strategy) => (
          <th key={strategy} scope="col">
            {THRASH_STRATEGY_LABELS[strategy]}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {THRASH_COUNTS.map((count) => (
        <tr key={count}>
          <th scope="row" className={styles.number}>
            {formatCount(count)}
          </th>
          {THRASH_STRATEGIES.map((strategy) => (
            <td key={strategy} className={styles.number}>
              {formatCount(forcedLayouts(operationOrder(strategy, count)))}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </TableScroll>
);
