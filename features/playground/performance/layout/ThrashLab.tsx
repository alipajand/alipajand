"use client";

import { useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Select } from "components/hairline/Select/Select";
import { Switch } from "components/hairline/Switch/Switch";
import { announce } from "components/lab/announcer";
import { formatMs, RUN_LABELS, STOP_REASONS, statsCaption } from "data/performanceLab/lab";
import {
  THRASH_COPY,
  THRASH_COUNTS,
  THRASH_EXPERIMENT,
  THRASH_STRATEGY_LABELS,
} from "data/performanceLab/layout";
import { ThrashBars } from "features/playground/performance/layout/LayoutView";
import { addResult, stopReason, useLabRun } from "features/playground/performance/measure/runs";
import { breathe } from "features/playground/performance/measure/timing";
import {
  runThrash,
  THRASH_STRATEGIES,
  type ThrashStrategy,
} from "features/playground/performance/model/layout";
import {
  DEFAULT_PLAN,
  runTrials,
  type TrialRun,
} from "features/playground/performance/model/trials";
import styles from "features/playground/performance/Performance.module.css";
import { CompareBars, StatsTable } from "features/playground/performance/viz/Tables";

const TRIAL_BUDGET_MS = 500;
const BASE_WIDTH = 50;

interface StrategyOutcome {
  strategy: ThrashStrategy;
  trials: TrialRun;
  /** The fewest bars a trial finished before the budget, when any trial stopped early. */
  partial: number | null;
}

const ThrashLab = () => {
  const run = useLabRun();
  const [count, setCount] = useState<number>(THRASH_COUNTS[1]);
  const [contained, setContained] = useState(false);
  const [outcome, setOutcome] = useState<StrategyOutcome[] | null>(null);
  const [history, setHistory] = useState<{ label: string; median: number }[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);

  const start = async () => {
    const signal = run.start();
    const stage = stageRef.current;
    if (!signal || !stage) {
      run.finish();
      return;
    }
    announce(RUN_LABELS.started(THRASH_COPY.run));
    const bars = Array.from(stage.children) as HTMLElement[];
    const target = {
      read: (index: number) => bars[index].offsetWidth,
      write: (index: number, value: number) => {
        bars[index].style.width = `${value}px`;
      },
    };
    const rows: StrategyOutcome[] = [];
    try {
      for (const strategy of THRASH_STRATEGIES) {
        let partial: number | null = null;
        const trials = await runTrials({
          plan: DEFAULT_PLAN,
          now: () => performance.now(),
          pause: () => breathe(),
          shouldStop: () => stopReason(signal),
          trial: async () => {
            bars.forEach((bar) => (bar.style.width = `${BASE_WIDTH}px`));
            const pass = runThrash(
              strategy,
              bars.length,
              target,
              () => performance.now(),
              TRIAL_BUDGET_MS
            );
            if (pass.stopped) partial = Math.min(partial ?? Infinity, pass.completed);
            return pass.elapsedMs;
          },
        });
        rows.push({ strategy, trials, partial });
        const label = THRASH_COPY.runLabel(THRASH_STRATEGY_LABELS[strategy], count, contained);
        addResult({
          experiment: THRASH_EXPERIMENT.title,
          label,
          metric: THRASH_COPY.metric,
          unit: "ms",
          warmUp: DEFAULT_PLAN.warmUp,
          samples: trials.samples,
          summary: trials.summary,
          note: [
            partial !== null ? THRASH_COPY.partial(partial, count) : null,
            trials.stopped ? STOP_REASONS[trials.stopped] : null,
          ]
            .filter(Boolean)
            .join(" · "),
        });
        if (trials.summary) {
          const median = trials.summary.median;
          setHistory((current) => [
            ...current.filter((entry) => entry.label !== label),
            { label, median },
          ]);
        }
        if (signal.aborted) break;
      }
      setOutcome(rows);
      const [interleaved, batched] = rows;
      if (interleaved?.trials.summary && batched?.trials.summary) {
        announce(
          THRASH_COPY.announce(
            formatMs(interleaved.trials.summary.median),
            formatMs(batched.trials.summary.median)
          )
        );
      }
    } finally {
      run.finish();
    }
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={THRASH_COPY.count}
          options={THRASH_COUNTS.map((value) => ({ value: String(value), label: String(value) }))}
          value={String(count)}
          disabled={run.running}
          onChange={(event) => setCount(Number(event.target.value))}
        />
        <Switch
          label={THRASH_COPY.contain}
          description={THRASH_COPY.containHint}
          checked={contained}
          disabled={run.running}
          onChange={(event) => setContained(event.target.checked)}
        />
      </div>
      <div className={styles.buttonRow}>
        <Button size="sm" variant="solid" disabled={run.running || run.blocked} onClick={start}>
          {THRASH_COPY.run}
        </Button>
        {run.running ? (
          <Button size="sm" variant="quiet" onClick={run.stop}>
            {RUN_LABELS.stop}
          </Button>
        ) : null}
      </div>
      {run.blocked ? <p className={styles.note}>{RUN_LABELS.busy}</p> : null}
      <ThrashBars count={count} contained={contained} stageRef={stageRef} />
      {outcome ? (
        <StatsTable
          id="thrash-results"
          caption={statsCaption(THRASH_COPY.metric, DEFAULT_PLAN.warmUp)}
          rows={outcome.map((row) => ({
            label: THRASH_STRATEGY_LABELS[row.strategy],
            summary: row.trials.summary,
            note:
              [
                row.partial !== null ? THRASH_COPY.partial(row.partial, count) : null,
                row.trials.stopped ? STOP_REASONS[row.trials.stopped] : null,
              ]
                .filter(Boolean)
                .join(" · ") || undefined,
          }))}
        />
      ) : null}
      {history.length > 0 ? (
        <CompareBars
          id="thrash-compare"
          caption={THRASH_COPY.compareCaption}
          headers={{ label: THRASH_COPY.count, value: THRASH_COPY.metric }}
          rows={history.map((entry) => ({
            label: entry.label,
            value: entry.median,
            text: formatMs(entry.median),
          }))}
        />
      ) : null}
    </div>
  );
};

export default ThrashLab;
