import { CACHE_GC_MS, CACHE_LATENCY, CACHE_STALE_TIME } from "data/architectureLab/caching";
import {
  type CachePolicy,
  createQueryCache,
  type QueryCache,
} from "features/playground/architecture/model/cache";

export interface CacheSettings {
  policy: CachePolicy;
  staleSeconds: number;
  latencyMs: number;
}

export const CACHE_DEFAULTS: CacheSettings = {
  policy: "swr",
  staleSeconds: CACHE_STALE_TIME.initial,
  latencyMs: CACHE_LATENCY.initial,
};

export const createCache = (settings: CacheSettings): QueryCache =>
  createQueryCache({
    policy: settings.policy,
    staleTimeMs: settings.staleSeconds * 1000,
    gcTimeMs: CACHE_GC_MS,
    latencyMs: settings.latencyMs,
  });

/** The server rendering's starting point: both components mounted at once, sharing one request. */
export const cacheDefaultSnapshot = () => {
  const cache = createCache(CACHE_DEFAULTS);
  cache.mount("A");
  cache.mount("B");
  cache.advance(CACHE_DEFAULTS.latencyMs);
  return cache.snapshot();
};
