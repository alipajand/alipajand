import Link from "next/link";

import styles from "features/writing/WritingPostEndMatter.module.css";
import { WRITING_RELATED_GROUPS, WRITING_RELATED_HEADING } from "data/writing";
import { hasRelated, type PostRelated } from "utils/postRelated";

const GROUP_ORDER = ["caseStudies", "contributions", "experiments", "posts"] as const;

export const WritingPostRelated = ({ related }: { related: PostRelated }) =>
  hasRelated(related) ? (
    <section className={styles.section} aria-labelledby="related-title">
      <div className={styles.head}>
        <h2 id="related-title" className={styles.title}>
          {WRITING_RELATED_HEADING}
        </h2>
      </div>
      <div className={styles.groups}>
        {GROUP_ORDER.filter((group) => related[group].length > 0).map((group) => (
          <section key={group} className={styles.group} aria-labelledby={`related-${group}`}>
            <h3 id={`related-${group}`}>{WRITING_RELATED_GROUPS[group]}</h3>
            <ul className={styles.list}>
              {related[group].map((link) => (
                <li key={link.href}>
                  <Link className={styles.link} href={link.href}>
                    {link.label}
                  </Link>
                  {link.meta ? <span className={styles.host}>{link.meta}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  ) : null;
