import type { ReactNode } from "react";

import styles from "components/hairline/Field/Field.module.css";
import { FIELD_OPTIONAL_MARKER, FIELD_REQUIRED_MARKER } from "data/pageChrome";

export type FieldSize = "sm" | "md";

export interface FieldOwnProps {
  /** Visible label; it is also the control's accessible name. */
  label: string;
  /** Keeps the label for screen readers only. Use when a heading or legend already names it. */
  hideLabel?: boolean;
  /** Help text under the control, linked with aria-describedby. */
  hint?: string;
  /** Error text. Marks the control aria-invalid and links the message after the hint. */
  error?: string;
  /** Spells out "(optional)" after the label; required fields say "(required)". */
  showOptional?: boolean;
  /** sm: 32px controls for toolbars and dense tables. md: 44px controls. */
  size?: FieldSize;
}

export interface FieldIds {
  controlId: string;
  hintId?: string;
  errorId?: string;
}

export const fieldIds = (id: string, hint?: string, error?: string): FieldIds => ({
  controlId: id,
  hintId: hint ? `${id}-hint` : undefined,
  errorId: error ? `${id}-error` : undefined,
});

/** Hint, then error, then anything the caller already described the control with. */
export const describedBy = (ids: FieldIds, extra?: string): string | undefined =>
  [ids.hintId, ids.errorId, extra].filter(Boolean).join(" ") || undefined;

interface FieldProps extends FieldOwnProps {
  ids: FieldIds;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

/** Label, control, hint and error in a fixed order, wired by id. Used by TextField and Select. */
export const Field = ({
  ids,
  label,
  hideLabel = false,
  hint,
  error,
  required = false,
  showOptional = false,
  size = "md",
  className,
  children,
}: FieldProps) => (
  <div
    className={[styles.field, size === "sm" ? styles.sm : "", className ?? ""]
      .filter(Boolean)
      .join(" ")}
  >
    <label htmlFor={ids.controlId} className={hideLabel ? styles.hiddenLabel : styles.label}>
      {label}
      {required ? <span className={styles.marker}> {FIELD_REQUIRED_MARKER}</span> : null}
      {!required && showOptional ? (
        <span className={styles.marker}> {FIELD_OPTIONAL_MARKER}</span>
      ) : null}
    </label>
    {children}
    {hint ? (
      <p id={ids.hintId} className={styles.hint}>
        {hint}
      </p>
    ) : null}
    {error ? (
      <p id={ids.errorId} className={styles.error}>
        {error}
      </p>
    ) : null}
  </div>
);

export const fieldControlClassName = styles.control;
