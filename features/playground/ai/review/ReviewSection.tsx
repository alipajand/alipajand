import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { SUBSCRIPTION } from "data/aiLab/documents";
import { REVIEW_SECTION, SCRIPTED_SOURCE } from "data/aiLab/lab";
import { REVIEW_EXPERIMENT } from "data/aiLab/review";
import { LAB_NO_SCRIPT } from "data/playground";
import { AiIsland } from "features/playground/ai/AiIsland";
import { initialEvents } from "features/playground/ai/model/review";
import { ReviewView } from "features/playground/ai/review/ReviewView";

export const ReviewSection = () => (
  <LabSection id={REVIEW_SECTION.id} title={REVIEW_SECTION.title} lede={REVIEW_SECTION.lede}>
    <Experiment
      id={REVIEW_EXPERIMENT.id}
      title={REVIEW_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={SCRIPTED_SOURCE}
      summary={REVIEW_EXPERIMENT.summary}
      notes={REVIEW_EXPERIMENT.notes}
    >
      <AiIsland island="review">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <ReviewView
          document={SUBSCRIPTION}
          events={initialEvents(SUBSCRIPTION.fields)}
          selected={SUBSCRIPTION.fields[0].id}
        />
      </AiIsland>
    </Experiment>
  </LabSection>
);
