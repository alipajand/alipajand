import type { LabNavItem } from "data/playground";
import { CACHE_EXPERIMENT, FRAMEWORK_CACHING } from "data/architectureLab/caching";
import { PATTERNS_EXPERIMENT, PATTERNS_TABLE } from "data/architectureLab/components";
import {
  ASYNC_SECTION,
  CACHE_SECTION,
  COMPONENTS_SECTION,
  RESILIENCE_SECTION,
  ROUTING_SECTION,
  STATE_SECTION,
} from "data/architectureLab/lab";
import {
  LIFECYCLE_EXPERIMENT,
  OPTIMISTIC_EXPERIMENT,
  RACE_EXPERIMENT,
} from "data/architectureLab/requests";
import {
  CONFLICT_EXPERIMENT,
  DELETION_EXPERIMENT,
  OFFLINE_EXPERIMENT,
  SUBMIT_EXPERIMENT,
} from "data/architectureLab/resilience";
import { NAVIGATION_EXPERIMENT, RENDERING_EXPERIMENT } from "data/architectureLab/routing";
import { STATE_EXPERIMENT, STATE_REFERENCE } from "data/architectureLab/state";

const entry = ({ id, title }: { id: string; title: string }) => ({ id, label: title });

export const ARCHITECTURE_LAB_NAV: readonly LabNavItem[] = [
  { ...entry(STATE_SECTION), children: [entry(STATE_EXPERIMENT), entry(STATE_REFERENCE)] },
  {
    ...entry(ASYNC_SECTION),
    children: [entry(LIFECYCLE_EXPERIMENT), entry(RACE_EXPERIMENT), entry(OPTIMISTIC_EXPERIMENT)],
  },
  { ...entry(CACHE_SECTION), children: [entry(CACHE_EXPERIMENT), entry(FRAMEWORK_CACHING)] },
  {
    ...entry(ROUTING_SECTION),
    children: [entry(NAVIGATION_EXPERIMENT), entry(RENDERING_EXPERIMENT)],
  },
  {
    ...entry(COMPONENTS_SECTION),
    children: [entry(PATTERNS_EXPERIMENT), entry(PATTERNS_TABLE)],
  },
  {
    ...entry(RESILIENCE_SECTION),
    children: [
      entry(DELETION_EXPERIMENT),
      entry(SUBMIT_EXPERIMENT),
      entry(CONFLICT_EXPERIMENT),
      entry(OFFLINE_EXPERIMENT),
    ],
  },
];
