"use client";

import type { ComponentType, ReactNode } from "react";

import { labNoticeClassName } from "components/lab/Experiment";
import { LazyIsland } from "components/lab/LazyIsland";
import { LAB_LOAD_FAILED } from "data/playground";

export type ArchitectureIslandId =
  | "state"
  | "lifecycle"
  | "race"
  | "optimistic"
  | "cache"
  | "navigation"
  | "rendering"
  | "patterns"
  | "deletion"
  | "submit"
  | "conflict"
  | "offline";

type Loader = () => Promise<{ default: ComponentType }>;

/** One chunk per experiment, so reaching one never downloads the others. */
const LOADERS: Record<ArchitectureIslandId, Loader> = {
  state: () => import("features/playground/architecture/state/StateLab"),
  lifecycle: () => import("features/playground/architecture/requests/LifecycleLab"),
  race: () => import("features/playground/architecture/requests/RaceLab"),
  optimistic: () => import("features/playground/architecture/requests/OptimisticLab"),
  cache: () => import("features/playground/architecture/caching/CacheLab"),
  navigation: () => import("features/playground/architecture/routing/NavigationLab"),
  rendering: () => import("features/playground/architecture/routing/RenderingLab"),
  patterns: () => import("features/playground/architecture/components/PatternsLab"),
  deletion: () => import("features/playground/architecture/resilience/DeletionLab"),
  submit: () => import("features/playground/architecture/resilience/SubmitLab"),
  conflict: () => import("features/playground/architecture/resilience/ConflictLab"),
  offline: () => import("features/playground/architecture/resilience/OfflineLab"),
};

interface LabIslandProps {
  island: ArchitectureIslandId;
  /** The server rendering: the default state, complete without JavaScript. */
  children: ReactNode;
}

export const LabIsland = ({ island, children }: LabIslandProps) => (
  <LazyIsland
    load={LOADERS[island]}
    failedMessage={LAB_LOAD_FAILED}
    noteClassName={labNoticeClassName}
  >
    {children}
  </LazyIsland>
);
