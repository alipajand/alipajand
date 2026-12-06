import type { ReactNode } from "react";

import styles from "components/lab/Lab.module.css";
import { LabSectionNav } from "components/lab/LabSectionNav";
import { LAB_SECTION_NAV_LABEL, type LabNavItem } from "data/playground";

interface LabLayoutProps {
  nav: readonly LabNavItem[];
  navLabel?: string;
  children: ReactNode;
}

/** Section navigation beside the lab's content; the navigation moves above it on narrow screens. */
export const LabLayout = ({ nav, navLabel = LAB_SECTION_NAV_LABEL, children }: LabLayoutProps) => (
  <div className={styles.layout}>
    <div className={styles.sidebar}>
      <LabSectionNav label={navLabel} items={nav} />
    </div>
    <div className={styles.main}>{children}</div>
  </div>
);

interface LabSectionProps {
  id: string;
  title: string;
  lede?: readonly string[];
  children: ReactNode;
}

export const LabSection = ({ id, title, lede, children }: LabSectionProps) => (
  <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
    <div className={styles.sectionHead}>
      <h2 id={`${id}-title`} className={styles.sectionTitle}>
        {title}
      </h2>
      {lede?.length ? (
        <div className={styles.sectionLede}>
          {lede.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      ) : null}
    </div>
    <div className={styles.sectionBody}>{children}</div>
  </section>
);
