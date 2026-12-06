import { Experiment, LabNoScript } from "components/lab/Experiment";
import type { LabExperimentCopy } from "data/designSystem/accessibilityLab";
import { LAB_LOAD_FAILED, LAB_NO_SCRIPT } from "data/playground";
import { LabExampleIsland } from "features/playground/design-system/examples/LabExampleIsland";
import type { LabExampleId } from "features/playground/design-system/examples/LabExample";

interface LabExperimentsProps {
  experiments: readonly (LabExperimentCopy & { id: LabExampleId })[];
}

/**
 * Server-rendered frames for a list of experiments. Titles, summaries and notes are in the HTML;
 * each output loads when it comes near the viewport.
 */
export const LabExperiments = ({ experiments }: LabExperimentsProps) => (
  <>
    {experiments.map((experiment) => (
      <Experiment
        key={experiment.id}
        id={experiment.id}
        title={experiment.title}
        evidence={experiment.evidence}
        evidenceSource={experiment.evidenceSource}
        summary={experiment.summary}
        notes={experiment.notes}
      >
        <LabExampleIsland example={experiment.id} loadFailed={LAB_LOAD_FAILED}>
          <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        </LabExampleIsland>
      </Experiment>
    ))}
  </>
);
