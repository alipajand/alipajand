import { LabAnnouncer } from "components/lab/LabAnnouncer";
import { LabHeader } from "components/lab/LabHeader";
import { LabLayout } from "components/lab/LabLayout";
import type { LabNavItem } from "components/lab/LabSectionNav";
import { BOUNDARIES_EXPERIMENT } from "data/aiLab/boundaries";
import { EVALUATION_EXPERIMENT } from "data/aiLab/evaluation";
import {
  AI_LEDE,
  AI_OVERLINE,
  AI_TITLE,
  BOUNDARIES_SECTION,
  EVALUATION_SECTION,
  EXTRACTION_SECTION,
  PROVENANCE_SECTION,
  REVIEW_SECTION,
  STREAMING_SECTION,
  TOOLS_SECTION,
} from "data/aiLab/lab";
import { PIPELINE_EXPERIMENT } from "data/aiLab/pipeline";
import { REVIEW_EXPERIMENT } from "data/aiLab/review";
import { STREAM_EXPERIMENT, STRUCTURED_EXPERIMENT } from "data/aiLab/streaming";
import { TOOLS_EXPERIMENT } from "data/aiLab/tools";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import { BoundariesSection } from "features/playground/ai/boundaries/BoundariesSection";
import { EvaluationSection } from "features/playground/ai/evaluation/EvaluationSection";
import { PipelineSection } from "features/playground/ai/pipeline/PipelineSection";
import { ProvenanceSection, type WritingLink } from "features/playground/ai/ProvenanceSection";
import { ReviewSection } from "features/playground/ai/review/ReviewSection";
import { StreamingSection } from "features/playground/ai/streaming/StreamingSection";
import { ToolsSection } from "features/playground/ai/tools/ToolsSection";

const entry = ({ id, title }: { id: string; title: string }) => ({ id, label: title });

const NAV: readonly LabNavItem[] = [
  { ...entry(EXTRACTION_SECTION), children: [entry(PIPELINE_EXPERIMENT)] },
  { ...entry(REVIEW_SECTION), children: [entry(REVIEW_EXPERIMENT)] },
  {
    ...entry(STREAMING_SECTION),
    children: [entry(STREAM_EXPERIMENT), entry(STRUCTURED_EXPERIMENT)],
  },
  { ...entry(TOOLS_SECTION), children: [entry(TOOLS_EXPERIMENT)] },
  { ...entry(EVALUATION_SECTION), children: [entry(EVALUATION_EXPERIMENT)] },
  { ...entry(BOUNDARIES_SECTION), children: [entry(BOUNDARIES_EXPERIMENT)] },
  entry(PROVENANCE_SECTION),
];

export const AiLab = ({ writing }: { writing: readonly WritingLink[] }) => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundLabBreadcrumbs(AI_TITLE)}
      overline={AI_OVERLINE}
      title={AI_TITLE}
      lede={AI_LEDE}
    />
    <LabLayout nav={NAV}>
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
