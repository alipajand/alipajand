import type { LabNavItem } from "data/playground";
import {
  LAYOUT_SECTION,
  LIST_SECTION,
  METHOD_SECTION,
  REACT_SECTION,
  RESULTS_SECTION,
  SEARCH_SECTION,
  STRATEGIES_SECTION,
  STREAMING_SECTION,
} from "data/performanceLab/lab";
import { ANIMATION_EXPERIMENT, THRASH_EXPERIMENT } from "data/performanceLab/layout";
import { LIST_EXPERIMENT } from "data/performanceLab/lists";
import {
  BUDGETS_REFERENCE,
  DEVICE_EXPERIMENT,
  METHOD_REFERENCE,
  VITALS_EXPERIMENT,
} from "data/performanceLab/method";
import { RENDER_EXPERIMENT } from "data/performanceLab/rendering";
import { RESULTS_EXPERIMENT } from "data/performanceLab/results";
import { SEARCH_EXPERIMENT } from "data/performanceLab/search";
import { STREAMING_EXPERIMENT } from "data/performanceLab/streaming";

const entry = ({ id, title }: { id: string; title: string }) => ({ id, label: title });

export const PERFORMANCE_LAB_NAV: readonly LabNavItem[] = [
  {
    ...entry(METHOD_SECTION),
    children: [
      entry(DEVICE_EXPERIMENT),
      entry(VITALS_EXPERIMENT),
      entry(BUDGETS_REFERENCE),
      entry(METHOD_REFERENCE),
    ],
  },
  { ...entry(LIST_SECTION), children: [entry(LIST_EXPERIMENT)] },
  { ...entry(REACT_SECTION), children: [entry(RENDER_EXPERIMENT)] },
  { ...entry(LAYOUT_SECTION), children: [entry(ANIMATION_EXPERIMENT), entry(THRASH_EXPERIMENT)] },
  { ...entry(SEARCH_SECTION), children: [entry(SEARCH_EXPERIMENT)] },
  { ...entry(STREAMING_SECTION), children: [entry(STREAMING_EXPERIMENT)] },
  entry(STRATEGIES_SECTION),
  { ...entry(RESULTS_SECTION), children: [entry(RESULTS_EXPERIMENT)] },
];
