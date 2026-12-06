"use client";

import type { ComponentType, ReactNode } from "react";

import { labNoticeClassName } from "components/lab/Experiment";
import { LazyIsland } from "components/lab/LazyIsland";
import { LAB_LOAD_FAILED } from "data/playground";

type PerformanceIslandId =
  | "device"
  | "vitals"
  | "lists"
  | "renders"
  | "animation"
  | "thrash"
  | "search"
  | "streaming"
  | "results";

type Loader = () => Promise<{ default: ComponentType }>;

const LOADERS: Record<PerformanceIslandId, Loader> = {
  device: () => import("features/playground/performance/method/DeviceLab"),
  vitals: () => import("features/playground/performance/method/VitalsLab"),
  lists: () => import("features/playground/performance/lists/ListLab"),
  renders: () => import("features/playground/performance/rendering/RenderLab"),
  animation: () => import("features/playground/performance/layout/AnimationLab"),
  thrash: () => import("features/playground/performance/layout/ThrashLab"),
  search: () => import("features/playground/performance/search/SearchLab"),
  streaming: () => import("features/playground/performance/streaming/StreamingLab"),
  results: () => import("features/playground/performance/results/ResultsLab"),
};

interface PerformanceIslandProps {
  island: PerformanceIslandId;
  /** The server rendering: the default state, complete without JavaScript. */
  children: ReactNode;
}

/** Each experiment is its own chunk, loaded on approach; loading one never starts it. */
export const PerformanceIsland = ({ island, children }: PerformanceIslandProps) => (
  <LazyIsland
    load={LOADERS[island]}
    failedMessage={LAB_LOAD_FAILED}
    noteClassName={labNoticeClassName}
  >
    {children}
  </LazyIsland>
);
