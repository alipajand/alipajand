import { LabAnnouncer } from "components/lab/LabAnnouncer";
import { LabHeader } from "components/lab/LabHeader";
import { LabLayout } from "components/lab/LabLayout";
import type { LabNavItem } from "components/lab/LabSectionNav";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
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
  VISUALIZATION_LEDE,
  VISUALIZATION_OVERLINE,
  VISUALIZATION_TITLE,
} from "data/visualizationLab/lab";
import { CLOUD_EXPERIMENT } from "data/visualizationLab/scale";
import {
  CANDLE_EXPERIMENT,
  CASH_FLOW_EXPERIMENT,
  OVERVIEW_EXPERIMENT,
} from "data/visualizationLab/time";
import { DistributionSection } from "features/playground/visualization/distribution/DistributionSection";
import { MethodSection } from "features/playground/visualization/method/MethodSection";
import { ScaleSection } from "features/playground/visualization/scale/ScaleSection";
import { StructureSection } from "features/playground/visualization/structure/StructureSection";
import { CompositionSection } from "features/playground/visualization/composition/CompositionSection";
import { TimeSection } from "features/playground/visualization/time/TimeSection";

const entry = ({ id, title }: { id: string; title: string }) => ({ id, label: title });

const NAV: readonly LabNavItem[] = [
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

export const VisualizationLab = () => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundLabBreadcrumbs(VISUALIZATION_TITLE)}
      overline={VISUALIZATION_OVERLINE}
      title={VISUALIZATION_TITLE}
      lede={VISUALIZATION_LEDE}
    />
    <LabLayout nav={NAV}>
      <TimeSection />
      <CompositionSection />
      <DistributionSection />
      <StructureSection />
      <ScaleSection />
      <MethodSection />
    </LabLayout>
    <LabAnnouncer />
  </main>
);
