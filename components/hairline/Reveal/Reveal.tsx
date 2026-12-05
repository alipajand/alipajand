import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

import styles from "components/hairline/Reveal/Reveal.module.css";

export type RevealKind = "enter" | "rise" | "heading" | "image";

export interface RevealProps extends HTMLAttributes<HTMLElement> {
  /**
   * enter: once on page load (page entrance). rise: as it scrolls into view (staggered lists and
   * sections). heading: a section heading wiping up from its baseline. image: a frame opening
   * as it scrolls in.
   */
  kind: RevealKind;
  /** Position among siblings; later items start slightly later. Capped at 8. */
  index?: number;
  as?: "div" | "section" | "header" | "li" | "span" | "figure" | "p";
  children: ReactNode;
}

/**
 * Wraps content in one of the reveal primitives. Server-rendered and CSS-only: the content is
 * visible without JavaScript, with reduced motion, and in browsers without scroll-driven
 * animations, where it simply appears.
 */
export const Reveal = ({
  kind,
  index = 0,
  as: Tag = "div",
  className,
  style,
  children,
  ...props
}: RevealProps) => (
  <Tag
    {...props}
    data-reveal={kind}
    className={[styles.reveal, styles[kind], className ?? ""].filter(Boolean).join(" ")}
    style={{ ...style, "--reveal-index": index } as CSSProperties}
  >
    {children}
  </Tag>
);
