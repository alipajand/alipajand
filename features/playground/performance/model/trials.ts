import {
  summarize,
  type Summary,
  withoutWarmUp,
} from "features/playground/performance/model/stats";

export type StopReason = "cancelled" | "budget" | "hidden";

export interface TrialPlan {
  trials: number;
  warmUp: number;
  /** Stops starting new trials once the run has taken this long. */
  budgetMs: number;
  /** A single trial slower than this ends the run: the next one would be as slow. */
  trialLimitMs?: number;
}

export interface TrialRun {
  /** Every trial's duration, warm-up included, in the order run. */
  all: number[];
  /** The trials that count: warm-up removed. */
  samples: number[];
  summary: Summary | null;
  stopped: StopReason | null;
}

export const DEFAULT_PLAN: TrialPlan = { trials: 5, warmUp: 1, budgetMs: 8000, trialLimitMs: 2000 };

/**
 * Runs `trial` up to warmUp + trials times, one after another, so trials never overlap. Before
 * each trial it checks the signal and the run's budget; `pause` lets the page breathe between
 * trials (the browser paints and handles input there).
 */
export const runTrials = async ({
  plan,
  trial,
  now,
  pause,
  shouldStop,
}: {
  plan: TrialPlan;
  trial: (index: number) => Promise<number>;
  now: () => number;
  pause: () => Promise<void>;
  shouldStop: () => StopReason | null;
}): Promise<TrialRun> => {
  const all: number[] = [];
  const started = now();
  let stopped: StopReason | null = null;
  const total = plan.warmUp + plan.trials;
  for (let index = 0; index < total; index += 1) {
    stopped = shouldStop();
    if (stopped) break;
    if (index > 0 && now() - started > plan.budgetMs) {
      stopped = "budget";
      break;
    }
    const duration = await trial(index);
    all.push(duration);
    if (plan.trialLimitMs !== undefined && duration > plan.trialLimitMs && index < total - 1) {
      stopped = "budget";
      break;
    }
    await pause();
  }
  stopped ??= shouldStop();
  const samples = withoutWarmUp(all, plan.warmUp);
  return { all, samples, summary: summarize(samples), stopped };
};
