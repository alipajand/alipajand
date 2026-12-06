/** @jest-environment node */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { load } from "js-yaml";

import { GET as feed } from "../feed.xml/route";
import { GET as llmsFull } from "../llms-full.txt/route";
import { GET as llms } from "../llms.txt/route";
import { GET as searchIndex } from "../search-index.json/route";
import sitemap from "../sitemap";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { contributionKey } from "utils/contributionSnapshot";
import {
  getAllPosts,
  getGeneratedPostSlugs,
  getPostBySlug,
  getPostMarkdown,
  getPublishedPosts,
  toPostSummary,
} from "utils/posts";

jest.mock("marked", () => ({
  marked: { parse: (content: string) => `<p>${content}</p>`, use: jest.fn() },
}));

const DRAFTS_DIR = join(process.cwd(), "content", "drafts");

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---/;

const drafts = readdirSync(DRAFTS_DIR)
  .filter((file) => file.endsWith(".md") && file.toLowerCase() !== "readme.md")
  .map((file) => {
    const raw = readFileSync(join(DRAFTS_DIR, file), "utf8");
    const base = file.replace(/\.md$/, "");
    const data = (load(FRONTMATTER_RE.exec(raw)?.[1] ?? "") ?? {}) as Record<string, unknown>;
    return {
      file,
      base,
      slugs: [base, base.toLowerCase().replace(/[^a-z0-9-]+/g, "-")],
      title: typeof data.title === "string" ? data.title : null,
      data,
    };
  });

/** Article drafts carry post frontmatter (an excerpt); other drafts, like the résumé summary, don't. */
const articleDrafts = drafts.filter((draft) => typeof draft.data.excerpt === "string");

const SOURCE_ROOTS = ["app", "components", "data", "features", "utils", "scripts"];
const DRAFTS_PATH_RE = /content\W{0,6}drafts|join\([^)]*["'`]drafts["'`]/;
const SOURCE_FILE_RE = /\.(ts|tsx|js|mjs|cjs)$/;

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === "__tests__" || name === "node_modules") return [];
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return SOURCE_FILE_RE.test(name) ? [path] : [];
  });

describe("content/drafts", () => {
  it("should hold the drafts this test guards", () => {
    expect(drafts.map((draft) => draft.file)).toContain("resume-summary.fr.md");
    expect(articleDrafts.length).toBeGreaterThan(0);
  });

  it("should not be read by any site code", () => {
    const root = process.cwd();
    const files = [
      ...SOURCE_ROOTS.flatMap((dir) => sourceFiles(join(root, dir))),
      join(root, "next.config.ts"),
    ];
    const readers = files.filter((file) => DRAFTS_PATH_RE.test(readFileSync(file, "utf8")));
    expect(readers.map((file) => relative(root, file))).toEqual([]);
  });

  it("should keep article drafts in valid post frontmatter and marked as drafts", () => {
    for (const draft of articleDrafts) {
      const summary = toPostSummary(draft.base, draft.data);
      expect({ file: draft.file, draft: summary.draft }).toEqual({ file: draft.file, draft: true });
    }
  });

  it("should only reference contributions the snapshot knows", () => {
    const known = new Set(buildContributionViews(CONTRIBUTION_SNAPSHOT).map(contributionKey));
    for (const draft of articleDrafts) {
      for (const ref of toPostSummary(draft.base, draft.data).contributions ?? []) {
        expect({ file: draft.file, ref, known: known.has(ref) }).toEqual({
          file: draft.file,
          ref,
          known: true,
        });
      }
    }
  });

  it("should stay out of the writing index and every listing built from it", () => {
    const listed = new Set(
      getPublishedPosts(new Date("2100-01-01T00:00:00Z")).map((post) => post.slug)
    );
    for (const draft of drafts)
      for (const slug of draft.slugs) expect(listed.has(slug)).toBe(false);
  });

  it("should stay out of the post loader", () => {
    const slugs = new Set([...getAllPosts().map((post) => post.slug), ...getGeneratedPostSlugs()]);
    for (const draft of drafts) {
      for (const slug of draft.slugs) {
        expect(slugs.has(slug)).toBe(false);
        expect(getPostBySlug(slug)).toBeNull();
        expect(getPostMarkdown(slug)).toBeNull();
      }
    }
  });

  it("should stay out of the sitemap, the feed, both llms files and the search index", async () => {
    const outputs = {
      sitemap: sitemap()
        .map((entry) => entry.url)
        .join("\n"),
      feed: await feed().text(),
      llms: await llms().text(),
      llmsFull: await llmsFull().text(),
      search: await searchIndex().text(),
    };
    for (const [name, output] of Object.entries(outputs)) {
      for (const draft of drafts) {
        expect({ name, found: draft.slugs.filter((slug) => output.includes(slug)) }).toEqual({
          name,
          found: [],
        });
        if (draft.title)
          expect({ name, title: output.includes(draft.title) }).toEqual({ name, title: false });
        expect(output).not.toContain("content/drafts");
      }
    }
  });
});
