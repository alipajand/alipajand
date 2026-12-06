import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { SCRIPTED_SOURCE, TOOLS_SECTION } from "data/aiLab/lab";
import { TOOL_SCENARIOS, TOOLS_EXPERIMENT } from "data/aiLab/tools";
import { LAB_NO_SCRIPT } from "data/playground";
import { AiIsland } from "features/playground/ai/AiIsland";
import { finishedAgent, ToolsView } from "features/playground/ai/tools/ToolsView";

export const ToolsSection = () => (
  <LabSection id={TOOLS_SECTION.id} title={TOOLS_SECTION.title} lede={TOOLS_SECTION.lede}>
    <Experiment
      id={TOOLS_EXPERIMENT.id}
      title={TOOLS_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={SCRIPTED_SOURCE}
      summary={TOOLS_EXPERIMENT.summary}
      notes={TOOLS_EXPERIMENT.notes}
    >
      <AiIsland island="tools">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <ToolsView scenario={TOOL_SCENARIOS[0]} snapshot={finishedAgent()} />
      </AiIsland>
    </Experiment>
  </LabSection>
);
