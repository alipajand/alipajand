---
title: "When streaming becomes quadratic"
date: "2026-12-06"
excerpt: "A stream that resends the whole accumulated message with every chunk sends bytes that grow with the square of its length. How I traced that shape through the Vercel AI SDK's subagent pattern, measured it, and wrote tests that constrain a fix without choosing one."
seoTitle: "When streaming becomes quadratic — Ali Pajand"
seoDescription: "Tracing quadratic payload growth in a streaming AI pipeline: the arithmetic, a byte-level reproduction, and tests that leave the fix open."
tags:
  - Performance
  - Open Source
  - AI
  - Testing
draft: true
sources:
  - title: "vercel/ai#25862 — test(ai): reproduce quadratic subagent streaming payload growth"
    url: "https://github.com/vercel/ai/pull/25862"
  - title: "vercel/ai#25838 — the issue the reproduction is for"
    url: "https://github.com/vercel/ai/issues/25838"
  - title: "Streaming payloads, performance lab on this site"
    url: "https://alipajand.com/playground/performance#streaming-payloads"
contributions:
  - "vercel/ai#25862"
experiments:
  - label: "Streaming payloads"
    href: "/playground/performance#streaming-payloads"
---

The Vercel AI SDK documents a subagent pattern: a tool with an `async *execute` function runs a second model call and yields every message that `readUIMessageStream` produces, so the parent's interface can show the subagent working. Issue #25838 reports that the total serialized size of those updates grows quadratically with the length of the subagent's stream, and links it, together with an in-memory replay buffer, to out-of-memory crashes in production.

