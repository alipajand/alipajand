---
title: "Testing async interfaces and race conditions"
date: "2026-12-06"
excerpt: "Race conditions are hard to test because they depend on timing. How I make timing an input: a virtual clock, servers that are pure functions, seeded sweeps that must also catch the broken version, and a real-browser control when the bug will not reproduce."
seoTitle: "Testing async interfaces and race conditions — Ali Pajand"
seoDescription: "Deterministic tests for async UI: a virtual clock, seeded servers, out-of-order responses, retries, optimistic rollback and double submit."
tags:
  - Testing
  - Frontend Architecture
  - Product engineering
draft: true
sources:
  - title: "Frontend architecture lab on this site: request lifecycle, races, optimistic updates"
    url: "https://alipajand.com/playground/architecture#requests"
  - title: "career-ops-hq/career-ops#7610 — test(web): pin that opening a running worker keeps its evaluation alive (#7564)"
    url: "https://github.com/career-ops-hq/career-ops/pull/7610"
  - title: "career-ops: an AI job search agent that leaves Submit to you"
    url: "https://alipajand.com/writing/career-ops-ai-job-search-agent"
contributions:
  - "career-ops-hq/career-ops#7610"
experiments:
  - label: "The lifecycle as a state machine"
    href: "/playground/architecture#request-lifecycle"
  - label: "Overlapping requests"
    href: "/playground/architecture#request-races"
  - label: "Optimistic updates and rollback"
    href: "/playground/architecture#optimistic-updates"
  - label: "One click, one order"
    href: "/playground/architecture#double-submit"
---

Most async bugs in an interface are transitions nobody designed for. A response that arrives after the user cancelled. An old response that lands after a newer one. A slow failure that overwrites a fast success. A retry that creates a second order.

They are also the bugs that tests miss, because they depend on timing. A test that uses real timers and a mocked `fetch` resolves everything in the order you wrote it, so the race never happens. A test that adds real delays is slow and still only checks the one ordering you picked.

