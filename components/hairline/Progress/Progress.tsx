import { useId } from "react";

import styles from "components/hairline/Progress/Progress.module.css";

export interface ProgressProps {
  label: string;
  /** Leave out for work of unknown length: the bar becomes indeterminate. */
  value?: number;
  max?: number;
  /** Shows the percentage beside the label. */
  showValue?: boolean;
  className?: string;
}

/** A native <progress> with a visible label; screen readers read the value as a percentage. */
export const Progress = ({
  label,
  value,
  max = 100,
  showValue = true,
  className,
}: ProgressProps) => {
  const id = useId();
  const clamped = value === undefined ? undefined : Math.min(Math.max(value, 0), max);
  const percent = clamped === undefined ? null : Math.round((clamped / max) * 100);
  return (
    <div className={[styles.progress, className ?? ""].join(" ").trim()}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {showValue && percent !== null ? (
        <span className={styles.value} aria-hidden="true">
          {percent}%
        </span>
      ) : null}
      <progress id={id} className={styles.bar} value={clamped} max={max} />
    </div>
  );
};
