import { LitList } from "components/hairline/LitList/LitList";
import { SectionFoot, SectionHead } from "components/hairline/SectionHead/SectionHead";
import styles from "features/home/HomeExperience.module.css";
import { EXPERIENCE, EXPERIENCE_HEADING, experienceCount } from "data/experience";
import { HOME_EXPERIENCE_CTA } from "data/homepage";

const pad = (index: number) => String(index + 1).padStart(2, "0");

export const HomeExperience = () => (
  <section id="experience" aria-labelledby="experience-heading">
    <SectionHead title={EXPERIENCE_HEADING} titleId="experience-heading" />
    <LitList>
      {EXPERIENCE.map((entry, index) => (
        <li key={entry.id} className={styles.row}>
          <span className={styles.index} aria-hidden="true">
            [{pad(index)}]
          </span>
          <div>
            <h3 className={styles.title}>{entry.organization}</h3>
            <p className={styles.meta}>
              {entry.role} · {entry.period}
            </p>
          </div>
          <p className={styles.summary}>{entry.summary}</p>
        </li>
      ))}
    </LitList>
    <SectionFoot count={experienceCount(EXPERIENCE.length)} action={HOME_EXPERIENCE_CTA} />
  </section>
);
