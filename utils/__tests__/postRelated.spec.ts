import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { hasRelated, morePosts, relatedPosts, resolvePostRelated } from "utils/postRelated";
import type { PostSummary } from "utils/posts";
import { getDedicatedCaseStudyProjects } from "utils/projects";

const post = (slug: string, date: string, tags: string[], extra: Partial<PostSummary> = {}) =>
  ({
    slug,
    title: slug,
    date,
    excerpt: "",
    tags,
    wordCount: 1,
    readingMinutes: 1,
    ...extra,
  }) as PostSummary;

const POSTS = [
  post("current", "2026-05-01", ["AI", "DX", "Tooling"]),
  post("two-shared", "2026-01-01", ["ai", "Tooling"]),
  post("one-shared-new", "2026-04-01", ["DX"]),
  post("one-shared-old", "2026-02-01", ["dx"]),
  post("one-shared-older", "2025-02-01", ["Tooling"]),
  post("unrelated", "2026-06-01", ["Design systems"]),
  post("untagged", "2026-06-02", []),
];

describe("relatedPosts", () => {
  it("should rank by shared topics, then by date, and leave out the post itself", () => {
    expect(relatedPosts(POSTS[0], POSTS).map((candidate) => candidate.slug)).toEqual([
      "two-shared",
      "one-shared-new",
      "one-shared-old",
    ]);
  });

  it("should find nothing for an untagged post", () => {
    expect(relatedPosts(POSTS[6], POSTS)).toEqual([]);
  });
});

describe("morePosts", () => {
  it("should rank by shared topics, then fill with the newest of the rest", () => {
    expect(morePosts(POSTS[0], POSTS).map((candidate) => candidate.slug)).toEqual([
      "two-shared",
      "one-shared-new",
      "one-shared-old",
      "one-shared-older",
      "untagged",
    ]);
  });

  it("should skip the posts already linked as related", () => {
    const related = relatedPosts(POSTS[0], POSTS).map((candidate) => candidate.slug);
    expect(
      morePosts(POSTS[0], POSTS, { exclude: related }).map((candidate) => candidate.slug)
    ).toEqual(["one-shared-older", "untagged", "unrelated"]);
  });

  it("should stop at the limit", () => {
    expect(morePosts(POSTS[0], POSTS, { limit: 2 })).toHaveLength(2);
  });
});

describe("resolvePostRelated", () => {
  const projects = getDedicatedCaseStudyProjects();
  const contributions = buildContributionViews(CONTRIBUTION_SNAPSHOT);

  it("should find case studies that list the post and resolve its links", () => {
    const current = post("ci-tools-for-untrusted-pull-requests", "2026-08-28", ["Security"], {
      contributions: ["vercel/ai#25862", "vercel/ai#1"],
      experiments: [
        { label: "Streaming payloads", href: "/playground/performance#streaming-payloads" },
      ],
    });
    const related = resolvePostRelated(current, { posts: POSTS, projects, contributions });

    expect(related.caseStudies.map((link) => link.href)).toEqual(
      expect.arrayContaining(["/portfolio/ci-kit", "/portfolio/agent-tooling"])
    );
    expect(related.contributions).toEqual([
      expect.objectContaining({
        href: expect.stringMatching(/^\/open-source#c-ai-25862$/),
        label: expect.stringContaining("#25862"),
      }),
    ]);
    expect(related.experiments).toEqual([
      {
        label: "Streaming payloads",
        href: "/playground/performance#streaming-payloads",
        meta: "Performance",
      },
    ]);
    expect(related.posts).toEqual([]);
    expect(hasRelated(related)).toBe(true);
  });

  it("should report nothing related for an isolated post", () => {
    const related = resolvePostRelated(post("isolated", "2026-01-01", []), {
      posts: POSTS,
      projects,
      contributions,
    });
    expect(hasRelated(related)).toBe(false);
  });
});
