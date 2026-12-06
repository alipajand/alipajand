import { LabHeader } from "components/lab/LabHeader";
import { LabLayout } from "components/lab/LabLayout";
import type { LabNavItem } from "components/lab/LabSectionNav";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import { CACHE_EXPERIMENT, FRAMEWORK_CACHING } from "data/architectureLab/caching";
import { PATTERNS_EXPERIMENT, PATTERNS_TABLE } from "data/architectureLab/components";
import {
  ARCHITECTURE_LEDE,
  ARCHITECTURE_OVERLINE,
  ARCHITECTURE_TITLE,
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
import { CachingSection } from "features/playground/architecture/caching/CachingSection";
import { PatternsSection } from "features/playground/architecture/components/PatternsSection";
import { RequestsSection } from "features/playground/architecture/requests/RequestsSection";
import { ResilienceSection } from "features/playground/architecture/resilience/ResilienceSection";
import { RoutingSection } from "features/playground/architecture/routing/RoutingSection";
import { StateSection } from "features/playground/architecture/state/StateSection";
import { LabAnnouncer } from "features/playground/architecture/viz/LabAnnouncer";

const entry = ({ id, title }: { id: string; title: string }) => ({ id, label: title });

const NAV: readonly LabNavItem[] = [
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

export const ArchitectureLab = () => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundLabBreadcrumbs(ARCHITECTURE_TITLE)}
      overline={ARCHITECTURE_OVERLINE}
      title={ARCHITECTURE_TITLE}
      lede={ARCHITECTURE_LEDE}
    />
    <LabLayout nav={NAV}>
      <StateSection />
      <RequestsSection />
      <CachingSection />
      <RoutingSection />
      <PatternsSection />
      <ResilienceSection />
    </LabLayout>
    <LabAnnouncer />
  </main>
);
