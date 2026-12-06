import * as fs from "fs";
import { isPublished } from "utils/publication";
import { readdirSync } from "fs";
import { join } from "path";
import {
  getAllPosts,
  getPostBySlug,
  getPostsForWritingSection,
  isExperimentHref,
  toPostSummary,
} from "utils/posts";

jest.mock("marked", () => ({
  marked: {
    parse: (content: string) => `<p>${content}</p>`,
    use: jest.fn(),
  },
}));

jest.mock("fs", () => {
  const actual = jest.requireActual("fs");
  return {
    ...actual,
    readFileSync: jest.fn(actual.readFileSync),
    readdirSync: jest.fn(actual.readdirSync),
  };
});

const POSTS_DIR = join(process.cwd(), "content", "posts");

describe("utils/posts", () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date("2026-10-15T16:00:00Z"));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.mocked(fs.readFileSync).mockImplementation(jest.requireActual("fs").readFileSync);
    jest.mocked(fs.readdirSync).mockImplementation(jest.requireActual("fs").readdirSync);
    jest.restoreAllMocks();
  });

  describe("getAllPosts", () => {
    it("should return array of posts with slug, title, date, excerpt", () => {
      const posts = getAllPosts();
      expect(Array.isArray(posts)).toBe(true);
      posts.forEach((post) => {
        expect(post).toHaveProperty("slug");
        expect(post).toHaveProperty("title");
        expect(post).toHaveProperty("date");
        expect(post).toHaveProperty("excerpt");
        expect(post).not.toHaveProperty("contentHtml");
      });
    });

    it("should sort posts by date descending", () => {
      const posts = getAllPosts();
      if (posts.length < 2) return;
      for (let i = 0; i < posts.length - 1; i++) {
        expect(posts[i].date.localeCompare(posts[i + 1].date)).toBeGreaterThanOrEqual(0);
      }
    });

    it("should exclude readme.md from slugs", () => {
      const posts = getAllPosts();
      const slugs = posts.map((p) => p.slug);
      expect(slugs).not.toContain("readme");
      expect(slugs).not.toContain("README");
    });
  });

  describe("getPostBySlug", () => {
    it("should return full post with contentHtml for valid slug", () => {
      const slugs = readdirSync(POSTS_DIR)
        .filter((f) => f.endsWith(".md") && f.toLowerCase() !== "readme.md")
        .map((f) => f.replace(/\.md$/, ""));
      if (slugs.length === 0) return;
      const post = getPostBySlug(slugs[0]);
      expect(post).not.toBeNull();
      expect(post).toHaveProperty("slug", slugs[0]);
      expect(post).toHaveProperty("title");
      expect(post).toHaveProperty("date");
      expect(post).toHaveProperty("excerpt");
      expect(post).toHaveProperty("contentHtml");
      expect(typeof (post as { contentHtml: string }).contentHtml).toBe("string");
    });

    it("should return null for non-existent slug", () => {
      expect(getPostBySlug("non-existent-slug-xyz")).toBeNull();
    });

    it("should read optional SEO frontmatter when present", () => {
      const post = getPostBySlug("how-i-use-ai-in-my-frontend-engineering-workflow");
      expect(post).not.toBeNull();
      expect(post?.seoTitle).toBe("How I Use AI in My Frontend Engineering Workflow — Ali Pajand");
      expect(post?.seoDescription).toBe(
        "How I use AI tools, Cursor, model testing, and coding leaderboards in day-to-day frontend engineering work across architecture, product UX, refactoring, testing, and code review."
      );
    });
  });

  describe("getPostsForWritingSection", () => {
    it("excludes future featured and recent posts until Eastern midnight", () => {
      jest.mocked(fs.readdirSync).mockReturnValue(["older.md", "scheduled.md"] as never);
      jest
        .spyOn(fs, "readFileSync")
        .mockImplementation((path) =>
          String(path).endsWith("scheduled.md")
            ? '---\ntitle: Scheduled\ndate: "2026-10-28"\nfeatured: true\n---\nDraft'
            : '---\ntitle: Older\ndate: "2026-10-01"\n---\nPublished'
        );
      const before = new Date("2026-10-28T03:59:59Z");
      expect(getPostsForWritingSection(4, before).featured).toBeNull();
      expect(getPostsForWritingSection(4, before).recent.map((p) => p.slug)).toEqual(["older"]);
      const after = new Date("2026-10-28T04:00:00Z");
      expect(getPostsForWritingSection(4, after).featured?.slug).toBe("scheduled");
      expect(getPostsForWritingSection(4, after).recent.map((p) => p.slug)).toEqual(["older"]);
    });

    it("should return featured post when frontmatter marks one", () => {
      const now = new Date();
      const { featured, recent } = getPostsForWritingSection(2, now);
      const all = getAllPosts();
      const expectedFeatured = all.find((p) => p.featured === true && isPublished(p, now));
      expect(featured).toEqual(expectedFeatured ?? null);
      if (featured) {
        expect(recent.some((p) => p.slug === featured.slug)).toBe(false);
      }
    });

    it("should limit recent to recentCount excluding featured", () => {
      const { recent } = getPostsForWritingSection(2, new Date());
      expect(recent.length).toBeLessThanOrEqual(2);
    });
  });
});

