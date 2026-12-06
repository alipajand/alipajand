import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { BOUNDARIES_EXPERIMENT } from "data/aiLab/boundaries";
import { BOUNDARIES_SECTION, SCRIPTED_SOURCE } from "data/aiLab/lab";
import { LAB_NO_SCRIPT } from "data/playground";
import styles from "features/playground/ai/Ai.module.css";
import { AiIsland } from "features/playground/ai/AiIsland";
import {
  BoundariesDocument,
  BoundariesResult,
} from "features/playground/ai/boundaries/BoundariesView";
import { DEFENSES, runBoundaries } from "features/playground/ai/model/boundaries";

export const BoundariesSection = () => (
  <LabSection
    id={BOUNDARIES_SECTION.id}
    title={BOUNDARIES_SECTION.title}
    lede={BOUNDARIES_SECTION.lede}
  >
    <Experiment
      id={BOUNDARIES_EXPERIMENT.id}
      title={BOUNDARIES_EXPERIMENT.title}
      evidence="illustrative"
      evidenceSource={SCRIPTED_SOURCE}
      summary={BOUNDARIES_EXPERIMENT.summary}
      notes={BOUNDARIES_EXPERIMENT.notes}
    >
      <AiIsland island="boundaries">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <div className={styles.stack}>
          <BoundariesDocument />
          <BoundariesResult run={runBoundaries(new Set(DEFENSES), true)} />
        </div>
      </AiIsland>
    </Experiment>
  </LabSection>
);
