"use client";

import type { ReactNode } from "react";

import { LazyIsland } from "components/lab/LazyIsland";

interface CiPlannerIslandProps {
  children: ReactNode;
  loadFailed: string;
  noteClassName?: string;
}

const loadSimulator = () => import("features/ci-kit/CiPlannerSimulator");

export const CiPlannerIsland = ({ children, loadFailed, noteClassName }: CiPlannerIslandProps) => (
  <LazyIsland load={loadSimulator} failedMessage={loadFailed} noteClassName={noteClassName}>
    {children}
  </LazyIsland>
);
