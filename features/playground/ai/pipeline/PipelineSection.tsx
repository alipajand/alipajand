import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { SUBSCRIPTION } from "data/aiLab/documents";
import { EXTRACTION_SECTION, SCRIPTED_SOURCE } from "data/aiLab/lab";
import { PIPELINE_COPY, PIPELINE_EXPERIMENT } from "data/aiLab/pipeline";
import { LAB_NO_SCRIPT } from "data/playground";
import { AiIsland } from "features/playground/ai/AiIsland";
import styles from "features/playground/ai/Ai.module.css";
import { finishedPipeline, PipelineView } from "features/playground/ai/pipeline/PipelineView";

export const PipelineSection = () => (
  <LabSection
    id={EXTRACTION_SECTION.id}
    title={EXTRACTION_SECTION.title}
    lede={EXTRACTION_SECTION.lede}
  >
    <Experiment
      id={PIPELINE_EXPERIMENT.id}
      title={PIPELINE_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={SCRIPTED_SOURCE}
      summary={PIPELINE_EXPERIMENT.summary}
      notes={PIPELINE_EXPERIMENT.notes}
    >
      <AiIsland island="pipeline">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <p className={styles.mute}>{PIPELINE_COPY.staticNote}</p>
        <PipelineView document={SUBSCRIPTION} snapshot={finishedPipeline(SUBSCRIPTION)} />
      </AiIsland>
    </Experiment>
  </LabSection>
);
