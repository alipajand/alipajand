import Link from "next/link";

import { Chev } from "components/hairline/Icons/Icons";
import { NewTabLink } from "features/open-source/NewTabLink";
import { OpenSourceCopyButton } from "features/open-source/OpenSourceCopyButton";
import styles from "features/open-source/OpenSourceProjects.module.css";
import {
  OPEN_SOURCE_ARTICLES_LABEL,
  OPEN_SOURCE_CASE_STUDY_LINK_LABEL,
  OPEN_SOURCE_CONTRIBUTION_LABEL,
  OPEN_SOURCE_EXTERNAL_REFERENCES_LABEL,
  OPEN_SOURCE_FORMAT_LABEL,
  OPEN_SOURCE_INSTALL_LABEL,
  OPEN_SOURCE_REPOSITORY_LINK_LABEL,
  type OpenSourceProject,
  openSourceCaseStudyAriaLabel,
  openSourceInstallAriaLabel,
  openSourceInstallIsSteps,
  openSourceInstallIsYaml,
  openSourceProjectSlug,
  openSourcePublishedArticles,
  openSourceReleaseHeading,
  openSourceRepositoryAriaLabel,
} from "data/openSourcePage";

const pad = (index: number) => String(index + 1).padStart(2, "0");

interface OpenSourceProjectEntryProps {
  project: OpenSourceProject;
  index: number;
  publishedArticleHrefs: ReadonlySet<string>;
}

export const OpenSourceProjectEntry = ({
  project,
  index,
  publishedArticleHrefs,
}: OpenSourceProjectEntryProps) => {
  const slug = openSourceProjectSlug(project.title);
  const titleId = `${slug}-t`;
  const installId = `${slug}-install`;
  const steps = openSourceInstallIsSteps(project);
  const plain = steps || openSourceInstallIsYaml(project);
  const articles = openSourcePublishedArticles(project, publishedArticleHrefs);

  return (
    <article id={slug} className={styles.project} aria-labelledby={titleId} data-project="">
      <div className={styles.side}>
        <div className={styles.stick}>
          <span className={styles.numeral} aria-hidden="true">
            {pad(index)}
          </span>
          <h3 id={titleId} className={styles.title}>
            {project.title}
          </h3>
          <dl className={styles.meta}>
            <div>
              <dt className={styles.metaLabel}>{openSourceReleaseHeading(project)}</dt>
              <dd>
                {project.version ? (
                  <>
                    <b>v{project.version}</b> ·{" "}
                  </>
                ) : null}
                {project.releasedOn}
              </dd>
            </div>
            <div>
              <dt className={styles.metaLabel}>{OPEN_SOURCE_FORMAT_LABEL}</dt>
              <dd>{project.format}</dd>
            </div>
          </dl>
          <NewTabLink
            className={styles.repo}
            href={project.repositoryUrl}
            aria-label={openSourceRepositoryAriaLabel(project.title)}
          >
            {OPEN_SOURCE_REPOSITORY_LINK_LABEL}
            <Chev />
          </NewTabLink>
          {project.caseStudyHref ? (
            <Link
              className={styles.repo}
              href={project.caseStudyHref}
              aria-label={openSourceCaseStudyAriaLabel(project.title)}
            >
              {OPEN_SOURCE_CASE_STUDY_LINK_LABEL}
              <Chev />
            </Link>
          ) : null}
        </div>
      </div>

      <div className={styles.main}>
        <p className={styles.summary}>{project.summary}</p>

        <div className={styles.block}>
          <div className={styles.blockLabel}>
            <span>{OPEN_SOURCE_INSTALL_LABEL}</span>
            {steps ? null : (
              <OpenSourceCopyButton
                title={project.title}
                text={project.install}
                targetId={installId}
              />
            )}
          </div>
          <pre
            id={installId}
            className={styles.code}
            role="region"
            tabIndex={0}
            aria-label={openSourceInstallAriaLabel(project.title)}
            data-steps={plain ? "" : undefined}
          >
            <code>{project.install}</code>
          </pre>
        </div>

        <div className={styles.block}>
          <p className={styles.blockLabel} id={`${slug}-why`}>
            {project.testedCapabilitiesLabel}
          </p>
          <ul className={styles.why} aria-labelledby={`${slug}-why`}>
            {project.testedCapabilities.map((item, itemIndex) => (
              // An index key: the list is static, and a text key repeats every bullet in the RSC payload.
              <li key={itemIndex}>
                <span aria-hidden="true">{pad(itemIndex)}</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.block}>
          <p className={styles.blockLabel}>{OPEN_SOURCE_CONTRIBUTION_LABEL}</p>
          <p className={styles.demo}>{project.contribution}</p>
        </div>

        {articles.length ? (
          <div className={styles.block}>
            <p className={styles.blockLabel} id={`${slug}-reads`}>
              {OPEN_SOURCE_ARTICLES_LABEL}
            </p>
            <ul className={styles.reads} aria-labelledby={`${slug}-reads`}>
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
          <div className={styles.block}>
            <p className={styles.blockLabel} id={`${slug}-refs`}>
              {OPEN_SOURCE_EXTERNAL_REFERENCES_LABEL}
            </p>
            <ul className={styles.refs} aria-labelledby={`${slug}-refs`}>
              {project.externalReferences.map((reference) => (
                <li key={reference.href}>
                  <p className={styles.refTitle}>{reference.title}</p>
                  <p className={styles.refBody}>{reference.body}</p>
                  <NewTabLink
                    className={styles.refLink}
                    href={reference.href}
                    aria-label={reference.linkAriaLabel}
                  >
                    <span>{reference.linkLabel}</span>
                    <Chev />
                  </NewTabLink>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </article>
  );
};
