import { CaseSection } from "components/hairline/CaseSection/CaseSection";
import { CaseStudySectionDiagrams } from "features/portfolio/CaseStudySectionDiagrams";
import styles from "features/portfolio/CaseStudyRelease.module.css";
import {
  PROJECT_ADVISORY_LABELS,
  projectAdvisoryLinkLabel,
  projectAdvisoryMeta,
} from "data/projectsUi";
import type { CaseSectionModel } from "utils/caseStudySections";

interface CaseStudyAdvisoriesProps {
  section: CaseSectionModel & {
    body: Extract<CaseSectionModel["body"], { kind: "advisories" }>;
  };
  index: number;
}

const FACTS = ["affected", "fixedIn", "issueClass", "impact", "fix", "verification"] as const;

export const CaseStudyAdvisories = ({ section, index }: CaseStudyAdvisoriesProps) => (
  <CaseSection id={section.id} legacyId={section.legacyId} index={index} title={section.title}>
    <div>
      <ul className={styles.list}>
        {section.body.advisories.map((advisory) => (
          <li key={advisory.id}>
            <div className={styles.advisoryHead}>
              <span className={styles.advisoryId}>{advisory.id}</span>
              <h3 id={`${advisory.id}-title`} className={styles.advisoryTitle}>
                {advisory.title}
              </h3>
              <span className={styles.meta}>
                {projectAdvisoryMeta(advisory.severity, advisory.published)}
              </span>
            </div>
            <dl className={styles.facts}>
              {FACTS.map((key) => (
                <div key={key}>
                  <dt>{PROJECT_ADVISORY_LABELS[key]}</dt>
                  <dd>{advisory[key]}</dd>
                </div>
              ))}
            </dl>
            <a className={styles.advisoryLink} href={advisory.href} rel="noreferrer">
              {projectAdvisoryLinkLabel(advisory.id)}
            </a>
          </li>
        ))}
      </ul>
    </div>
    <CaseStudySectionDiagrams diagrams={section.diagrams} />
  </CaseSection>
);
