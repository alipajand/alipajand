import { Fragment } from "react";

import { ChapterRail } from "components/hairline/ChapterRail/ChapterRail";
import { FlowBand } from "components/hairline/FlowBand/FlowBand";
import { CaseStudyAdvisories } from "features/portfolio/CaseStudyAdvisories";
import { CaseStudyArchitecture } from "features/portfolio/CaseStudyArchitecture";
import { CaseStudyConsiderations } from "features/portfolio/CaseStudyConsiderations";
import { CaseStudyCrumbs } from "features/portfolio/CaseStudyCrumbs";
import { CaseStudyDecisions } from "features/portfolio/CaseStudyDecisions";
import { CaseStudyDisplayName } from "features/portfolio/CaseStudyDisplayName";
import { CaseStudyEngineering } from "features/portfolio/CaseStudyEngineering";
import { CaseStudyEvidence } from "features/portfolio/CaseStudyEvidence";
import { CaseStudyIntro } from "features/portfolio/CaseStudyIntro";
import { CaseStudyOutcome } from "features/portfolio/CaseStudyOutcome";
import { CaseStudyPager } from "features/portfolio/CaseStudyPager";
import { CaseStudyRelated } from "features/portfolio/CaseStudyRelated";
import { CaseStudyRelease, CaseStudyRoadmap } from "features/portfolio/CaseStudyRelease";
import { CaseStudySimulation } from "features/portfolio/CaseStudySimulation";
import { CaseStudyTechnicalEvidence } from "features/portfolio/CaseStudyTechnicalEvidence";
import { CaseStudyTextSection } from "features/portfolio/CaseStudyTextSection";
import { portfolioCaseStudyBreadcrumbs } from "data/breadcrumbs";
import type { Project, ProjectLink } from "data/projects";
import {
  projectCaseStudyTocAriaLabel,
  projectFlowBandLabel,
  projectFlowEyebrow,
} from "data/projectsUi";
import { buildCaseSections, type CaseSectionModel } from "utils/caseStudySections";

type ProjectCaseStudyPageContentProps = {
  project: Project;
  nextProject?: Project;
  related?: readonly ProjectLink[];
};

const CaseStudySection = ({
  project,
  section,
  index,
}: {
  project: Project;
  section: CaseSectionModel;
  index: number;
}) => {
  const { body } = section;
  switch (body.kind) {
    case "lead":
    case "items":
      return <CaseStudyTextSection section={{ ...section, body }} index={index} />;
    case "engineering":
      return <CaseStudyEngineering section={{ ...section, body }} index={index} />;
    case "architecture":
      return <CaseStudyArchitecture section={{ ...section, body }} index={index} />;
    case "considerations":
      return <CaseStudyConsiderations section={{ ...section, body }} index={index} />;
    case "technical-evidence":
      return <CaseStudyTechnicalEvidence section={{ ...section, body }} index={index} />;
    case "decisions":
      return <CaseStudyDecisions section={{ ...section, body }} index={index} />;
    case "evidence":
      return <CaseStudyEvidence project={project} section={{ ...section, body }} index={index} />;
    case "outcome":
      return <CaseStudyOutcome section={{ ...section, body }} index={index} />;
    case "simulation":
      return <CaseStudySimulation section={{ ...section, body }} index={index} />;
    case "advisories":
      return <CaseStudyAdvisories section={{ ...section, body }} index={index} />;
    case "release":
      return <CaseStudyRelease section={{ ...section, body }} index={index} />;
    case "roadmap":
      return <CaseStudyRoadmap section={{ ...section, body }} index={index} />;
    case "related":
      return (
        <CaseStudyRelated projectName={project.name} section={{ ...section, body }} index={index} />
      );
  }
};

export const ProjectCaseStudyPageContent = ({
  project,
  nextProject,
  related,
}: ProjectCaseStudyPageContentProps) => {
  const sections = buildCaseSections(project, related);
  return (
    <main id="main-content" tabIndex={-1}>
      <CaseStudyCrumbs items={portfolioCaseStudyBreadcrumbs(project.name)} />
      <CaseStudyDisplayName project={project} />
      <CaseStudyIntro project={project} />
      <ChapterRail
        label={projectCaseStudyTocAriaLabel(project.name)}
        chapters={sections.map(({ id, title }) => ({ id, label: title }))}
      />
      {sections.map((section, index) => (
        <Fragment key={section.id}>
          <CaseStudySection project={project} section={section} index={index} />
          {section.flow ? (
            <FlowBand
              chapterId={section.id}
              label={projectFlowBandLabel(section.title)}
              eyebrow={projectFlowEyebrow(section.title)}
              title={section.flow.title}
              steps={section.flow.steps}
              loop={section.flow.loop}
              caption={section.flow.caption}
            />
          ) : null}
        </Fragment>
      ))}
      <CaseStudyPager nextProject={nextProject} />
    </main>
  );
};
