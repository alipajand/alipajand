import type { PerfRecord } from "features/playground/performance/model/dataset";

export type QueryMode = "substring" | "words" | "fuzzy";

export const QUERY_MODES: readonly QueryMode[] = ["substring", "words", "fuzzy"];

const RESULT_LIMIT = 50;

const tokenize = (query: string): string[] => query.toLowerCase().split(/\s+/).filter(Boolean);

/** True when `a` and `b` differ by at most one insertion, deletion or substitution. */
export const withinOneEdit = (a: string, b: string): boolean => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
};

const fuzzyToken = (words: readonly string[], token: string): boolean =>
  words.some(
    (word) =>
      word.startsWith(token) ||
      (token.length > 3 && withinOneEdit(word.slice(0, token.length), token)) ||
      (token.length > 3 && withinOneEdit(word, token))
  );

/**
 * substring: the whole query appears as typed. words: every word appears, in any order.
 * fuzzy: every word starts a word in the row, allowing one typo once a word is four letters.
 */
export const matches = (record: PerfRecord, query: string, mode: QueryMode): boolean => {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;
  if (mode === "substring") return record.text.includes(trimmed);
  const tokens = tokenize(trimmed);
  if (mode === "words") return tokens.every((token) => record.text.includes(token));
  const words = record.text.split(" ");
  return tokens.every((token) => fuzzyToken(words, token));
};

export interface SearchResult {
  query: string;
  total: number;
  /** The first RESULT_LIMIT matches, in dataset order. */
  rows: PerfRecord[];
}

export const searchRecords = (
  records: readonly PerfRecord[],
  query: string,
  mode: QueryMode,
  limit = RESULT_LIMIT
): SearchResult => {
  const rows: PerfRecord[] = [];
  let total = 0;
  for (const record of records) {
    if (!matches(record, query, mode)) continue;
    total += 1;
    if (rows.length < limit) rows.push(record);
  }
  return { query, total, rows };
};

export type SearchStrategy = "immediate" | "debounced" | "deferred" | "worker";

export const SEARCH_STRATEGIES: readonly SearchStrategy[] = [
  "immediate",
  "debounced",
  "deferred",
  "worker",
];

export const DEBOUNCE_MS = 200;

export interface TypingInputs {
  /** When each keystroke arrives, in ms. */
  keystrokes: readonly number[];
  /** Time one search takes, wherever it runs. */
  searchMs: number;
  /** Time to render a keystroke into the input. */
  inputMs: number;
  /** Time to render a result list on the main thread. */
  renderMs: number;
  debounceMs?: number;
}

export type TimelineKind = "input" | "search" | "render" | "discarded";

export interface TimelineSpan {
  lane: "main" | "worker";
  kind: TimelineKind;
  start: number;
  end: number;
  /** The keystroke the span belongs to, counting from 1. */
  keystroke: number;
}

export interface KeystrokeOutcome {
  at: number;
  /** When the typed character appears in the input. */
  shownAt: number;
  /** When results for this keystroke's query appear, or null if they never do. */
  resultsAt: number | null;
}

export interface TypingSimulation {
  strategy: SearchStrategy;
  spans: TimelineSpan[];
  keystrokes: KeystrokeOutcome[];
  searchesRun: number;
  searchesDiscarded: number;
  /** The longest a keystroke waited to appear. */
  worstInputDelay: number;
  /** When the results for the final query appear. */
  finalResultsAt: number;
  /** The longest stretch the main thread was busy without a break. */
  longestMainTask: number;
}

/**
 * A single main thread on a virtual clock: tasks run to completion in arrival order, and a
 * keystroke that arrives while the thread is busy waits. The four strategies differ only in
 * which work they queue where:
 * - immediate searches and renders inside the keystroke's own task;
 * - debounced renders the keystroke, then searches once the typing pauses for debounceMs;
 * - deferred renders the keystroke first and searches in a low-priority render, which React
 *   abandons if a newer keystroke is waiting when it gets a chance to check (between
 *   components; one long computation can't be interrupted);
 * - worker renders the keystroke and posts the query to a worker thread that keeps at most one
 *   query waiting, always the newest; stale answers are dropped on arrival.
 */
