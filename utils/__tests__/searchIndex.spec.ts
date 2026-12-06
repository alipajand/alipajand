/** @jest-environment node */

import sitemap from "../../app/sitemap";
import { COMPONENT_DOCS } from "data/designSystem/components";
import { EXPERIENCE } from "data/experience";
import { PLAYGROUND_LABS } from "data/playground";
import { CANONICAL_URL } from "data/site";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { currentTime } from "utils/clock";
import { getPublishedPosts } from "utils/posts";
import { getDedicatedCaseStudyProjects } from "utils/projects";
import { buildSearchIndex, LAB_NAVS } from "utils/searchIndex";
import { toSearchEntries } from "utils/searchRank";

jest.mock("marked", () => ({
  marked: { parse: (content: string) => `<p>${content}</p>`, use: jest.fn() },
}));

const index = buildSearchIndex({
  projects: getDedicatedCaseStudyProjects(),
  posts: getPublishedPosts(currentTime()),
  contributions: buildContributionViews(CONTRIBUTION_SNAPSHOT),
});
const hrefs = new Set(index.map((entry) => entry.href));

describe("buildSearchIndex", () => {
  it("should cover every URL in the sitemap", () => {
    const paths = sitemap().map((entry) => entry.url.slice(CANONICAL_URL.length) || "/");
    expect(paths.filter((path) => !hrefs.has(path))).toEqual([]);
  });

  it("should give every lab a section index", () => {
    expect(PLAYGROUND_LABS.filter((lab) => !LAB_NAVS[lab.slug]).map((lab) => lab.slug)).toEqual([]);
    for (const lab of PLAYGROUND_LABS) {
      for (const item of LAB_NAVS[lab.slug]) {
        expect(hrefs.has(`${lab.href}#${item.id}`)).toBe(true);
      }
    }
  });

  it("should list every component, role and upstream contribution", () => {
    const titles = (group: string) =>
      index.filter((entry) => entry.group === group).map((entry) => entry.title);
    expect(titles("components")).toEqual(COMPONENT_DOCS.map((doc) => doc.name));
    expect(titles("experience")).toEqual(EXPERIENCE.map((entry) => entry.organization));
    expect(titles("contributions")).toHaveLength(CONTRIBUTION_SNAPSHOT.contributions.length);
  });

  it("should point only at this site, once per group", () => {
    for (const entry of index) {
      expect(entry.href).toMatch(/^\/(?!\/)/);
    }
    const keys = index.map((entry) => `${entry.group} ${entry.href}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("should survive the client's guard unchanged", () => {
    expect(toSearchEntries(JSON.parse(JSON.stringify(index)))).toEqual(index);
  });
});
