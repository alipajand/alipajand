import { HERO_PROOF_ROW } from "data/site";
import {
  HOME_SECTIONS,
  HOME_STRATA_LAYERS,
  HOME_WORK,
  HOMEPAGE_HERO_FOCUS,
  HOMEPAGE_HERO_INTRO,
} from "data/homepage";
import { CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import type { ContributionSnapshot } from "utils/contributionSnapshot";
import { homeStrataLayers, homeWorkViews, maintainedToolViews } from "utils/homepage";
import { getDedicatedCaseStudyProjects, statesFigure } from "utils/projects";

describe("homepage data", () => {
  it("makes no figure claims anywhere on the homepage", () => {
    const lines = [
      HOMEPAGE_HERO_INTRO,
      ...HOMEPAGE_HERO_FOCUS,
      ...HERO_PROOF_ROW.flatMap((proof) => [proof.value, proof.label]),
      ...HOME_WORK.flatMap((entry) => [entry.problem, entry.contribution, entry.complexity]),
      ...homeWorkViews(CONTRIBUTION_SNAPSHOT).map((view) => view.project.indexOutcome),
    ];
    for (const line of lines) expect(statesFigure(line)).toBe(false);
  });

  it("selects only published case studies, and every strata layer names one", () => {
    const published = getDedicatedCaseStudyProjects().map((project) => project.slug);
    for (const entry of HOME_WORK) expect(published).toContain(entry.slug);
    for (const layer of HOME_STRATA_LAYERS) {
      expect(layer.work.length).toBeGreaterThan(0);
      for (const slug of layer.work) expect(published).toContain(slug);
    }
    expect(homeStrataLayers().map((layer) => layer.name)).toEqual(
      HOME_STRATA_LAYERS.map((layer) => layer.name)
    );
  });

  it("uses only screenshots the case study itself publishes as previews", () => {
    const views = homeWorkViews(CONTRIBUTION_SNAPSHOT);
    for (const view of views) {
      if (view.entry.preview) expect(view.preview?.src).toBe(view.entry.preview);
      else expect(view.preview).toBeNull();
    }
  });

  it("refuses a release it cannot find in the snapshot", () => {
    const empty: ContributionSnapshot = { ...CONTRIBUTION_SNAPSHOT, repositories: [] };
    expect(() => homeWorkViews(empty)).toThrow(/no release of alipajand\/ci-kit/);
    expect(maintainedToolViews(empty).every((tool) => tool.release === null)).toBe(true);
  });

  it("keeps the section ids unique", () => {
    const ids = HOME_SECTIONS.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
