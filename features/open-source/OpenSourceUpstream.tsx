import Link from "next/link";

import { Chev } from "components/hairline/Icons/Icons";
import { SectionHead } from "components/hairline/SectionHead/SectionHead";
import {
  OPEN_SOURCE_ARTICLES_LABEL,
  OPEN_SOURCE_CONTRIBUTION_LABEL,
  OPEN_SOURCE_EXTERNAL_REFERENCES_LABEL,
  OPEN_SOURCE_FORMAT_LABEL,
  OPEN_SOURCE_REPOSITORY_LINK_LABEL,
  OPEN_SOURCE_UPSTREAM_HEADING,
  OPEN_SOURCE_UPSTREAM_ID,
  OPEN_SOURCE_UPSTREAM_LEDE,
  OPEN_SOURCE_UPSTREAM_PROJECTS,
  OPEN_SOURCE_UPSTREAM_ROLE_LABEL,
  type OpenSourceUpstreamProject,
  openSourceProjectSlug,
  openSourcePublishedArticles,
  openSourceRepositoryAriaLabel,
  openSourceUpstreamListLabel,
  openSourceUpstreamRepositoryUrl,
} from "data/openSourcePage";
import { ContributionStatusBadge } from "features/open-source/ContributionStatusBadge";
import styles from "features/open-source/OpenSourceContributions.module.css";
import { OpenSourceFreshness } from "features/open-source/OpenSourceFreshness";
import type { ContributionView } from "utils/contributions";

interface UpstreamCardProps {
  project: OpenSourceUpstreamProject;
  contributions: readonly ContributionView[];
  publishedArticleHrefs: ReadonlySet<string>;
}

const UpstreamCard = ({ project, contributions, publishedArticleHrefs }: UpstreamCardProps) => {
  const slug = openSourceProjectSlug(project.title);
  const titleId = `${slug}-t`;
  const listId = `${slug}-prs`;
  const articles = openSourcePublishedArticles(project, publishedArticleHrefs);

  return (
    <li>
      <article id={slug} className={styles.card} aria-labelledby={titleId}>
        <h3 id={titleId} className={styles.cardTitle}>
          {project.title}
        </h3>
        <dl className={styles.cardMeta}>
          <div>
            <dt>{OPEN_SOURCE_UPSTREAM_ROLE_LABEL}</dt>
            <dd>{project.role}</dd>
          </div>
          <div>
            <dt>{OPEN_SOURCE_FORMAT_LABEL}</dt>
            <dd>{project.format}</dd>
          </div>
        </dl>
        <p>{project.summary}</p>
        <div className={styles.cardBlock}>
          <p className={styles.label}>{OPEN_SOURCE_CONTRIBUTION_LABEL}</p>
          <p>{project.contribution}</p>
        </div>
        <div className={styles.cardBlock}>
          <p className={styles.label} id={listId}>
            {openSourceUpstreamListLabel(project.title)}
          </p>
          <ul className={styles.prs} aria-labelledby={listId}>
            {contributions.map((contribution) => (
              <li key={contribution.key}>
                <ContributionStatusBadge
                  status={contribution.status}
                  label={contribution.statusLabel}
                />
                <a href={`#${contribution.anchor}`}>
                  <span className={styles.prNumber}>#{contribution.number}</span>{" "}
                  {contribution.title}
                </a>
              </li>
            ))}
          </ul>
          {project.notes?.map((note, index) => (
            <p key={index} className={styles.cardNote}>
              {note}
            </p>
          ))}
        </div>
        {articles.length ? (
          <div className={styles.cardBlock}>
            <p className={styles.label} id={`${slug}-reads`}>
              {OPEN_SOURCE_ARTICLES_LABEL}
            </p>
            <ul className={styles.links} aria-labelledby={`${slug}-reads`}>
              {articles.map((article) => (
                <li key={article.href}>
                  <Link href={article.href}>
                    <span>{article.title}</span>
                    <Chev />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {project.externalReferences?.length ? (
          <div className={styles.cardBlock}>
            <p className={styles.label} id={`${slug}-refs`}>
              {OPEN_SOURCE_EXTERNAL_REFERENCES_LABEL}
            </p>
            <ul className={styles.links} aria-labelledby={`${slug}-refs`}>
              {project.externalReferences.map((reference) => (
                <li key={reference.href}>
                  <p className={styles.refTitle}>{reference.title}</p>
                  <p className={styles.cardNote}>{reference.body}</p>
                  <Link href={reference.href} aria-label={reference.linkAriaLabel}>
                    <span>{reference.linkLabel}</span>
                    <Chev />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <Link
          className={styles.repo}
          href={openSourceUpstreamRepositoryUrl(project)}
          aria-label={openSourceRepositoryAriaLabel(project.title)}
        >
          {OPEN_SOURCE_REPOSITORY_LINK_LABEL}
          <Chev />
        </Link>
      </article>
    </li>
  );
};

interface OpenSourceUpstreamProps {
  contributions: readonly ContributionView[];
  fetchedAt: string;
  publishedArticleHrefs: ReadonlySet<string>;
}

/** The projects maintained by others that I contribute to, each with its pull requests. */
export const OpenSourceUpstream = ({
  contributions,
  fetchedAt,
  publishedArticleHrefs,
}: OpenSourceUpstreamProps) => {
  const titleId = `${OPEN_SOURCE_UPSTREAM_ID}-title`;
  return (
    <section id={OPEN_SOURCE_UPSTREAM_ID} aria-labelledby={titleId} className={styles.section}>
      <SectionHead
        title={OPEN_SOURCE_UPSTREAM_HEADING}
        titleId={titleId}
        lede={OPEN_SOURCE_UPSTREAM_LEDE}
      />
      <OpenSourceFreshness fetchedAt={fetchedAt} />
      <ul className={styles.cards}>
        {OPEN_SOURCE_UPSTREAM_PROJECTS.map((project) => (
          <UpstreamCard
            key={project.repository}
            project={project}
            contributions={contributions.filter(
              (contribution) => contribution.repository === project.repository
            )}
            publishedArticleHrefs={publishedArticleHrefs}
          />
        ))}
      </ul>
    </section>
  );
};
