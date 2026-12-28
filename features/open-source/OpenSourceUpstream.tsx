import { getImageProps } from "next/image";

import { Badge } from "components/hairline/Badge/Badge";
import { Chev } from "components/hairline/Icons/Icons";
import { SectionHead } from "components/hairline/SectionHead/SectionHead";
import {
  OPEN_SOURCE_ARTICLES_LABEL,
  OPEN_SOURCE_CONTRIBUTION_LABEL,
  OPEN_SOURCE_EXTERNAL_REFERENCES_LABEL,
  OPEN_SOURCE_FORMAT_LABEL,
  OPEN_SOURCE_HIGHLIGHT_FIELDS,
  OPEN_SOURCE_REPOSITORY_LINK_LABEL,
  OPEN_SOURCE_UPSTREAM_HEADING,
  OPEN_SOURCE_UPSTREAM_ID,
  OPEN_SOURCE_UPSTREAM_LEDE,
  OPEN_SOURCE_UPSTREAM_ROLE_LABEL,
  OPEN_SOURCE_UPSTREAM_SHOWN,
  type OpenSourceUpstreamProject,
  openSourceHighlightPullAriaLabel,
  openSourceHighlightPullLabel,
  openSourceHighlightReleaseAriaLabel,
  openSourceHighlightReleaseLabel,
  openSourceProjectSlug,
  openSourcePublishedArticles,
  openSourceRepositoryAriaLabel,
  openSourceUpstreamListLabel,
  openSourceUpstreamRepositoryUrl,
  openSourceUpstreamViewAllAriaLabel,
  openSourceUpstreamViewAllLabel,
} from "data/openSourcePage";
import { NewTabLink } from "features/open-source/NewTabLink";
import { ContributionStatusBadge } from "features/open-source/ContributionStatusBadge";
import styles from "features/open-source/OpenSourceContributions.module.css";
import { OpenSourceFreshness } from "features/open-source/OpenSourceFreshness";
import { OpenSourceViewAllLink } from "features/open-source/OpenSourceViewAllLink";
import {
  type ContributionView,
  type FeaturedPull,
  featuredPulls,
  upstreamRole,
} from "utils/contributions";

interface UpstreamEntry {
  project: OpenSourceUpstreamProject;
  contributions: readonly ContributionView[];
  /** Every item the timeline lists for this repository. */
  total: number;
}

interface UpstreamCardProps extends UpstreamEntry {
  publishedArticleHrefs: ReadonlySet<string>;
}

interface HighlightProps extends FeaturedPull {
  slug: string;
  projectTitle: string;
}

const Highlight = ({ slug, projectTitle, highlight, pull }: HighlightProps) => {
  const headingId = `${slug}-${pull.number}`;
  const areasId = `${headingId}-areas`;
  return (
    <section className={styles.highlight} aria-labelledby={headingId}>
      <p className={styles.highlightMeta}>
        <ContributionStatusBadge status={pull.status} label={pull.statusLabel} />
        <span>{pull.dateLine}</span>
      </p>
      <h4 id={headingId} className={styles.highlightTitle}>
        {highlight.heading}
      </h4>
      <dl className={styles.facts}>
        <div>
          <dt>{OPEN_SOURCE_HIGHLIGHT_FIELDS.problem}</dt>
          <dd>{highlight.problem}</dd>
        </div>
        <div>
          <dt>{OPEN_SOURCE_HIGHLIGHT_FIELDS.implementation}</dt>
          <dd>{highlight.implementation}</dd>
        </div>
        <div>
          <dt>{OPEN_SOURCE_HIGHLIGHT_FIELDS.outcome}</dt>
          <dd>{highlight.outcome}</dd>
        </div>
      </dl>
      <div className={styles.cardBlock}>
        <p className={styles.label} id={areasId}>
          {OPEN_SOURCE_HIGHLIGHT_FIELDS.areas}
        </p>
        <ul className={styles.areas} aria-labelledby={areasId}>
          {highlight.areas.map((area) => (
            <li key={area}>
              <Badge variant="chip">{area}</Badge>
            </li>
          ))}
        </ul>
      </div>
      <ul className={styles.highlightLinks}>
        <li>
          <NewTabLink
            href={pull.url}
            aria-label={openSourceHighlightPullAriaLabel(projectTitle, pull.number)}
          >
            <span>{openSourceHighlightPullLabel(pull.number)}</span>
            <Chev />
          </NewTabLink>
        </li>
        {pull.release ? (
          <li>
            <NewTabLink
              href={pull.release.url}
              aria-label={openSourceHighlightReleaseAriaLabel(projectTitle, pull.release.tag)}
            >
              <span>{openSourceHighlightReleaseLabel(pull.release.tag)}</span>
              <Chev />
            </NewTabLink>
          </li>
        ) : null}
        {highlight.links.map((link) => (
          <li key={link.href}>
            <NewTabLink href={link.href} aria-label={link.ariaLabel}>
              <span>{link.label}</span>
              <Chev />
            </NewTabLink>
          </li>
        ))}
      </ul>
    </section>
  );
};

