---
title: "Measuring frontend performance without misleading benchmarks"
date: "2026-12-06"
excerpt: "A performance number is only as honest as the label next to it. How I time renders, summarize trials, attach the device, keep models apart from measurements, and report a historical figure without overstating it."
seoTitle: "Measuring frontend performance without misleading benchmarks — Ali Pajand"
seoDescription: "Frontend performance numbers you can defend: frame-inclusive timing, warm-up and trials, median and p95, device context, and labels for measured, reported and simulated."
tags:
  - Frontend Architecture
  - React
  - Testing
  - Performance
draft: true
sources:
  - title: "Performance lab"
    url: "https://alipajand.com/playground/performance"
  - title: "Performance lab: how the measurements work"
    url: "https://alipajand.com/playground/performance#methodology"
  - title: "Performance lab: this site's budgets"
    url: "https://alipajand.com/playground/performance#site-budgets"
  - title: "Emplifi case study: Enterprise Analytics & Performance"
    url: "https://alipajand.com/portfolio/emplifi"
  - title: "vercel/ai#25862 — test(ai): reproduce quadratic subagent streaming payload growth"
    url: "https://github.com/vercel/ai/pull/25862"
  - title: "vercel/ai#25838 — readUIMessageStream + preliminary tool results causes O(N^2) SSE/memory blow-up (V8 OOM) on multi-step subagents"
    url: "https://github.com/vercel/ai/issues/25838"
contributions:
  - "vercel/ai#25862"
experiments:
  - label: "How the measurements work"
    href: "/playground/performance#methodology"
  - label: "This site's budgets"
    href: "/playground/performance#site-budgets"
  - label: "Rendering 100 to 100,000 rows"
    href: "/playground/performance#list-virtualization"
  - label: "Streaming payloads"
    href: "/playground/performance#streaming-payloads"
---

Most misleading performance numbers are not fabricated. They are real measurements with the context removed: one run, on a fast laptop, in a development build, quoted months later as if it described the product. The number was true once. The claim built on it is not.

When I built the performance lab on this site, I set one rule before writing any experiment: every figure carries a label that says how it was produced, and the label travels with the number wherever it appears. Most of what follows is the machinery that makes that rule cheap to keep.

## Four labels, not one kind of number

The site uses four evidence kinds, defined once and rendered by the same badge everywhere:

- **Measured**: measured on this site, with the method stated.
- **Reported**: a historical result reported at the time, with its source.
- **Simulated**: produced by a model or synthetic data, not by real use.
- **Illustrative**: a conceptual drawing, not data.

The distinction that matters most is between measured and simulated. A list experiment shows how many DOM elements each strategy actually rendered on your device next to how many the model expected. A streaming experiment computes bytes from a formula and says "computed from the stated rules, not measured". Both are useful. Putting them in the same column without a label is how a model's prediction gets cited as a benchmark.

## What a single measurement includes

Timing a React update with `performance.now()` before and after `setState` measures almost nothing useful, because the expensive part happens after your code returns: React's commit, style, layout and paint.

The lab times a render from the state update until the next frame has been produced. A `requestAnimationFrame` callback runs just before style, layout and paint, and a message posted from inside it is delivered after them:

```typescript
// From features/playground/performance/measure/timing.ts
export const afterNextFrame = (): Promise<number> =>
  new Promise((resolve) =>
    requestAnimationFrame(() => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        resolve(performance.now());
      };
      channel.port2.postMessage(null);
    })
  );
```

A keystroke is timed differently: from the event's own timestamp to the start of the frame that shows it, which is closer to what a person typing feels.

The lab runs the production build, where React's `Profiler` is compiled out. So render counts come from effects inside the measured components, and durations from timestamps around each update. I would rather state that limitation than measure a development build that behaves differently from what ships.

## Trials, not a run

A single run is a sample of one. The default plan is one warm-up trial that is thrown away, because it pays for compiling code and filling caches, then five trials that count. Results show the median, the p95, the minimum and the maximum, never one number on its own.

Two details in the statistics are deliberate. The percentile is nearest-rank, so it always returns a value that was actually observed; with five trials, p95 is simply the slowest one, and the table says so rather than pretending five samples support an interpolated tail. And the summary functions refuse an empty sample instead of returning a zero, and return nothing rather than infinity when a comparison baseline is zero. A chart of "times slower" built on a divide-by-zero is a misleading benchmark that no one meant to publish.

Run hygiene matters as much as arithmetic:

