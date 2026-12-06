"use client";

import type { ComponentType, ReactNode } from "react";

import { labNoticeClassName } from "components/lab/Experiment";
import { LazyIsland } from "components/lab/LazyIsland";
import { LAB_LOAD_FAILED } from "data/playground";

const LOADERS = {
  cashFlow: () => import("features/playground/visualization/time/CashFlowLab"),
  overview: () => import("features/playground/visualization/time/OverviewLab"),
  candles: () => import("features/playground/visualization/time/CandleLab"),
  stacked: () => import("features/playground/visualization/composition/StackLab"),
  waterfall: () => import("features/playground/visualization/composition/WaterfallLab"),
  treemap: () => import("features/playground/visualization/composition/TreemapLab"),
  histogram: () => import("features/playground/visualization/distribution/HistogramLab"),
  scatter: () => import("features/playground/visualization/distribution/ScatterLab"),
  heatmap: () => import("features/playground/visualization/distribution/HeatmapLab"),
  sankey: () => import("features/playground/visualization/structure/SankeyLab"),
  graph: () => import("features/playground/visualization/structure/GraphLab"),
  routeTree: () => import("features/playground/visualization/structure/RouteTreeLab"),
  cloud: () => import("features/playground/visualization/scale/CloudLab"),
};

export type VisualizationIslandId = keyof typeof LOADERS;

/** What an island takes from the server, such as data read from the repository at build time. */
export type IslandProps<K extends VisualizationIslandId> =
  Awaited<ReturnType<(typeof LOADERS)[K]>>["default"] extends ComponentType<infer P>
    ? P & object
    : object;

interface VisualizationIslandProps<K extends VisualizationIslandId> {
  island: K;
  props?: IslandProps<K>;
  /** The server rendering: the default state, complete without JavaScript. */
  children: ReactNode;
}

/** Each experiment is its own chunk, so the d3 modules it uses load only when it is near. */
export const VisualizationIsland = <K extends VisualizationIslandId>({
  island,
  props,
  children,
}: VisualizationIslandProps<K>) => (
  <LazyIsland<IslandProps<K>>
    load={LOADERS[island] as unknown as () => Promise<{ default: ComponentType<IslandProps<K>> }>}
    props={props}
    failedMessage={LAB_LOAD_FAILED}
    noteClassName={labNoticeClassName}
  >
    {children}
  </LazyIsland>
);
