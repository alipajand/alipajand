import type { DetailsHTMLAttributes, ReactNode } from "react";

import styles from "components/hairline/Disclosure/Disclosure.module.css";

export interface DisclosureProps extends Omit<
  DetailsHTMLAttributes<HTMLDetailsElement>,
  "children" | "title"
> {
  /** The always-visible label that toggles the content. */
  summary: ReactNode;
  /** Start open. Uncontrolled: the browser keeps the state, so it works without JavaScript. */
  defaultOpen?: boolean;
  /**
   * Shared name for an exclusive accordion: opening one closes the others with the same name
   * (native <details name>; browsers without support let several stay open).
   */
  group?: string;
  children: ReactNode;
}

/**
 * Show-and-hide content on native <details>/<summary>: keyboard, screen reader state and
 * find-in-page come from the browser, and it works before hydration and without JavaScript.
 */
export const Disclosure = ({
  summary,
  defaultOpen = false,
  group,
  className,
  children,
  ...props
}: DisclosureProps) => (
  <details
    {...props}
    name={group}
    open={defaultOpen || undefined}
    className={className ? `${styles.disclosure} ${className}` : styles.disclosure}
  >
    <summary className={styles.summary}>
      <span>{summary}</span>
      <span className={styles.icon} aria-hidden="true" />
    </summary>
    <div className={styles.body}>{children}</div>
  </details>
);
