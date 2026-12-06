import Link from "next/link";

import { MotionToggle } from "components/hairline/MotionToggle/MotionToggle";
import styles from "components/hairline/SiteFooter/SiteFooter.module.css";
import { FOOTER_ARIA_LABEL } from "data/footer";
import { PLAYGROUND_PAGE_LABEL, PLAYGROUND_PATH } from "data/playground";
import { RESUME_PAGE_LABEL, RESUME_PATH } from "data/resume";
import { CANONICAL_URL, LOCATION, SITE_NAME } from "data/site";

interface SiteFooterProps {
  year?: number;
}

export const SiteFooter = ({ year = new Date().getFullYear() }: SiteFooterProps) => (
  <footer className={styles.foot} aria-label={FOOTER_ARIA_LABEL} data-site-chrome="">
    <span>{SITE_NAME}</span>
    <span>{LOCATION}</span>
    <Link className={styles.link} href={RESUME_PATH}>
      {RESUME_PAGE_LABEL}
    </Link>
    <Link className={styles.link} href={PLAYGROUND_PATH}>
      {PLAYGROUND_PAGE_LABEL}
    </Link>
    <span>
      <MotionToggle />
    </span>
    <span>
      {new URL(CANONICAL_URL).host} · {year}
    </span>
  </footer>
);
