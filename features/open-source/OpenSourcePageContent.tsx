import { Ticker } from "components/hairline/Ticker/Ticker";
import { OpenSourceActivity } from "features/open-source/OpenSourceActivity";
import { OpenSourceCta } from "features/open-source/OpenSourceCta";
import { OpenSourceDisplay } from "features/open-source/OpenSourceDisplay";
import { OpenSourceHero } from "features/open-source/OpenSourceHero";
import { OpenSourcePrinciples } from "features/open-source/OpenSourcePrinciples";
import { OpenSourceProjects } from "features/open-source/OpenSourceProjects";
import { OpenSourceTechnology } from "features/open-source/OpenSourceTechnology";
import { OpenSourceTimeline } from "features/open-source/OpenSourceTimeline";
import { OpenSourceUpstream } from "features/open-source/OpenSourceUpstream";
import { OPEN_SOURCE_TECHNOLOGY_TICKER, OPEN_SOURCE_TOOL_TICKER } from "data/openSourcePage";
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

  return (
    <main id="main-content" tabIndex={-1}>
      <OpenSourceDisplay />
      <OpenSourceHero />
      <Ticker items={OPEN_SOURCE_TECHNOLOGY_TICKER} icon="ring" direction={1} />
      <OpenSourceProjects publishedArticleHrefs={publishedArticleHrefs} />
      <OpenSourcePrinciples />
      <OpenSourceUpstream
        contributions={contributions}
        fetchedAt={snapshot.fetchedAt}
        publishedArticleHrefs={publishedArticleHrefs}
      />
      <OpenSourceActivity contributions={snapshot.contributions} fetchedAt={snapshot.fetchedAt} />
      <OpenSourceTimeline contributions={contributions} fetchedAt={snapshot.fetchedAt} />
      <OpenSourceTechnology />
      <Ticker items={OPEN_SOURCE_TOOL_TICKER} icon="spark" direction={-1} />
      <OpenSourceCta />
    </main>
  );
};
