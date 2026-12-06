import {
  OPTIMISTIC_INITIAL,
  OPTIMISTIC_SCENARIOS,
  OPTIMISTIC_SEED,
  OPTIMISTIC_VALUES,
  type OptimisticScenarioId,
} from "data/architectureLab/requests";
import {
  OPTIMISTIC_STRATEGIES,
  type OptimisticStrategy,
  type OptimisticTrace,
  type PlannedMutation,
  simulateOptimistic,
} from "features/playground/architecture/model/optimistic";
import { createRandom, randomBetween } from "features/playground/architecture/model/scheduler";

export interface OptimisticSettings {
  scenario: OptimisticScenarioId;
  seed: number;
}

export const OPTIMISTIC_DEFAULTS: OptimisticSettings = {
  scenario: "late-failure",
  seed: OPTIMISTIC_SEED.initial,
};

export type OptimisticTraces = Readonly<Record<OptimisticStrategy, OptimisticTrace>>;

/** Four changes with gaps, latencies and failures drawn from the seed. */
const seededMutations = (seed: number): PlannedMutation[] => {
  const random = createRandom(seed);
  let at = 0;
  return Array.from({ length: 4 }, () => {
    const mutation = {
      at,
      value: OPTIMISTIC_VALUES[randomBetween(random, 0, OPTIMISTIC_VALUES.length - 1)],
      latency: randomBetween(random, 100, 900),
      fails: random() < 0.35,
    };
    at += randomBetween(random, 40, 250);
    return mutation;
  });
};

export const optimisticMutations = ({
  scenario,
  seed,
}: OptimisticSettings): readonly PlannedMutation[] =>
  OPTIMISTIC_SCENARIOS.find((entry) => entry.id === scenario)?.mutations ?? seededMutations(seed);

export const optimisticTraces = (settings: OptimisticSettings): OptimisticTraces => {
  const mutations = optimisticMutations(settings);
  return Object.fromEntries(
    OPTIMISTIC_STRATEGIES.map((strategy) => [
      strategy,
      simulateOptimistic(OPTIMISTIC_INITIAL, mutations, strategy),
    ])
  ) as Record<OptimisticStrategy, OptimisticTrace>;
};

export const optimisticMoments = (traces: OptimisticTraces): number[] =>
  [
    ...new Set(Object.values(traces).flatMap((trace) => trace.frames.map((frame) => frame.time))),
  ].sort((a, b) => a - b);
