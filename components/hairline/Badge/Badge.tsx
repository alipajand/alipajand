import type { HTMLAttributes, ReactNode } from "react";

import styles from "components/hairline/Badge/Badge.module.css";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { EVIDENCE_DESCRIPTIONS, EVIDENCE_LABELS, type EvidenceKind } from "data/evidence";

export type BadgeVariant = "outline" | "solid" | "chip";

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** outline: mono label in a hairline box. solid: inverted. chip: sentence-case pill, as in stack lists. */
  variant?: BadgeVariant;
  children: ReactNode;
}

/** A short, non-interactive label. Use Button for anything that acts. */
export const Badge = ({ variant = "outline", className, children, ...props }: BadgeProps) => (
  <span
    {...props}
    className={[styles.badge, variant === "outline" ? "" : styles[variant], className ?? ""]
      .filter(Boolean)
      .join(" ")}
  >
    {children}
  </span>
);

export interface EvidenceBadgeProps extends Omit<BadgeProps, "children" | "variant"> {
  kind: EvidenceKind;
  /** Where the figure comes from or how it was produced, read out after the label. */
  source?: string;
}

/**
 * Labels how a figure was produced: measured, reported, simulated or illustrative. The kind is
 * spelled out and marked with its own shape; the full meaning is available to screen readers.
 */
export const EvidenceBadge = ({ kind, source, ...props }: EvidenceBadgeProps) => (
  <Badge {...props} data-evidence={kind}>
    <span className={styles.mark} data-kind={kind} aria-hidden="true" />
    {EVIDENCE_LABELS[kind]}
    <VisuallyHidden>
      {`: ${EVIDENCE_DESCRIPTIONS[kind]}${source ? ` Source: ${source}` : ""}`}
    </VisuallyHidden>
  </Badge>
);
