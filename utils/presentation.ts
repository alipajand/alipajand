import type { Project } from "data/projects";

export type PresentationStepId =
  "problem" | "architecture" | "decisions" | "implementation" | "outcome";

/** Steps with nothing to show are left out, so a case study without diagrams has four. */
export const presentationSteps = (project: Project): PresentationStepId[] => {
  const cs = project.caseStudy;
  return [
    "problem" as const,
    ...(cs.architecture?.diagrams.length ? (["architecture"] as const) : []),
    ...(cs.technicalDecisions.length ? (["decisions"] as const) : []),
    ...(cs.whatIBuilt.length ? (["implementation"] as const) : []),
    ...(cs.outcome.length ? (["outcome"] as const) : []),
  ];
};

export const presentationStepAnchor = (id: PresentationStepId): string => `step-${id}`;

/**
 * Up and Down are left to scroll a long step; presentation clickers send Page Up and Page Down.
 * Returns the current index when the key does not move.
 */
export const nextStepIndex = (current: number, total: number, key: string): number => {
  switch (key) {
    case "ArrowRight":
    case "PageDown":
      return Math.min(current + 1, total - 1);
    case "ArrowLeft":
    case "PageUp":
      return Math.max(current - 1, 0);
    case "Home":
      return 0;
    case "End":
      return total - 1;
    default:
      return current;
  }
};

export const stepIndexFromHash = (hash: string, ids: readonly PresentationStepId[]): number => {
  const index = ids.findIndex((id) => `#${presentationStepAnchor(id)}` === hash);
  return Math.max(index, 0);
};
