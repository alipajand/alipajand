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

export const stopReason = (signal: AbortSignal): StopReason | null =>
  signal.aborted ? (signal.reason === "hidden" ? "hidden" : "cancelled") : null;

/** Run one experiment at a time to avoid skewing measurements across the page. */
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