export const simulateTyping = (
  strategy: SearchStrategy,
  inputs: TypingInputs
): TypingSimulation => {
  const { keystrokes, searchMs, inputMs, renderMs, debounceMs = DEBOUNCE_MS } = inputs;
  const spans: TimelineSpan[] = [];
  const outcomes: KeystrokeOutcome[] = keystrokes.map((at) => ({
    at,
    shownAt: at,
    resultsAt: null,
  }));
  let mainFree = 0;
  let searchesRun = 0;
  let searchesDiscarded = 0;

  const runMain = (
    from: number,
    kind: TimelineKind,
    duration: number,
    keystroke: number
  ): number => {
    const start = Math.max(from, mainFree);
    const end = start + duration;
    spans.push({ lane: "main", kind, start, end, keystroke });
    mainFree = end;
    return end;
  };

  const last = keystrokes.length - 1;

  if (strategy === "immediate") {
    keystrokes.forEach((at, index) => {
      const shown = runMain(at, "input", inputMs, index + 1);
      runMain(shown, "search", searchMs, index + 1);
      const done = runMain(mainFree, "render", renderMs, index + 1);
      searchesRun += 1;
      outcomes[index].shownAt = done;
      outcomes[index].resultsAt = done;
    });
  }

  if (strategy === "debounced") {
    keystrokes.forEach((at, index) => {
      const handlerStart = Math.max(at, mainFree);
      outcomes[index].shownAt = runMain(at, "input", inputMs, index + 1);
      const next = keystrokes[index + 1];
      const fireAt = handlerStart + debounceMs;
      if (next !== undefined && next < fireAt) return;
      // Timers fire only when the thread is free, after any keystroke queued before them.
      runMain(fireAt, "search", searchMs, index + 1);
      outcomes[index].resultsAt = runMain(mainFree, "render", renderMs, index + 1);
      searchesRun += 1;
    });
  }

  if (strategy === "deferred") {
    let index = 0;
    while (index <= last) {
      outcomes[index].shownAt = runMain(keystrokes[index], "input", inputMs, index + 1);
      // React starts the deferred render once the urgent one has committed. Any keystroke that
      // arrived by then is handled first, and the deferred render restarts with the newest value.
      while (index < last && keystrokes[index + 1] <= mainFree) {
        index += 1;
        outcomes[index].shownAt = runMain(keystrokes[index], "input", inputMs, index + 1);
      }
      const searchEnd = runMain(mainFree, "search", searchMs, index + 1);
      searchesRun += 1;
      if (index < last && keystrokes[index + 1] <= searchEnd) {
        spans[spans.length - 1].kind = "discarded";
        searchesDiscarded += 1;
        index += 1;
        continue;
      }
      outcomes[index].resultsAt = runMain(mainFree, "render", renderMs, index + 1);
      index += 1;
    }
  }

  if (strategy === "worker") {
    type Event = { at: number; order: number } & (
      { type: "key"; keystroke: number } | { type: "result"; keystroke: number }
    );
    let order = 0;
    const queue: Event[] = keystrokes.map((at, keystroke) => ({
      at,
      order: order++,
      type: "key",
      keystroke,
    }));
    let busy = false;
    let pending: number | null = null;
    let latestShown = -1;
    const post = (keystroke: number, from: number) => {
      spans.push({
        lane: "worker",
        kind: "search",
        start: from,
        end: from + searchMs,
        keystroke: keystroke + 1,
      });
      searchesRun += 1;
      busy = true;
      queue.push({ at: from + searchMs, order: order++, type: "result", keystroke });
    };
    while (queue.length) {
      queue.sort((a, b) => a.at - b.at || a.order - b.order);
      const event = queue.shift()!;
      if (event.type === "key") {
        const shown = runMain(event.at, "input", inputMs, event.keystroke + 1);
        outcomes[event.keystroke].shownAt = shown;
        latestShown = event.keystroke;
        if (busy) pending = event.keystroke;
        else post(event.keystroke, shown);
        continue;
      }
      const handled = Math.max(event.at, mainFree);
      busy = false;
      if (event.keystroke === latestShown) {
        outcomes[event.keystroke].resultsAt = runMain(
          handled,
          "render",
          renderMs,
          event.keystroke + 1
        );
      } else {
        searchesDiscarded += 1;
        spans.push({
          lane: "main",
          kind: "discarded",
          start: handled,
          end: handled,
          keystroke: event.keystroke + 1,
        });
      }
      if (pending !== null) {
        post(pending, handled);
        pending = null;
      }
    }
  }

  spans.sort((a, b) => a.start - b.start || a.end - b.end);
  const mainSpans = spans.filter((span) => span.lane === "main" && span.end > span.start);
  let longestMainTask = 0;
  let runStart = 0;
  let runEnd = -1;
  for (const span of mainSpans) {
    if (span.start > runEnd) runStart = span.start;
    runEnd = Math.max(runEnd, span.end);
    longestMainTask = Math.max(longestMainTask, runEnd - runStart);
  }

  return {
    strategy,
    spans,
    keystrokes: outcomes,
    searchesRun,
    searchesDiscarded,
    worstInputDelay: Math.max(0, ...outcomes.map((outcome) => outcome.shownAt - outcome.at)),
    finalResultsAt: outcomes[last]?.resultsAt ?? 0,
    longestMainTask,
  };
};

/** Evenly spaced keystrokes for a typed phrase, the replay the measured runs also use. */
export const typingSchedule = (characters: number, intervalMs: number, start = 0): number[] =>
  Array.from({ length: characters }, (_, index) => start + index * intervalMs);