describe("isExperimentHref", () => {
  it.each([
    ["/playground/ai#tools", true],
    ["/playground/ai", true],
    ["/playground/unknown#x", false],
    ["/playground/ai#Not An Anchor", false],
    ["/playground/ai#a#b", false],
  ])("should judge %s as %s", (href, expected) => {
    expect(isExperimentHref(href)).toBe(expected);
  });
});

describe("author placeholders", () => {
  const actual = jest.requireActual("fs");
  const withPost = (frontmatter: string, body: string) => {
    jest
      .mocked(fs.readdirSync)
      .mockImplementation(((dir: string) =>
        dir === POSTS_DIR ? ["held.md"] : actual.readdirSync(dir)) as typeof fs.readdirSync);
    jest
      .mocked(fs.readFileSync)
      .mockImplementation(((path: string, ...rest: unknown[]) =>
        path === join(POSTS_DIR, "held.md")
          ? `---\n${frontmatter}\n---\n${body}`
          : actual.readFileSync(path, ...rest)) as typeof fs.readFileSync);
  };
  afterEach(() => {
    jest.mocked(fs.readFileSync).mockImplementation(actual.readFileSync);
    jest.mocked(fs.readdirSync).mockImplementation(actual.readdirSync);
  });

  it("should refuse a publishable post that still asks the author a question", () => {
    withPost('title: "T"\ndate: "2026-01-01"\nexcerpt: "E"', "Body [Ali: which year?]");
    expect(() => getAllPosts()).toThrow(/held.md: still has an author placeholder/);
  });

  it("should allow the placeholder while the post is a draft and count its words", () => {
    withPost(
      'title: "T"\ndate: "2026-01-01"\nexcerpt: "E"\ndraft: true',
      "Body [Ali: which year?]"
    );
    expect(getAllPosts()).toEqual([
      expect.objectContaining({ slug: "held", draft: true, wordCount: 4, readingMinutes: 1 }),
    ]);
  });
});

describe("toPostSummary", () => {
  const valid = { title: "T", date: "2026-10-28", excerpt: "E" };

  it("should keep the publication fields", () => {
    expect(toPostSummary("a", { ...valid, updated: "2026-11-02", preview: true })).toEqual(
      expect.objectContaining({ date: "2026-10-28", updated: "2026-11-02", preview: true })
    );
    expect(toPostSummary("a", { ...valid, draft: false })).not.toHaveProperty("draft");
  });

  it("should keep sources, contributions and experiments", () => {
    const summary = toPostSummary("a", {
      ...valid,
      sources: [{ title: "PR", url: "https://github.com/vercel/ai/pull/25862" }],
      contributions: ["vercel/ai#25862"],
      experiments: [
        { label: "Streaming", href: "/playground/performance#streaming-payloads" },
        { label: "Lab", href: "/playground/performance" },
      ],
    });
    expect(summary.sources).toEqual([
      { title: "PR", url: "https://github.com/vercel/ai/pull/25862" },
    ]);
    expect(summary.contributions).toEqual(["vercel/ai#25862"]);
    expect(summary.experiments).toHaveLength(2);
    expect(toPostSummary("a", valid)).not.toHaveProperty("sources");
  });

  it.each([
    ["an unquoted date", { date: new Date("2026-10-28") }, /"date" must be a quoted/],
    ["an impossible date", { date: "2026-02-30" }, /"date" must be a quoted/],
    ["a missing date", { date: undefined }, /"date" must be a quoted/],
    ["an invalid updated", { updated: "soon" }, /"updated" must be a quoted/],
    ["updated before date", { updated: "2026-10-27" }, /"updated" is before "date"/],
    ["a string flag", { draft: "true" }, /"draft" must be true or false/],
    ["a draft preview", { draft: true, preview: true }, /a draft cannot also be a preview/],
    ["an empty source list", { sources: [] }, /"sources" must be a non-empty list/],
    ["a source without a url", { sources: [{ title: "T" }] }, /"sources\[0\]" needs a title/],
    [
      "a plain-http source",
      { sources: [{ title: "T", url: "http://example.com" }] },
      /"sources\[0\].url" must be an https URL/,
    ],
    [
      "an unparsable source url",
      { sources: [{ title: "T", url: "https://" }] },
      /must be an https URL/,
    ],
    ["a loose contribution", { contributions: ["vercel/ai 25862"] }, /owner\/repo#123/],
    ["an experiment without a label", { experiments: [{ href: "/x" }] }, /needs a label/],
    [
      "an experiment outside the playground",
      { experiments: [{ label: "L", href: "/writing#top" }] },
      /must point into a playground lab/,
    ],
  ])("should reject %s, naming the file", (_label, extra, message) => {
    expect(() => toPostSummary("broken", { ...valid, ...extra })).toThrow(message);
    expect(() => toPostSummary("broken", { ...valid, ...extra })).toThrow(
      "content/posts/broken.md"
    );
  });
});