I opened [vercel/ai#25862](https://github.com/vercel/ai/pull/25862) to reproduce that growth, trace where it comes from, and pin down what any fix has to keep working. It changes no production code and proposes no fix. At the last snapshot of my contributions, on December 5, 2026, it was open.

[Ali: how did you come to this issue? Were you using the subagent pattern yourself, or did you pick it up from the tracker?]

The specific SDK matters less than the shape, which shows up anywhere a stream sends snapshots instead of changes.

## The arithmetic

Take a stream of n chunks of b bytes each.

Send each chunk once and the total is n × b bytes. Resend the whole accumulated message with every chunk and the total is b + 2b + … + nb, which is b × n(n + 1) / 2. The overhead factor is (n + 1) / 2 whatever the chunk size. Doubling the chunk count doubles the overhead and quadruples the bytes.

With the defaults in the [performance lab](/playground/performance#streaming-payloads), 800 chunks of 8 bytes, that is 6,400 bytes sent incrementally against 2,563,200 bytes sent accumulated. Same content, about 400 times the traffic.

Nobody designs "resend everything" on purpose. It appears when two reasonable decisions meet: an API that says each update replaces the previous one, and a producer that emits an update for every chunk. Each is fine on its own. Together they are O(n<sup>2</sup>).

## Tracing it through the pipeline

The pull request follows the bytes from the subagent to the wire, verified against `main` at the commit it names:

1. **One yield per chunk.** `readUIMessageStream` enqueues a copy of the whole accumulated message on every write from `processUIMessageStream`: one per text, reasoning and tool-input delta, and one per tool output.
2. **Each yield becomes a full preliminary output.** The tool executor turns each yield into a preliminary result, and `toUIMessageChunk` emits it as `tool-output-available` with `preliminary: true` and the whole message as `output`.
3. **Each output is serialized in full.** `JsonToSseTransformStream` runs `JSON.stringify` on every chunk. Output k carries about k deltas, so the total is the sum of k, which is quadratic.
4. **The replay copy has the same bytes.** `createUIMessageStreamResponse({ consumeSseStream })` tees the stream. A replay buffer that appends every frame keeps the full quadratic total.
5. **Nothing slows the producer.** Preliminary results are enqueued without waiting for the consumer, so the subagent runs to completion even if nobody reads the response.

None of these links is a bug on its own. The SDK's subagent docs say each `yield` replaces the previous output entirely. That is a clear contract, and combined with one yield per chunk, the documented pattern is quadratic in serialized size.

## Measure the ratio, not the size

The reproduction is a standalone script that drives the real `ai` pipeline with mock language models, using the documented pattern verbatim. No provider calls, no network. It counts the UTF-8 bytes of serialized SSE frames.

The number I care about is the ratio per doubling, because it does not depend on chunk size or framing overhead. Linear growth gives 2×. Quadratic growth gives 4×.

From 100 to 1,600 chunks, preliminary output bytes grew 2.54×, 2.98×, 3.36× and 3.63× per doubling, approaching 4× as the fixed per-frame overhead stopped dominating. From 200 to 1,600 chunks they matched 4·N<sup>2</sup> + 702·N + 13,413 exactly. At 1,600 chunks the stream sent 11,376,613 bytes of preliminary output for a final message of 13,704 bytes, an 830.2× amplification.

Two more findings mattered for the issue's crash report:

- **The replay copy is the full stream.** The bytes reaching `consumeSseStream` equaled the response body at every size.
- **There is no backpressure.** With the response body left unread, the subagent still ran to completion, and 11,390,836 bytes had already reached the replay consumer before the first read.

The pull request is just as explicit about what it did not show. It does not reproduce the production out-of-memory crash, does not measure process heap, does not exercise the real `resumable-stream` package, and does not measure client-side parsing. Replay retention is byte accounting. I would rather state those gaps than let a byte table stand in for a heap profile.

## Why the pull request proposes no fix

There are three directions, and each changes something different:

- **Delta serialization** of nested preliminary outputs could make the bytes grow linearly. It is also a protocol change for clients and for `processUIMessageStream`.
- **Throttling**, emitting fewer but still complete outputs, cuts the amplification by roughly the number of chunks per emitted output. The growth stays quadratic.
- **Replay coalescing**, keeping only the latest preliminary frame per tool call, cuts what the replay buffer holds but not the live traffic.

Every one of these changes what consumers can rely on. That is a decision for whoever owns the protocol, not for a contributor with a reproduction. So the pull request lays out the options and their effects and stops there.

[Ali: did the maintainers or the issue reporter respond with a preferred direction? Add it here only if it is public.]

## Tests that constrain a fix without choosing one

A reproduction alone does not stop a fix from breaking something else. The pull request adds six regression tests that run the real pipeline (`streamText` into a tool's `async *execute`, through `readUIMessageStream` and back out through `createUIMessageStreamResponse`) and describe behavior any fix should keep:

- the final output is complete and equals the last preliminary output;
- every preliminary output is a prefix of the final one, and never shrinks;
- parallel subagents never leak into each other's outputs;
- the replay consumer receives exactly the response body;
- a subagent failure produces a `tool-output-error` and the parent still finishes;
- aborting the parent aborts the subagent's model call and ends the stream cleanly.

They deliberately do not assert payload size. A byte bound in CI would make linear serialization of the default pattern a contract before maintainers choose a fix. Keeping such a bound green while it still fails would need `it.fails`, which passes on any thrown error, not only the one you meant.

I checked the tests against temporary changes to the subagent tool, none of them committed:

| Temporary change                                                 | Result                      |
| ---------------------------------------------------------------- | --------------------------- |
| Yield only the newest part (delta-style outputs)                 | 3 tests fail                |
| Yield every third message plus the last (throttled but complete) | all 6 pass                  |
| Don't pass the abort signal to the subagent                      | the cancellation test fails |

The middle row is the point. Throttling is a legitimate fix, and the tests allow it. A test suite that only passes for the fix I would have picked is not a set of constraints, it is a vote.

For maintainers who want a bound, the pull request includes an optional size assertion that is not committed. On the unchanged code it fails at the bound itself, with per-doubling ratios of 3.98×, 3.99× and 4.02×. Against a linear control, where preliminary outputs carry only the newest part, it passes at 2.01×.

## How to reproduce

The script lives outside the checkout, and the pull request includes it in full as `repro.mjs`. From a clone of the SDK:

```bash
pnpm install
pnpm exec turbo build --filter=ai...
cd examples/ai-functions
node --input-type=module < /path/to/repro.mjs   # prints the resolved packages/ai/dist/index.js path
# optional: SIZES=100,200,400,800,1600 STEPS=4
```

The [streaming payloads experiment](/playground/performance#streaming-payloads) on this site shows the same model with your own inputs, and can run `JSON.stringify` both ways in your browser. Its bytes match the model plus an 11-byte JSON wrapper per chunk. The time it reports is your device's.

## What I would tell another engineer

1. **Look for snapshot-per-event APIs.** If each emission replaces the previous one and emissions follow input granularity, the total is quadratic. Progress events, live document previews and nested agent output all have this shape.
2. **Measure per doubling.** Absolute sizes depend on framing. The ratio tells you the growth class.
3. **Count every copy.** Live traffic, a replay buffer and client parsing each pay the same total.
4. **Check backpressure.** A producer that runs ahead of its reader turns a slow client into memory on the server.
5. **Keep the reproduction separate from the fix** when the fix is a protocol decision, and write tests that bound the space of acceptable fixes instead of selecting one.

The original report, the production crash analysis and the throttling workaround came from the issue's reporter. My part was turning that into something a maintainer can run, measure and test against.
