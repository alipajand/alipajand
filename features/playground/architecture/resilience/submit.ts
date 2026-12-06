import { SUBMIT_DEFAULTS, SUBMIT_TIMING } from "data/architectureLab/resilience";
import {
  simulateSubmit,
  SUBMIT_GUARDS,
  type SubmitGuard,
  type SubmitTrace,
} from "features/playground/architecture/model/submit";

export type SubmitSettings = typeof SUBMIT_DEFAULTS;

export const submitTraces = (settings: SubmitSettings): Record<SubmitGuard, SubmitTrace> => {
  const scenario = {
    clicks: settings.doubleClick ? [0, SUBMIT_TIMING.doubleClickGapMs] : [0],
    latencyMs: SUBMIT_TIMING.latencyMs,
    timeoutMs: SUBMIT_TIMING.timeoutMs,
    maxRetries: SUBMIT_TIMING.maxRetries,
    loseFirstResponse: settings.loseFirstResponse,
  };
  return Object.fromEntries(
    SUBMIT_GUARDS.map((guard) => [guard, simulateSubmit(scenario, guard)])
  ) as Record<SubmitGuard, SubmitTrace>;
};

export const submitMoments = (traces: Record<SubmitGuard, SubmitTrace>): number[] =>
  [
    ...new Set(SUBMIT_GUARDS.flatMap((guard) => traces[guard].events.map((event) => event.time))),
  ].sort((a, b) => a - b);
