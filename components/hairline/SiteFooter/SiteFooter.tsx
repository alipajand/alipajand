import { MotionToggle } from "components/hairline/MotionToggle/MotionToggle";
import styles from "components/hairline/SiteFooter/SiteFooter.module.css";
import { FOOTER_ARIA_LABEL } from "data/footer";
import { CANONICAL_URL, LOCATION, SITE_NAME } from "data/site";

interface SiteFooterProps {
  year?: number;
}

export const SiteFooter = ({ year = new Date().getFullYear() }: SiteFooterProps) => (
  <footer className={styles.foot} aria-label={FOOTER_ARIA_LABEL} data-site-chrome="">
    <span>{SITE_NAME}</span>
    <span>{LOCATION}</span>
    <span>
      <MotionToggle />
    </span>
    <span>
      {new URL(CANONICAL_URL).host} · {year}
    </span>
  </footer>
);
