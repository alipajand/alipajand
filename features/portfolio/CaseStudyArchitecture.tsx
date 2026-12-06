import { ArchitectureDiagram } from "components/hairline/ArchitectureDiagram/ArchitectureDiagram";
import { CaseLead, CaseSection } from "components/hairline/CaseSection/CaseSection";
import type { CaseSectionModel } from "utils/caseStudySections";

interface CaseStudyArchitectureProps {
  section: CaseSectionModel & {
    body: Extract<CaseSectionModel["body"], { kind: "architecture" }>;
  };
  index: number;
}

export const CaseStudyArchitecture = ({ section, index }: CaseStudyArchitectureProps) => (
  <CaseSection id={section.id} legacyId={section.legacyId} index={index} title={section.title}>
    <CaseLead>{section.body.architecture.summary}</CaseLead>
    {section.body.architecture.diagrams.map((spec) => (
      <div key={spec.id}>
        <ArchitectureDiagram spec={spec} />
      </div>
    ))}
  </CaseSection>
);
