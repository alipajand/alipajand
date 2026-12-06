import type { ReactNode } from "react";

import { Experiment, LabNoScript } from "components/lab/Experiment";
import type { EvidenceKind } from "data/evidence";
import { LAB_NO_SCRIPT } from "data/playground";
import type { ExperimentCopy } from "data/visualizationLab/lab";
import {
  type IslandProps,
  type VisualizationIslandId,
  VisualizationIsland,
} from "features/playground/visualization/VisualizationIsland";
import { Evidence } from "features/playground/visualization/viz/Evidence";

interface ExperimentFrameProps<K extends VisualizationIslandId> {
  copy: ExperimentCopy;
  evidence: EvidenceKind;
  evidenceSource: string;
  island: K;
  props?: IslandProps<K>;
  /** The default state, rendered on the server. */
  children: ReactNode;
}

/** An experiment: the lab frame, the lazily loaded chart, and how the chart is built. */
export const ExperimentFrame = <K extends VisualizationIslandId>({
  copy,
  evidence,
  evidenceSource,
  island,
  props,
  children,
}: ExperimentFrameProps<K>) => (
  <Experiment
    id={copy.id}
    title={copy.title}
    evidence={evidence}
    evidenceSource={evidenceSource}
    summary={copy.summary}
  >
    <VisualizationIsland island={island} props={props}>
      <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
      {children}
    </VisualizationIsland>
    <Evidence id={copy.id} evidence={copy.evidence} />
  </Experiment>
);
