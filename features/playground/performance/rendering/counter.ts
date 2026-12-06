"use client";

import { createContext, useContext, useEffect, useRef } from "react";

import type { RenderPrediction } from "features/playground/performance/model/renders";

export interface CommitCounter {
  /** Records one commit of `name` and returns its total. */
  add: (name: string) => number;
  /** Starts a new action: `since` reports commits after this point. */
  mark: () => void;
  since: () => RenderPrediction;
  total: (name: string) => number;
}

export const createCommitCounter = (): CommitCounter => {
  const totals = new Map<string, number>();
  let marked = new Map<string, number>();
  return {
    add: (name) => {
      const next = (totals.get(name) ?? 0) + 1;
      totals.set(name, next);
      return next;
    },
    mark: () => {
      marked = new Map(totals);
    },
    since: () => {
      const delta = (name: string) => (totals.get(name) ?? 0) - (marked.get(name) ?? 0);
      let cells = 0;
      for (const name of totals.keys()) {
        if (name.startsWith("cell-") && delta(name) > 0) cells += 1;
      }
      return { board: delta("board"), cells, summary: delta("summary") };
    },
    total: (name) => totals.get(name) ?? 0,
  };
};

export const CounterContext = createContext<CommitCounter | null>(null);

/**
 * Counts this component's commits. An effect with no dependencies runs after every commit the
 * component takes part in and never after a skipped render. The count is written straight to
 * the DOM, so showing it can't cause a render of its own.
 */
export const useCommitCount = <T extends HTMLElement>(name: string) => {
  const counter = useContext(CounterContext);
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!counter) return;
    const count = counter.add(name);
    const element = ref.current;
    if (element) {
      element.dataset.committed = "";
      const output = element.querySelector("[data-count]");
      if (output) output.textContent = String(count);
    }
  });
  return ref;
};
