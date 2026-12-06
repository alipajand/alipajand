import { LabAnnouncer } from "components/lab/LabAnnouncer";
import { LabHeader } from "components/lab/LabHeader";
import { LabLayout } from "components/lab/LabLayout";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import { VISUALIZATION_LAB_NAV } from "data/visualizationLab/nav";
import {
  VISUALIZATION_LEDE,
  VISUALIZATION_OVERLINE,
  VISUALIZATION_TITLE,
} from "data/visualizationLab/lab";
import { DistributionSection } from "features/playground/visualization/distribution/DistributionSection";
import { MethodSection } from "features/playground/visualization/method/MethodSection";
import { ScaleSection } from "features/playground/visualization/scale/ScaleSection";
import { StructureSection } from "features/playground/visualization/structure/StructureSection";
import { CompositionSection } from "features/playground/visualization/composition/CompositionSection";
import { TimeSection } from "features/playground/visualization/time/TimeSection";

export const VisualizationLab = () => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundLabBreadcrumbs(VISUALIZATION_TITLE)}
      overline={VISUALIZATION_OVERLINE}
      title={VISUALIZATION_TITLE}
      lede={VISUALIZATION_LEDE}
    />
    <LabLayout nav={VISUALIZATION_LAB_NAV}>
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
