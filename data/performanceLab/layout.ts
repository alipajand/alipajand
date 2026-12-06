import type { ThrashStrategy } from "features/playground/performance/model/layout";

export type AnimatedProperty = "left" | "transform";

export const ANIMATION_EXPERIMENT = {
  id: "animated-properties",
  title: "Animating left versus transform",
  summary:
    "The same boxes slide back and forth for two seconds, animated either by left, a layout property, or by transform. The lab records every frame the main thread produces while they move.",
  evidenceSource: "requestAnimationFrame timestamps in your browser",
  notes: [
    "Animating left changes geometry, so every frame repeats style, layout and paint on the main thread for every box. With enough boxes the frames stop fitting the refresh interval.",
    "A transform animation can run on the compositor: the boxes are painted once and moved as layers, and the main thread stays free for input and scripts.",
    "Frame callbacks measure the main thread. A compositor animation can stay smooth even when they slow down; the reverse is not true.",
    "Promoting everything to a layer is not free. Each layer costs memory, so reserve will-change for elements that are about to move.",
  ],
};

export const ANIMATION_PROPERTY_LABELS: Record<AnimatedProperty, string> = {
  left: "left (layout)",
  transform: "transform (compositor)",
};

export const ANIMATION_BOX_COUNTS = [50, 200, 800] as const;

export const ANIMATION_COPY = {
  property: "Animated property",
  boxes: "Boxes",
  run: "Run for two seconds",
  stageLabel: "Animation stage",
  metric: "Frame interval",
  runLabel: (property: string, boxes: number) => `${property}, ${boxes} boxes`,
  summary: (fps: string, dropped: number, long: number) =>
    `${fps} frames per second · ${dropped} dropped · ${long} over 50 ms`,
  frameCaption: "Each frame's interval during the last run",
  histogramCaption: "How the frame intervals were spread",
  refresh: (ms: string) => `Refresh interval: ${ms}`,
  announce: (label: string, fps: string) => `${label}: ${fps} frames per second.`,
  frameHeaders: { frame: "Frame", interval: "Interval" },
  histogramHeaders: { range: "Interval", count: "Frames" },
  compareCaption: "Frames per second for each run this visit",
  fps: "Frames per second",
};

export const THRASH_EXPERIMENT = {
  id: "layout-thrashing",
  title: "Reading layout between writes",
  summary:
    "Resize a row of bars, each to a width based on its current width. Interleaved code reads one bar and writes it before reading the next; batched code reads them all, then writes them all. Containment limits how far each layout reaches.",
  evidenceSource: "performance.now() in your browser",
  notes: [
    "Reading offsetWidth after a style write makes the browser run layout before it can answer. Interleaving forces one layout per element; batching forces one in total, which the model below counts exactly.",
    "This hides in real code: a loop that measures and positions tooltips, or a component that reads its size in an effect while siblings write theirs. Read everything first, then write, or let a ResizeObserver hand you sizes.",
    "contain: strict tells the browser an element's size doesn't depend on its contents and its contents can't affect the outside, so each forced layout stays inside one bar. It helps the interleaved loop most and costs nothing when batched.",
    "Each trial stops after 500 ms, so a slow device shows a partial run instead of a frozen tab.",
  ],
};

export const THRASH_STRATEGY_LABELS: Record<ThrashStrategy, string> = {
  interleaved: "Interleaved reads and writes",
  batched: "All reads, then all writes",
};

export const THRASH_COUNTS = [100, 500, 1000] as const;

export const THRASH_COPY = {
  count: "Bars",
  contain: "contain: strict on each bar",
  containHint: "Scopes each layout to one bar.",
  run: "Run both strategies",
  stageLabel: "Bars being resized",
  metric: "One pass over every bar",
  runLabel: (strategy: string, count: number, contained: boolean) =>
    `${strategy}, ${count} bars${contained ? ", contained" : ""}`,
  partial: (done: number, total: number) => `stopped at the 500 ms limit after ${done} of ${total}`,
  orderCaption: "Order of operations for six bars",
  read: "read",
  write: "write",
  forcedCaption: "Layouts forced per pass",
  forcedHeaders: { strategy: "Strategy", count: "Bars", forced: "Forced layouts" },
  compareCaption: "Median pass time for each run this visit",
  announce: (interleaved: string, batched: string) =>
    `Interleaved median ${interleaved}, batched median ${batched}.`,
};
