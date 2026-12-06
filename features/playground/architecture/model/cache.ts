import { createScheduler, type Scheduler } from "features/playground/architecture/model/scheduler";

/**
 * none: every read goes to the network; two components asking at once send two requests.
 * ttl: a cached answer is used while it is younger than the stale time; after that a read waits
 * for the network again. Reads of the same key share one request.
 * swr: stale-while-revalidate. A stale answer is shown at once and refreshed in the background.
 */
export type CachePolicy = "none" | "ttl" | "swr";

export const CACHE_POLICIES: readonly CachePolicy[] = ["none", "ttl", "swr"];

export type Viewer = "A" | "B";
export type Participant = Viewer | "cache" | "server";

export const CACHE_VIEWERS: readonly Viewer[] = ["A", "B"];

export type CacheMessageKind =
  | "read"
  | "hit"
  | "stale-hit"
  | "miss"
  | "dedupe"
  | "fetch"
  | "response"
  | "deliver"
  | "abort"
  | "invalidate"
  | "evict"
  | "server-change"
  | "unmount";

export interface CacheMessage {
  step: number;
  time: number;
  from: Participant;
  to: Participant;
  kind: CacheMessageKind;
  version: number | null;
}

export interface CacheOptions {
  policy: CachePolicy;
  staleTimeMs: number;
  gcTimeMs: number;
  latencyMs: number;
}

export interface ViewerSnapshot {
  mounted: boolean;
  loading: boolean;
  /** The server version this component is showing, or null for nothing yet. */
  shown: number | null;
}

export interface CacheSnapshot {
  time: number;
  policy: CachePolicy;
  serverVersion: number;
  viewers: Readonly<Record<Viewer, ViewerSnapshot>>;
  entry: { version: number; fetchedAt: number; stale: boolean } | null;
  inFlight: readonly {
    id: number;
    startedAt: number;
    background: boolean;
    for: readonly Viewer[];
  }[];
  messages: readonly CacheMessage[];
  stats: { requests: number; hits: number; staleHits: number; dedupes: number; refreshes: number };
}

export interface QueryCache {
  mount: (viewer: Viewer) => void;
  unmount: (viewer: Viewer) => void;
  /** A mounted component reads again, as it would on window focus or remount. */
  refetch: (viewer: Viewer) => void;
  invalidate: () => void;
  cancel: () => void;
  changeServer: () => void;
  advance: (ms: number) => void;
  snapshot: () => CacheSnapshot;
}

interface Fetch {
  id: number;
  startedAt: number;
  background: boolean;
  /** Without a cache, the component that sent the request. */
  owner: Viewer | null;
  waiting: Set<Viewer>;
  timer: number;
}

/**
 * A single-key query cache on a virtual clock: enough to show hits, misses, de-duplication,
 * stale-while-revalidate, invalidation, cancellation and garbage collection without a network.
 */
