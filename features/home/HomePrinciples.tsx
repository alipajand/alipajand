import Link from "next/link";

import { Band } from "components/hairline/Band/Band";
import { BandChevrons } from "components/hairline/Band/BandChevrons";
import { Chev } from "components/hairline/Icons/Icons";
import { Reveal } from "components/hairline/Reveal/Reveal";
import styles from "features/home/HomePrinciples.module.css";
import { ENGINEERING_PRINCIPLES_SECTIONS } from "data/engineeringPrinciples";
import {
  HOME_PRINCIPLES_CTA,
  HOME_PRINCIPLES_EYEBROW,
  HOME_PRINCIPLES_HEADING,
  HOME_PRINCIPLES_LEDE,
} from "data/homepage";

const pad = (index: number) => String(index + 1).padStart(2, "0");

export const HomePrinciples = () => (
  <Band id="principles" aria-labelledby="principles-heading">
    <div className={styles.principles}>
      <div className={styles.side}>
        <span className={styles.eyebrow}>{HOME_PRINCIPLES_EYEBROW}</span>
        <h2 id="principles-heading" className={styles.title}>
          {HOME_PRINCIPLES_HEADING}
        </h2>
        <p className={styles.lede}>{HOME_PRINCIPLES_LEDE}</p>
        <Link className={styles.action} href={HOME_PRINCIPLES_CTA.href}>
          {HOME_PRINCIPLES_CTA.label}
          <Chev />
        </Link>
      </div>
      <div>
        <ol className={styles.list}>
          {ENGINEERING_PRINCIPLES_SECTIONS.map((principle, index) => (
            <Reveal as="li" kind="rise" index={index % 2} key={index} className={styles.cell}>
              <Link href={`${HOME_PRINCIPLES_CTA.href}#${principle.id}`}>
                <span className={styles.index} aria-hidden="true">
                  [ {pad(index)} ]
                </span>
                {principle.title}
              </Link>
            </Reveal>
          ))}
        </ol>
        <BandChevrons count={10} />
      </div>
    </div>
  </Band>
);
