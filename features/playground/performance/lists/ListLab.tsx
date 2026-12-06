"use client";

import { type RefObject, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "components/hairline/Button/Button";
import { Pagination } from "components/hairline/Pagination/Pagination";
import { RadioGroup } from "components/hairline/RadioGroup/RadioGroup";
import { Select } from "components/hairline/Select/Select";
import { announce } from "components/lab/announcer";
import {
  formatCount,
  formatMs,
  NO_RUNS,
  RUN_LABELS,
  STOP_REASONS,
  statsCaption,
} from "data/performanceLab/lab";
import {
  LIST_COPY,
  LIST_EXPERIMENT,
  LIST_STRATEGY_DESCRIPTIONS,
  LIST_STRATEGY_LABELS,
} from "data/performanceLab/lists";
import { ListHeader, ListRow, rowOffset } from "features/playground/performance/lists/ListRows";
import { Cover, useCoverMotion } from "features/playground/performance/measure/Cover";
import { usedHeapBytes } from "features/playground/performance/measure/environment";
import {
  addResult,
  stopReason,
  useLabRun,
  useResults,
} from "features/playground/performance/measure/runs";
import {
  afterNextFrame,
  breathe,
  sampleFrames,
} from "features/playground/performance/measure/timing";
import { createRecords, type PerfRecord } from "features/playground/performance/model/dataset";
import {
  analyzeFrames,
  type FrameReport,
  frameIntervals,
} from "features/playground/performance/model/frames";
import {
  DEFAULT_PLAN,
  runTrials,
  type TrialRun,
} from "features/playground/performance/model/trials";
import {
  expectedListNodes,
  isAllowed,
  LIST_SIZES,
  LIST_STRATEGIES,
  type ListStrategy,
  pageCount,
  pageRange,
  ROW_HEIGHT,
  windowRange,
} from "features/playground/performance/model/virtualization";
import styles from "features/playground/performance/Performance.module.css";
import { CompareBars, StatsTable } from "features/playground/performance/viz/Tables";

interface ListProps {
  records: readonly PerfRecord[];
  strategy: ListStrategy;
  highlight: boolean;
  page: number;
  onPage: (page: number) => void;
  rowsRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
}

const MountedList = ({
  records,
  strategy,
  highlight,
  page,
  onPage,
  rowsRef,
  scrollRef,
}: ListProps) => {
  const [scrollTop, setScrollTop] = useState(0);
  const count = records.length;
  const range =
    strategy === "windowed"
      ? windowRange({ scrollTop, count })
      : strategy === "paged"
        ? pageRange(page, count)
        : { start: 0, end: count };
  const rows = records.slice(range.start, range.end);
  const label = LIST_COPY.listLabel(formatCount(count));
  return (
    <div className={styles.stack}>
      <div
        ref={scrollRef}
        className={styles.listScroll}
        tabIndex={0}
        role="region"
        aria-label={label}
        onScroll={
          strategy === "windowed"
            ? (event) => setScrollTop(event.currentTarget.scrollTop)
            : undefined
        }
      >
        <div role="table" aria-label={label} aria-rowcount={count + 1} className={styles.listTable}>
          <ListHeader />
          {strategy === "windowed" ? (
            <div
              ref={rowsRef}
              role="rowgroup"
              className={styles.listSpacer}
              style={{ height: count * ROW_HEIGHT }}
            >
              {rows.map((record, index) => (
                <ListRow
                  key={record.id}
                  record={record}
                  highlight={highlight}
                  offset={rowOffset(range.start + index)}
                />
              ))}
            </div>
          ) : (
            <div ref={rowsRef} role="rowgroup">
              {rows.map((record) => (
                <ListRow key={record.id} record={record} highlight={highlight} />
              ))}
            </div>
          )}
        </div>
      </div>
      {strategy === "paged" ? (
        <Pagination
          page={page + 1}
          pageCount={pageCount(count)}
          onPageChange={(next) => onPage(next - 1)}
          label={LIST_COPY.pager}
        />
      ) : null}
    </div>
  );
};

interface Outcome {
  label: string;
  render?: TrialRun;
  update?: TrialRun;
  scroll?: FrameReport;
  nodes?: { measured: number; expected: number };
  heapMb?: number | null;
}

const SIZE_OPTIONS = LIST_SIZES.map((size) => ({
  value: String(size),
  label: formatCount(size),
}));

const ListLab = () => {
  const run = useLabRun();
  const cover = useCoverMotion();
  const results = useResults();
  const [size, setSize] = useState(1_000);
  const [strategy, setStrategy] = useState<ListStrategy>("windowed");
  const [page, setPage] = useState(0);
  const [highlight, setHighlight] = useState(false);
  const [mounted, setMounted] = useState<number | null>(null);
  const [scrolling, setScrolling] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const records = useMemo(() => createRecords(size), [size]);
  const allowed = isAllowed(strategy, size);
  const label = LIST_COPY.runLabel(LIST_STRATEGY_LABELS[strategy], formatCount(size));

  const choose = (change: () => void) => {
    change();
    setMounted(null);
    setPage(0);
    setOutcome(null);
  };

  const countNodes = () => ({
    measured: rowsRef.current?.getElementsByTagName("*").length ?? 0,
    expected: expectedListNodes(strategy, size, {
      page,
      scrollTop: scrollRef.current?.scrollTop ?? 0,
    }),
  });

  const record = (metric: string, trials: TrialRun) =>
    addResult({
      experiment: LIST_EXPERIMENT.title,
      label,
      metric,
      unit: "ms",
      warmUp: DEFAULT_PLAN.warmUp,
      samples: trials.samples,
      summary: trials.summary,
      note: trials.stopped ? STOP_REASONS[trials.stopped] : undefined,
    });

  const measure = async (kind: "render" | "update") => {
    if (!allowed) return;
    const signal = run.start();
    if (!signal) return;
    announce(RUN_LABELS.started(label));
    try {
      setPage(0);
      const trials = await runTrials({
        plan: DEFAULT_PLAN,
        now: () => performance.now(),
        pause: () => breathe(),
        shouldStop: () => stopReason(signal),
        trial: async (index) => {
          if (kind === "render") {
            flushSync(() => setMounted(null));
            await afterNextFrame();
            const start = performance.now();
            flushSync(() => setMounted(index + 1));
            return (await afterNextFrame()) - start;
          }
          if (mounted === null && index === 0) {
            flushSync(() => setMounted(1));
            await afterNextFrame();
          }
          const start = performance.now();
          flushSync(() => setHighlight((current) => !current));
          return (await afterNextFrame()) - start;
        },
      });
      const metric = kind === "render" ? LIST_COPY.renderMetric : LIST_COPY.updateMetric;
      record(metric, trials);
      const heap = usedHeapBytes();
      setOutcome((current) => ({
        ...(current?.label === label ? current : {}),
        label,
        [kind]: trials,
        nodes: countNodes(),
        heapMb: heap === null ? null : heap / 1_000_000,
      }));
      if (trials.summary) announce(LIST_COPY.announce(label, formatMs(trials.summary.median)));
      else if (trials.stopped) announce(STOP_REASONS[trials.stopped]);
    } finally {
      run.finish();
    }
  };

  const measureScroll = async () => {
    if (!allowed || strategy === "paged") return;
    const signal = run.start();
    if (!signal) return;
    announce(RUN_LABELS.started(label));
    try {
      if (mounted === null) {
        flushSync(() => setMounted(1));
        await afterNextFrame();
      }
      const element = scrollRef.current;
      if (!element) return;
      element.scrollTop = 0;
      setScrolling(true);
      let direction = 1;
      const times = await sampleFrames(1500, signal, () => {
        const max = element.scrollHeight - element.clientHeight;
        if (element.scrollTop >= max - 1) direction = -1;
        if (element.scrollTop <= 0) direction = 1;
        element.scrollTop += direction * 48;
      });
      const report = analyzeFrames(times);
      addResult({
        experiment: LIST_EXPERIMENT.title,
        label,
        metric: LIST_COPY.scrollMetric,
        unit: "ms",
        warmUp: 0,
        samples: frameIntervals(times),
        summary: report.summary,
        note: signal.aborted ? STOP_REASONS[stopReason(signal) ?? "cancelled"] : undefined,
      });
      setOutcome((current) => ({
        ...(current?.label === label ? current : {}),
        label,
        scroll: report,
      }));
      announce(LIST_COPY.scrollSummary(report.fps.toFixed(0), report.dropped, report.longFrames));
    } finally {
      setScrolling(false);
      run.finish();
    }
  };

  const renderRuns = results.filter(
    (result) =>
      result.experiment === LIST_EXPERIMENT.title &&
      result.metric === LIST_COPY.renderMetric &&
      result.summary
  );

  const busy = run.running || run.blocked;

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={LIST_COPY.size}
          options={SIZE_OPTIONS}
          value={String(size)}
          disabled={run.running}
          onChange={(event) => choose(() => setSize(Number(event.target.value)))}
        />
        <RadioGroup
          legend={LIST_COPY.strategy}
          name="list-strategy"
          orientation="vertical"
          options={LIST_STRATEGIES.map((value) => ({
            value,
            label: LIST_STRATEGY_LABELS[value],
            description: LIST_STRATEGY_DESCRIPTIONS[value],
          }))}
          value={strategy}
          disabled={run.running}
          onChange={(next) => choose(() => setStrategy(next))}
        />
      </div>
      {!allowed ? <p className={styles.warning}>{LIST_COPY.tooMany}</p> : null}
      <div className={styles.buttonRow}>
        <Button
          size="sm"
          variant="solid"
          disabled={!allowed || busy}
          onClick={() => measure("render")}
        >
          {LIST_COPY.run}
        </Button>
        <Button size="sm" disabled={!allowed || busy} onClick={() => measure("update")}>
          {LIST_COPY.update}
        </Button>
        <Button
          size="sm"
          disabled={!allowed || busy || strategy === "paged"}
          onClick={measureScroll}
        >
          {LIST_COPY.scroll}
        </Button>
        {run.running ? (
          <Button size="sm" variant="quiet" onClick={run.stop}>
            {RUN_LABELS.stop}
          </Button>
        ) : null}
      </div>
      {strategy === "paged" ? <p className={styles.note}>{LIST_COPY.scrollPaged}</p> : null}
      {run.blocked ? <p className={styles.note}>{RUN_LABELS.busy}</p> : null}
      <div className={styles.stage}>
        {mounted !== null ? (
          <MountedList
            key={mounted}
            records={records}
            strategy={strategy}
            highlight={highlight}
            page={page}
            onPage={setPage}
            rowsRef={rowsRef}
            scrollRef={scrollRef}
          />
        ) : (
          <p className={styles.placeholder}>{NO_RUNS}</p>
        )}
        <Cover active={cover && scrolling} />
      </div>
      {outcome ? (
        <div className={styles.stack}>
          <StatsTable
            id="list-results"
            caption={statsCaption(outcome.label, DEFAULT_PLAN.warmUp)}
            rows={[
              ...(outcome.render
                ? [
                    {
                      label: LIST_COPY.renderMetric,
                      summary: outcome.render.summary,
                      note: outcome.render.stopped
                        ? STOP_REASONS[outcome.render.stopped]
                        : undefined,
                    },
                  ]
                : []),
              ...(outcome.update
                ? [
                    {
                      label: LIST_COPY.updateMetric,
                      summary: outcome.update.summary,
                      note: outcome.update.stopped
                        ? STOP_REASONS[outcome.update.stopped]
                        : undefined,
                    },
                  ]
                : []),
              ...(outcome.scroll
                ? [
                    {
                      label: LIST_COPY.scrollMetric,
                      summary: outcome.scroll.summary,
                      note: LIST_COPY.scrollSummary(
                        outcome.scroll.fps.toFixed(0),
                        outcome.scroll.dropped,
                        outcome.scroll.longFrames
                      ),
                    },
                  ]
                : []),
            ]}
          />
          {outcome.nodes ? (
            <p className={styles.note}>
              {`${LIST_COPY.domCaption}: ${LIST_COPY.domMeasured(formatCount(outcome.nodes.measured), formatCount(outcome.nodes.expected))}`}
            </p>
          ) : null}
          {outcome.heapMb !== undefined ? (
            <p className={styles.note}>
              {outcome.heapMb === null
                ? LIST_COPY.heapUnsupported
                : LIST_COPY.heap(outcome.heapMb.toFixed(1))}
            </p>
          ) : null}
        </div>
      ) : null}
      {renderRuns.length > 0 ? (
        <CompareBars
          id="list-compare"
          caption={LIST_COPY.compareCaption}
          headers={{ label: LIST_COPY.strategy, value: LIST_COPY.renderMetric }}
          rows={renderRuns.map((result) => ({
            label: result.label,
            value: result.summary!.median,
            text: formatMs(result.summary!.median),
          }))}
        />
      ) : null}
    </div>
  );
};

export default ListLab;
