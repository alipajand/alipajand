import type {
  QueryMode,
  SearchStrategy,
  TimelineKind,
} from "features/playground/performance/model/search";

export const SEARCH_EXPERIMENT = {
  id: "search-strategies",
  title: "Typing while a search runs",
  summary:
    "Type in the box, or replay a typed query at a steady pace, and compare how long each keystroke takes to appear and how long results take to follow. Make the dataset bigger or the query smarter to make each search slower.",
  evidenceSource: "event timestamps and frame callbacks in your browser",
  notes: [
    "Searching inside the keystroke handler is fine while a search takes a few milliseconds. Once it takes longer than the gap between keystrokes, every character waits for the search before it appears.",
    "Debouncing runs one search when typing pauses, so typing stays smooth but results always arrive late, and the one search still blocks the thread when it runs.",
    "useDeferredValue shows the keystroke first and renders results at low priority, abandoning stale renders. React can only yield between components, so one long filter in one component still blocks typing while it runs.",
    "A worker moves the search off the main thread entirely. The price is copying data to it, a second copy of the dataset in memory, and code to drop answers to queries the visitor has already typed past.",
    "Most product search should be on the server. These patterns matter for client-side filtering of data already loaded: tables, pickers, command palettes.",
  ],
};

export const SEARCH_STRATEGY_LABELS: Record<SearchStrategy, string> = {
  immediate: "Immediate",
  debounced: "Debounced",
  deferred: "Deferred",
  worker: "Worker",
};

export const SEARCH_STRATEGY_DESCRIPTIONS: Record<SearchStrategy, string> = {
  immediate: "Filters in the same render as the keystroke.",
  debounced: "Filters 200 ms after typing stops.",
  deferred: "Renders the keystroke first, then filters with useDeferredValue.",
  worker: "Filters in a Web Worker and drops stale answers.",
};

export const QUERY_MODE_LABELS: Record<QueryMode, string> = {
  substring: "Exact phrase",
  words: "All words, any order",
  fuzzy: "Word starts, one typo allowed",
};

export const SEARCH_SIZES = [1_000, 10_000, 50_000, 100_000] as const;

export const REPLAY_QUERY = "reconcile overdue invoice";
export const REPLAY_INTERVAL_MS = 80;

export const SEARCH_COPY = {
  strategy: "Strategy",
  size: "Records",
  mode: "Matching",
  input: "Search synthetic records",
  inputHint: "Ledger-style rows from a seeded generator, not real data.",
  replay: `Replay "${REPLAY_QUERY}"`,
  clear: "Clear measurements",
  results: (total: string, query: string) =>
    query ? `${total} matching “${query}”` : `${total} records`,
  showing: (shown: number) => `Showing the first ${shown}.`,
  pending: "Updating results",
  workerUnsupported:
    "This browser cannot start a Web Worker, so the worker strategy is unavailable.",
  workerLoading: "Preparing the dataset in the worker",
  workerFailed:
    "The worker stopped with an error. Choose another strategy, or reload the page to try again.",
  inputMetric: "Keystroke to the frame that shows it",
  resultsMetric: "Keystroke to results",
  measuresCaption: "Keystrokes measured this visit, per strategy",
  measuresHeaders: {
    strategy: "Strategy",
    keystrokes: "Keystrokes",
    inputMedian: "Shown, median",
    inputP95: "Shown, p95",
    resultsMedian: "Results, median",
    longTasks: "Long tasks",
  },
  longTasksUnsupported: "not reported",
  runLabel: (strategy: string, size: string, mode: string) =>
    `${strategy}, ${size} records, ${mode}`,
  announce: (strategy: string, median: string) =>
    `${strategy}: keystrokes appeared after a median of ${median}.`,
  costRun: "Measure search cost by dataset size",
  costMetric: "One search over the dataset",
  costCaption: "Median time for one search, by dataset size",
  costAxis: { x: "Records", y: "Median search time (ms)" },
  costLabel: (mode: string, size: string) => `${mode}, ${size} records`,
  modelTitle: "The same typing on a model main thread",
  modelInputs: (searchMs: string, source: string) =>
    `Eight keystrokes 100 ms apart; each search takes ${searchMs} (${source}), a keystroke 4 ms to render and a result list 12 ms.`,
  modelAssumed: "assumed",
  modelMeasured: "your median for these settings",
  modelCaption: "What runs where, from the first keystroke",
  modelKinds: {
    input: "Render a keystroke",
    search: "Search",
    render: "Render results",
    discarded: "Search thrown away",
  } satisfies Record<TimelineKind, string>,
  modelBar: (work: string, keystroke: number) => `${work}, keystroke ${keystroke}`,
  modelHeaders: { row: "Thread", bar: "Work", start: "From", end: "To" },
  lanes: { main: "main thread", worker: "worker" },
  summaryCaption: "Model results per strategy",
  summaryHeaders: {
    strategy: "Strategy",
    worstInput: "Slowest keystroke",
    searches: "Searches run",
    discarded: "Thrown away",
    final: "Final results at",
    longest: "Longest main-thread block",
  },
};

export const SEARCH_MODEL_DEFAULTS = {
  keystrokes: 8,
  intervalMs: 100,
  searchMs: 120,
  inputMs: 4,
  renderMs: 12,
};
