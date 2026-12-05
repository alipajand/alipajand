/** @jest-environment node */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { GET as feed } from "../feed.xml/route";
import { GET as llmsFull } from "../llms-full.txt/route";
import { GET as llms } from "../llms.txt/route";
import sitemap from "../sitemap";
import { getAllPosts, getGeneratedPostSlugs, getPostBySlug, getPostMarkdown } from "utils/posts";

jest.mock("marked", () => ({
  marked: { parse: (content: string) => `<p>${content}</p>`, use: jest.fn() },
}));

const DRAFTS_DIR = join(process.cwd(), "content", "drafts");

const drafts = readdirSync(DRAFTS_DIR)
  .filter((file) => file.endsWith(".md"))
  .map((file) => {
    const raw = readFileSync(join(DRAFTS_DIR, file), "utf8");
    const base = file.replace(/\.md$/, "");
    return {
      file,
      slugs: [base, base.toLowerCase().replace(/[^a-z0-9-]+/g, "-")],
      title: /^title:\s*"?(.+?)"?\s*$/m.exec(raw)?.[1] ?? null,
    };
  });

describe("content/drafts", () => {
  it("should hold the drafts this test guards", () => {
    expect(drafts.map((draft) => draft.file)).toContain("resume-summary.fr.md");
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

  it("should stay out of the sitemap, the feed and both llms files", async () => {
    const outputs = {
      sitemap: sitemap()
        .map((entry) => entry.url)
        .join("\n"),
      feed: await feed().text(),
      llms: await llms().text(),
      llmsFull: await llmsFull().text(),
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
