import {
  OPEN_SOURCE_PROJECTS,
  openSourceProjectSlug,
  openSourceRouteReadout,
} from "data/openSourcePage";
import { WEEKS_IN_RULER, weekOfYear } from "utils/week";

describe("weekOfYear", () => {
  it("should count weeks from January 1 in local time", () => {
    expect(weekOfYear(new Date(2026, 0, 1))).toBe(1);
    expect(weekOfYear(new Date(2026, 0, 7, 23))).toBe(1);
    expect(weekOfYear(new Date(2026, 0, 8))).toBe(2);
    expect(weekOfYear(new Date(2026, 9, 27))).toBe(43);
  });

  it("should fold the partial last week into week 52", () => {
    expect(weekOfYear(new Date(2026, 11, 31))).toBe(WEEKS_IN_RULER);
    expect(weekOfYear(new Date(2028, 11, 31))).toBe(WEEKS_IN_RULER);
  });
});

describe("open-source display helpers", () => {
  it("should give every project a unique anchor", () => {
    const slugs = OPEN_SOURCE_PROJECTS.map((project) => openSourceProjectSlug(project.title));
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs[0]).toBe("p-ci-kit");
  });

  it("should name the lit surface in the diagram readout", () => {
    expect(openSourceRouteReadout(0)).toBe("01 / 05 · agent-readiness-action");
    expect(openSourceRouteReadout(4)).toBe("05 / 05 · agent-pr-reviewer-lite");
  });
});
