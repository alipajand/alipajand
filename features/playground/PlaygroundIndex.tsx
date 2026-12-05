import Link from "next/link";

import { Chev } from "components/hairline/Icons/Icons";
import { LabHeader } from "components/lab/LabHeader";
import { playgroundBreadcrumbs } from "data/breadcrumbs";
import {
  PLAYGROUND_HEADING,
  PLAYGROUND_HOW,
  PLAYGROUND_HOW_HEADING,
  PLAYGROUND_LABS,
  PLAYGROUND_LABS_HEADING,
  PLAYGROUND_LEDE,
  PLAYGROUND_PAGE_LABEL,
} from "data/playground";
import styles from "features/playground/PlaygroundIndex.module.css";

export const PlaygroundIndex = () => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundBreadcrumbs()}
      overline={PLAYGROUND_PAGE_LABEL}
      title={PLAYGROUND_HEADING}
      lede={PLAYGROUND_LEDE}
    />
    <section aria-labelledby="labs-heading">
      <h2 id="labs-heading" className={styles.heading}>
        {PLAYGROUND_LABS_HEADING}
      </h2>
      <ul className={styles.labs}>
        {PLAYGROUND_LABS.map((lab) => (
          <li key={lab.slug} className={styles.lab}>
            <div className={styles.labHead}>
              <h3 className={styles.labTitle}>
                <Link href={lab.href}>
                  {lab.title}
                  <Chev />
                </Link>
              </h3>
            </div>
            <div className={styles.labBody}>
              <p>{lab.summary}</p>
              <ul className={styles.covers}>
                {lab.covers.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </section>
    <section aria-labelledby="how-heading">
      <h2 id="how-heading" className={styles.heading}>
        {PLAYGROUND_HOW_HEADING}
      </h2>
      <ul className={styles.how}>
        {PLAYGROUND_HOW.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </section>
  </main>
);
