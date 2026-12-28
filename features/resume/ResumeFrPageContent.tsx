import Link from "next/link";
import { Fragment, type ReactNode } from "react";

import { LinkButton } from "components/hairline/Button/Button";
import styles from "features/resume/Resume.module.css";
import { RESUME_PATH } from "data/resume";
import {
  RESUME_FR_CASE_STUDY_LABEL,
  RESUME_FR_ENGLISH_LINK_LABEL,
  RESUME_FR_HEADINGS,
  RESUME_FR_HEADLINE,
  RESUME_FR_INDEPENDENT,
  RESUME_FR_LANG,
  RESUME_FR_LOCATION,
  RESUME_FR_LOOKING_FOR,
  RESUME_FR_NOTE,
  RESUME_FR_PAGE_LABEL,
  RESUME_FR_PAGE_LINKS,
  RESUME_FR_PULL_LABEL,
  RESUME_FR_SUMMARY,
  RESUME_FR_UPDATED_PREFIX,
  resumeFrRelease,
} from "data/resumeFr";
import { SITE_NAME } from "data/site";
import type { ResumeFr } from "utils/resumeFr";

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

const Section = ({ id, title, children }: SectionProps) => (
  <section id={id} className={styles.section} aria-labelledby={`${id}-heading`}>
    <h2 id={`${id}-heading`} className={styles.sectionHeading}>
      {title}
    </h2>
    <div className={styles.sectionBody}>{children}</div>
  </section>
);

/** The page is French inside an English site shell, so the language is set on the main element. */
export const ResumeFrPageContent = ({ resume }: { resume: ResumeFr }) => (
  <main
    id="main-content"
    tabIndex={-1}
    lang={RESUME_FR_LANG}
    className={styles.page}
    data-print-document=""
  >
    <header className={styles.intro}>
      <div className={styles.introHead}>
        <p className={styles.overline}>
          <span>{RESUME_FR_PAGE_LABEL}</span>
          <span>
            {RESUME_FR_UPDATED_PREFIX} <time dateTime={resume.updated}>{resume.updatedLabel}</time>
          </span>
        </p>
        <h1 className={styles.name}>{SITE_NAME}</h1>
        <p className={styles.headline}>{RESUME_FR_HEADLINE}</p>
        <ul className={styles.contactLine}>
          <li>{RESUME_FR_LOCATION}</li>
          {resume.profiles.map((profile) => (
            <li key={profile.href}>
              <a href={profile.href} aria-label={`${profile.label}\u00a0: ${profile.value}`}>
                {profile.value}
              </a>
            </li>
          ))}
        </ul>
        <p className={styles.note}>{RESUME_FR_NOTE}</p>
        <div className={styles.actions} data-print="hide">
          <LinkButton href={RESUME_PATH} variant="outline" hrefLang="en">
            {RESUME_FR_ENGLISH_LINK_LABEL}
          </LinkButton>
        </div>
      </div>
    </header>

    <Section id="en-bref" title={RESUME_FR_HEADINGS.summary}>
      {RESUME_FR_SUMMARY.map((paragraph) => (
        <p key={paragraph} className={styles.lead}>
          {paragraph}
        </p>
      ))}
    </Section>

    <Section id="recherche" title={RESUME_FR_HEADINGS.lookingFor}>
      <p className={styles.entryText}>{RESUME_FR_LOOKING_FOR}</p>
    </Section>

    <Section id="experience" title={RESUME_FR_HEADINGS.experience}>
      <ol className={styles.entries}>
        {resume.roles.map((role) => (
          <li key={role.id} className={styles.entry}>
            <div className={styles.entryHead}>
              <h3 className={styles.entryTitle}>{role.organization}</h3>
              <p className={styles.entryMeta}>
                {role.role} · {role.period}
              </p>
            </div>
            <p className={styles.entryText}>{role.text}</p>
            {role.caseStudyHref ? (
              <p className={styles.entryLink} data-print="hide">
                <Link href={role.caseStudyHref} hrefLang="en">
                  {RESUME_FR_CASE_STUDY_LABEL}
                  {"\u00a0: "}
                  {role.organization}
                </Link>
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </Section>

    <Section id="projets" title={RESUME_FR_HEADINGS.independent}>
      <p className={styles.entryText}>{RESUME_FR_INDEPENDENT}</p>
      <ul className={styles.compact}>
        {resume.upstream.map((entry) => (
          <li key={entry.project}>
            <span className={styles.compactTitle}>{entry.project}</span>{" "}
            <span className={styles.compactText}>{entry.text}</span>{" "}
            {entry.pulls.map((pull) => (
              <Fragment key={pull.href}>
                <span className={styles.compactText}>
                  <a href={pull.href} hrefLang="en">
                    {`${RESUME_FR_PULL_LABEL} nº\u00a0${pull.number}`}
                  </a>
                  {pull.release ? `, ${resumeFrRelease(pull.release)}` : null}
                </span>{" "}
              </Fragment>
            ))}
          </li>
        ))}
      </ul>
    </Section>

    <Section id="formation" title={RESUME_FR_HEADINGS.education}>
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
    </Section>

    <Section id="liens" title={RESUME_FR_HEADINGS.links}>
      <ul className={styles.compact}>
        {RESUME_FR_PAGE_LINKS.map((link) => (
          <li key={link.href}>
            <Link href={link.href} hrefLang={link.lang}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  </main>
);
