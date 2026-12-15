import { Badge } from "components/hairline/Badge/Badge";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import {
  OPEN_SOURCE_CONTRIBUTION_FIELDS,
  OPEN_SOURCE_CONTRIBUTION_SUMMARY_LABEL,
  OPEN_SOURCE_GITHUB_LINK_SUFFIX,
} from "data/openSourcePage";
import { NewTabLink } from "features/open-source/NewTabLink";
import { ContributionStatusBadge } from "features/open-source/ContributionStatusBadge";
import styles from "features/open-source/OpenSourceContributions.module.css";
import type { ContributionView } from "utils/contributions";

interface OpenSourceContributionItemProps {
  contribution: ContributionView;
}

/**
 * One pull request or issue: GitHub's facts on top, the hand-written technical summary in a
 * disclosure (native <details>, so it opens without JavaScript and find-in-page reaches it).
 */
export const OpenSourceContributionItem = ({ contribution }: OpenSourceContributionItemProps) => {
  const titleId = `${contribution.anchor}-t`;
  const { curated } = contribution;

  return (
    <li
      id={contribution.anchor}
      className={styles.item}
      data-contribution=""
      data-repository={contribution.repository}
      data-type={contribution.type ?? ""}
      data-status={contribution.status}
    >
      <article aria-labelledby={titleId}>
        <p className={styles.itemMeta}>
          <ContributionStatusBadge status={contribution.status} label={contribution.statusLabel} />
          <span>
            {contribution.repositoryLabel} · #{contribution.number} · {contribution.kindLabel}
          </span>
          {contribution.typeLabel ? <Badge variant="chip">{contribution.typeLabel}</Badge> : null}
        </p>
        <h4 id={titleId} className={styles.itemTitle}>
          <NewTabLink href={contribution.url}>
            {contribution.title}
            <VisuallyHidden>{OPEN_SOURCE_GITHUB_LINK_SUFFIX}</VisuallyHidden>
          </NewTabLink>
        </h4>
        <p className={styles.itemDates}>
          <time dateTime={contribution.createdAt}>{contribution.dateLine}</time>
        </p>
        {curated ? (
          <Disclosure
            summary={OPEN_SOURCE_CONTRIBUTION_SUMMARY_LABEL}
            className={styles.disclosure}
          >
            <dl className={styles.facts}>
              <div>
                <dt>{OPEN_SOURCE_CONTRIBUTION_FIELDS.problem}</dt>
                <dd>{curated.problem}</dd>
              </div>
              <div>
                <dt>{OPEN_SOURCE_CONTRIBUTION_FIELDS.summary}</dt>
                <dd>{curated.summary}</dd>
              </div>
              <div>
                <dt>{OPEN_SOURCE_CONTRIBUTION_FIELDS.evidence}</dt>
                <dd>
                  <ul>
                    {curated.evidence.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div>
                <dt>{OPEN_SOURCE_CONTRIBUTION_FIELDS.domain}</dt>
                <dd>
                  {curated.category} · {curated.domain}
                </dd>
              </div>
            </dl>
          </Disclosure>
        ) : null}
      </article>
    </li>
  );
};
