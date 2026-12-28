import { Fragment, type ReactNode } from "react";

import { Chev } from "components/hairline/Icons/Icons";
import styles from "features/resume/Resume.module.css";
import { AddressLink, ResumeAnchor } from "features/resume/ResumeLinks";
import { LINKS } from "data/links";
import { EXTERNAL_LINK_NEW_TAB_HINT } from "data/pageChrome";
import {
  RESUME_CASE_STUDY_LINK_LABEL,
  RESUME_CONTACT_FORM_LABEL,
  RESUME_CONTACT_LINK_HREF,
  RESUME_HEADINGS,
  resumeRoleId,
  RESUME_OPEN_SOURCE_MORE_HREF,
  RESUME_OPEN_SOURCE_MORE_LABEL,
  RESUME_UPSTREAM_COUNTS,
  RESUME_WALKTHROUGHS_LEDE,
  resumePullAriaLabel,
  resumePullsLabel,
  resumeSnapshotNote,
  resumeWalkthroughLabel,
} from "data/resume";
import { formatDate, formatShortDate } from "utils/date";
import type { Resume, ResumeCaseStudyLink } from "utils/resume";

interface ResumeSectionProps {
  id: string;
  title: string;
  children: ReactNode;
  print?: "hide";
}

const ResumeSection = ({ id, title, children, print }: ResumeSectionProps) => (
  <section id={id} className={styles.section} aria-labelledby={`${id}-heading`} data-print={print}>
    <h2 id={`${id}-heading`} className={styles.sectionHeading}>
      {title}
    </h2>
    <div className={styles.sectionBody}>{children}</div>
  </section>
);

const CaseStudyLink = ({ link }: { link: ResumeCaseStudyLink }) => (
  <p className={styles.entryLink}>
    <AddressLink link={link}>
      {RESUME_CASE_STUDY_LINK_LABEL}: {link.title}
    </AddressLink>
  </p>
);

