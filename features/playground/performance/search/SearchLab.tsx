"use client";

import {
  type ChangeEvent,
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Button } from "components/hairline/Button/Button";
import { RadioGroup } from "components/hairline/RadioGroup/RadioGroup";
import { Select } from "components/hairline/Select/Select";
import { TextField } from "components/hairline/TextField/TextField";
import { announce } from "components/lab/announcer";
import {
  formatCount,
  formatMs,
  MODEL_SOURCE,
  RUN_LABELS,
  STOP_REASONS,
} from "data/performanceLab/lab";
import {
  QUERY_MODE_LABELS,
  REPLAY_INTERVAL_MS,
  REPLAY_QUERY,
  SEARCH_COPY,
  SEARCH_EXPERIMENT,
  SEARCH_MODEL_DEFAULTS,
  SEARCH_SIZES,
  SEARCH_STRATEGY_DESCRIPTIONS,
  SEARCH_STRATEGY_LABELS,
} from "data/performanceLab/search";
import {
  supportsEntryType,
  supportsWorkers,
} from "features/playground/performance/measure/environment";
import { addResult, stopReason, useLabRun } from "features/playground/performance/measure/runs";
import { breathe, nextFrame } from "features/playground/performance/measure/timing";
import {
  createRecords,
  DATASET_SEED,
  type PerfRecord,
} from "features/playground/performance/model/dataset";
import {
  DEBOUNCE_MS,
  QUERY_MODES,
  type QueryMode,
  SEARCH_STRATEGIES,
  type SearchResult,
  type SearchStrategy,
  searchRecords,
} from "features/playground/performance/model/search";
import { summarize } from "features/playground/performance/model/stats";
import { DEFAULT_PLAN, runTrials } from "features/playground/performance/model/trials";
import styles from "features/playground/performance/Performance.module.css";
import { createSearchWorker } from "features/playground/performance/search/createWorker";
import type { WorkerResponse } from "features/playground/performance/search/protocol";
import { SearchModel, SearchResults } from "features/playground/performance/search/SearchView";
import { LineChart } from "features/playground/performance/viz/Charts";
import { TableScroll } from "features/playground/performance/viz/Tables";

interface Measures {
  label: string;
  /** When the first keystroke for these settings arrived; earlier long tasks belong to setup. */
  since: number;
  inputs: number[];
  results: number[];
  longTasks: number;
}

const COST_PLAN = { ...DEFAULT_PLAN, budgetMs: 4000 };
const RESULTS_WAIT_MS = 5000;
const REFRESH_AFTER_MS = 500;

