import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { EVALUATION_EXPERIMENT } from "data/aiLab/evaluation";
import { EVALUATION_SECTION } from "data/aiLab/lab";
import { LAB_NO_SCRIPT } from "data/playground";
import { AiIsland } from "features/playground/ai/AiIsland";
import { EvaluationView } from "features/playground/ai/evaluation/EvaluationView";

export const EvaluationSection = () => (
  <LabSection
    id={EVALUATION_SECTION.id}
    title={EVALUATION_SECTION.title}
    lede={EVALUATION_SECTION.lede}
  >
    <Experiment
      id={EVALUATION_EXPERIMENT.id}
      title={EVALUATION_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={EVALUATION_EXPERIMENT.evidenceSource}
      summary={EVALUATION_EXPERIMENT.summary}
      notes={EVALUATION_EXPERIMENT.notes}
    >
      <AiIsland island="evaluation">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <EvaluationView policy="all" />
      </AiIsland>
    </Experiment>
  </LabSection>
);
