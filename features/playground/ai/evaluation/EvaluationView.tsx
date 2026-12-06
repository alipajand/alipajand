import { Fragment } from "react";

import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import {
  EVAL_RECORDS,
  EVALUATION_COPY,
  OUTCOME_LABELS,
  POLICY_LABELS,
} from "data/aiLab/evaluation";
import { CONFIDENCE_LABELS, FIELD_LABELS } from "data/aiLab/lab";
import styles from "features/playground/ai/Ai.module.css";
import {
  ERROR_OUTCOMES,
  evaluate,
  FIELD_OUTCOMES,
  fieldOutcome,
  type ReviewPolicy,
} from "features/playground/ai/model/evaluation";
import { CONFIDENCE_ORDER } from "features/playground/ai/model/extraction";
import { FIELD_IDS } from "features/playground/ai/model/schema";

export const EvaluationView = ({ policy }: { policy: ReviewPolicy }) => {
  const result = evaluate(EVAL_RECORDS, policy);
  const right = result.outcomes.correct + result.outcomes["correct-absent"];
  return (
    <div className={styles.stack}>
      <p className={styles.status}>
        {EVALUATION_COPY.documents(result.schemaValid, result.documents)} ·{" "}
        {EVALUATION_COPY.matched(right, result.fields)}
      </p>
      <dl
        className={styles.metrics}
        aria-label={`${EVALUATION_COPY.summary}: ${POLICY_LABELS[policy]}`}
      >
        <div>
          <dt>{EVALUATION_COPY.reviewed}</dt>
          <dd>{EVALUATION_COPY.ofFields(result.review.reviewed, result.fields)}</dd>
        </div>
        <div>
          <dt>{EVALUATION_COPY.unseenErrors}</dt>
          <dd>{result.review.unreviewedErrors}</dd>
        </div>
        <div>
          <dt>{EVALUATION_COPY.unseenGaps}</dt>
          <dd>{result.review.unreviewedGaps}</dd>
        </div>
      </dl>
      <div
        className={styles.tableScroll}
        role="region"
        aria-label={EVALUATION_COPY.byConfidenceCaption}
        tabIndex={0}
      >
        <table className={styles.table}>
          <caption className={styles.caption}>{EVALUATION_COPY.byConfidenceCaption}</caption>
          <thead>
            <tr>
              <th scope="col">{EVALUATION_COPY.confidenceHeaders.class}</th>
              <th scope="col">{EVALUATION_COPY.confidenceHeaders.total}</th>
              <th scope="col">{EVALUATION_COPY.confidenceHeaders.right}</th>
              <th scope="col">{EVALUATION_COPY.confidenceHeaders.wrong}</th>
              <th scope="col">{EVALUATION_COPY.confidenceHeaders.missed}</th>
            </tr>
          </thead>
          <tbody>
            {CONFIDENCE_ORDER.map((confidence) => {
              const row = result.byConfidence[confidence];
              return (
                <tr key={confidence} data-tone={row.wrong ? "warning" : undefined}>
                  <th scope="row">{CONFIDENCE_LABELS[confidence]}</th>
                  <td data-numeric="">{row.total}</td>
                  <td data-numeric="">{row.right}</td>
                  <td data-numeric="">{row.wrong}</td>
                  <td data-numeric="">{row.missed}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div
        className={styles.tableScroll}
        role="region"
        aria-label={EVALUATION_COPY.byFieldCaption}
        tabIndex={0}
      >
        <table className={styles.table}>
          <caption className={styles.caption}>{EVALUATION_COPY.byFieldCaption}</caption>
          <thead>
            <tr>
              <th scope="col">{EVALUATION_COPY.field}</th>
              {FIELD_OUTCOMES.map((outcome) => (
                <th key={outcome} scope="col">
                  {OUTCOME_LABELS[outcome]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FIELD_IDS.map((id) => (
              <tr key={id}>
                <th scope="row">{FIELD_LABELS[id]}</th>
                {FIELD_OUTCOMES.map((outcome) => (
                  <td key={outcome} data-numeric="">
                    {result.byField[id][outcome]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Disclosure summary={EVALUATION_COPY.dataset}>
        <div
          className={styles.tableScroll}
          role="region"
          aria-label={EVALUATION_COPY.datasetCaption}
          tabIndex={0}
        >
          <table className={styles.table}>
            <caption className={styles.caption}>{EVALUATION_COPY.datasetCaption}</caption>
            <thead>
              <tr>
                <th scope="col">{EVALUATION_COPY.datasetHeaders.document}</th>
                <th scope="col">{EVALUATION_COPY.datasetHeaders.field}</th>
                <th scope="col">{EVALUATION_COPY.datasetHeaders.gold}</th>
                <th scope="col">{EVALUATION_COPY.datasetHeaders.predicted}</th>
                <th scope="col">{EVALUATION_COPY.datasetHeaders.confidence}</th>
                <th scope="col">{EVALUATION_COPY.datasetHeaders.outcome}</th>
              </tr>
            </thead>
            <tbody>
              {EVAL_RECORDS.map((record) => (
                <Fragment key={record.id}>
                  {FIELD_IDS.map((id, index) => {
                    const field = record.fields[id];
                    const predicted = record.schemaValid ? field.predicted : null;
                    const outcome = fieldOutcome(id, field.gold, predicted);
                    return (
                      <tr key={id} data-tone={ERROR_OUTCOMES.has(outcome) ? "warning" : undefined}>
                        {index === 0 ? (
                          <th scope="rowgroup" rowSpan={FIELD_IDS.length} className={styles.mono}>
                            {record.id}
                            {record.schemaValid ? null : (
                              <>
                                <br />
                                <span className={styles.mute}>{EVALUATION_COPY.schemaFailed}</span>
                              </>
                            )}
                          </th>
                        ) : null}
                        <th scope="row">{FIELD_LABELS[id]}</th>
                        <td className={styles.mono}>{field.gold ?? EVALUATION_COPY.notStated}</td>
                        <td className={styles.mono}>{predicted ?? EVALUATION_COPY.nothing}</td>
                        <td>
                          {CONFIDENCE_LABELS[record.schemaValid ? field.confidence : "missing"]}
                        </td>
                        <td>{OUTCOME_LABELS[outcome]}</td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Disclosure>
    </div>
  );
};
