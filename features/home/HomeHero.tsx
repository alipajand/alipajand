import Link from "next/link";
import type { CSSProperties } from "react";

import { Chev } from "components/hairline/Icons/Icons";
import { ProfileLinks } from "components/hairline/ProfileLinks/ProfileLinks";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { StrataCanvas } from "features/home/StrataCanvas";
import styles from "features/home/HomeHero.module.css";
import {
  HOME_STRATA_CAPTION,
  HOME_STRATA_DEPTH_LABEL,
  HOMEPAGE_HERO_FOCUS,
  HOMEPAGE_HERO_INTRO,
  HOMEPAGE_HERO_LOCATION,
  HOMEPAGE_HERO_PRIMARY_CTA_HREF,
  HOMEPAGE_HERO_PRIMARY_CTA_LABEL,
  HOMEPAGE_HERO_RESUME_CTA_HREF,
  HOMEPAGE_HERO_RESUME_CTA_LABEL,
  HOMEPAGE_HERO_ROLE,
  HOMEPAGE_HERO_SECONDARY_CTA_HREF,
  HOMEPAGE_HERO_SECONDARY_CTA_LABEL,
  HOMEPAGE_HERO_STACK,
  HOMEPAGE_PROOF_ARIA_LABEL,
} from "data/homepage";
import { HERO_PROOF_ROW, HERO_SECTION_ARIA_LABEL } from "data/site";
import { homeStrataLayers } from "utils/homepage";

const ROLE_WORDS = HOMEPAGE_HERO_ROLE.split(" ");

/**
 * Each word rises out of its own clipped box. The words are hidden from assistive technology and
 * the heading is read from one unbroken copy, so the split never changes what is announced.
 */
const MaskedWords = ({ words, offset = 0 }: { words: readonly string[]; offset?: number }) => (
  <span aria-hidden="true">
    {words.map((word, index) => (
      <span key={index}>
        {index > 0 ? " " : null}
        <span className={styles.mask}>
          <span className={styles.word} style={{ "--word": offset + index } as CSSProperties}>
            {word}
          </span>
        </span>
      </span>
    ))}
  </span>
);

export const HomeHero = () => (
  <>
    <section id="hero" className={styles.hero} aria-label={HERO_SECTION_ARIA_LABEL}>
      <div className={styles.copy}>
        <p className={styles.eyebrow}>
          <span>{HOMEPAGE_HERO_LOCATION}</span>
          <span>{HOMEPAGE_HERO_STACK}</span>
        </p>
        <h1 className={styles.role}>
          <VisuallyHidden>{HOMEPAGE_HERO_ROLE}</VisuallyHidden>
          <MaskedWords words={ROLE_WORDS} />
        </h1>
        <p className={styles.focus}>
          <VisuallyHidden>{HOMEPAGE_HERO_FOCUS.join(", ")}</VisuallyHidden>
          <span aria-hidden="true" className={styles.mask}>
            <span className={styles.word} style={{ "--word": ROLE_WORDS.length } as CSSProperties}>
              {HOMEPAGE_HERO_FOCUS.join(" · ")}
            </span>
          </span>
        </p>
        <p className={styles.body}>{HOMEPAGE_HERO_INTRO}</p>
        <ProfileLinks />
        <div className={styles.ctas}>
          <Link href={HOMEPAGE_HERO_PRIMARY_CTA_HREF}>
            {HOMEPAGE_HERO_PRIMARY_CTA_LABEL}
            <Chev />
          </Link>
          <Link href={HOMEPAGE_HERO_RESUME_CTA_HREF}>
            {HOMEPAGE_HERO_RESUME_CTA_LABEL}
            <Chev />
          </Link>
          <Link href={HOMEPAGE_HERO_SECONDARY_CTA_HREF}>
            {HOMEPAGE_HERO_SECONDARY_CTA_LABEL}
            <Chev />
          </Link>
        </div>
      </div>
      <StrataCanvas
        layers={homeStrataLayers()}
        caption={HOME_STRATA_CAPTION}
        depthLabel={HOME_STRATA_DEPTH_LABEL}
      />
    </section>

    <dl className={styles.proof} aria-label={HOMEPAGE_PROOF_ARIA_LABEL}>
      {HERO_PROOF_ROW.map((proof) => (
        <div key={proof.value}>
          <dt>{proof.value}</dt>
          <dd>{proof.label}</dd>
        </div>
      ))}
    </dl>
  </>
);