const HighlightFigure = ({ projectTitle, highlight, pull }: Omit<HighlightProps, "slug">) => {
  if (!highlight.image) return null;
  const { src, width, height, alt, caption } = highlight.image;
  // Resolved on the server: plain <img> attributes, lazy, with a fixed aspect ratio.
  const { props: image } = getImageProps({
    src,
    alt,
    width,
    height,
    sizes: "(max-width: 960px) calc(100vw - 32px), 40vw",
  });
  return (
    <figure className={styles.highlightFigure}>
      <NewTabLink
        href={pull.url}
        className={styles.highlightImageLink}
        aria-label={openSourceHighlightPullAriaLabel(projectTitle, pull.number)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- props come from getImageProps */}
        <img {...image} alt={alt} className={styles.highlightImage} />
      </NewTabLink>
      <figcaption className={styles.cardNote}>{caption}</figcaption>
    </figure>
  );
};

const UpstreamCard = ({
  project,
  contributions,
  total,
  publishedArticleHrefs,
}: UpstreamCardProps) => {
  const slug = openSourceProjectSlug(project.title);
  const titleId = `${slug}-t`;
  const listId = `${slug}-prs`;
  const articles = openSourcePublishedArticles(project, publishedArticleHrefs);
  const shown = contributions.slice(0, OPEN_SOURCE_UPSTREAM_SHOWN);
  const featured = featuredPulls(project, contributions);
  const illustrated = featured.find(({ highlight }) => highlight.image);

  return (
    <article
      id={slug}
      className={illustrated ? `${styles.card} ${styles.featured}` : styles.card}
      aria-labelledby={titleId}
    >
      <div className={styles.cardBody}>
        <h3 id={titleId} className={styles.cardTitle}>
          {project.title}
        </h3>
        <dl className={styles.cardMeta}>
          <div>
            <dt>{OPEN_SOURCE_UPSTREAM_ROLE_LABEL}</dt>
            <dd>{upstreamRole(project, contributions)}</dd>
          </div>
          <div>
            <dt>{OPEN_SOURCE_FORMAT_LABEL}</dt>
            <dd>{project.format}</dd>
          </div>
        </dl>
        <p>{project.summary}</p>
        {featured.length ? (
          <div className={styles.highlights}>
            {featured.map((entry) => (
              <Highlight key={entry.pull.key} slug={slug} projectTitle={project.title} {...entry} />
            ))}
          </div>
        ) : null}
        <div className={styles.cardBlock}>
          <p className={styles.label}>{OPEN_SOURCE_CONTRIBUTION_LABEL}</p>
          <p>{project.contribution}</p>
        </div>
        <div className={styles.cardBlock}>
          <p className={styles.label} id={listId}>
            {openSourceUpstreamListLabel(project.title)}
          </p>
          <ul className={styles.prs} aria-labelledby={listId}>
            {shown.map((contribution) => (
              <li key={contribution.key}>
                <ContributionStatusBadge
                  status={contribution.status}
                  label={contribution.statusLabel}
                />
                <NewTabLink href={contribution.url}>
                  <span className={styles.prNumber}>#{contribution.number}</span>{" "}
                  {contribution.title}
                </NewTabLink>
              </li>
            ))}
          </ul>
          {total > shown.length ? (
            <OpenSourceViewAllLink
              repository={project.repository}
              className={styles.repo}
              aria-label={openSourceUpstreamViewAllAriaLabel(project.title, total)}
            >
              {openSourceUpstreamViewAllLabel(total)}
              <Chev />
            </OpenSourceViewAllLink>
          ) : null}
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
                  <NewTabLink href={article.href}>
                    <span>{article.title}</span>
                    <Chev />
                  </NewTabLink>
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
                  <NewTabLink href={reference.href} aria-label={reference.linkAriaLabel}>
                    <span>{reference.linkLabel}</span>
                    <Chev />
                  </NewTabLink>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <NewTabLink
          className={styles.repo}
          href={openSourceUpstreamRepositoryUrl(project)}
          aria-label={openSourceRepositoryAriaLabel(project.title)}
        >
          {OPEN_SOURCE_REPOSITORY_LINK_LABEL}
          <Chev />
        </NewTabLink>
      </div>
      {illustrated ? <HighlightFigure projectTitle={project.title} {...illustrated} /> : null}
    </article>
  );
};

interface OpenSourceUpstreamProps {
  projects: readonly UpstreamEntry[];
  fetchedAt: string;
  publishedArticleHrefs: ReadonlySet<string>;
}

export const OpenSourceUpstream = ({
  projects,
  fetchedAt,
  publishedArticleHrefs,
}: OpenSourceUpstreamProps) => {
  const titleId = `${OPEN_SOURCE_UPSTREAM_ID}-title`;
  const featured = projects.filter(({ project }) => project.highlights?.length);
  const rest = projects.filter(({ project }) => !project.highlights?.length);
  return (
    <section id={OPEN_SOURCE_UPSTREAM_ID} aria-labelledby={titleId} className={styles.section}>
      <SectionHead
        title={OPEN_SOURCE_UPSTREAM_HEADING}
        titleId={titleId}
        lede={OPEN_SOURCE_UPSTREAM_LEDE}
      />
      <OpenSourceFreshness fetchedAt={fetchedAt} />
      {featured.length ? (
        <ul className={styles.featuredList}>
          {featured.map(({ project, contributions, total }) => (
            <li key={project.repository}>
              <UpstreamCard
                project={project}
                contributions={contributions}
                total={total}
                publishedArticleHrefs={publishedArticleHrefs}
              />
            </li>
          ))}
        </ul>
      ) : null}
      <ul className={styles.cards}>
        {rest.map(({ project, contributions, total }) => (
          <li key={project.repository}>
            <UpstreamCard
              project={project}
              contributions={contributions}
              total={total}
              publishedArticleHrefs={publishedArticleHrefs}
            />
          </li>
        ))}
      </ul>
    </section>
  );
};
