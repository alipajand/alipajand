import { getImageProps } from "next/image";
import Link from "next/link";

import { Badge } from "components/hairline/Badge/Badge";
import { Reveal } from "components/hairline/Reveal/Reveal";
import { SectionFoot, SectionHead } from "components/hairline/SectionHead/SectionHead";
import styles from "features/home/HomeSelectedWork.module.css";
import {
  HOME_WORK_LABELS,
  HOMEPAGE_CASE_STUDIES_HEADING,
  HOMEPAGE_CASE_STUDIES_LEDE,
  homepageCaseCount,
} from "data/homepage";
import { PORTFOLIO_CLASSIFICATION_LABELS } from "data/portfolioIndex";
import { SELECTED_WORK_SECTION_CTA_HREF, SELECTED_WORK_SECTION_CTA_LABEL } from "data/selectedWork";
import { CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { type HomeWorkView, homeWorkViews } from "utils/homepage";
import { getDedicatedCaseStudyProjects } from "utils/projects";

const pad = (index: number) => String(index + 1).padStart(2, "0");

/** Built on the server, so the rows ship no image component to the browser. */
const previewImage = (src: string, width: number, height: number) =>
  getImageProps({ src, width, height, alt: "", sizes: "(min-width: 961px) 30vw, 1px" }).props;

const WorkRow = ({ view, index }: { view: HomeWorkView; index: number }) => {
  const { project, entry, evidence, preview } = view;
  const details = [
    [HOME_WORK_LABELS.problem, entry.problem],
    [HOME_WORK_LABELS.contribution, entry.contribution],
    [HOME_WORK_LABELS.complexity, entry.complexity],
    [HOME_WORK_LABELS.outcome, project.indexOutcome],
  ] as const;

  return (
    <Reveal as="li" kind="rise" index={index} className={styles.work}>
      <span className={styles.index} aria-hidden="true">
        [{pad(index)}]
      </span>
      <div className={styles.head}>
        <Badge className={styles.kind}>
          {PORTFOLIO_CLASSIFICATION_LABELS[project.classification]}
        </Badge>
        <h3 className={styles.name}>
          <Link href={`/portfolio/${project.slug}`} className={styles.link}>
            {project.name}
            <span className={styles.title}>{project.caseStudyTitle}</span>
          </Link>
        </h3>
        <p className={styles.role}>
          {project.role}
          {project.timeframe ? ` · ${project.timeframe}` : null}
        </p>
        {preview?.src ? (
          <Reveal as="figure" kind="image" className={styles.preview} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- getImageProps already supplies the optimized srcset */}
            <img {...previewImage(preview.src, preview.width, preview.height)} alt="" />
          </Reveal>
        ) : null}
      </div>
      <dl className={styles.details}>
        {details.map(([label, text], detail) => (
          <div
            key={detail}
            className={label === HOME_WORK_LABELS.outcome ? styles.outcome : undefined}
          >
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
        <div className={styles.evidence}>
          <dt>{HOME_WORK_LABELS.evidence}</dt>
          <dd>{evidence}</dd>
        </div>
      </dl>
      <span className={styles.go} aria-hidden="true">
        <svg viewBox="0 0 54 22" focusable="false">
          <path d="M2 2 L11 11 L2 20 M16 2 L25 11 L16 20 M30 2 L39 11 L30 20" />
        </svg>
      </span>
    </Reveal>
  );
};

export const HomeSelectedWork = () => {
  const views = homeWorkViews(CONTRIBUTION_SNAPSHOT);
  return (
    <section id="case-studies" aria-labelledby="case-studies-heading">
      <SectionHead
        title={HOMEPAGE_CASE_STUDIES_HEADING}
        titleId="case-studies-heading"
        lede={HOMEPAGE_CASE_STUDIES_LEDE}
      />
      <ol className={styles.list}>
        {views.map((view, index) => (
          <WorkRow key={view.project.id} view={view} index={index} />
        ))}
      </ol>
      <SectionFoot
        count={homepageCaseCount(views.length, getDedicatedCaseStudyProjects().length)}
        action={{ href: SELECTED_WORK_SECTION_CTA_HREF, label: SELECTED_WORK_SECTION_CTA_LABEL }}
      />
    </section>
  );
};
