import styles from "components/hairline/Skeleton/Skeleton.module.css";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { SKELETON_LOADING_LABEL } from "data/pageChrome";

export interface SkeletonProps {
  /** text: lines of copy, the last one shorter. block: a 16:9 media placeholder. */
  shape?: "text" | "block";
  lines?: number;
  /** What is loading, read once by screen readers instead of the shapes. */
  label?: string;
  className?: string;
}

/** Mark the loading region aria-busy and announce one description for all shapes. */
export const Skeleton = ({
  shape = "text",
  lines = 3,
  label = SKELETON_LOADING_LABEL,
  className,
}: SkeletonProps) => (
  <div className={[styles.skeleton, className ?? ""].join(" ").trim()}>
    <VisuallyHidden>{label}</VisuallyHidden>
    {shape === "block" ? (
      <span className={styles.block} aria-hidden="true" />
    ) : (
      Array.from({ length: Math.max(1, lines) }, (_, index) => (
        <span key={index} className={styles.line} aria-hidden="true" />
      ))
    )}
  </div>
);
