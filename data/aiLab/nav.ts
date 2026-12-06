import type { LabNavItem } from "data/playground";
import { BOUNDARIES_EXPERIMENT } from "data/aiLab/boundaries";
import { EVALUATION_EXPERIMENT } from "data/aiLab/evaluation";
import {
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

const entry = ({ id, title }: { id: string; title: string }) => ({ id, label: title });

export const AI_LAB_NAV: readonly LabNavItem[] = [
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
