import { CaseSection } from "components/hairline/CaseSection/CaseSection";
import { CiPlannerSection } from "features/ci-kit/CiPlannerSection";
import type { CaseSectionModel } from "utils/caseStudySections";

interface CaseStudySimulationProps {
  section: CaseSectionModel & {
    body: Extract<CaseSectionModel["body"], { kind: "simulation" }>;
  };
  index: number;
}

export const CaseStudySimulation = ({ section, index }: CaseStudySimulationProps) => (
  <CaseSection id={section.id} legacyId={section.legacyId} index={index} title={section.title}>
    {section.body.simulation === "ci-planner" ? <CiPlannerSection /> : null}
  </CaseSection>
);
