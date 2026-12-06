import {
  RACE_COPY,
  RACE_FAILURE,
  RACE_LATENCY,
  RACE_SCENARIOS,
  RACE_SEARCH_WORDS,
  RACE_SEED,
  type RaceScenarioId,
} from "data/architectureLab/requests";
import {
  RACE_POLICIES,
  type RaceFrame,
  type RacePolicy,
  type RaceScreen,
  type RaceTrace,
  type RequestRecord,
  scriptedServer,
  seededServer,
  simulateRace,
} from "features/playground/architecture/model/requests";
import type { BarTone, TimelineRow } from "features/playground/architecture/viz/Timeline";

const searchWords = (query: string): readonly string[] =>
  RACE_SEARCH_WORDS.filter((word) => word.startsWith(query));

export interface RaceSettings {
  scenario: RaceScenarioId;
  seed: number;
  /** Percent. */
  failure: number;
}

export const RACE_DEFAULTS: RaceSettings = {
  scenario: "out-of-order",
  seed: RACE_SEED.initial,
  failure: RACE_FAILURE.initial,
};

export type RaceTraces = Readonly<Record<RacePolicy, RaceTrace>>;

export const raceScenario = (id: RaceScenarioId) =>
  RACE_SCENARIOS.find((scenario) => scenario.id === id) ?? RACE_SCENARIOS[0];

export const raceTraces = ({ scenario: id, seed, failure }: RaceSettings): RaceTraces => {
  const scenario = raceScenario(id);
  const server = scenario.script
    ? scriptedServer(scenario.script)
    : seededServer(seed, RACE_LATENCY.min, RACE_LATENCY.max, failure / 100);
  const entries = RACE_POLICIES.map(
    (policy) =>
      [
        policy,
        simulateRace(scenario.actions, server, { policy, ...scenario.options }, searchWords),
      ] as const
  );
  return Object.fromEntries(entries) as Record<RacePolicy, RaceTrace>;
};

/** Every moment something happens in any of the traces, in order: the playback steps. */
export const raceMoments = (traces: RaceTraces): number[] =>
  [
    ...new Set(Object.values(traces).flatMap((trace) => trace.frames.map((frame) => frame.time))),
  ].sort((a, b) => a - b);

export const raceEnd = (traces: RaceTraces): number =>
  Math.max(...Object.values(traces).flatMap((trace) => trace.frames.map((frame) => frame.time)), 1);

const EMPTY_SCREEN: RaceScreen = {
  input: "",
  status: "idle",
  shownQuery: null,
  results: [],
  errorQuery: null,
};

export const framesUntil = (trace: RaceTrace, time: number): RaceFrame[] =>
  trace.frames.filter((frame) => frame.time <= time);

export const screenAt = (trace: RaceTrace, time: number): RaceScreen =>
  framesUntil(trace, time).at(-1)?.screen ?? EMPTY_SCREEN;

const attemptTone = (request: RequestRecord, result: string | null): BarTone => {
  if (result === "aborted") return "dashed";
  if (result === "timeout" || result === "error") return "hatched";
  if (request.status === "applied" && result === "ok") return "solid";
  return "outline";
};

export const raceTimelineRows = (trace: RaceTrace, time: number): TimelineRow[] =>
  (framesUntil(trace, time).at(-1)?.requests ?? []).map((request) => ({
    id: String(request.id),
    label: RACE_COPY.request(request.query, request.id),
    bars: request.attempts.map((attempt) => ({
      start: attempt.sentAt,
      end: attempt.endedAt ?? time,
      tone: attempt.endedAt === null ? "outline" : attemptTone(request, attempt.result),
      label: RACE_COPY.attempt(attempt.attempt, attempt.result ?? "in flight"),
    })),
  }));
