import { LabAnnouncer } from "components/lab/LabAnnouncer";
import { LabHeader } from "components/lab/LabHeader";
import { LabLayout } from "components/lab/LabLayout";
import { AI_LEDE, AI_OVERLINE, AI_TITLE } from "data/aiLab/lab";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import { AI_LAB_NAV } from "data/aiLab/nav";
import { BoundariesSection } from "features/playground/ai/boundaries/BoundariesSection";
import { EvaluationSection } from "features/playground/ai/evaluation/EvaluationSection";
import { PipelineSection } from "features/playground/ai/pipeline/PipelineSection";
import { ProvenanceSection, type WritingLink } from "features/playground/ai/ProvenanceSection";
import { ReviewSection } from "features/playground/ai/review/ReviewSection";
import { StreamingSection } from "features/playground/ai/streaming/StreamingSection";
import { ToolsSection } from "features/playground/ai/tools/ToolsSection";

export const AiLab = ({ writing }: { writing: readonly WritingLink[] }) => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundLabBreadcrumbs(AI_TITLE)}
      overline={AI_OVERLINE}
      title={AI_TITLE}
      lede={AI_LEDE}
    />
    <LabLayout nav={AI_LAB_NAV}>
      <PipelineSection />
      <ReviewSection />
      <StreamingSection />
      <ToolsSection />
      <EvaluationSection />
      <BoundariesSection />
      <ProvenanceSection writing={writing} />
    </LabLayout>
    <LabAnnouncer />
  </main>
);
