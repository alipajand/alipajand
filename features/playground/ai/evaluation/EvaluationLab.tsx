"use client";

import { useState } from "react";

import { RadioGroup } from "components/hairline/RadioGroup/RadioGroup";
import { announce } from "components/lab/announcer";
import { EVAL_RECORDS, EVALUATION_COPY, POLICY_LABELS } from "data/aiLab/evaluation";
import styles from "features/playground/ai/Ai.module.css";
import { EvaluationView } from "features/playground/ai/evaluation/EvaluationView";
import {
  evaluate,
  REVIEW_POLICIES,
  type ReviewPolicy,
} from "features/playground/ai/model/evaluation";

const EvaluationLab = () => {
  const [policy, setPolicy] = useState<ReviewPolicy>("all");
  return (
    <div className={styles.stack}>
      <RadioGroup
        legend={EVALUATION_COPY.policy}
        name="evaluation-policy"
        orientation="horizontal"
        value={policy}
        options={REVIEW_POLICIES.map((value) => ({ value, label: POLICY_LABELS[value] }))}
        onChange={(next) => {
          setPolicy(next);
          const { review } = evaluate(EVAL_RECORDS, next);
          announce(
            EVALUATION_COPY.announce(POLICY_LABELS[next], review.reviewed, review.unreviewedErrors)
          );
        }}
      />
      <EvaluationView policy={policy} />
    </div>
  );
};

export default EvaluationLab;
