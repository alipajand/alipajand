/**
 * @jest-environment node
 */
import { type CacheOptions, createQueryCache } from "features/playground/architecture/model/cache";

const options = (overrides: Partial<CacheOptions> = {}): CacheOptions => ({
  policy: "swr",
  staleTimeMs: 5000,
  gcTimeMs: 10_000,
  latencyMs: 400,
  ...overrides,
});

describe("createQueryCache", () => {
  it("sends one request for two components that read the same key at once", () => {
    const cache = createQueryCache(options());
    cache.mount("A");
    cache.mount("B");
    expect(cache.snapshot().inFlight).toHaveLength(1);
    expect(cache.snapshot().viewers.B.loading).toBe(true);
    cache.advance(400);
    const snapshot = cache.snapshot();
    expect(snapshot.stats).toMatchObject({ requests: 1, dedupes: 1 });
    expect(snapshot.viewers.A).toMatchObject({ shown: 1, loading: false });
    expect(snapshot.viewers.B).toMatchObject({ shown: 1, loading: false });
  });

  it("sends a request per component without a cache", () => {
    const cache = createQueryCache(options({ policy: "none" }));
    cache.mount("A");
    cache.mount("B");
    cache.advance(400);
    expect(cache.snapshot().stats.requests).toBe(2);
    cache.refetch("A");
    expect(cache.snapshot().stats.requests).toBe(3);
  });

  it("answers from the cache while fresh, without the network", () => {
    const cache = createQueryCache(options());
    cache.mount("A");
    cache.advance(400);
    cache.mount("B");
    expect(cache.snapshot().viewers.B).toMatchObject({ shown: 1, loading: false });
    expect(cache.snapshot().stats).toMatchObject({ requests: 1, hits: 1 });
  });

  it("shows stale data at once and refreshes it in the background", () => {
    const cache = createQueryCache(options());
    cache.mount("A");
    cache.advance(400);
    cache.changeServer();
    cache.advance(5000);
    cache.refetch("A");
    let snapshot = cache.snapshot();
    expect(snapshot.viewers.A).toMatchObject({ shown: 1, loading: false });
    expect(snapshot.stats).toMatchObject({ staleHits: 1, refreshes: 1 });
    cache.advance(400);
    snapshot = cache.snapshot();
    expect(snapshot.viewers.A.shown).toBe(2);
    expect(snapshot.entry?.stale).toBe(false);
  });

  it("makes a stale read wait for the network with a time-to-live policy", () => {
    const cache = createQueryCache(options({ policy: "ttl" }));
    cache.mount("A");
    cache.advance(5400);
    cache.refetch("A");
    expect(cache.snapshot().viewers.A).toMatchObject({ shown: null, loading: true });
    cache.advance(400);
    expect(cache.snapshot().viewers.A).toMatchObject({ shown: 1, loading: false });
  });

  it("refetches for mounted components when invalidated", () => {
    const cache = createQueryCache(options());
    cache.mount("A");
    cache.advance(400);
    cache.changeServer();
    cache.invalidate();
    expect(cache.snapshot().entry?.stale).toBe(true);
    expect(cache.snapshot().viewers.A.shown).toBe(1);
    cache.advance(400);
    expect(cache.snapshot().viewers.A.shown).toBe(2);
  });

  it("keeps the previous data when a request is cancelled", () => {
    const cache = createQueryCache(options());
    cache.mount("A");
    cache.advance(400);
    cache.invalidate();
    cache.cancel();
    cache.advance(1000);
    const snapshot = cache.snapshot();
    expect(snapshot.inFlight).toHaveLength(0);
    expect(snapshot.viewers.A).toMatchObject({ shown: 1, loading: false });
    expect(snapshot.messages.some((message) => message.kind === "abort")).toBe(true);
  });

  it("evicts an unused entry after the garbage-collection time, unless remounted first", () => {
    const cache = createQueryCache(options({ staleTimeMs: 60_000 }));
    cache.mount("A");
    cache.advance(400);
    cache.unmount("A");
    cache.advance(9000);
    cache.mount("A");
    expect(cache.snapshot().stats.hits).toBe(1);
    cache.unmount("A");
    cache.advance(10_000);
    expect(cache.snapshot().entry).toBeNull();
    expect(cache.snapshot().messages.at(-1)?.kind).toBe("evict");
  });

  it("does not deliver to a component that unmounted while waiting", () => {
    const cache = createQueryCache(options({ policy: "none" }));
    cache.mount("A");
    cache.unmount("A");
    cache.advance(400);
    expect(cache.snapshot().viewers.A).toEqual({ mounted: false, loading: false, shown: null });
  });
});
