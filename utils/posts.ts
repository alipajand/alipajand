import { readdirSync, readFileSync } from "fs";
import { join } from "path";

import { load } from "js-yaml";
import { marked } from "marked";

import { PLAYGROUND_LABS } from "data/playground";
import { isCalendarDate, isPublished, isRoutable } from "utils/publication";

import { assertDiagramSlots, extractDiagramBlocks, type DiagramSpec } from "utils/diagramBlocks";
import { addHeadingIds, type PostHeading } from "utils/headings";
import { renderHighlightedCode } from "utils/highlightCode";
import { countWords, readingMinutes } from "utils/readingTime";
import { sanitizePostHtml } from "utils/sanitizePostHtml";

marked.use({
  renderer: {
    code: ({ text, lang }: { text: string; lang?: string }) => renderHighlightedCode(text, lang),
  },
});

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

const parseFrontmatter = (raw: string): { data: Record<string, unknown>; content: string } => {
  const match = raw.match(FRONTMATTER_RE);
  if (!match) {
    return { data: {}, content: raw };
  }

  const [, frontmatter, content] = match;
  if (!frontmatter.trim()) {
    return { data: {}, content };
  }

  return {
    data: (load(frontmatter) ?? {}) as Record<string, unknown>,
    content,
  };
};

const POSTS_DIR = join(process.cwd(), "content", "posts");

const toSafeSlug = (value: string): string => {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

export interface PostSource {
  title: string;
  url: string;
}

export interface PostExperiment {
  label: string;
  href: string;
}

export interface PostFrontmatter {
  title: string;
  date: string;
  updated?: string;
  excerpt: string;
  seoTitle?: string;
  seoDescription?: string;
  featured?: boolean;
  tags?: string[];
  draft?: boolean;
  preview?: boolean;
  /** Works the article cites, listed under "Sources" at its end. */
  sources?: PostSource[];
  /** Upstream pull requests and issues as `owner/repo#number`, resolved against the snapshot. */
  contributions?: string[];
  /** Playground sections the article points readers to. */
  experiments?: PostExperiment[];
}

export type PostMeta = { slug: string } & PostFrontmatter;

export type PostSummary = PostMeta & { wordCount: number; readingMinutes: number };

export interface Post extends PostSummary {
  contentHtml: string;
  headings: PostHeading[];
  diagrams: DiagramSpec[];
}

const getPostSlugs = (): string[] => {
  if (!readdirSync(POSTS_DIR, { withFileTypes: true })) return [];
  return readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md") && f.toLowerCase() !== "readme.md")
    .map((f) => toSafeSlug(f.replace(/\.md$/, "")))
    .filter((slug) => slug.length > 0);
};

const OPTIONAL_FLAGS = ["featured", "draft", "preview"] as const;

const CONTRIBUTION_REF_RE = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+#[1-9]\d*$/;
const ANCHOR_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isHttpsUrl = (value: string): boolean => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

export const isExperimentHref = (href: string): boolean => {
  const [path, anchor, ...rest] = href.split("#");
  return (
    rest.length === 0 &&
    PLAYGROUND_LABS.some((lab) => lab.href === path) &&
    (anchor === undefined || ANCHOR_RE.test(anchor))
  );
};

const listOf = <T>(
  value: unknown,
  field: string,
  fail: (message: string) => never,
  check: (entry: unknown, index: number) => T
): T[] | undefined => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length === 0) fail(`"${field}" must be a non-empty list`);
  return (value as unknown[]).map(check);
};

