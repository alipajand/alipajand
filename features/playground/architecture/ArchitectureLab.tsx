import { LabHeader } from "components/lab/LabHeader";
import { LabLayout } from "components/lab/LabLayout";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import { ARCHITECTURE_LAB_NAV } from "data/architectureLab/nav";
import {
  ARCHITECTURE_LEDE,
  ARCHITECTURE_OVERLINE,
  ARCHITECTURE_TITLE,
} from "data/architectureLab/lab";
import { CachingSection } from "features/playground/architecture/caching/CachingSection";
import { PatternsSection } from "features/playground/architecture/components/PatternsSection";
import { RequestsSection } from "features/playground/architecture/requests/RequestsSection";
import { ResilienceSection } from "features/playground/architecture/resilience/ResilienceSection";
import { RoutingSection } from "features/playground/architecture/routing/RoutingSection";
import { StateSection } from "features/playground/architecture/state/StateSection";
import { LabAnnouncer } from "components/lab/LabAnnouncer";

export const ArchitectureLab = () => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundLabBreadcrumbs(ARCHITECTURE_TITLE)}
      overline={ARCHITECTURE_OVERLINE}
      title={ARCHITECTURE_TITLE}
      lede={ARCHITECTURE_LEDE}
    />
    <LabLayout nav={ARCHITECTURE_LAB_NAV}>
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
