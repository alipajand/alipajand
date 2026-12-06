import type { Project } from "data/projects";
import { getProjectBySlug } from "utils/projects";
import { nextStepIndex, presentationSteps, stepIndexFromHash } from "utils/presentation";

describe("presentationSteps", () => {
  it("runs problem, architecture, decisions, implementation, outcome", () => {
    expect(presentationSteps(getProjectBySlug("ledgerguard")!)).toEqual([
      "problem",
      "architecture",
      "decisions",
      "implementation",
      "outcome",
    ]);
  });

  it("leaves out a step with nothing to show", () => {
    expect(presentationSteps(getProjectBySlug("controltech")!)).not.toContain("architecture");
    const base = getProjectBySlug("mapbylaw")!;
    const bare = { ...base, caseStudy: { ...base.caseStudy, technicalDecisions: [] } } as Project;
    expect(presentationSteps(bare)).toEqual(["problem", "implementation", "outcome"]);
  });
});

describe("nextStepIndex", () => {
  it.each([
    ["ArrowRight", 1, 2],
    ["PageDown", 1, 2],
    ["ArrowLeft", 1, 0],
    ["PageUp", 1, 0],
    ["Home", 3, 0],
    ["End", 0, 4],
    ["ArrowRight", 4, 4],
    ["ArrowLeft", 0, 0],
    ["ArrowDown", 2, 2],
    ["Enter", 2, 2],
  ])("%s from step %i goes to %i of five", (key, from, to) => {
    expect(nextStepIndex(from, 5, key)).toBe(to);
  });
});

describe("stepIndexFromHash", () => {
  it("opens the step named in the address, or the first", () => {
    const ids = ["problem", "architecture", "outcome"] as const;
    expect(stepIndexFromHash("#step-outcome", ids)).toBe(2);
    expect(stepIndexFromHash("#elsewhere", ids)).toBe(0);
    expect(stepIndexFromHash("", ids)).toBe(0);
  });
});
