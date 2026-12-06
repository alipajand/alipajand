import { CaseSection } from "components/hairline/CaseSection/CaseSection";
import styles from "features/portfolio/CaseStudyRelease.module.css";
import {
  PROJECT_RELEASE_SOURCE_LABEL,
  PROJECT_ROADMAP_PLANNED_LABEL,
  PROJECT_ROADMAP_SOURCE_LABEL,
  projectRoadmapReleasedLabel,
} from "data/projectsUi";
import type { CaseSectionModel } from "utils/caseStudySections";

interface CaseStudyReleaseProps {
  section: CaseSectionModel & {
    body: Extract<CaseSectionModel["body"], { kind: "release" }>;
  };
  index: number;
}

export const CaseStudyRelease = ({ section, index }: CaseStudyReleaseProps) => (
  <CaseSection id={section.id} legacyId={section.legacyId} index={index} title={section.title}>
    <div>
      <ul className={styles.list}>
        {section.body.items.map((item, itemIndex) => (
          // An index key: the list is static, and a text key repeats it in the RSC payload.
          <li key={itemIndex}>
            <p className={styles.item}>
              <b>{item.label}.</b> {item.detail}
            </p>
            <span className={styles.source}>
              {PROJECT_RELEASE_SOURCE_LABEL}:{" "}
              <a href={item.source.href} rel="noreferrer">
                {item.source.label}
              </a>
            </span>
          </li>
        ))}
      </ul>
    </div>
  </CaseSection>
);

interface CaseStudyRoadmapProps {
  section: CaseSectionModel & {
    body: Extract<CaseSectionModel["body"], { kind: "roadmap" }>;
  };
  index: number;
}

export const CaseStudyRoadmap = ({ section, index }: CaseStudyRoadmapProps) => {
  const { roadmap } = section.body;
  const releasedId = `${section.id}-released`;
  const plannedId = `${section.id}-planned`;
  return (
    <CaseSection id={section.id} legacyId={section.legacyId} index={index} title={section.title}>
      <div className={styles.columns}>
        <div className={styles.column}>
          <p id={releasedId} className={styles.columnLabel}>
            {projectRoadmapReleasedLabel(roadmap.release)}
          </p>
          <ul aria-labelledby={releasedId}>
            {roadmap.released.map((item, itemIndex) => (
              <li key={itemIndex}>{item}</li>
            ))}
          </ul>
        </div>
        <div className={styles.column} data-planned="">
          <p id={plannedId} className={styles.columnLabel}>
            {PROJECT_ROADMAP_PLANNED_LABEL}
          </p>
          <ul aria-labelledby={plannedId}>
            {roadmap.planned.map((item, itemIndex) => (
              <li key={itemIndex}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
      <p className={styles.source}>
        {PROJECT_ROADMAP_SOURCE_LABEL}:{" "}
        <a href={roadmap.source.href} rel="noreferrer">
          {roadmap.source.label}
        </a>
      </p>
    </CaseSection>
  );
};
