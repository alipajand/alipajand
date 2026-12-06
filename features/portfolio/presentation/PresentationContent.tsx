import type { ReactNode } from "react";

import { ArchitectureDiagram } from "components/hairline/ArchitectureDiagram/ArchitectureDiagram";
import { LinkButton } from "components/hairline/Button/Button";
import { CaseItems } from "components/hairline/CaseSection/CaseSection";
import { CaseStudyCrumbs } from "features/portfolio/CaseStudyCrumbs";
import { DecisionList } from "features/portfolio/CaseStudyDecisions";
import { OutcomeList } from "features/portfolio/CaseStudyOutcome";
import styles from "features/portfolio/presentation/Presentation.module.css";
import { PresentationDeck } from "features/portfolio/presentation/PresentationDeck";
import { portfolioPresentationBreadcrumbs } from "data/breadcrumbs";
import type { Project } from "data/projects";
import {
  PRESENTATION_BACK_LABEL,
  PRESENTATION_CONSTRAINTS_LABEL,
  PRESENTATION_CONTEXT_LABEL,
  PRESENTATION_EYEBROW,
  PRESENTATION_LESSONS_LABEL,
  PRESENTATION_STEP_TITLES,
  PRESENTATION_TESTING_LABEL,
} from "data/projectsUi";
import {
  presentationStepAnchor,
  type PresentationStepId,
  presentationSteps,
} from "utils/presentation";

const Labelled = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={styles.block}>
    <p className={styles.label}>{label}</p>
    {children}
  </div>
);

const StepBody = ({ project, id }: { project: Project; id: PresentationStepId }) => {
  const cs = project.caseStudy;
  switch (id) {
    case "problem":
      return (
        <>
          <p className={styles.lead}>{cs.problem}</p>
          <Labelled label={PRESENTATION_CONTEXT_LABEL}>
            <p className={styles.text}>{cs.context}</p>
          </Labelled>
          {cs.constraints?.length ? (
            <Labelled label={PRESENTATION_CONSTRAINTS_LABEL}>
              <CaseItems items={cs.constraints} />
            </Labelled>
          ) : null}
        </>
      );
    case "architecture":
      return (
        <>
          <p className={styles.lead}>{cs.architecture!.summary}</p>
          {cs.architecture!.diagrams.map((spec) => (
            <ArchitectureDiagram key={spec.id} spec={spec} textVersion="open" />
          ))}
        </>
      );
    case "decisions":
      return <DecisionList decisions={cs.technicalDecisions} />;
    case "implementation":
      return (
        <>
          <CaseItems items={cs.whatIBuilt} />
          {cs.testingStrategy?.length ? (
            <Labelled label={PRESENTATION_TESTING_LABEL}>
              <CaseItems items={cs.testingStrategy} />
            </Labelled>
          ) : null}
        </>
      );
    case "outcome":
      return (
        <>
          <OutcomeList items={cs.outcome} />
          {cs.lessons?.length ? (
            <Labelled label={PRESENTATION_LESSONS_LABEL}>
              <CaseItems items={cs.lessons} />
            </Labelled>
          ) : null}
        </>
      );
  }
};

export const PresentationContent = ({ project }: { project: Project }) => {
  const steps = presentationSteps(project).map((id) => ({
    id,
    title: PRESENTATION_STEP_TITLES[id],
  }));
  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <CaseStudyCrumbs items={portfolioPresentationBreadcrumbs(project.name, project.slug)} />
      <header className={styles.header}>
        <p className={styles.eyebrow}>{PRESENTATION_EYEBROW}</p>
        <h1 className={styles.name}>{project.name}</h1>
        <p className={styles.subtitle}>{project.caseStudyTitle}</p>
        <LinkButton href={`/portfolio/${project.slug}`} size="sm" variant="quiet">
          {PRESENTATION_BACK_LABEL}
        </LinkButton>
      </header>
      <PresentationDeck steps={steps}>
        {steps.map(({ id, title }, index) => (
          <section
            key={id}
            id={presentationStepAnchor(id)}
            className={styles.step}
            aria-labelledby={`${presentationStepAnchor(id)}-heading`}
            data-step
          >
            <h2 id={`${presentationStepAnchor(id)}-heading`} className={styles.title} tabIndex={-1}>
              <span className={styles.number} aria-hidden="true">
                [ {String(index + 1).padStart(2, "0")} ]
              </span>
              {title}
            </h2>
            <div className={styles.body}>
              <StepBody project={project} id={id} />
            </div>
          </section>
        ))}
      </PresentationDeck>
    </main>
  );
};
