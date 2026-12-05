import { CaseSection } from "components/hairline/CaseSection/CaseSection";
import styles from "features/portfolio/CaseStudyTechnicalEvidence.module.css";
import {
  PROJECT_CODE_LANGUAGE_LABELS,
  PROJECT_CODE_SOURCE_PREFIX,
  PROJECT_CODE_SOURCES_LABEL,
  projectCodeRegionLabel,
} from "data/projectsUi";
import { type CaseSectionModel, hostOf } from "utils/caseStudySections";
import { highlightCode } from "utils/highlightCode";

interface CaseStudyTechnicalEvidenceProps {
  section: CaseSectionModel & {
    body: Extract<CaseSectionModel["body"], { kind: "technical-evidence" }>;
  };
  index: number;
}

export const CaseStudyTechnicalEvidence = ({ section, index }: CaseStudyTechnicalEvidenceProps) => (
  <CaseSection id={section.id} legacyId={section.legacyId} index={index} title={section.title}>
    {section.body.code.map((excerpt) => (
      <figure key={excerpt.title} className={styles.figure}>
        <div className={styles.head}>
          <p className={styles.title}>{excerpt.title}</p>
          <span className={styles.language}>{PROJECT_CODE_LANGUAGE_LABELS[excerpt.language]}</span>
        </div>
        <pre
          className={styles.code}
          role="region"
          tabIndex={0}
          aria-label={projectCodeRegionLabel(excerpt.title)}
        >
          <code
            className="hljs"
            // The excerpt is authored in data/projects.ts; highlight.js escapes it.
            dangerouslySetInnerHTML={{ __html: highlightCode(excerpt.code, excerpt.language) }}
          />
        </pre>
        <figcaption className={styles.caption}>
          {excerpt.caption}{" "}
          <span>
            {PROJECT_CODE_SOURCE_PREFIX}{" "}
            <a href={excerpt.source.href} rel="noreferrer">
              {excerpt.source.label}
            </a>
          </span>
        </figcaption>
      </figure>
    ))}
    {section.body.sources.length ? (
      <div>
        <p id={`${section.id}-sources`} className={styles.sourcesLabel}>
          {PROJECT_CODE_SOURCES_LABEL}
        </p>
        <ul className={styles.sources} aria-labelledby={`${section.id}-sources`}>
          {section.body.sources.map((source) => (
            <li key={source.href}>
              <a href={source.href} rel="noreferrer">
                {source.label}
              </a>{" "}
              <span>{hostOf(source.href)}</span>
            </li>
          ))}
        </ul>
      </div>
    ) : null}
  </CaseSection>
);
