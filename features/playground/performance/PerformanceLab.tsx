import { LinkButton } from "components/hairline/Button/Button";
import { LabAnnouncer } from "components/lab/LabAnnouncer";
import { LabHeader } from "components/lab/LabHeader";
import { LabLayout, LabSection } from "components/lab/LabLayout";
import type { LabNavItem } from "components/lab/LabSectionNav";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import {
  LAYOUT_SECTION,
  LIST_SECTION,
  METHOD_SECTION,
  PERFORMANCE_LEDE,
  PERFORMANCE_OVERLINE,
  PERFORMANCE_TITLE,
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
import { LayoutSection } from "features/playground/performance/layout/LayoutSection";
import { ListSection } from "features/playground/performance/lists/ListSection";
import { MethodSection } from "features/playground/performance/method/MethodSection";
import { RenderSection } from "features/playground/performance/rendering/RenderSection";
import { ResultsSection } from "features/playground/performance/results/ResultsSection";
import { SearchSection } from "features/playground/performance/search/SearchSection";
import { StreamingSection } from "features/playground/performance/streaming/StreamingSection";

const entry = ({ id, title }: { id: string; title: string }) => ({ id, label: title });

const NAV: readonly LabNavItem[] = [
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

export const PerformanceLab = () => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundLabBreadcrumbs(PERFORMANCE_TITLE)}
      overline={PERFORMANCE_OVERLINE}
      title={PERFORMANCE_TITLE}
      lede={PERFORMANCE_LEDE}
    />
    <LabLayout nav={NAV}>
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
