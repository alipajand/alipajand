import type { StopReason } from "features/playground/performance/model/trials";

export const PERFORMANCE_LAB_SLUG = "performance";

export const PERFORMANCE_TITLE = "Performance";

export const PERFORMANCE_META_TITLE = "Performance lab | Ali Pajand";

export const PERFORMANCE_META_DESCRIPTION =
  "Frontend performance experiments that measure in your browser: long lists and virtualization, React re-renders, layout thrashing and compositor animation, search responsiveness with a worker, and a model of streaming payload growth.";

export const PERFORMANCE_OVERLINE = "Playground / Lab";

export const PERFORMANCE_LEDE = [
  "Experiments on the work that makes an interface feel slow: rendering too many rows, re-rendering too much React, forcing layout, blocking input with search, and streaming more bytes than the content needs.",
  "Two kinds of number appear here, and each is labelled. Measured numbers come from your browser on this device during this visit, with the sample count and spread shown; they will differ on another machine. Simulated numbers come from a stated model and say so. Nothing runs until you start it, every run has a time limit and a stop button, and nothing here touches other pages.",
];

export const METHOD_SECTION = {
  id: "method",
  title: "Method and this device",
  lede: [
    "What your browser can measure, and how this page loaded on it. Browsers expose different performance APIs; where one is missing the lab says so instead of guessing.",
  ],
};

export const LIST_SECTION = {
  id: "lists",
  title: "Long lists",
  lede: [
    "The same rows rendered three ways. Rendering every row costs time and memory in proportion to the list; pages and windows keep the DOM a constant size.",
  ],
};

export const REACT_SECTION = {
  id: "react-rendering",
  title: "React rendering",
  lede: [
    "Which components commit when state changes, and what memoization, context and subscriptions do to that. Counts are taken from the components themselves as they commit.",
  ],
};

export const LAYOUT_SECTION = {
  id: "layout",
  title: "Layout and paint",
  lede: [
    "Two ways to make the browser redo layout more often than it needs to: animating a layout property, and alternating geometry reads with writes.",
  ],
};

export const SEARCH_SECTION = {
  id: "search",
  title: "Search responsiveness",
  lede: [
    "A search box over synthetic records, wired four ways. The question is not how fast the search is, but whether typing stays responsive while it runs.",
  ],
};

export const STREAMING_SECTION = {
  id: "streaming",
  title: "Streaming payloads",
  lede: [
    "What a stream costs when every chunk resends everything before it, compared with sending only what is new.",
  ],
};

export const STRATEGIES_SECTION = {
  id: "rendering-strategies",
  title: "Rendering strategies",
  lede: [
    "When static, incremental, dynamic, streaming, partially prerendered and client-rendered pages show content, as a conceptual timeline with adjustable server and network times, lives in the architecture lab next to the App Router navigation model it depends on.",
  ],
  link: {
    label: "Open the rendering-strategy timelines",
    href: "/playground/architecture#rendering-strategies",
  },
};

export const RESULTS_SECTION = {
  id: "results",
  title: "Your results",
  lede: [
    "Every measured run from this visit, with its environment, sample count and spread. Nothing is sent anywhere; export the results to keep them.",
  ],
};

export const MODEL_SOURCE = "computed from the stated rules, not measured";

export const RUN_LABELS = {
  stop: "Stop",
  busy: "Another experiment is running. Stop it or wait for it to finish.",
  running: (label: string) => `${label}…`,
  started: (label: string) => `${label} started.`,
};

export const STOP_REASONS: Record<StopReason, string> = {
  cancelled: "Stopped before every trial ran.",
  budget: "Stopped at the time limit; the trials that finished are shown.",
  hidden: "Stopped because the tab was hidden, which pauses frames and timers.",
};

export const STATS_HEADERS = {
  run: "Run",
  count: "Trials",
  median: "Median",
  p95: "p95",
  min: "Min",
  max: "Max",
};

export const statsCaption = (metric: string, warmUp: number) =>
  warmUp === 0
    ? `${metric}, in milliseconds.`
    : warmUp === 1
      ? `${metric}, in milliseconds. The first trial is a warm-up and is not counted.`
      : `${metric}, in milliseconds. The first ${warmUp} trials are warm-ups and are not counted.`;

export const STATS_NOTE =
  "p95 is the slowest trial with 95% of trials at or below it; with five trials it is the slowest one.";

export const formatMs = (ms: number): string =>
  ms >= 100 ? `${Math.round(ms)} ms` : `${(Math.round(ms * 10) / 10).toFixed(1)} ms`;

export const formatCount = (value: number): string => value.toLocaleString("en-CA");

export const formatBytes = (bytes: number): string =>
  bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : `${(bytes / 1000).toLocaleString("en-CA", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} KB`;

export const NO_RUNS = "No runs yet.";

export const COVER_TEXT =
  "Motion is reduced on this device, so the moving part of this test is covered while it runs. It still renders underneath, so the numbers are comparable.";

export const CHART_TABLE_SUMMARY = "Show as a table";
