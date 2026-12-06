"use client";

import { createContext, useContext, useEffect } from "react";

import type { RenderOutcome } from "features/playground/architecture/model/renders";

export interface RenderSnapshot {
  counts: ReadonlyMap<string, number>;
  /** What the last action did to each component it touched or skipped. */
  last: ReadonlyMap<string, RenderOutcome>;
}

export interface RenderRegistry {
  rendered: (name: string) => void;
  unmounted: (name: string) => void;
  /** Starts a new action: later renders are attributed to it. */
  mark: () => void;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => RenderSnapshot;
}

/**
 * Collects commit counts per component. It lives outside the measured tree, and components only
 * write to it from effects, so observing renders never causes one.
 */
export const createRenderRegistry = (): RenderRegistry => {
  const counts = new Map<string, number>();
  const mounted = new Set<string>();
  let baseline = new Map<string, number>();
  let baselineMounted = new Set<string>();
  const unmountedSinceMark = new Set<string>();
  const listeners = new Set<() => void>();
  let snapshot: RenderSnapshot = { counts: new Map(), last: new Map() };

  const publish = () => {
    const last = new Map<string, RenderOutcome>();
    for (const [name, count] of counts) {
      const renders = count - (baseline.get(name) ?? 0);
      const wasMounted = baselineMounted.has(name);
      if (unmountedSinceMark.has(name) && !mounted.has(name)) {
        last.set(name, { renders, change: "unmounted" });
      } else if (!wasMounted && mounted.has(name)) {
        last.set(name, { renders, change: "mounted" });
      } else if (mounted.has(name)) {
        last.set(name, { renders, change: renders > 0 ? "rendered" : "skipped" });
      }
    }
    snapshot = { counts: new Map(counts), last };
    listeners.forEach((listener) => listener());
  };

  return {
    rendered: (name) => {
      counts.set(name, (counts.get(name) ?? 0) + 1);
      mounted.add(name);
      publish();
    },
    unmounted: (name) => {
      mounted.delete(name);
      unmountedSinceMark.add(name);
      publish();
    },
    mark: () => {
      baseline = new Map(counts);
      baselineMounted = new Set(mounted);
      unmountedSinceMark.clear();
      publish();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
  };
};

export const RenderRegistryContext = createContext<RenderRegistry | null>(null);

/** Counts each committed render of the calling component under `name`. */
export const useRenderCount = (name: string) => {
  const registry = useContext(RenderRegistryContext);
  useEffect(() => {
    registry?.rendered(name);
  });
  useEffect(() => () => registry?.unmounted(name), [registry, name]);
};
