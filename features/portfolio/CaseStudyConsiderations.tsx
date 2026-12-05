import { CaseSection } from "components/hairline/CaseSection/CaseSection";
import styles from "features/portfolio/CaseStudyConsiderations.module.css";
import { PROJECT_CONSIDERATION_LABELS } from "data/projectsUi";
import type { CaseSectionModel } from "utils/caseStudySections";

interface CaseStudyConsiderationsProps {
  section: CaseSectionModel & {
    body: Extract<CaseSectionModel["body"], { kind: "considerations" }>;
  };
  index: number;
}

export const CaseStudyConsiderations = ({ section, index }: CaseStudyConsiderationsProps) => (
  <CaseSection id={section.id} legacyId={section.legacyId} index={index} title={section.title}>
    <div>
      <dl className={styles.list}>
        {section.body.items.map(({ area, text }) => (
          <div key={text}>
            <dt>{PROJECT_CONSIDERATION_LABELS[area]}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  </CaseSection>
);
