import { CaseSection } from "components/hairline/CaseSection/CaseSection";
import { EvidenceBadge } from "components/hairline/Badge/Badge";
import styles from "features/portfolio/CaseStudyOutcome.module.css";
import { CaseStudySectionDiagrams } from "features/portfolio/CaseStudySectionDiagrams";
import type { ProjectOutcome } from "data/projects";
import { isQualifiedOutcome, outcomeText } from "utils/projects";
import type { CaseSectionModel } from "utils/caseStudySections";

interface CaseStudyOutcomeProps {
  section: CaseSectionModel & { body: Extract<CaseSectionModel["body"], { kind: "outcome" }> };
  index: number;
}

const pad = (index: number) => String(index + 1).padStart(2, "0");

export const OutcomeList = ({ items }: { items: readonly ProjectOutcome[] }) => (
  <ol className={styles.outcome}>
    {items.map((item, position) => (
      <li key={outcomeText(item)}>
        <span className={styles.number} aria-hidden="true">
          {pad(position)}
        </span>
        {isQualifiedOutcome(item) ? (
          <span className={styles.qualified}>
            <span>{item.text}</span>
            <span className={styles.evidence}>
              <EvidenceBadge kind={item.evidence.kind} />
              <span className={styles.source}>{item.evidence.source}</span>
            </span>
          </span>
        ) : (
          <span>{item}</span>
        )}
      </li>
    ))}
  </ol>
);

export const CaseStudyOutcome = ({ section, index }: CaseStudyOutcomeProps) => (
  <CaseSection id={section.id} legacyId={section.legacyId} index={index} title={section.title}>
    <div>
      <OutcomeList items={section.body.items} />
    </div>
    <CaseStudySectionDiagrams diagrams={section.diagrams} />
  </CaseSection>
);
