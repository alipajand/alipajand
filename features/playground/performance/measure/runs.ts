"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { readEnvironment } from "features/playground/performance/measure/environment";
import type { BenchmarkResult } from "features/playground/performance/model/results";
import type { StopReason } from "features/playground/performance/model/trials";

interface ActiveRun {
  owner: symbol;
  controller: AbortController;
}

let active: ActiveRun | null = null;
let results: readonly BenchmarkResult[] = [];
let nextResultId = 1;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const onVisibilityChange = () => {
  if (document.visibilityState === "hidden") active?.controller.abort("hidden");
};

/** Why a run's signal aborted, in the lab's terms. */
export const stopReason = (signal: AbortSignal): StopReason | null =>
  signal.aborted ? (signal.reason === "hidden" ? "hidden" : "cancelled") : null;

/**
 * One measured run at a time for the whole page, so two experiments never compete for the main
 * thread and skew each other. A run stops when its experiment unmounts or the tab is hidden.
 */
export const useLabRun = () => {
  const [owner] = useState(() => Symbol("run"));
  const state = useSyncExternalStore(
    subscribe,
    () => (active ? (active.owner === owner ? "running" : "blocked") : "idle"),
    () => "idle" as const
  );

  const start = useCallback((): AbortSignal | null => {
    if (active) return null;
    const controller = new AbortController();
    active = { owner, controller };
    document.addEventListener("visibilitychange", onVisibilityChange);
    emit();
    return controller.signal;
  }, [owner]);

  const finish = useCallback(() => {
    if (active?.owner !== owner) return;
    active = null;
    document.removeEventListener("visibilitychange", onVisibilityChange);
    emit();
  }, [owner]);

  const stop = useCallback(() => {
    if (active?.owner === owner) active.controller.abort("cancelled");
  }, [owner]);

  useEffect(
    () => () => {
      if (active?.owner !== owner) return;
      active.controller.abort("cancelled");
      active = null;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      emit();
    },
    [owner]
  );

  return { running: state === "running", blocked: state === "blocked", start, finish, stop };
};

export type NewResult = Omit<BenchmarkResult, "id" | "finishedAt" | "environment">;

export const addResult = (result: NewResult): BenchmarkResult => {
  const entry: BenchmarkResult = {
    ...result,
    id: nextResultId++,
    finishedAt: new Date().toISOString(),
    environment: readEnvironment(),
  };
  results = [...results, entry];
  emit();
  return entry;
};

export const clearResults = () => {
  results = [];
  emit();
};

const EMPTY: readonly BenchmarkResult[] = [];

export const useResults = (): readonly BenchmarkResult[] =>
  useSyncExternalStore(
    subscribe,
    () => results,
    () => EMPTY
  );