My approach is to stop treating timing as something that happens to the test and make it an input. The [frontend architecture lab](/playground/architecture#requests) on this site is built that way, and every race it shows is replayed by a Jest test.

## A clock the test owns

The simulations never read `Date.now` or call `setTimeout`. They take a scheduler from `utils/scheduler.ts`: a virtual clock with a timer queue.

```typescript
export interface Scheduler {
  now: () => number;
  schedule: (delay: number, task: () => void) => TaskId;
  cancel: (id: TaskId) => boolean;
  /** Runs every task due at or before `time`, in time order, then sets the clock to `time`. */
  advanceTo: (time: number) => number;
  advanceBy: (ms: number) => number;
  /** Jumps to the next due task and runs every task due at that moment. */
  runNext: () => boolean;
  runAll: (limit?: number) => number;
  nextAt: () => number | null;
  pending: () => number;
}
```

Two rules make it useful. Tasks due at the same moment run in the order they were scheduled, so ties are deterministic. And `runAll` throws if the queue is still busy after a limit, so a simulation that reschedules itself forever fails loudly instead of hanging the suite.

With that, the same inputs always produce the same trace, and a test that covers five seconds of simulated time finishes in milliseconds.

## The server is a pure function

The second input is the server. In the request model it is a function from `{ query, attempt, sentAt }` to a latency and an outcome. Nothing else.

A **scripted server** gives exact replies per query and attempt. That is how a test describes a specific race: the request for "re" takes 900 ms, so it lands after the request for "react".

A **seeded server** derives latency and failure from a hash of the seed, the query and the attempt. The same call always gets the same reply, no matter when it is made. That property matters more than it looks: if the reply depended on call order, changing the policy under test would change the server, and the comparison would be meaningless.

## Three policies, one keystroke stream

The race experiment types a word one letter at a time against the same server and plays the same events against three ways of handling responses:

- **naive**: write every response to the screen when it arrives;
- **latest-only**: give each request an id and drop any response that is not for the latest one;
- **abort**: abort the request in flight when a new one starts, so its response never arrives.

The scripted test is direct. With the naive policy, typing "react" ends with the input showing "react" and the results for "re" on screen. With latest-only, the screen shows "react", and the stats are 5 sent, 1 applied, 4 discarded. With abort, the first four requests are aborted and no response for "re" ever appears.

The same structure catches the less obvious cases. A slow failure for "re" arriving after "rest" succeeded leaves the naive screen in an error state, and the guarded one on the right results. A request that times out at 500 ms with a 100 ms base delay is sent at 0, 600 and 1300 ms, and the test asserts that exact schedule, which is how exponential backoff stays honest.

## Sweep seeds, and make the sweep prove it can fail

Scripted cases cover the races I thought of. Seeds cover the ones I did not. The sweep from the test file:

```typescript
it("never shows results for a query other than the input once settled, for any guarded policy and seed", () => {
  for (const policy of ["latest-only", "abort"] as const) {
    for (let seed = 1; seed <= 200; seed += 1) {
      const trace = simulateRace(
        typing("redux", 60),
        seededServer(seed, 50, 900, 0),
        options({ policy }),
        search
      );
      expect(trace.mismatch).toBe(false);
      expect(trace.final.shownQuery).toBe("redux");
    }
  }
});
```

The test right after it matters as much. It runs the same 200 seeds against the naive policy and asserts that at least one of them shows the wrong results.

Without that second test, the sweep could pass because the seeded server never produces an out-of-order response at all. A property test that cannot fail tells you nothing. Requiring the unguarded version to fail on the same inputs proves the sweep reaches the race.

A third test runs one seeded scenario twice and asserts the traces are equal. Determinism is a property of the harness, and it gets its own test.

## Optimistic updates and the stale snapshot

The same harness shows a bug that is easy to ship in optimistic UI.

The common rollback is a snapshot: remember the value before each change, and put it back if the change fails. With one change at a time, that works. With two overlapping changes, it does not. Change a ticket from Medium to High, then quickly to Low. High fails slowly, after Low is already confirmed. The snapshot taken before High was "Medium", so the rollback shows Medium while the server holds Low.

The alternative keeps the last confirmed server value and a queue of pending changes. The screen shows the newest pending change, or the confirmed value when there is none. A failure removes only its own change. Responses carry a version, so a slow, older response cannot move the confirmed value backwards.

The test runs 300 seeded bursts of four changes with random timing, latency and failures. The pending queue ends in agreement with the server every time. The snapshot version diverges at least once, and the test asserts that too, for the same reason as the race sweep.

## Double submit: the guard that looks sufficient

Disabling the button while a request is pending feels like the fix for duplicate orders. The simulation shows where it is not. With a double click and a lost first response:

- no guard creates three orders, one per click and one for the retry;
- disabling the button creates two, because the retry after a lost response is a fresh request to the server;
- an idempotency key created once per submission and reused by every retry creates one, and the server answers the retry with the order it already made.

The key belongs to the user's intent, not to the request. The test pins all three outcomes, so nobody can later replace the key with a lock and still see green.

## When the race will not reproduce

Simulations test models. Sometimes the question is whether a real app has the bug at all.

In career-ops, a report (#7564) said opening a running worker mid-evaluation reloaded the page and interrupted the run. I could not reproduce it on current `main`, with the dev server in Chrome and WebKit or with the built app. In [career-ops-hq/career-ops#7610](https://github.com/career-ops-hq/career-ops/pull/7610) I added a browser regression suite that pins the expected behavior instead: opening the worker mid-run stays in the same document, the stream stays open, progress keeps arriving, and the finished run is saved exactly once.

Two things made that suite trustworthy rather than decorative. It includes a control, a real `page.reload()` mid-run, which does interrupt the worker and is recorded as interrupted. And I checked that the suite catches the failure: with the worker link changed to a full page load, the first test fails and the reload test still passes. The pull request changes no product code. At the last snapshot of my contributions it was merged.

I wrote about this in the [career-ops post](/writing/career-ops-ai-job-search-agent): async states deserve tests even when the bug does not reproduce, because navigation during a long-running stream is exactly where interfaces lose work.

[Ali: is there a race from paid work (without naming internal details) where this approach caught or would have caught a real bug? One concrete example would strengthen this post.]

## What I would tell another engineer

1. **Inject the clock.** If code reads time or schedules work, it takes a scheduler. Tests advance it.
2. **Make the server a pure function of the call**, not of call order, so changing the code under test does not change the environment.
3. **Write the states down first.** A request lifecycle with explicit transitions ignores a response after a cancel by construction, and the test asserts that an invalid event returns the same state.
4. **Sweep seeds, and require the broken version to fail** on the same seeds.
5. **Check every test against a deliberate breakage** before trusting it.
6. **In a real browser, include a control** that does trigger the failure, so a passing test means something.

## How to reproduce

The models and their tests live next to the lab. From a clone of the site's public repository, [alipajand/alipajand](https://github.com/alipajand/alipajand):

```bash
pnpm test features/playground/architecture/model
```

Each experiment in the [architecture lab](/playground/architecture#request-races) also runs in the browser, with the same scenarios, a seed control, and a reset.
