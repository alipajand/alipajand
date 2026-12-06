import type {
  CacheMessageKind,
  CachePolicy,
  Participant,
} from "features/playground/architecture/model/cache";

export const CACHE_EXPERIMENT = {
  id: "query-cache",
  title: "A query cache, step by step",
  summary:
    "Two components, A and B, read the same invoices query through one cache. Mount them, move the clock, change the data on the server, invalidate or cancel, and watch who asks whom for what.",
  evidenceSource: "virtual clock, simulated server",
  notes: [
    "De-duplication is the cheapest win: two components asking for the same key at once share one request. Without a cache, each component's effect sends its own.",
    "A time-to-live cache is simple, but a read just after expiry waits for the network and shows a loading state. Stale-while-revalidate shows the old answer at once and swaps in the new one.",
    "Neither policy notices a change on the server by itself. Invalidation after a mutation, or a shorter stale time, is what bounds how outdated the screen can be.",
    "Cancelling keeps what is on screen. Dropping data the visitor is reading because a refresh was abandoned would be worse than showing it slightly old.",
    "An entry with no readers is kept for the garbage-collection time, so a quick remount is a cache hit, and then evicted.",
  ],
};

export const CACHE_POLICY_LEGEND = "Policy";

export const CACHE_POLICY_LABELS: Record<CachePolicy, string> = {
  none: "No cache",
  ttl: "Time to live",
  swr: "Stale-while-revalidate",
};

export const CACHE_POLICY_DESCRIPTIONS: Record<CachePolicy, string> = {
  none: "Every read is a request. Nothing is shared between components.",
  ttl: "Fresh answers come from the cache. Once older than the stale time, a read waits for the network.",
  swr: "Fresh answers come from the cache. A stale answer is shown at once while a background request refreshes it.",
};

export const CACHE_STALE_TIME = {
  label: "Stale time",
  min: 1,
  max: 10,
  initial: 5,
  unit: " s",
} as const;
export const CACHE_LATENCY = {
  label: "Server latency",
  min: 200,
  max: 2000,
  step: 100,
  initial: 600,
  unit: " ms",
} as const;
export const CACHE_GC_MS = 10_000;

export const CACHE_PARTICIPANT_LABELS: Record<Participant, string> = {
  A: "Component A",
  B: "Component B",
  cache: "Cache",
  server: "Server",
};

export const CACHE_COPY = {
  actions: "Actions",
  mount: (viewer: string) => `Mount ${viewer}`,
  unmount: (viewer: string) => `Unmount ${viewer}`,
  refetch: (viewer: string) => `Refocus ${viewer}`,
  changeServer: "Change data on the server",
  invalidate: "Invalidate",
  cancel: "Cancel request",
  unmounted: "Not mounted",
  loading: "Loading",
  nothing: "Nothing yet",
  shows: (version: number) => `Shows invoices v${version}`,
  outdated: "outdated",
  current: "current",
  cacheTitle: "Cache",
  cacheEmpty: "Empty",
  entry: (version: number, age: number, stale: boolean) =>
    `v${version}, ${(age / 1000).toFixed(1)} s old, ${stale ? "stale" : "fresh"}`,
  inFlight: (count: number, background: boolean) =>
    `${count} ${count === 1 ? "request" : "requests"} in flight${background ? " (background)" : ""}`,
  idle: "No request in flight",
  serverTitle: "Server",
  serverVersion: (version: number) => `Holds invoices v${version}`,
  stats: (stats: { requests: number; hits: number; staleHits: number; dedupes: number }) =>
    `${stats.requests} requests · ${stats.hits} fresh hits · ${stats.staleHits} stale hits · ${stats.dedupes} shared`,
  sequence: "Messages, oldest first",
  sequenceEmpty: "Mount a component to start.",
  describe: (from: string, to: string) => `${from} to ${to}`,
  announce: (policy: string) => `${policy}. Cache cleared.`,
};

export const CACHE_MESSAGE_TEXT: Record<CacheMessageKind, (version: number | null) => string> = {
  read: () => "read invoices",
  hit: (version) => `fresh hit, v${version}`,
  "stale-hit": (version) => `stale hit, v${version}`,
  miss: () => "miss",
  dedupe: () => "join the request in flight",
  fetch: () => "GET /invoices",
  response: (version) => `200, v${version}`,
  deliver: (version) => `update to v${version}`,
  abort: () => "abort",
  invalidate: () => "mark stale",
  evict: () => "evict unused entry",
  "server-change": (version) => `data changes to v${version}`,
  unmount: () => "unmount",
};

export const FRAMEWORK_CACHING = {
  id: "framework-caching",
  title: "What Next.js 16 caches, and what this site uses",
  caption: "Caching layers in the Next.js 16 App Router, from its documentation",
  headers: { layer: "Layer", behaviour: "Behaviour", here: "On this site" },
  rows: [
    {
      layer: "fetch on the server",
      behaviour:
        "Not cached by default. Opt in per request with cache: 'force-cache' or next.revalidate.",
      here: "No server fetches; content is TypeScript and Markdown in the repository.",
    },
    {
      layer: "Request memoisation",
      behaviour:
        "Identical GET fetches in one server render pass run once and share the result. It lasts for that render only.",
      here: "Not relevant without server fetches.",
    },
    {
      layer: "Prerendering",
      behaviour:
        "A route without request-time APIs (cookies, headers, searchParams) is rendered to HTML at build time.",
      here: "Every page, this one included.",
    },
    {
      layer: "Incremental static regeneration",
      behaviour:
        "With export const revalidate = n, the first request after n seconds still gets the old page and triggers a regeneration in the background. Stale-while-revalidate, at page level.",
      here: "The homepage, case studies, /open-source, /writing, every post and the feeds set revalidate = 3600.",
    },
    {
      layer: "Cache Components",
      behaviour:
        "Opt-in with cacheComponents: true. Data is dynamic by default; 'use cache' with cacheLife and cacheTag marks what is cached, and a prerendered shell streams the dynamic parts in.",
      here: "Not enabled. The site has no request-time data to stream.",
    },
    {
      layer: "Invalidation",
      behaviour:
        "revalidateTag(tag, 'max') marks tagged data stale and refreshes it on the next request. updateTag, in a Server Action, makes the next read wait for fresh data. revalidatePath works per path.",
      here: "Not used: a deployment publishes changes.",
    },
    {
      layer: "Client router cache",
      behaviour:
        "Prefetched segments are reused on navigation: static ones for 5 minutes, dynamic ones not at all (staleTimes defaults). Shared layouts are not refetched.",
      here: "Applies to every in-site link.",
    },
  ],
  sourcesLabel: "Sources (Next.js documentation):",
  sources: [
    { label: "fetch", href: "https://nextjs.org/docs/app/api-reference/functions/fetch" },
    {
      label: "Incremental static regeneration",
      href: "https://nextjs.org/docs/app/guides/incremental-static-regeneration",
    },
    {
      label: "cacheComponents",
      href: "https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents",
    },
    {
      label: "revalidateTag",
      href: "https://nextjs.org/docs/app/api-reference/functions/revalidateTag",
    },
    { label: "updateTag", href: "https://nextjs.org/docs/app/api-reference/functions/updateTag" },
    {
      label: "staleTimes",
      href: "https://nextjs.org/docs/app/api-reference/config/next-config-js/staleTimes",
    },
  ],
};
