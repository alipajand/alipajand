import { WRITING_TOPIC_LANE_MIN_POSTS } from "data/writing";
import { matchesAllWords } from "utils/searchText";

export interface WritingListPost {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  tags: string[];
  featured: boolean;
  readingMinutes: number;
}

export interface TopicLane {
  key: string;
  label: string;
  count: number;
}

export const topicKey = (tag: string): string => tag.toLowerCase();

export const topicLanes = (
  posts: readonly Pick<WritingListPost, "tags">[],
  min = WRITING_TOPIC_LANE_MIN_POSTS
): TopicLane[] => {
  const counts = new Map<string, number>();
  const labels = new Map<string, string>();
  for (const post of posts) {
    for (const tag of post.tags) if (!labels.has(topicKey(tag))) labels.set(topicKey(tag), tag);
    for (const key of new Set(post.tags.map(topicKey))) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= min)
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => ({ key, label: labels.get(key) ?? key, count }));
};

export const hasTopic = (post: Pick<WritingListPost, "tags">, key: string): boolean =>
  key === "all" || post.tags.some((tag) => topicKey(tag) === key);

export interface WritingFilters {
  topic: string;
  query: string;
}

const FILTER_PARAMS = { topic: "topic", query: "q" } as const;
const MAX_QUERY_LENGTH = 100;

/** Read filters from a query string. A topic that is not a lane falls back to all posts. */
export const parseWritingFilters = (
  search: string,
  lanes: readonly Pick<TopicLane, "key">[]
): WritingFilters => {
  const params = new URLSearchParams(search);
  const topic = params.get(FILTER_PARAMS.topic) ?? "all";
  return {
    topic: lanes.some((lane) => lane.key === topic) ? topic : "all",
    query: (params.get(FILTER_PARAMS.query) ?? "").slice(0, MAX_QUERY_LENGTH),
  };
};

/** Write filters into a query string, keeping unrelated parameters; defaults are left out. */
export const serializeWritingFilters = (filters: WritingFilters, existing = ""): string => {
  const params = new URLSearchParams(existing);
  const values = {
    topic: filters.topic === "all" ? null : filters.topic,
    query: filters.query.trim() || null,
  };
  (Object.keys(FILTER_PARAMS) as (keyof WritingFilters)[]).forEach((key) => {
    const value = values[key];
    if (value) params.set(FILTER_PARAMS[key], value);
    else params.delete(FILTER_PARAMS[key]);
  });
  const query = params.toString();
  return query ? `?${query}` : "";
};

export const matchesWritingFilters = (
  post: Pick<WritingListPost, "title" | "excerpt" | "tags">,
  filters: WritingFilters
): boolean =>
  hasTopic(post, filters.topic) &&
  matchesAllWords([post.title, post.excerpt, ...post.tags].join(" "), filters.query);

export const pickFeatured = <P extends Pick<WritingListPost, "featured">>(
  posts: readonly P[]
): P | null => posts.find((post) => post.featured) ?? null;

export const pad = (index: number): string => String(index + 1).padStart(2, "0");

const MONTH_MS = (date: string) => Date.parse(`${date}T00:00:00Z`);

export interface TimelineRange {
  start: number;
  end: number;
  months: number;
  year: number;
}

export const timelineRange = (dates: readonly string[]): TimelineRange => {
  const sorted = [...dates].filter(Boolean).sort();
  const first = sorted[0] ?? "2026-01-01";
  const last = sorted[sorted.length - 1] ?? first;
  const startYear = Number(first.slice(0, 4));
  const endYear = Number(last.slice(0, 4));
  const endMonth = Number(last.slice(5, 7));
  const start = Date.UTC(startYear, 0, 1);
  const end = Date.UTC(endYear, endMonth, 1);
  const months = (endYear - startYear) * 12 + endMonth;
  return { start, end, months, year: endYear };
};

export const timelinePosition = (date: string, range: TimelineRange): number =>
  (MONTH_MS(date) - range.start) / Math.max(range.end - range.start, 1);
