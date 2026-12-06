/** @jest-environment node */

import { HOME_WORK, HOMEPAGE_HERO_PRIMARY_CTA_HREF } from "data/homepage";
import { SELECTED_WORK_SECTION_CTA_HREF } from "data/selectedWork";
import { getDedicatedCaseStudySlugs } from "utils/projects";

describe("portfolio internal links", () => {
  it("should select homepage work only from dedicated case studies", () => {
    expect(HOME_WORK.map((entry) => entry.slug)).toEqual([
      "ledgerguard",
      "alwaysgeeky",
      "emplifi",
      "ci-kit",
      "tallyfolio",
    ]);
    const slugs = getDedicatedCaseStudySlugs();
    expect(HOME_WORK.every((entry) => slugs.includes(entry.slug))).toBe(true);
  });

  it("should keep homepage and selected-work CTAs pointed at the portfolio index", () => {
    expect(HOMEPAGE_HERO_PRIMARY_CTA_HREF).toBe("/portfolio");
    expect(SELECTED_WORK_SECTION_CTA_HREF).toBe("/portfolio");
  });

  it("should expose dedicated case-study routes for every eligible slug", () => {
    expect(getDedicatedCaseStudySlugs().every((slug) => slug.length > 0)).toBe(true);
    expect(getDedicatedCaseStudySlugs()).toEqual([
      "ledgerguard",
      "alwaysgeeky",
      "emplifi",
      "ci-kit",
      "agent-tooling",
      "tallyfolio",
      "controltech",
      "mapbylaw",
    ]);
  });
});