- Trials run one after another with a pause between them, so the browser can paint and handle input.
- Each run has a time limit (eight seconds in the default plan), and any trial slower than two seconds ends it.
- Only one experiment runs at a time.
- Hiding the tab stops the run, because a hidden tab pauses frames and timers and would skew every number after it.
- Under reduced motion, tests that move content run behind a cover. The work still happens underneath, so the numbers stay comparable with an uncovered run.

Each of these exists because the alternative produces a number that looks fine and means nothing.

## The device is part of the result

A median from one machine says little about another. Every measured result in the lab carries what the browser reported about the device: logical cores, device memory where the browser exposes it (Chromium only, and rounded), whether reduced motion is on, and the display refresh rate. The refresh rate is measured, not read: the lab counts frames for one second and snaps to a common rate.

When an API is missing, the lab says "Not reported by this browser" instead of guessing. The list of supported entry types comes from `PerformanceObserver` itself, so it describes the browser in front of you rather than a compatibility table.

Results stay in the tab's memory and can be exported as JSON with every sample and the device details. The page tells you to compare runs from the same visit on the same device, because other tabs, battery saving, thermal throttling and extensions all move the numbers.

## Page vitals, computed the way the metric defines them

The lab also reads Core Web Vitals for the visit, and the honest part is following the definitions exactly. Layout shift is grouped into session windows with a one-second gap and a five-second cap, shifts right after input do not count, and the score is the largest window. Interaction to Next Paint takes the slowest event per interaction, then the worst interaction, ignoring one outlier per fifty. Largest Contentful Paint stops updating at the first click or key press.

A home-grown approximation of a standard metric, reported under the standard name, is another way to publish a number nobody can compare.

## Budgets that say how they are checked

The site's budgets are published with the method beside them. Route JavaScript is measured from a production build: start the server, fetch each route's HTML, collect every script it references, and sum their sizes at gzip level 9. That approximates first-load transfer; lazily loaded chunks are counted separately, which matters on a site where every lab experiment is its own chunk.

The budgets table also states how each limit is enforced, and not all of them are. The CSS budget fails the build in CI. The JavaScript budgets are measured by hand when a change touches the route, with no CI check yet. The page also notes that production serves brotli while the budgets are measured with gzip, so the two figures are related but not equal. Writing "enforced" next to a number that is checked by hand would be a small lie, and small lies are how budgets stop being trusted.

## Reporting a number from a past job

Some numbers cannot be re-measured. At Emplifi, the case study reports that I cut unnecessary re-renders and chart-update paint cost on lower-powered devices by about 80%, from profiling the embedded mobile-webview path before and after the change. On the site that line carries the **reported** label, and its source says plainly that there is no public report of the measurement.

The scope is the claim. It is about re-renders and chart-update paint, on lower-powered devices, on the webview path, read from before-and-after profiles of the same path. Dropping any part of that sentence turns it into a different, bigger claim that I cannot support. I also would not put it in a table next to numbers measured in the lab today, because the method and the devices are not the same.

[Ali: which profiler and which devices did the Emplifi before-and-after profiles use? If you are not sure, leave the scope as it is.]

## A reproduction is not a benchmark

The streaming experiment comes from an upstream issue in the Vercel AI SDK, [vercel/ai#25838](https://github.com/vercel/ai/issues/25838), which reports out-of-memory crashes because every streamed chunk carries the whole accumulated message. My pull request, [vercel/ai#25862](https://github.com/vercel/ai/pull/25862), reproduces the growth, traces it through the streaming pipeline and adds regression tests a fix must keep. It proposes no fix and changes no production code, and it is open at the time of the last snapshot.

The lab separates the two halves. The model is labelled simulated: n chunks of b bytes cost n × b when sent once, and b × n(n + 1) / 2 when each chunk resends everything before it, which grows as O(n<sup>2</sup>). The measured half serializes the message both ways in your browser and reports your time. The model tells you the shape; the measurement tells you what it costs here.

## What I would tell another engineer

- Time to the next frame, not to the end of your function.
- Throw away the warm-up, run several trials, and report the spread.
- Attach the device to every number, and say when an API is missing.
- Keep models and measurements in separate, labelled columns.
- State how a budget is enforced, including "by hand".
- Quote a historical number with its full scope, or not at all.

## How to reproduce

The measurements run in the browser at [/playground/performance](/playground/performance). Open the method section first to see what your browser reports, run an experiment, then export the results from "Your results" to keep the raw samples.

The CSS budget check runs locally against a production build:

```bash
pnpm build
pnpm budget:css
```

[Ali: the route JavaScript measurement has no committed script yet. Decide whether to add one as a `pnpm` script before this goes out, so the method above has a command readers can run.]
