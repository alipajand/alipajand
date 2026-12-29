import Link from "next/link";

import { Chev } from "components/hairline/Icons/Icons";
import { Reveal } from "components/hairline/Reveal/Reveal";
import { SectionFoot, SectionHead } from "components/hairline/SectionHead/SectionHead";
import { ContributionStatusBadge } from "features/open-source/ContributionStatusBadge";
import { OpenSourceFreshness } from "features/open-source/OpenSourceFreshness";
import styles from "features/home/HomeOpenSource.module.css";
import {
  HOME_OPEN_SOURCE_ALSO_MERGED_LABEL,
  HOME_OPEN_SOURCE_CTA,
  HOME_OPEN_SOURCE_HEADING,
  HOME_OPEN_SOURCE_IN_REVIEW_LABEL,
  HOME_OPEN_SOURCE_LEDE,
  HOME_OPEN_SOURCE_MAINTAINED_LABEL,
  HOME_OPEN_SOURCE_UPSTREAM_LABEL,
  homeOpenSourceCount,
  homeOpenSourceMerged,
  homeOpenSourceMergedListLabel,
  homeOpenSourceMore,
  homeOpenSourceReleasedIn,
  homeOpenSourceReleaseLabel,
} from "data/homepage";
import { OPEN_SOURCE_TIMELINE_ID } from "data/openSourcePage";
import { EMPTY_FILTERS, serializeFilters } from "utils/contributionFilters";
import {
  buildContributionViews,
  type ContributionView,
  CONTRIBUTION_SNAPSHOT,
  formatContributionDate,
} from "utils/contributions";
import { maintainedToolViews, upstreamSummary, upstreamViews } from "utils/homepage";

const SECTION_ID = "open-source-work";

const PullLine = ({ item }: { item: ContributionView }) => (
  <div className={styles.pull}>
    <ContributionStatusBadge status={item.status} label={item.statusLabel} />
    <Link href={`/open-source#${item.anchor}`}>
      <span className={styles.number}>#{item.number}</span> {item.title}
    </Link>
  </div>
);

/** A labelled line of pull requests, each naming its project. */
const PullIndex = ({ label, items }: { label: string; items: readonly ContributionView[] }) => (
  <>
    <h4 className={styles.indexLabel}>{label}</h4>
    <ul className={styles.index}>
      {items.map((item) => (
        <li key={item.key}>
          <Link href={`/open-source#${item.anchor}`}>
            {item.repositoryLabel} <span className={styles.number}>#{item.number}</span>
          </Link>
        </li>
      ))}
    </ul>
  </>
);

export const HomeOpenSource = () => {
  const maintained = maintainedToolViews(CONTRIBUTION_SNAPSHOT);
  const contributions = buildContributionViews(CONTRIBUTION_SNAPSHOT);
  const upstream = upstreamViews(contributions);
  const summary = upstreamSummary(contributions);

  return (
    <section id={SECTION_ID} aria-labelledby={`${SECTION_ID}-heading`}>
      <SectionHead
        title={HOME_OPEN_SOURCE_HEADING}
        titleId={`${SECTION_ID}-heading`}
        lede={HOME_OPEN_SOURCE_LEDE}
      />
      <OpenSourceFreshness fetchedAt={CONTRIBUTION_SNAPSHOT.fetchedAt} />
      <div className={styles.columns}>
        <div className={styles.column}>
          <h3 id={`${SECTION_ID}-maintained`} className={styles.group}>
            {HOME_OPEN_SOURCE_MAINTAINED_LABEL}
          </h3>
          <ul className={styles.list} aria-labelledby={`${SECTION_ID}-maintained`}>
            {maintained.map((tool, index) => (
              <Reveal as="li" kind="rise" index={index} key={index} className={styles.item}>
                <h4 className={styles.name}>
                  <Link href={tool.href}>
                    {tool.title}
                    <Chev />
                  </Link>
                </h4>
                <p className={styles.line}>{tool.line}</p>
                {tool.release ? (
                  <p className={styles.meta}>
                    <time dateTime={tool.release.publishedAt}>
                      {homeOpenSourceReleaseLabel(
                        tool.release.tag,
                        formatContributionDate(tool.release.publishedAt)
                      )}
                    </time>
                  </p>
                ) : null}
              </Reveal>
            ))}
          </ul>
        </div>
        <div className={styles.column}>
          <h3 id={`${SECTION_ID}-upstream`} className={styles.group}>
            {HOME_OPEN_SOURCE_UPSTREAM_LABEL} ·{" "}
            {homeOpenSourceMerged(summary.merged, summary.mergedProjects)}
          </h3>
          <ul className={styles.list} aria-labelledby={`${SECTION_ID}-upstream`}>
            {upstream.map((project, index) => (
              <Reveal as="li" kind="rise" index={index} key={index} className={styles.item}>
                <h4 className={styles.name}>{project.title}</h4>
                <p className={styles.meta}>{project.role}</p>
                <ul
                  className={project.featured.length ? styles.featured : styles.prs}
                  aria-label={homeOpenSourceMergedListLabel(project.title)}
                >
                  {project.featured.map(({ highlight, pull }) => (
                    <li key={pull.key}>
                      <p className={styles.expertise}>{highlight.expertise}</p>
                      <p className={styles.line}>{highlight.plainSummary}</p>
                      <PullLine item={pull} />
                      {pull.release ? (
                        <p className={styles.meta}>{homeOpenSourceReleasedIn(pull.release.tag)}</p>
                      ) : null}
                    </li>
                  ))}
                  {project.shown.map((item) => (
                    <li key={item.key}>
                      <PullLine item={item} />
                    </li>
                  ))}
                </ul>
                {project.more > 0 ? (
                  <Link
                    className={styles.more}
                    href={`/open-source${serializeFilters({
                      ...EMPTY_FILTERS,
                      repository: project.repository,
                    })}#${OPEN_SOURCE_TIMELINE_ID}`}
                  >
                    {homeOpenSourceMore(project.more, project.title)}
                    <Chev />
                  </Link>
                ) : null}
              </Reveal>
            ))}
            {summary.alsoMerged.length > 0 ? (
              <li className={styles.item}>
                <PullIndex label={HOME_OPEN_SOURCE_ALSO_MERGED_LABEL} items={summary.alsoMerged} />
              </li>
            ) : null}
          </ul>
          {summary.inReview.length > 0 ? (
            <div className={styles.item}>
              <PullIndex label={HOME_OPEN_SOURCE_IN_REVIEW_LABEL} items={summary.inReview} />
            </div>
          ) : null}
        </div>
      </div>
      <SectionFoot
        count={homeOpenSourceCount(maintained.length, summary.merged, summary.open)}
        action={HOME_OPEN_SOURCE_CTA}
      />
    </section>
  );
};