export const createQueryCache = (
  options: CacheOptions,
  scheduler: Scheduler = createScheduler()
): QueryCache => {
  const { policy } = options;
  let serverVersion = 1;
  let entry: { version: number; fetchedAt: number; invalidated: boolean } | null = null;
  let fetches: Fetch[] = [];
  let nextFetch = 1;
  let gcTimer: number | null = null;
  const messages: CacheMessage[] = [];
  const stats = { requests: 0, hits: 0, staleHits: 0, dedupes: 0, refreshes: 0 };
  const viewers: Record<Viewer, ViewerSnapshot> = {
    A: { mounted: false, loading: false, shown: null },
    B: { mounted: false, loading: false, shown: null },
  };

  const say = (
    from: Participant,
    to: Participant,
    kind: CacheMessageKind,
    version: number | null = null
  ) => messages.push({ step: messages.length + 1, time: scheduler.now(), from, to, kind, version });

  const isStale = () =>
    entry !== null &&
    (entry.invalidated || scheduler.now() - entry.fetchedAt >= options.staleTimeMs);

  const mountedViewers = () => (Object.keys(viewers) as Viewer[]).filter((v) => viewers[v].mounted);

  const startFetch = (waiting: Viewer[], background: boolean) => {
    const id = nextFetch++;
    stats.requests += 1;
    if (background) stats.refreshes += 1;
    for (const viewer of waiting) if (!background) viewers[viewer].loading = true;
    say(policy === "none" ? waiting[0] : "cache", "server", "fetch");
    const fetch: Fetch = {
      id,
      startedAt: scheduler.now(),
      background,
      owner: policy === "none" ? waiting[0] : null,
      waiting: new Set(waiting),
      timer: scheduler.schedule(options.latencyMs, () => {
        fetches = fetches.filter((entryFetch) => entryFetch.id !== id);
        const version = serverVersion;
        if (policy === "none") {
          const viewer = fetch.owner!;
          say("server", viewer, "response", version);
          if (viewers[viewer].mounted) {
            viewers[viewer] = { ...viewers[viewer], loading: false, shown: version };
          }
          return;
        }
        say("server", "cache", "response", version);
        entry = { version, fetchedAt: scheduler.now(), invalidated: false };
        for (const viewer of mountedViewers()) {
          viewers[viewer] = { ...viewers[viewer], loading: false, shown: version };
          say("cache", viewer, "deliver", version);
        }
        scheduleGc();
      }),
    };
    fetches.push(fetch);
  };

  const scheduleGc = () => {
    if (gcTimer !== null) scheduler.cancel(gcTimer);
    gcTimer = null;
    if (policy === "none" || mountedViewers().length > 0 || entry === null) return;
    gcTimer = scheduler.schedule(options.gcTimeMs, () => {
      gcTimer = null;
      if (mountedViewers().length > 0 || fetches.length > 0) return;
      entry = null;
      say("cache", "cache", "evict");
    });
  };

  const read = (viewer: Viewer) => {
    say(viewer, policy === "none" ? "server" : "cache", "read");
    if (policy === "none") {
      startFetch([viewer], false);
      return;
    }
    const inFlight = fetches[0];
    if (entry && !isStale()) {
      stats.hits += 1;
      viewers[viewer] = { ...viewers[viewer], loading: false, shown: entry.version };
      say("cache", viewer, "hit", entry.version);
      return;
    }
    if (entry && policy === "swr") {
      stats.staleHits += 1;
      viewers[viewer] = { ...viewers[viewer], loading: false, shown: entry.version };
      say("cache", viewer, "stale-hit", entry.version);
      if (inFlight) {
        inFlight.waiting.add(viewer);
        stats.dedupes += 1;
        say("cache", viewer, "dedupe");
      } else {
        startFetch([viewer], true);
      }
      return;
    }
    if (inFlight) {
      inFlight.waiting.add(viewer);
      stats.dedupes += 1;
      viewers[viewer] = {
        ...viewers[viewer],
        loading: true,
        shown: policy === "ttl" ? null : viewers[viewer].shown,
      };
      say("cache", viewer, "dedupe");
      return;
    }
    say("cache", viewer, "miss");
    if (policy === "ttl") viewers[viewer] = { ...viewers[viewer], shown: null };
    startFetch([viewer], false);
  };

  return {
    mount: (viewer) => {
      if (viewers[viewer].mounted) return;
      viewers[viewer] = { mounted: true, loading: false, shown: null };
      if (gcTimer !== null) {
        scheduler.cancel(gcTimer);
        gcTimer = null;
      }
      read(viewer);
    },
    unmount: (viewer) => {
      if (!viewers[viewer].mounted) return;
      viewers[viewer] = { mounted: false, loading: false, shown: null };
      for (const fetch of fetches) fetch.waiting.delete(viewer);
      say(viewer, policy === "none" ? viewer : "cache", "unmount");
      scheduleGc();
    },
    refetch: (viewer) => {
      if (viewers[viewer].mounted) read(viewer);
    },
    invalidate: () => {
      if (policy === "none" || !entry) return;
      entry = { ...entry, invalidated: true };
      say("cache", "cache", "invalidate", entry.version);
      const mounted = mountedViewers();
      if (mounted.length === 0 || fetches.length > 0) return;
      if (policy === "ttl") {
        for (const viewer of mounted) viewers[viewer] = { ...viewers[viewer], shown: null };
      }
      startFetch(mounted, policy === "swr");
    },
    cancel: () => {
      for (const fetch of fetches) {
        scheduler.cancel(fetch.timer);
        say(fetch.owner ?? "cache", "server", "abort");
      }
      fetches = [];
      for (const viewer of CACHE_VIEWERS) viewers[viewer] = { ...viewers[viewer], loading: false };
      scheduleGc();
    },
    changeServer: () => {
      serverVersion += 1;
      say("server", "server", "server-change", serverVersion);
    },
    advance: (ms) => {
      scheduler.advanceBy(ms);
    },
    snapshot: () => ({
      time: scheduler.now(),
      policy,
      serverVersion,
      viewers: { A: { ...viewers.A }, B: { ...viewers.B } },
      entry: entry
        ? { version: entry.version, fetchedAt: entry.fetchedAt, stale: isStale() }
        : null,
      inFlight: fetches.map((fetch) => ({
        id: fetch.id,
        startedAt: fetch.startedAt,
        background: fetch.background,
        for: [...fetch.waiting],
      })),
      messages: messages.map((message) => ({ ...message })),
      stats: { ...stats },
    }),
  };
};
