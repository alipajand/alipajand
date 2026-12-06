import Link from "next/link";

import { Badge } from "components/hairline/Badge/Badge";
import { Reveal } from "components/hairline/Reveal/Reveal";
import { SectionFoot, SectionHead } from "components/hairline/SectionHead/SectionHead";
import { Tags } from "components/hairline/Tags/Tags";
import styles from "features/portfolio/PortfolioWorks.module.css";
import {
  PORTFOLIO_CLASSIFICATION_LABELS,
  PORTFOLIO_INDEX_LABEL,
  PORTFOLIO_INDEX_OUTCOME_LABEL,
  PORTFOLIO_OPEN_SOURCE_CTA,
  PORTFOLIO_OPEN_SOURCE_NOTE,
  portfolioIndexSummary,
  portfolioWorksNote,
} from "data/portfolioIndex";
import type { Project, ProjectClassification } from "data/projects";
import { getDedicatedCaseStudyProjects } from "utils/projects";

const MAX_TAGS = 5;
const pad = (index: number) => String(index + 1).padStart(2, "0");

const roleLines = (project: Project) => [
  ...project.role.split(" / "),
  ...(project.timeframe ? [project.timeframe.replace("–", " — ")] : []),
];

const firstYear = (projects: Project[]) =>
  Math.min(...projects.flatMap((p) => p.timeframe?.match(/\d{4}/g) ?? []).map(Number));

const classificationCounts = (projects: Project[]) => {
  const counts = new Map<ProjectClassification, number>();
  for (const { classification } of projects) {
    counts.set(classification, (counts.get(classification) ?? 0) + 1);
  }
  return [...counts];
};

const WorkRow = ({ project, index }: { project: Project; index: number }) => (
  <Reveal as="li" kind="rise" index={index} id={`project-${project.id}`} className={styles.work}>
    <span className={styles.index} aria-hidden="true">
      [{pad(index)}]
    </span>
    <div className={styles.head}>
      <Badge className={styles.kind} data-classification={project.classification}>
        {PORTFOLIO_CLASSIFICATION_LABELS[project.classification]}
      </Badge>
      <h3 className={styles.name}>
        <Link href={`/portfolio/${project.slug}`} className={styles.link}>
          {project.name}
          <span className={styles.title}>{project.caseStudyTitle}</span>
        </Link>
      </h3>
    </div>
    <div className={styles.body}>
      <p className={styles.summary}>{project.cardProblem}</p>
      <p className={styles.outcome}>
        <span className={styles.label}>{PORTFOLIO_INDEX_OUTCOME_LABEL}</span> {project.indexOutcome}
      </p>
      <Tags tags={project.capabilityTags.slice(0, MAX_TAGS)} label={`${project.name} tags`} />
    </div>
    <p className={styles.role}>
      {roleLines(project).map((line) => (
        <span key={line}>{line}</span>
      ))}
    </p>
    <span className={styles.go} aria-hidden="true">
      <svg viewBox="0 0 54 22" focusable="false">
        <path d="M2 2 L11 11 L2 20 M16 2 L25 11 L16 20 M30 2 L39 11 L30 20" />
      </svg>
    </span>
  </Reveal>
);

export const PortfolioWorks = () => {
  const projects = getDedicatedCaseStudyProjects();
  return (
    <section id="case-studies" aria-labelledby="case-studies-heading">
      <SectionHead
        title="Case studies"
        titleId="case-studies-heading"
        note={portfolioWorksNote(projects.length, firstYear(projects))}
      />
      <p className={styles.group}>
        <span>{PORTFOLIO_INDEX_LABEL}</span>
        <span className={styles.rule} aria-hidden="true">
          ××××××××××××
        </span>
        <span>{portfolioIndexSummary(classificationCounts(projects))}</span>
      </p>
      <ol className={styles.list}>
        {projects.map((project, index) => (
          <WorkRow key={project.id} project={project} index={index} />
        ))}
      </ol>
      <SectionFoot count={PORTFOLIO_OPEN_SOURCE_NOTE} action={PORTFOLIO_OPEN_SOURCE_CTA} />
    </section>
  );
};