const upstreamCounts = (merged: number, open: number): string | null => {
  const parts = [
    merged > 0 ? RESUME_UPSTREAM_COUNTS.merged(merged) : null,
    open > 0 ? RESUME_UPSTREAM_COUNTS.open(open) : null,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return `${parts.join(", ")} ${RESUME_UPSTREAM_COUNTS.pullRequests(merged + open)}`;
};

export const ResumeSummary = ({ resume }: { resume: Resume }) => (
  <ResumeSection id="summary" title={RESUME_HEADINGS.summary}>
    {resume.summary.map((paragraph) => (
      <p key={paragraph} className={styles.lead}>
        {paragraph}
      </p>
    ))}
  </ResumeSection>
);

export const ResumeSpecialization = ({ resume }: { resume: Resume }) => (
  <ResumeSection id="specialization" title={RESUME_HEADINGS.specialization}>
    <dl className={styles.pairs}>
      {[resume.specialization, resume.complement].map((entry) => (
        <div key={entry.title}>
          <dt>{entry.title}</dt>
          <dd>{entry.depth}</dd>
        </div>
      ))}
    </dl>
  </ResumeSection>
);

export const ResumeCompetencies = ({ resume }: { resume: Resume }) => (
  <ResumeSection id="competencies" title={RESUME_HEADINGS.competencies}>
    <dl className={styles.pairs}>
      {resume.competencies.map((group) => (
        <div key={group.id}>
          <dt>{group.title}</dt>
          <dd>
            <ul className={styles.skills}>
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  </ResumeSection>
);

export const ResumeExperience = ({ resume }: { resume: Resume }) => (
  <ResumeSection id="experience" title={RESUME_HEADINGS.experience}>
    <ol className={styles.entries}>
      {resume.roles.map((role) => (
        <li key={role.id} id={resumeRoleId(role.id)} className={styles.entry}>
          <div className={styles.entryHead}>
            <h3 className={styles.entryTitle}>{role.organization}</h3>
            <p className={styles.entryMeta}>
              {role.role} · {role.period}
            </p>
          </div>
          {role.summary ? <p className={styles.entryText}>{role.summary}</p> : null}
          {role.bullets.length > 0 ? (
            <ul className={styles.bullets}>
              {role.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          ) : null}
          {role.caseStudy ? <CaseStudyLink link={role.caseStudy} /> : null}
        </li>
      ))}
    </ol>
  </ResumeSection>
);

export const ResumeAchievements = ({ resume }: { resume: Resume }) => (
  <ResumeSection id="achievements" title={RESUME_HEADINGS.achievements}>
    <ul className={styles.entries}>
      {resume.achievements.map((achievement) => (
        <li key={achievement.id} className={styles.entry}>
          <h3 className={styles.itemTitle}>
            {achievement.caseStudy.name} · {achievement.caseStudy.title}
          </h3>
          <p className={styles.entryText}>
            {achievement.text}{" "}
            <span className={styles.entryLink}>
              <AddressLink link={achievement.caseStudy}>{RESUME_CASE_STUDY_LINK_LABEL}</AddressLink>
            </span>
          </p>
        </li>
      ))}
    </ul>
  </ResumeSection>
);

export const ResumeIndependentProjects = ({ resume }: { resume: Resume }) => (
  <ResumeSection id="independent-projects" title={RESUME_HEADINGS.independent}>
    <ul className={styles.entries}>
      {resume.independent.map((project) => (
        <li key={project.id} className={styles.entry}>
          <div className={styles.entryHead}>
            <h3 className={styles.itemTitle}>{project.name}</h3>
            <p className={styles.entryMeta}>{project.role}</p>
          </div>
          <p className={styles.entryText}>
            {project.context} {project.outcome}
          </p>
          {project.live || project.caseStudy ? (
            <p className={`${styles.entryLink} ${styles.linkRow}`}>
              {project.live ? <AddressLink link={project.live} /> : null}
              {project.live && project.caseStudy ? (
                <span className={styles.linkSep} aria-hidden="true">
                  ·
                </span>
              ) : null}
              {project.caseStudy ? (
                <AddressLink link={project.caseStudy}>
                  {RESUME_CASE_STUDY_LINK_LABEL}: {project.caseStudy.title}
                </AddressLink>
              ) : null}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  </ResumeSection>
);

export const ResumeOpenSource = ({ resume }: { resume: Resume }) => (
  <ResumeSection id="open-source" title={RESUME_HEADINGS.openSource}>
    <h3 className={styles.subheading}>{RESUME_HEADINGS.maintained}</h3>
    <ul className={styles.compact}>
      {resume.maintained.map((project) => (
        <li key={project.title}>
          <ResumeAnchor link={project.repository} className={styles.compactTitle}>
            {project.title}
          </ResumeAnchor>
          {project.release ? (
            <span className={styles.compactMeta}>
              {" "}
              {project.release.tag} · {formatShortDate(project.release.date)}
            </span>
          ) : null}{" "}
          <span className={styles.compactText}>{project.summary}</span>
        </li>
      ))}
    </ul>
    <h3 className={styles.subheading}>{RESUME_HEADINGS.upstream}</h3>
    <ul className={styles.compact}>
      {resume.upstream.map((project) => {
        // Skipped when the highlight already links to every pull request.
        const linked = project.highlight?.pulls.length ?? 0;
        const counts =
          project.merged + project.open > linked
            ? upstreamCounts(project.merged, project.open)
            : null;
        return (
          <li key={project.title}>
            <ResumeAnchor link={project.repository} className={styles.compactTitle}>
              {project.title}
            </ResumeAnchor>
            <span className={styles.compactMeta}> {project.role}</span>
            {counts ? (
              <>
                {" "}
                <span className={styles.compactText}>{counts}</span>
              </>
            ) : null}
            {project.highlight ? (
              <>
                {" "}
                <span className={styles.compactText}>
                  {project.highlight.text} {resumePullsLabel(project.highlight.pulls)}{" "}
                  {project.highlight.pulls.map(({ link, release }, index) => (
                    <Fragment key={link.href}>
                      {index > 0 ? ", " : null}
                      <a
                        href={link.href}
                        aria-label={resumePullAriaLabel(project.title, link.label)}
                      >
                        {link.label}
                      </a>
                      {release ? ` in ${release}` : null}
                    </Fragment>
                  ))}
                </span>
              </>
            ) : null}
          </li>
        );
      })}
    </ul>
    <p className={styles.note}>
      {resumeSnapshotNote(formatDate(resume.openSourceAsOf))}{" "}
      <span className={styles.screenOnly}>
        <ResumeAnchor
          link={{ label: RESUME_OPEN_SOURCE_MORE_LABEL, href: RESUME_OPEN_SOURCE_MORE_HREF }}
        />
      </span>
    </p>
  </ResumeSection>
);

export const ResumeEducation = ({ resume }: { resume: Resume }) => (
  <ResumeSection id="education" title={RESUME_HEADINGS.education}>
    <ul className={styles.compact}>
      {resume.education.map((entry) => (
        <li key={entry.id}>
          <span className={styles.compactTitle}>{entry.degree}</span>{" "}
          <span className={styles.compactText}>
            {entry.institution} · {entry.period}
          </span>
        </li>
      ))}
    </ul>
  </ResumeSection>
);

export const ResumeWalkthroughs = ({ resume }: { resume: Resume }) => (
  <ResumeSection id="walkthroughs" title={RESUME_HEADINGS.walkthroughs} print="hide">
    <p className={styles.sectionLede}>{RESUME_WALKTHROUGHS_LEDE}</p>
    <dl className={styles.pairs}>
      {resume.walkthroughs.map((theme) => (
        <div key={theme.id}>
          <dt>{theme.title}</dt>
          <dd>
            <ul className={styles.linkList}>
              {theme.items.map((item) => (
                <li key={item.href}>
                  <ResumeAnchor link={item}>
                    {resumeWalkthroughLabel(item.name)}
                    <Chev className={styles.linkChev} />
                  </ResumeAnchor>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  </ResumeSection>
);

export const ResumeContact = () => (
  <ResumeSection id="contact" title={RESUME_HEADINGS.contact} print="hide">
    <ul className={styles.compact}>
      {LINKS.map((link) => {
        const external = link.href.startsWith("https://");
        return (
          <li key={link.label}>
            <a
              href={link.href}
              {...(external
                ? {
                    target: "_blank",
                    rel: "noopener noreferrer",
                    "aria-label": `${link.label}: ${link.value}${EXTERNAL_LINK_NEW_TAB_HINT}`,
                  }
                : {})}
            >
              {link.value}
            </a>
          </li>
        );
      })}
    </ul>
    <p className={styles.entryLink}>
      <ResumeAnchor link={{ label: RESUME_CONTACT_FORM_LABEL, href: RESUME_CONTACT_LINK_HREF }} />
    </p>
  </ResumeSection>
);
