import { SectionHead } from "components/hairline/SectionHead/SectionHead";
import {
  OPEN_SOURCE_TIMELINE_HEADING,
  OPEN_SOURCE_TIMELINE_ID,
  OPEN_SOURCE_TIMELINE_LEDE,
} from "data/openSourcePage";
import { OpenSourceContributionFilters } from "features/open-source/OpenSourceContributionFilters";
import { OpenSourceContributionItem } from "features/open-source/OpenSourceContributionItem";
import styles from "features/open-source/OpenSourceContributions.module.css";
import { OpenSourceFreshness } from "features/open-source/OpenSourceFreshness";
import { type ContributionView, filterOptions, groupByMonth } from "utils/contributions";

interface OpenSourceTimelineProps {
  contributions: readonly ContributionView[];
  fetchedAt: string;
}

export const OpenSourceTimeline = ({ contributions, fetchedAt }: OpenSourceTimelineProps) => {
  const titleId = `${OPEN_SOURCE_TIMELINE_ID}-title`;
  const { repositories, types } = filterOptions(contributions);

  return (
    <section
      id={OPEN_SOURCE_TIMELINE_ID}
      aria-labelledby={titleId}
      className={`${styles.section} ${styles.jumpTarget}`}
      // The "View all" links on the upstream cards move focus here.
      tabIndex={-1}
    >
      <SectionHead
        title={OPEN_SOURCE_TIMELINE_HEADING}
        titleId={titleId}
        lede={OPEN_SOURCE_TIMELINE_LEDE}
      />
      <OpenSourceFreshness fetchedAt={fetchedAt} />
      <OpenSourceContributionFilters
        repositories={repositories}
        types={types}
        total={contributions.length}
      >
        <ol className={styles.months}>
          {groupByMonth(contributions).map((group) => (
            <li key={group.month} className={styles.month} data-month={group.month}>
              <h3 className={styles.monthTitle}>{group.label}</h3>
              <ol className={styles.items}>
                {group.items.map((contribution) => (
                  <OpenSourceContributionItem key={contribution.key} contribution={contribution} />
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </OpenSourceContributionFilters>
    </section>
  );
};
