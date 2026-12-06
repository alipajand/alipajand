---
title: "The cost of breaking a callback contract"
date: "2026-12-06"
excerpt: "Next.js told adapters to migrate to onCacheEntryV2, but adapters that did stopped receiving cache notifications when Cache Components was off. How I scoped a fix so only the broken adapters see a change, and the test matrix that proves it."
seoTitle: "The cost of breaking a callback contract — Ali Pajand"
seoDescription: "Backward compatibility in framework callbacks: a Next.js Adapter API fix that keeps precedence, calls one callback, and tests every combination."
tags:
  - Next.js
  - Open Source
  - Testing
draft: true
sources:
  - title: "vercel/next.js#102902 — Call onCacheEntryV2 when Cache Components is disabled"
    url: "https://github.com/vercel/next.js/pull/102902"
  - title: "vercel/next.js#102722 — the issue the pull request fixes"
    url: "https://github.com/vercel/next.js/issues/102722"
  - title: "Next.js docs: Adapter runtime integration"
    url: "https://nextjs.org/docs/app/api-reference/adapters/runtime-integration"
  - title: "Next.js docs: Implementing PPR in an adapter"
    url: "https://nextjs.org/docs/app/api-reference/adapters/implementing-ppr-in-an-adapter"
contributions:
  - "vercel/next.js#102902"
---

A deprecation notice is a promise. When a framework says "this callback is deprecated, use the new one", it is promising that the new one works everywhere the old one did. Adapters that keep that promise on their side should not lose anything.

In the Next.js Adapter API, that promise had a gap. The documentation tells deployment adapters to migrate from the deprecated `onCacheEntry` callback to `onCacheEntryV2`. But in apps without Cache Components, Next.js ignored `onCacheEntryV2`. An adapter that had already migrated, and provided only the new callback, received no notifications when App Router page cache entries were generated or retrieved. That is issue #102722.

I opened [vercel/next.js#102902](https://github.com/vercel/next.js/pull/102902) to fix it. At the last snapshot of my contributions, on December 5, 2026, it was open.

[Ali: how did you come across #102722? Were you working on an adapter, or reading the Adapter API docs for another reason?]

## How the contract split

The precedence came from #80853, which introduced a preference for `onCacheEntryV2` behind a rollout flag. That flag later became `cacheComponents`. So the new callback was tied to a feature flag rather than to whether the adapter provided it.

That is a reasonable way to roll out a change. It stops being consistent once the docs recommend the migration to every adapter, including adapters serving apps that never turned the flag on. Nothing throws in that case. The adapter is simply never called.

That is the part of callback APIs I find most dangerous. A missing callback produces no error, no warning and no failing request. The adapter's feature, whatever it builds on those notifications, quietly stops doing anything.

## Three ways to fix it

**Prefer V2 everywhere.** The simplest change, and it matches the direction of the docs. It also changes behavior for adapters that provide both callbacks: in apps without Cache Components they would start receiving `onCacheEntryV2` instead of `onCacheEntry`. Those adapters were not broken, and the fix would change them anyway.

**Call both when both exist.** This would avoid choosing, and it would deliver every notification twice to adapters that implemented both callbacks to handle the transition.

**Fall back only when the preferred callback is missing.** This is what the pull request does. Selection in `invokeOnCacheEntry` becomes:

```typescript
// Simplified illustration of the selection rule, not the exact source
const callback = cacheComponents
  ? (requestMeta.onCacheEntryV2 ?? requestMeta.onCacheEntry)
  : (requestMeta.onCacheEntry ?? requestMeta.onCacheEntryV2);
```

With Cache Components enabled, nothing changes. With it disabled, an adapter that provides `onCacheEntry` still gets `onCacheEntry`, whether or not it also provides V2. The only adapters that see different behavior are the ones that provide V2 alone, which are exactly the ones the bug affects. And at most one callback runs per invocation, in every configuration.

That last property is the invariant I cared about most. Precedence rules are easy to get subtly wrong, and "exactly one callback, chosen by presence and then by configuration" is something a test can count.

There is one consequence worth naming. A callback that returns `true` takes over response handling from Next.js. With this change, a V2-only adapter can now do that in apps without Cache Components, where it was previously never called. That is the documented contract and matches how `onCacheEntry` already behaves, but it is new behavior for those adapters, and the pull request says so.

[Ali: did you weigh making the selection independent of `cacheComponents` in a later major version? Only include if you have a view on it.]

## The test matrix

A callback API with an old and a new version has four presence states (only V1, only V2, both, neither) and here two configurations (Cache Components on or off). Every one of those combinations is a separate contract. The production integration tests in the pull request cover:

- only `onCacheEntryV2`, only `onCacheEntry`, both, and neither;
- prerendered cache entry lookups;
- generating an entry (`MISS`) and then retrieving it (`HIT`);
- which callback was selected, the precedence, and how many times it ran;
- the cache entry kind (`APP_PAGE`) and the request URL passed to the callback.

They fail on unchanged `canary` and pass with the fix, under both bundlers:

| Configuration                        | Before    | After     |
| ------------------------------------ | --------- | --------- |
| Turbopack, Cache Components disabled | 6/8       | 8/8       |
| Turbopack, Cache Components enabled  | 8/8       | 8/8       |
| webpack, Cache Components disabled   | 6/8       | 8/8       |
| webpack, Cache Components enabled    | 8/8       | 8/8       |
| **Total**                            | **28/32** | **32/32** |

The baseline failures were exactly the V2-only cases with Cache Components disabled: the prerendered lookup at `/static`, and generation at `/generated/onCacheEntryV2`. Each expected a recorded `onCacheEntryV2 APP_PAGE` call with its request URL and got `null`. Every other combination passed before and after, which is the evidence that the fix did not move anyone else.

The existing integration suites the pull request lists, 142 tests across Turbopack and webpack, also passed, along with the type checks, Prettier, ESLint and alex.

## Where the tests live, and why

The suite sits in `test/production/app-dir/on-cache-entry-v2/` rather than `test/e2e/`. It relies on the test-only `NEXT_PRIVATE_DEBUG_CACHE_ENTRY_HANDLERS` hook to inject adapter callbacks and observe which one ran. A real deployment uses its platform's own callbacks, so an end-to-end test against one could not tell which callback was selected. The existing `prerender-output` tests use the same approach.

The general rule: test the decision where it can be observed. A deployed app would show the symptom, but not which branch produced it.

## What the tests do not cover

The pull request lists its gaps instead of leaving them implicit:

- RSC requests;
- minimal mode;
- the contents of the cache entry payload;
- callbacks that return `true` to take over the response.

Two related upstream suites, `required-server-files-ppr` and `adapter-config-cache-components`, are also disabled through existing `@force-gate FIXME` annotations. A reviewer deciding whether to merge should know all of that, and the last item is the same new behavior I called out above.

## What I would take to the next API

1. **A deprecation has to work in every configuration the old API did.** If the replacement is gated by a flag, the docs that recommend it need the same gate, or the gate has to go.
2. **Choose versioned callbacks by presence first.** A feature flag can decide precedence when both exist. It should not decide whether the only callback an integrator provided gets called.
3. **Scope a compatibility fix to the people who are broken.** The fix that is simplest to describe, "prefer the new one", is not always the one that leaves everyone else alone.
4. **Test the whole matrix, and read the baseline.** The before column is as important as the after column. It shows the tests detect the bug and that nothing else was failing to begin with.
5. **Write down what is not covered**, especially behavior that is new for someone.

[Ali: is there anything from maintainers' review of the pull request worth adding here? Leave out if nothing is public yet.]
