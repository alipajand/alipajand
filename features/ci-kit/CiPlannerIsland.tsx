"use client";

import type { ReactNode } from "react";

import { LazyIsland } from "components/lab/LazyIsland";

interface CiPlannerIslandProps {
  /** The server rendering of the default change, shown until the simulator loads. */
  children: ReactNode;
  loadFailed: string;
  noteClassName?: string;
}

const loadSimulator = () => import("features/ci-kit/CiPlannerSimulator");

/** The rest of the case study ships no simulator code until a visitor gets close to it. */
export const CiPlannerIsland = ({ children, loadFailed, noteClassName }: CiPlannerIslandProps) => (
  <LazyIsland load={loadSimulator} failedMessage={loadFailed} noteClassName={noteClassName}>
    {children}
  </LazyIsland>
);
