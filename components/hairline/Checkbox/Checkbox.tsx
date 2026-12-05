import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import styles from "components/hairline/Checkbox/Choice.module.css";

export interface CheckboxProps extends Omit<ComponentPropsWithRef<"input">, "type" | "children"> {
  /** The visible label; clicking it toggles the box. */
  label: ReactNode;
  /** Secondary text under the label, linked with aria-describedby. */
  description?: string;
}

/** A native checkbox; its label is part of the click target. */
export const Checkbox = ({
  label,
  description,
  id,
  className,
  "aria-describedby": ariaDescribedBy,
  ...props
}: CheckboxProps) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  return (
    <div className={[styles.choice, className ?? ""].join(" ").trim()}>
      <input
        {...props}
        id={inputId}
        type="checkbox"
        className={styles.input}
        aria-describedby={[descriptionId, ariaDescribedBy].filter(Boolean).join(" ") || undefined}
      />
      <span className={styles.text}>
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
        {description ? (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        ) : null}
      </span>
    </div>
  );
};
