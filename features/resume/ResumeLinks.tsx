import Link from "next/link";
import type { ReactNode } from "react";

import styles from "features/resume/Resume.module.css";
import { absoluteUrl, type ResumeLink } from "utils/resume";

interface ResumeAnchorProps {
  link: Pick<ResumeLink, "href" | "label">;
  children?: ReactNode;
  className?: string;
}

export const ResumeAnchor = ({ link, children, className }: ResumeAnchorProps) =>
  link.href.startsWith("/") ? (
    <Link href={link.href} className={className}>
      {children ?? link.label}
    </Link>
  ) : (
    <a href={link.href} className={className}>
      {children ?? link.label}
    </a>
  );

/**
 * A link that reads as its label on screen and as its address on paper, where it can't be
 * clicked. The printed copy carries the absolute address: Chromium resolves a relative href
 * against the page it prints, which would point the PDF at whatever server rendered it.
 */
export const AddressLink = ({ link, children }: { link: ResumeLink; children?: ReactNode }) => (
  <>
    <ResumeAnchor link={link} className={styles.screenOnly}>
      {children ?? link.label}
    </ResumeAnchor>
    <a href={absoluteUrl(link.href)} className={styles.printOnly}>
      {link.printUrl}
    </a>
  </>
);
