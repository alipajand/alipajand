import {
  RENDERING_COPY,
  RENDERING_FIXED_INPUTS,
  RENDERING_INPUTS,
} from "data/architectureLab/routing";
import {
  RENDERING_STRATEGIES,
  type RenderingInputs,
  renderingTimeline,
  type RenderingTimeline,
  timelineEnd,
} from "features/playground/architecture/model/rendering";
import type { BarTone, TimelineBar } from "features/playground/architecture/viz/Timeline";

export type RenderingSettings = Pick<RenderingInputs, "originRttMs" | "dataMs" | "scriptMs">;

export const RENDERING_DEFAULTS: RenderingSettings = {
  originRttMs: RENDERING_INPUTS.originRttMs.initial,
  dataMs: RENDERING_INPUTS.dataMs.initial,
  scriptMs: RENDERING_INPUTS.scriptMs.initial,
};

export const renderingTimelines = (settings: RenderingSettings): readonly RenderingTimeline[] =>
  RENDERING_STRATEGIES.map((strategy) =>
    renderingTimeline(strategy, { ...RENDERING_FIXED_INPUTS, ...settings })
  );

/** What is on screen between milestones: blank, shell, content not yet wired, then the finished page. */
export const visibleBars = (timeline: RenderingTimeline, end: number): TimelineBar[] => {
  const ready = Math.max(timeline.content, timeline.interactive);
  const spans: [BarTone, number, number][] = [
    ["hatched", 0, timeline.firstPaint],
    ["outline", timeline.firstPaint, timeline.content],
    ["dashed", timeline.content, timeline.interactive],
    ["solid", ready, end],
  ];
  return spans
    .filter(([, start, stop]) => stop > start)
    .map(([tone, start, stop]) => ({
      tone,
      start,
      end: stop,
      label: RENDERING_COPY.segment[tone],
    }));
};

export const renderingEnd = (timelines: readonly RenderingTimeline[]) =>
  Math.max(...timelines.map(timelineEnd)) * 1.08;
