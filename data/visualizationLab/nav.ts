import type { LabNavItem } from "data/playground";
import {
  STACK_EXPERIMENT,
  TREEMAP_EXPERIMENT,
  WATERFALL_EXPERIMENT,
} from "data/visualizationLab/composition";
import {
  HEATMAP_EXPERIMENT,
  HISTOGRAM_EXPERIMENT,
  SCATTER_EXPERIMENT,
} from "data/visualizationLab/distribution";
import {
  GRAPH_EXPERIMENT,
  SANKEY_EXPERIMENT,
  TREE_EXPERIMENT,
} from "data/visualizationLab/structure";
import {
  COMPOSITION_SECTION,
  DISTRIBUTION_SECTION,
  METHOD_SECTION,
  SCALE_SECTION,
  STRUCTURE_SECTION,
  TIME_SECTION,
} from "data/visualizationLab/lab";
import { CLOUD_EXPERIMENT } from "data/visualizationLab/scale";
import {
  CANDLE_EXPERIMENT,
  CASH_FLOW_EXPERIMENT,
  OVERVIEW_EXPERIMENT,
} from "data/visualizationLab/time";

const entry = ({ id, title }: { id: string; title: string }) => ({ id, label: title });

export const VISUALIZATION_LAB_NAV: readonly LabNavItem[] = [
  {
    ...entry(TIME_SECTION),
    children: [CASH_FLOW_EXPERIMENT, OVERVIEW_EXPERIMENT, CANDLE_EXPERIMENT].map(entry),
  },
  {
    ...entry(COMPOSITION_SECTION),
    children: [STACK_EXPERIMENT, WATERFALL_EXPERIMENT, TREEMAP_EXPERIMENT].map(entry),
  },
  {
    ...entry(DISTRIBUTION_SECTION),
    children: [HISTOGRAM_EXPERIMENT, SCATTER_EXPERIMENT, HEATMAP_EXPERIMENT].map(entry),
  },
  {
    ...entry(STRUCTURE_SECTION),
    children: [SANKEY_EXPERIMENT, GRAPH_EXPERIMENT, TREE_EXPERIMENT].map(entry),
  },
  { ...entry(SCALE_SECTION), children: [entry(CLOUD_EXPERIMENT)] },
  entry(METHOD_SECTION),
];
