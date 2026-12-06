import styles from "features/quality/Quality.module.css";
import {
  QualityAccessibility,
  QualityArchitecture,
  QualityGlance,
  QualityHistory,
  QualityMethod,
  QualityPerformance,
  QualityRelease,
  QualityReliability,
} from "features/quality/QualitySections";
import {
  QUALITY_COLLECTED_LABEL,
  QUALITY_COMMIT_LABEL,
  QUALITY_DEPLOY_NOTE,
  QUALITY_LEDE,
  QUALITY_PAGE_LABEL,
  QUALITY_SECTION_INDEX_LABEL,
  QUALITY_SECTIONS,
  QUALITY_TITLE,
  qualityStaleNotice,
} from "data/quality";
import { currentTime } from "utils/clock";
import { formatDate } from "utils/date";
import { commitUrl, QUALITY_SNAPSHOT, shortSha, staleDays } from "utils/quality";
import type { QualitySnapshot } from "utils/qualitySnapshot";

interface QualityPageContentProps {
  snapshot?: QualitySnapshot;
  /** The page is prerendered, so the age check runs when the site is built. */
  now?: Date;
}

export const QualityPageContent = ({
  snapshot = QUALITY_SNAPSHOT,
  now = currentTime(),
}: QualityPageContentProps) => {
  const stale = staleDays(snapshot.collectedAt, now);

  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <header className={styles.intro}>
        <p className={styles.overline}>
          <span>{QUALITY_PAGE_LABEL}</span>
          <span>
            {QUALITY_COMMIT_LABEL}{" "}
            <a href={commitUrl(snapshot.commit.sha)}>
              <code>{shortSha(snapshot.commit.sha)}</code>
            </a>
          </span>
        </p>
        <h1 className={styles.title}>{QUALITY_TITLE}</h1>
        {QUALITY_LEDE.map((paragraph) => (
          <p key={paragraph} className={styles.lede}>
            {paragraph}
          </p>
        ))}
        <p className={styles.note}>
          {QUALITY_COLLECTED_LABEL}{" "}
          <time dateTime={snapshot.collectedAt}>{formatDate(snapshot.collectedAt)}</time>.{" "}
          {QUALITY_DEPLOY_NOTE}
        </p>
        {stale === null ? null : (
          <p className={styles.stale} role="note">
            {qualityStaleNotice(stale)}
          </p>
        )}
        <nav aria-label={QUALITY_SECTION_INDEX_LABEL}>
          <ul className={styles.index}>
            {Object.values(QUALITY_SECTIONS).map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <QualityGlance snapshot={snapshot} />
      <QualityReliability snapshot={snapshot} />
      <QualityPerformance snapshot={snapshot} />
      <QualityAccessibility snapshot={snapshot} />
      <QualityArchitecture snapshot={snapshot} />
      <QualityRelease snapshot={snapshot} />
      <QualityHistory snapshot={snapshot} />
      <QualityMethod />
    </main>
  );
};
