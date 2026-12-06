"use client";

import type { ReactNode } from "react";

import { LazyIsland } from "components/lab/LazyIsland";

const loadWorkbench = () => import("features/playground/design-system/Workbench");

interface WorkbenchIslandProps {
  /** The server rendering of the starting state, shown until the workbench loads. */
  children: ReactNode;
  loadFailed: string;
  noteClassName?: string;
}

export const WorkbenchIsland = ({ children, loadFailed, noteClassName }: WorkbenchIslandProps) => (
  <LazyIsland load={loadWorkbench} failedMessage={loadFailed} noteClassName={noteClassName}>
    {children}
  </LazyIsland>
);
