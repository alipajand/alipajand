import { LinkButton } from "components/hairline/Button/Button";
import { LabAnnouncer } from "components/lab/LabAnnouncer";
import { LabHeader } from "components/lab/LabHeader";
import { LabLayout, LabSection } from "components/lab/LabLayout";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import { PERFORMANCE_LAB_NAV } from "data/performanceLab/nav";
import {
  PERFORMANCE_LEDE,
  PERFORMANCE_OVERLINE,
  PERFORMANCE_TITLE,
  STRATEGIES_SECTION,
} from "data/performanceLab/lab";
import { LayoutSection } from "features/playground/performance/layout/LayoutSection";
import { ListSection } from "features/playground/performance/lists/ListSection";
import { MethodSection } from "features/playground/performance/method/MethodSection";
import { RenderSection } from "features/playground/performance/rendering/RenderSection";
import { ResultsSection } from "features/playground/performance/results/ResultsSection";
import { SearchSection } from "features/playground/performance/search/SearchSection";
import { StreamingSection } from "features/playground/performance/streaming/StreamingSection";

export const PerformanceLab = () => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundLabBreadcrumbs(PERFORMANCE_TITLE)}
      overline={PERFORMANCE_OVERLINE}
      title={PERFORMANCE_TITLE}
      lede={PERFORMANCE_LEDE}
    />
    <LabLayout nav={PERFORMANCE_LAB_NAV}>
      <MethodSection />
      <ListSection />
      <RenderSection />
      <LayoutSection />
      <SearchSection />
      <StreamingSection />
      <LabSection
        id={STRATEGIES_SECTION.id}
        title={STRATEGIES_SECTION.title}
        lede={STRATEGIES_SECTION.lede}
      >
        <div>
          <LinkButton href={STRATEGIES_SECTION.link.href} size="sm">
            {STRATEGIES_SECTION.link.label}
          </LinkButton>
        </div>
      </LabSection>
      <ResultsSection />
    </LabLayout>
    <LabAnnouncer />
  </main>
);
