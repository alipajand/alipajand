"use client";

import type { ComponentType, ReactNode } from "react";

import { labNoticeClassName } from "components/lab/Experiment";
import { LazyIsland } from "components/lab/LazyIsland";
import { LAB_LOAD_FAILED } from "data/playground";

type AiIslandId =
  "pipeline" | "review" | "stream" | "structured" | "tools" | "evaluation" | "boundaries";

type Loader = () => Promise<{ default: ComponentType }>;

const LOADERS: Record<AiIslandId, Loader> = {
  pipeline: () => import("features/playground/ai/pipeline/PipelineLab"),
  review: () => import("features/playground/ai/review/ReviewLab"),
  stream: () => import("features/playground/ai/streaming/StreamLab"),
  structured: () => import("features/playground/ai/streaming/StructuredLab"),
  tools: () => import("features/playground/ai/tools/ToolsLab"),
  evaluation: () => import("features/playground/ai/evaluation/EvaluationLab"),
  boundaries: () => import("features/playground/ai/boundaries/BoundariesLab"),
};

interface AiIslandProps {
  island: AiIslandId;
  /** The server rendering: the default state, complete without JavaScript. */
  children: ReactNode;
}

export const AiIsland = ({ island, children }: AiIslandProps) => (
  <LazyIsland
    load={LOADERS[island]}
    failedMessage={LAB_LOAD_FAILED}
    noteClassName={labNoticeClassName}
  >
    {children}
  </LazyIsland>
);
