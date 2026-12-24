import { buttonClassName, LinkButton } from "components/hairline/Button/Button";
import { Chev } from "components/hairline/Icons/Icons";
import styles from "features/resume/Resume.module.css";
import { ResumeAnchor } from "features/resume/ResumeLinks";
import {
  RESUME_CONTACT_LINK_HREF,
  RESUME_CONTACT_LINK_LABEL,
  RESUME_GLANCE_HEADING,
  RESUME_GLANCE_LABELS,
  RESUME_PAGE_LABEL,
  RESUME_PDF_LINK_LABEL,
  RESUME_PDF_PATH,
  RESUME_UPDATED_PREFIX,
  resumePdfDetails,
} from "data/resume";
import { RESUME_FR_LANG, RESUME_FR_LINK_LABEL, RESUME_FR_PATH } from "data/resumeFr";
import { formatDate } from "utils/date";
import type { Resume } from "utils/resume";

interface ResumeIntroProps {
  resume: Resume;
  pdfSize: string | null;
}

export const ResumeIntro = ({ resume, pdfSize }: ResumeIntroProps) => (
  <header className={styles.intro}>
    <div className={styles.introHead}>
      <p className={styles.overline}>
        <span>{RESUME_PAGE_LABEL}</span>
        <span data-resume-updated="">
          {RESUME_UPDATED_PREFIX}{" "}
          <time dateTime={resume.updated}>{formatDate(resume.updated)}</time>
        </span>
      </p>
      <h1 className={styles.name}>{resume.name}</h1>
      <p className={styles.headline}>{resume.headline}</p>
      <ul className={styles.contactLine}>
        <li>{resume.location}</li>
        {resume.contact.map((entry) => (
          <li key={entry.label}>
            <a href={entry.href} aria-label={`${entry.label}: ${entry.printUrl}`}>
              {entry.printUrl}
            </a>
          </li>
        ))}
        <li>
          <a href={resume.site.href}>{resume.site.printUrl}</a>
        </li>
      </ul>
    </div>

    <section className={styles.glance} aria-labelledby="resume-glance">
      <h2 id="resume-glance" className={styles.glanceHeading}>
        {RESUME_GLANCE_HEADING}
      </h2>
      <div className={styles.glanceBody}>
        <dl className={styles.pairs}>
          <div>
            <dt>{RESUME_GLANCE_LABELS.availability}</dt>
            <dd>{resume.availability}</dd>
          </div>
          <div data-print="hide">
            <dt>{RESUME_GLANCE_LABELS.work}</dt>
            <dd>
              <ul className={styles.linkList}>
                {resume.strongestWork.map((entry) => (
                  <li key={entry.href}>
                    <ResumeAnchor link={entry}>
                      <strong>{entry.name}</strong> · {entry.title}
                      <Chev className={styles.linkChev} />
                    </ResumeAnchor>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
        <div className={styles.actions} data-print="hide">
          <a
            href={RESUME_PDF_PATH}
            className={buttonClassName({ variant: "solid" })}
            type="application/pdf"
            download=""
            data-resume-pdf=""
          >
            {RESUME_PDF_LINK_LABEL}
            <span className={styles.fileDetails}>({resumePdfDetails(pdfSize)})</span>
          </a>
          <LinkButton href={RESUME_CONTACT_LINK_HREF} variant="outline">
            {RESUME_CONTACT_LINK_LABEL}
          </LinkButton>
          <LinkButton
            href={RESUME_FR_PATH}
            variant="outline"
            lang={RESUME_FR_LANG}
            hrefLang={RESUME_FR_LANG}
          >
            {RESUME_FR_LINK_LABEL}
          </LinkButton>
        </div>
      </div>
    </section>
  </header>
);
