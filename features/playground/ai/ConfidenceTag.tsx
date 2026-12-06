import { CONFIDENCE_LABELS } from "data/aiLab/lab";
import styles from "features/playground/ai/Ai.module.css";
import type { Confidence } from "features/playground/ai/model/extraction";

export const ConfidenceTag = ({ confidence }: { confidence: Confidence }) => (
  <span className={styles.tag} data-tone={confidence}>
    {CONFIDENCE_LABELS[confidence]}
  </span>
);