const setInputValue = (input: HTMLInputElement, value: string) => {
  // React tracks the value it last set, so assigning through the prototype setter makes the
  // input event below read as a real edit.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

const waitUntil = (time: number) => breathe(Math.max(0, time - performance.now()));

interface PaneProps {
  records: readonly PerfRecord[];
  query: string;
  mode: QueryMode;
  pending: boolean;
  onShown: (query: string) => void;
}

/** Filters during its own render, so whichever query it is given decides when the cost lands. */
const FilteredResults = memo(({ records, query, mode, pending, onShown }: PaneProps) => {
  const result = useMemo(() => searchRecords(records, query, mode), [records, query, mode]);
  useLayoutEffect(() => onShown(result.query), [result, onShown]);
  return <SearchResults result={result} pending={pending} />;
});
FilteredResults.displayName = "FilteredResults";

/**
 * The deferred value lives here rather than beside the input: the low-priority render then
 * covers only the results, never the component that owns what the visitor is typing.
 */
const DeferredResults = ({
  typed,
  ...props
}: Omit<PaneProps, "query" | "pending"> & { typed: string }) => {
  const query = useDeferredValue(typed);
  return <FilteredResults {...props} query={query} pending={query !== typed} />;
};

const WorkerResults = memo(
  ({
    result,
    pending,
    onShown,
  }: {
    result: SearchResult;
    pending: boolean;
    onShown: (query: string) => void;
  }) => {
    useLayoutEffect(() => onShown(result.query), [result, onShown]);
    return <SearchResults result={result} pending={pending} />;
  }
);
WorkerResults.displayName = "WorkerResults";

const SearchLab = () => {
  const run = useLabRun();
  const [strategy, setStrategy] = useState<SearchStrategy>("immediate");
  const [size, setSize] = useState<number>(SEARCH_SIZES[1]);
  const [mode, setMode] = useState<QueryMode>("words");
  const [typed, setTyped] = useState("");
  const [debounced, setDebounced] = useState("");
  const [workerResult, setWorkerResult] = useState<{ size: number; result: SearchResult } | null>(
    null
  );
  const [workerFailed, setWorkerFailed] = useState(false);
  const [table, setTable] = useState<Measures[]>([]);
  const [cost, setCost] = useState<Partial<Record<QueryMode, { x: number; y: number }[]>>>({});
  const [canUseWorker] = useState(supportsWorkers);
  const [reportsLongTasks] = useState(() => supportsEntryType("longtask"));

  const records = useMemo(() => createRecords(size), [size]);
  const label = SEARCH_COPY.runLabel(
    SEARCH_STRATEGY_LABELS[strategy],
    formatCount(size),
    QUERY_MODE_LABELS[mode]
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const labelRef = useRef(label);
  const typedRef = useRef("");
  const modeRef = useRef(mode);
  const keyTimes = useRef(new Map<string, number>());
  const measures = useRef(new Map<string, Measures>());
  const replay = useRef<{ at: number | null; inputs: number[]; results: number[] } | null>(null);
  const shown = useRef<string | null>(null);
  const waiters = useRef(new Set<() => void>());
  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const worker = useRef<{ instance: Worker; busy: boolean; pending: number | null } | null>(null);
  const latestRequest = useRef(0);
  const requests = useRef(new Map<number, string>());

  useEffect(() => {
    labelRef.current = label;
    modeRef.current = mode;
  }, [label, mode]);

  const measuresFor = (key: string, at: number) => {
    let entry = measures.current.get(key);
    if (!entry) {
      entry = { label: key, since: at, inputs: [], results: [], longTasks: 0 };
      measures.current.set(key, entry);
    }
    return entry;
  };

  const showTable = useCallback(
    () => setTable([...measures.current.values()].map((entry) => ({ ...entry }))),
    []
  );

  /** Updates the table once typing pauses, so redrawing it never lands inside a measurement. */
  const refreshTable = useCallback(() => {
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(showTable, REFRESH_AFTER_MS);
  }, [showTable]);

  const onShown = useCallback(
    (query: string) => {
      shown.current = query;
      waiters.current.forEach((check) => check());
      const at = keyTimes.current.get(query);
      if (at === undefined) return;
      keyTimes.current.delete(query);
      const key = labelRef.current;
      const collector = replay.current;
      void nextFrame().then((frame) => {
        measures.current.get(key)?.results.push(frame - at);
        collector?.results.push(frame - at);
        refreshTable();
      });
    },
    [refreshTable]
  );

  useEffect(() => {
    if (!reportsLongTasks) return;
    const observer = new PerformanceObserver((list) => {
      const entry = measures.current.get(labelRef.current);
      if (!entry) return;
      const counted = list.getEntries().filter((task) => task.startTime >= entry.since).length;
      if (counted === 0) return;
      entry.longTasks += counted;
      refreshTable();
    });
    observer.observe({ type: "longtask" });
    return () => observer.disconnect();
  }, [reportsLongTasks, refreshTable]);

  useEffect(
    () => () => {
      clearTimeout(refreshTimer.current);
      clearTimeout(debounceTimer.current);
    },
    []
  );

  const send = (id: number) => {
    const current = worker.current;
    const query = requests.current.get(id);
    if (!current || query === undefined) return;
    current.busy = true;
    current.instance.postMessage({ type: "search", id, query, mode: modeRef.current });
  };

  /** Keeps at most one query waiting for the worker, always the newest. */
  const postSearch = (query: string) => {
    const current = worker.current;
    if (!current) return;
    const id = ++latestRequest.current;
    requests.current.set(id, query);
    if (!current.busy) return send(id);
    if (current.pending !== null) requests.current.delete(current.pending);
    current.pending = id;
  };

  useEffect(() => {
    if (strategy !== "worker") return;
    const instance = createSearchWorker();
    if (!instance) return;
    const current = { instance, busy: true, pending: null as number | null };
    worker.current = current;
    instance.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      current.busy = false;
      if (message.type === "loaded") {
        if (current.pending !== null) requests.current.delete(current.pending);
        current.pending = null;
        postSearch(typedRef.current);
        return;
      }
      requests.current.delete(message.id);
      // Answers to queries the visitor has typed past are dropped, as the model shows.
      if (message.id === latestRequest.current) setWorkerResult({ size, result: message.result });
      const next = current.pending;
      current.pending = null;
      if (next !== null) send(next);
    };
    instance.onerror = () => {
      current.busy = false;
      if (worker.current === current) setWorkerFailed(true);
    };
    instance.postMessage({ type: "load", count: size, seed: DATASET_SEED });
    const pendingRequests = requests.current;
    return () => {
      instance.terminate();
      worker.current = null;
      pendingRequests.clear();
    };
    // postSearch and send read refs only, so they never go stale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strategy, size, mode]);

  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    const at = replay.current?.at ?? event.timeStamp;
    const key = label;
    const collector = replay.current;
    measuresFor(key, at);
    keyTimes.current.set(value, at);
    typedRef.current = value;
    setTyped(value);
    void nextFrame().then((frame) => {
      measures.current.get(key)?.inputs.push(frame - at);
      collector?.inputs.push(frame - at);
      refreshTable();
    });
    if (strategy === "debounced") {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = setTimeout(() => setDebounced(value), DEBOUNCE_MS);
    }
    if (strategy === "worker") postSearch(value);
  };

  const clearQuery = () => {
    keyTimes.current.clear();
    clearTimeout(debounceTimer.current);
    typedRef.current = "";
    setTyped("");
    setDebounced("");
  };

  const reset = (next: () => void) => {
    next();
    setWorkerFailed(false);
    clearQuery();
  };

  const waitForShown = (query: string, signal: AbortSignal) =>
    new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer);
        waiters.current.delete(check);
        signal.removeEventListener("abort", done);
        resolve();
      };
      const check = () => {
        if (shown.current === query) done();
      };
      const timer = setTimeout(done, RESULTS_WAIT_MS);
      waiters.current.add(check);
      signal.addEventListener("abort", done);
      check();
    });

  const replayTyping = async () => {
    const input = inputRef.current;
    const signal = run.start();
    if (!signal) return;
    if (!input) {
      run.finish();
      return;
    }
    announce(RUN_LABELS.started(SEARCH_COPY.replay));
    const runLabel = label;
    try {
      measures.current.delete(runLabel);
      clearQuery();
      await nextFrame();
      await breathe(DEBOUNCE_MS);
      const collector = {
        at: null as number | null,
        inputs: [] as number[],
        results: [] as number[],
      };
      replay.current = collector;
      const start = performance.now();
      for (let index = 0; index < REPLAY_QUERY.length; index += 1) {
        if (signal.aborted) break;
        const at = start + index * REPLAY_INTERVAL_MS;
        await waitUntil(at);
        // Timers fire late while the thread is blocked, and a real keystroke would have been
        // waiting since its own time, so latency counts from when the key was due.
        collector.at = at;
        setInputValue(input, REPLAY_QUERY.slice(0, index + 1));
        collector.at = null;
      }
      if (!signal.aborted) await waitForShown(REPLAY_QUERY, signal);
      await nextFrame();
      await nextFrame();
      replay.current = null;
      const reason = stopReason(signal);
      const note = reason ? STOP_REASONS[reason] : undefined;
      const inputSummary = summarize(collector.inputs);
      for (const [metric, samples] of [
        [SEARCH_COPY.inputMetric, collector.inputs],
        [SEARCH_COPY.resultsMetric, collector.results],
      ] as const) {
        addResult({
          experiment: SEARCH_EXPERIMENT.title,
          label: runLabel,
          metric,
          unit: "ms",
          warmUp: 0,
          samples,
          summary: summarize(samples),
          note,
        });
      }
      showTable();
      if (inputSummary) {
        announce(
          SEARCH_COPY.announce(SEARCH_STRATEGY_LABELS[strategy], formatMs(inputSummary.median))
        );
      } else if (reason) announce(STOP_REASONS[reason]);
    } finally {
      replay.current = null;
      run.finish();
    }
  };

  const measureCost = async () => {
    const signal = run.start();
    if (!signal) return;
    announce(RUN_LABELS.started(SEARCH_COPY.costRun));
    const points: { x: number; y: number }[] = [];
    try {
      for (const count of SEARCH_SIZES) {
        if (signal.aborted) break;
        const data = count === size ? records : createRecords(count);
        await breathe();
        const trials = await runTrials({
          plan: COST_PLAN,
          now: () => performance.now(),
          pause: () => breathe(),
          shouldStop: () => stopReason(signal),
          trial: async () => {
            const start = performance.now();
            searchRecords(data, REPLAY_QUERY, mode);
            return performance.now() - start;
          },
        });
        addResult({
          experiment: SEARCH_EXPERIMENT.title,
          label: SEARCH_COPY.costLabel(QUERY_MODE_LABELS[mode], formatCount(count)),
          metric: SEARCH_COPY.costMetric,
          unit: "ms",
          warmUp: COST_PLAN.warmUp,
          samples: trials.samples,
          summary: trials.summary,
          note: trials.stopped ? STOP_REASONS[trials.stopped] : undefined,
        });
        if (trials.summary) points.push({ x: count, y: trials.summary.median });
        if (trials.stopped) break;
      }
      if (points.length > 0) setCost((current) => ({ ...current, [mode]: points }));
      const reason = stopReason(signal);
      if (reason) announce(STOP_REASONS[reason]);
      else if (points.length > 0) {
        const last = points[points.length - 1];
        announce(
          `${SEARCH_COPY.costLabel(QUERY_MODE_LABELS[mode], formatCount(last.x))}: ${formatMs(last.y)}.`
        );
      }
    } finally {
      run.finish();
    }
  };

  const measuredSearch = cost[mode]?.find((point) => point.x === size)?.y;
  const paneQuery = strategy === "debounced" ? debounced : typed;
  const busy = run.running || run.blocked;
  const series = QUERY_MODES.filter((value) => cost[value]).map((value) => ({
    label: QUERY_MODE_LABELS[value],
    points: cost[value] ?? [],
  }));

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <RadioGroup
          legend={SEARCH_COPY.strategy}
          name="search-strategy"
          orientation="vertical"
          options={SEARCH_STRATEGIES.map((value) => ({
            value,
            label: SEARCH_STRATEGY_LABELS[value],
            description: SEARCH_STRATEGY_DESCRIPTIONS[value],
            disabled: value === "worker" && !canUseWorker,
          }))}
          value={strategy}
          disabled={run.running}
          onChange={(next) => reset(() => setStrategy(next))}
        />
        <div className={styles.stack}>
          <Select
            label={SEARCH_COPY.size}
            options={SEARCH_SIZES.map((value) => ({
              value: String(value),
              label: formatCount(value),
            }))}
            value={String(size)}
            disabled={run.running}
            onChange={(event) => reset(() => setSize(Number(event.target.value)))}
          />
          <Select
            label={SEARCH_COPY.mode}
            options={QUERY_MODES.map((value) => ({ value, label: QUERY_MODE_LABELS[value] }))}
            value={mode}
            disabled={run.running}
            onChange={(event) => reset(() => setMode(event.target.value as QueryMode))}
          />
        </div>
      </div>
      {!canUseWorker ? <p className={styles.note}>{SEARCH_COPY.workerUnsupported}</p> : null}
      <TextField
        ref={inputRef}
        type="search"
        label={SEARCH_COPY.input}
        hint={SEARCH_COPY.inputHint}
        value={typed}
        onChange={change}
        autoComplete="off"
        spellCheck={false}
      />
      <div className={styles.buttonRow}>
        <Button size="sm" variant="solid" disabled={busy} onClick={replayTyping}>
          {SEARCH_COPY.replay}
        </Button>
        <Button size="sm" disabled={busy} onClick={measureCost}>
          {SEARCH_COPY.costRun}
        </Button>
        {run.running ? (
          <Button size="sm" variant="quiet" onClick={run.stop}>
            {RUN_LABELS.stop}
          </Button>
        ) : null}
      </div>
      {run.blocked ? <p className={styles.note}>{RUN_LABELS.busy}</p> : null}
      <div className={styles.stage}>
        {strategy === "worker" ? (
          workerFailed ? (
            <p className={styles.placeholder} role="alert">
              {SEARCH_COPY.workerFailed}
            </p>
          ) : workerResult && workerResult.size === size ? (
            <WorkerResults
              result={workerResult.result}
              pending={workerResult.result.query !== typed}
              onShown={onShown}
            />
          ) : (
            <p className={styles.placeholder}>{SEARCH_COPY.workerLoading}</p>
          )
        ) : strategy === "deferred" ? (
          <DeferredResults records={records} typed={typed} mode={mode} onShown={onShown} />
        ) : (
          <FilteredResults
            records={records}
            query={paneQuery}
            mode={mode}
            pending={paneQuery !== typed}
            onShown={onShown}
          />
        )}
      </div>
      {table.length > 0 ? (
        <div className={styles.stack}>
          <TableScroll caption={SEARCH_COPY.measuresCaption} captionId="search-measures">
            <thead>
              <tr>
                <th scope="col">{SEARCH_COPY.measuresHeaders.strategy}</th>
                <th scope="col">{SEARCH_COPY.measuresHeaders.keystrokes}</th>
                <th scope="col">{SEARCH_COPY.measuresHeaders.inputMedian}</th>
                <th scope="col">{SEARCH_COPY.measuresHeaders.inputP95}</th>
                <th scope="col">{SEARCH_COPY.measuresHeaders.resultsMedian}</th>
                <th scope="col">{SEARCH_COPY.measuresHeaders.longTasks}</th>
              </tr>
            </thead>
            <tbody>
              {table.map((entry) => {
                const inputs = summarize(entry.inputs);
                const results = summarize(entry.results);
                return (
                  <tr key={entry.label}>
                    <th scope="row">{entry.label}</th>
                    <td className={styles.number}>{entry.inputs.length}</td>
                    <td className={styles.number}>{inputs ? formatMs(inputs.median) : "–"}</td>
                    <td className={styles.number}>{inputs ? formatMs(inputs.p95) : "–"}</td>
                    <td className={styles.number}>{results ? formatMs(results.median) : "–"}</td>
                    <td className={styles.number}>
                      {reportsLongTasks ? entry.longTasks : SEARCH_COPY.longTasksUnsupported}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableScroll>
        </div>
      ) : null}
      {series.length > 0 ? (
        <LineChart
          id="search-cost"
          caption={SEARCH_COPY.costCaption}
          series={series}
          axis={SEARCH_COPY.costAxis}
          formatX={formatCount}
          formatY={formatMs}
        />
      ) : null}
      <div className={styles.modelBlock}>
        <EvidenceBadge kind="simulated" source={MODEL_SOURCE} />
        <SearchModel
          searchMs={measuredSearch ?? SEARCH_MODEL_DEFAULTS.searchMs}
          measured={measuredSearch !== undefined}
        />
      </div>
    </div>
  );
};

export default SearchLab;
