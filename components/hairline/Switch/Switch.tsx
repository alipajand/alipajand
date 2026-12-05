import { type ComponentPropsWithRef, useId } from "react";

import styles from "components/hairline/Switch/Switch.module.css";

export interface SwitchProps extends Omit<
  ComponentPropsWithRef<"input">,
  "type" | "role" | "children"
> {
  /** Names the setting, not the state: "Email notifications", never "On". */
  label: string;
  /** What turning it on does, linked with aria-describedby. */
  description?: string;
}

/**
 * An on/off setting that applies immediately. It is a native checkbox with role="switch", so it
 * submits with a form and works before hydration; screen readers announce "on" or "off".
 */
export const Switch = ({
  label,
  description,
  id,
  className,
  "aria-describedby": ariaDescribedBy,
  ...props
}: SwitchProps) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  return (
    <div className={[styles.switch, className ?? ""].join(" ").trim()}>
      <span className={styles.control}>
        <input
          {...props}
          id={inputId}
          type="checkbox"
          role="switch"
          className={styles.input}
          aria-describedby={[descriptionId, ariaDescribedBy].filter(Boolean).join(" ") || undefined}
        />
        <span className={styles.track} aria-hidden="true" />
      </span>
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
