import type { BenchmarkEnvironment } from "features/playground/performance/model/results";
import {
  browserFromUserAgent,
  platformFromUserAgent,
} from "features/playground/performance/model/vitals";
import { prefersReducedMotion } from "utils/motion/reducedMotion";

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

interface PerformanceWithMemory extends Performance {
  memory?: { usedJSHeapSize: number };
}

export const readEnvironment = (): BenchmarkEnvironment => {
  const nav = navigator as NavigatorWithMemory;
  return {
    browser: browserFromUserAgent(nav.userAgent),
    platform: platformFromUserAgent(nav.userAgent),
    cores: typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null,
    memoryGb: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    reducedMotion: prefersReducedMotion(),
  };
};

export const describeEnvironment = (environment: BenchmarkEnvironment): string =>
  [
    environment.browser,
    environment.platform,
    environment.cores ? `${environment.cores} cores` : null,
  ]
    .filter(Boolean)
    .join(" · ");

/** Chromium's non-standard heap size, or null elsewhere. Coarse and rounded by the browser. */
export const usedHeapBytes = (): number | null => {
  const memory = (performance as PerformanceWithMemory).memory;
  return memory && typeof memory.usedJSHeapSize === "number" ? memory.usedJSHeapSize : null;
};

const supportedEntryTypes = (): readonly string[] | undefined =>
  typeof PerformanceObserver === "function" ? PerformanceObserver.supportedEntryTypes : undefined;

export const supportsEntryType = (type: string): boolean =>
  supportedEntryTypes()?.includes(type) ?? false;

export const supportsWorkers = (): boolean => typeof Worker === "function";
