import styles from "components/hairline/DecisionCard/DecisionCard.module.css";

export interface DecisionCardLabels {
  decision: string;
  why: string;
  tradeOff: string;
  result: string;
  alternatives?: string;
}

interface DecisionCardProps {
  index: number;
  decision: string;
  why: string;
  tradeOff: string;
  result: string;
  alternatives?: readonly string[];
  labels: DecisionCardLabels;
}

const pad = (index: number) => String(index + 1).padStart(2, "0");

export const DecisionCard = ({
  index,
  decision,
  why,
  tradeOff,
  result,
  alternatives,
  labels,
}: DecisionCardProps) => (
  <article className={styles.card}>
    <div className={styles.head}>
      <span className={styles.label}>
        {labels.decision} {pad(index)}
      </span>
      <p>{decision}</p>
    </div>
    <dl className={styles.details}>
      <div>
        <dt>{labels.why}</dt>
        <dd>{why}</dd>
      </div>
      <div>
        <dt>{labels.tradeOff}</dt>
        <dd>{tradeOff}</dd>
      </div>
      <div>
        <dt>{labels.result}</dt>
        <dd>{result}</dd>
      </div>
      {alternatives?.length && labels.alternatives ? (
        <div className={styles.alternatives}>
          <dt>{labels.alternatives}</dt>
          <dd>
            <ul>
              {alternatives.map((alternative) => (
                <li key={alternative}>{alternative}</li>
              ))}
            </ul>
          </dd>
        </div>
      ) : null}
    </dl>
  </article>
);
