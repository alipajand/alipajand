import { Ticker } from "components/hairline/Ticker/Ticker";
import { OpenSourceCta } from "features/open-source/OpenSourceCta";
import { OpenSourceDisplay } from "features/open-source/OpenSourceDisplay";
import { OpenSourceHero } from "features/open-source/OpenSourceHero";
import { OpenSourcePrinciples } from "features/open-source/OpenSourcePrinciples";
import { OpenSourceProjects } from "features/open-source/OpenSourceProjects";
import { OpenSourceTechnology } from "features/open-source/OpenSourceTechnology";
import { OpenSourceTimeline } from "features/open-source/OpenSourceTimeline";
import { OpenSourceUpstream } from "features/open-source/OpenSourceUpstream";
import {
  OPEN_SOURCE_TECHNOLOGY_TICKER,
  OPEN_SOURCE_TOOL_TICKER,
  OPEN_SOURCE_UPSTREAM_PROJECTS,
} from "data/openSourcePage";
import type { ContributionSnapshot } from "utils/contributionSnapshot";
import { buildContributionViews } from "utils/contributions";

interface OpenSourcePageContentProps {
  snapshot: ContributionSnapshot;
  publishedArticleHrefs: ReadonlySet<string>;
}

export const OpenSourcePageContent = ({
  snapshot,
  publishedArticleHrefs,
}: OpenSourcePageContentProps) => {
  const contributions = buildContributionViews(snapshot);
  const upstream = OPEN_SOURCE_UPSTREAM_PROJECTS.filter((project) => !project.timelineOnly)
    .map((project) => {
      const all = contributions.filter((item) => item.repository === project.repository);
      return {
        project,
        contributions: all.filter((item) => item.createdAt >= "2026-01-01"),
        // What the timeline shows for this repository, which has no cut-off year.
        total: all.length,
      };
    })
    .filter((entry) => entry.contributions.length > 0);

  return (
    <main id="main-content" tabIndex={-1}>
      <OpenSourceDisplay />
      <OpenSourceHero upstreamCount={upstream.length} contributions={contributions} />
      <Ticker items={OPEN_SOURCE_TECHNOLOGY_TICKER} icon="ring" direction={1} />
      <OpenSourceProjects publishedArticleHrefs={publishedArticleHrefs} />
      <OpenSourcePrinciples />
      <OpenSourceUpstream
        projects={upstream}
        fetchedAt={snapshot.fetchedAt}
        publishedArticleHrefs={publishedArticleHrefs}
      />
      <OpenSourceTimeline contributions={contributions} fetchedAt={snapshot.fetchedAt} />
      <OpenSourceTechnology />
      <Ticker items={OPEN_SOURCE_TOOL_TICKER} icon="spark" direction={-1} />
      <OpenSourceCta />
    </main>
  );
};
