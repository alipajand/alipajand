"use client";

import type { ReactNode } from "react";

import { labNoticeClassName } from "components/lab/Experiment";
import { LazyIsland } from "components/lab/LazyIsland";
import type { LabExampleId } from "features/playground/design-system/examples/LabExample";

const loadExample = () => import("features/playground/design-system/examples/LabExample");

interface LabExampleIslandProps {
  example: LabExampleId;
  /** Shown until the example loads, and if it can't. */
  children: ReactNode;
  loadFailed: string;
}

export const LabExampleIsland = ({ example, children, loadFailed }: LabExampleIslandProps) => (
  <LazyIsland
    load={loadExample}
    props={{ example }}
    failedMessage={loadFailed}
    noteClassName={labNoticeClassName}
  >
    {children}
  </LazyIsland>
);
