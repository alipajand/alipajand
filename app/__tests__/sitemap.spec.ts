/** @jest-environment node */

jest.mock("utils/posts", () => ({
  getPublishedPosts: () => [],
}));

import sitemap from "../sitemap";
import { PLAYGROUND_LABS } from "data/playground";
import { CANONICAL_URL } from "data/site";
import { CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { getDedicatedCaseStudySlugs } from "utils/projects";
import { QUALITY_SNAPSHOT } from "utils/quality";
import { resumeUpdated } from "utils/resume";

describe("app/sitemap", () => {
  it("should include all dedicated portfolio case-study routes", () => {
    const entries = sitemap();

    for (const slug of getDedicatedCaseStudySlugs()) {
      expect(entries.some((entry) => entry.url === `${CANONICAL_URL}/portfolio/${slug}`)).toBe(
        true
      );
    }
  });

  it("should list the resume page but not its PDF", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain(`${CANONICAL_URL}/resume`);
    expect(urls.some((url) => url.endsWith(".pdf"))).toBe(false);
  });

  it("should list the playground and every lab in it", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain(`${CANONICAL_URL}/playground`);
    for (const lab of PLAYGROUND_LABS) expect(urls).toContain(`${CANONICAL_URL}${lab.href}`);
  });

  it("should leave out the presentation views, which are not meant to be indexed", () => {
    expect(sitemap().some((entry) => entry.url.endsWith("/presentation"))).toBe(false);
  });
});

describe("app/sitemap lastmod", () => {
  afterEach(() => jest.useRealTimers());

  it("should not change with the build clock", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const first = sitemap();
    jest.setSystemTime(new Date("2027-06-01T00:00:00Z"));
    expect(sitemap()).toEqual(first);
  });

  it("should date only pages whose content carries a date", () => {
    const dated = sitemap()
      .filter((entry) => entry.lastModified !== undefined)
      .map((entry) => entry.url);
    expect(dated).toEqual([
      `${CANONICAL_URL}/resume`,
      `${CANONICAL_URL}/resume/fr`,
      `${CANONICAL_URL}/engineering/quality`,
      `${CANONICAL_URL}/now`,
    ]);
  });

  it("should date the quality page by when its snapshot was collected", () => {
    const entry = sitemap().find((item) => item.url === `${CANONICAL_URL}/engineering/quality`);
    expect(entry?.lastModified).toBe(QUALITY_SNAPSHOT.collectedAt);
  });

  it("should date the resume by the later of its review and its open-source snapshot", () => {
    const entry = sitemap().find((item) => item.url === `${CANONICAL_URL}/resume`);
    expect(entry?.lastModified).toBe(resumeUpdated(CONTRIBUTION_SNAPSHOT));
  });
});