export const toPostSummary = (slug: string, data: Record<string, unknown>): PostMeta => {
  const fail = (message: string): never => {
    throw new Error(`content/posts/${slug}.md: ${message}`);
  };
  const fm = data as Partial<Record<keyof PostFrontmatter, unknown>>;
  if (!isCalendarDate(fm.date)) fail(`"date" must be a quoted YYYY-MM-DD day`);
  const date = fm.date as string;
  if (fm.updated !== undefined) {
    if (!isCalendarDate(fm.updated)) fail(`"updated" must be a quoted YYYY-MM-DD day`);
    if ((fm.updated as string) < date) fail(`"updated" is before "date"`);
  }
  for (const flag of OPTIONAL_FLAGS) {
    if (fm[flag] !== undefined && typeof fm[flag] !== "boolean")
      fail(`"${flag}" must be true or false`);
  }
  if (fm.draft === true && fm.preview === true) fail(`a draft cannot also be a preview`);

  const sources = listOf(fm.sources, "sources", fail, (entry, index) => {
    if (!isRecord(entry) || !isNonEmptyString(entry.title) || !isNonEmptyString(entry.url))
      return fail(`"sources[${index}]" needs a title and a url`);
    if (!isHttpsUrl(entry.url)) return fail(`"sources[${index}].url" must be an https URL`);
    return { title: entry.title, url: entry.url };
  });
  const contributions = listOf(fm.contributions, "contributions", fail, (entry, index) =>
    typeof entry === "string" && CONTRIBUTION_REF_RE.test(entry)
      ? entry
      : fail(`"contributions[${index}]" must look like owner/repo#123`)
  );
  const experiments = listOf(fm.experiments, "experiments", fail, (entry, index) => {
    if (!isRecord(entry) || !isNonEmptyString(entry.label) || !isNonEmptyString(entry.href))
      return fail(`"experiments[${index}]" needs a label and an href`);
    if (!isExperimentHref(entry.href))
      return fail(`"experiments[${index}].href" must point into a playground lab`);
    return { label: entry.label, href: entry.href };
  });

  return {
    slug,
    title: typeof fm.title === "string" ? fm.title : slug,
    date,
    ...(fm.updated !== undefined ? { updated: fm.updated as string } : {}),
    excerpt: typeof fm.excerpt === "string" ? fm.excerpt : "",
    ...(typeof fm.seoTitle === "string" && fm.seoTitle.length > 0 ? { seoTitle: fm.seoTitle } : {}),
    ...(typeof fm.seoDescription === "string" && fm.seoDescription.length > 0
      ? { seoDescription: fm.seoDescription }
      : {}),
    ...(fm.featured === true ? { featured: true as const } : {}),
    ...(Array.isArray(fm.tags) && fm.tags.length > 0 ? { tags: fm.tags as string[] } : {}),
    ...(fm.draft === true ? { draft: true as const } : {}),
    ...(fm.preview === true ? { preview: true as const } : {}),
    ...(sources ? { sources } : {}),
    ...(contributions ? { contributions } : {}),
    ...(experiments ? { experiments } : {}),
  };
};

/** Marks a question only the author can answer; a post that still has one cannot go out. */
export const AUTHOR_PLACEHOLDER = "[Ali:";

const toSummary = (slug: string, raw: string): { summary: PostSummary; content: string } => {
  const { data, content } = parseFrontmatter(raw);
  const meta = toPostSummary(slug, data);
  if (meta.draft !== true && content.includes(AUTHOR_PLACEHOLDER))
    throw new Error(
      `content/posts/${slug}.md: still has an author placeholder; resolve it or set draft: true`
    );
  const wordCount = countWords(content);
  return { summary: { ...meta, wordCount, readingMinutes: readingMinutes(wordCount) }, content };
};

export const getAllPosts = (): PostSummary[] =>
  getPostSlugs()
    .map((slug) => toSummary(slug, readFileSync(join(POSTS_DIR, `${slug}.md`), "utf-8")).summary)
    .sort((a, b) => b.date.localeCompare(a.date));

const POST_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const readPostFile = (slug: string): string | null => {
  if (!POST_SLUG_RE.test(slug)) return null;
  try {
    return readFileSync(join(POSTS_DIR, `${slug}.md`), "utf-8");
  } catch {
    return null;
  }
};

export const renderPostHtml = (
  markdown: string
): { html: string; headings: PostHeading[]; diagrams: DiagramSpec[] } => {
  const { markdown: withSlots, diagrams } = extractDiagramBlocks(markdown);
  const safe = sanitizePostHtml(marked.parse(withSlots, { async: false }) as string);
  assertDiagramSlots(safe, diagrams.length);
  const { html, headings } = addHeadingIds(safe);
  return { html, headings, diagrams };
};

export const getPostBySlug = (slug: string): Post | null => {
  const raw = readPostFile(slug);
  if (raw === null) return null;

  const { summary, content } = toSummary(slug, raw);
  const { html: contentHtml, headings, diagrams } = renderPostHtml(content);
  return { ...summary, contentHtml, headings, diagrams };
};

export const getPostMarkdown = (slug: string): string | null => {
  const raw = readPostFile(slug);
  if (raw === null) return null;
  return parseFrontmatter(raw).content.trim();
};

export const getPublishedPosts = (now: Date): PostSummary[] =>
  getAllPosts().filter((post) => isPublished(post, now));

export const getGeneratedPostSlugs = (): string[] =>
  getAllPosts()
    .filter((post) => post.draft !== true)
    .map((post) => post.slug);

export const getRoutablePost = (slug: string, now: Date): Post | null => {
  const post = getPostBySlug(slug);
  return post && isRoutable(post, now) ? post : null;
};

export const getPostsForWritingSection = (
  recentCount: number,
  now: Date
): {
  featured: PostSummary | null;
  recent: PostSummary[];
} => {
  const all = getPublishedPosts(now);
  const featured = all.find((p) => p.featured === true) ?? null;
  const withoutFeatured = featured ? all.filter((p) => p.slug !== featured.slug) : all;
  return {
    featured,
    recent: withoutFeatured.slice(0, recentCount),
  };
};
