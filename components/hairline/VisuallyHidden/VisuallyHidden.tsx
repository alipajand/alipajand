import type { HTMLAttributes } from "react";

import styles from "components/hairline/styles/type.module.css";

export interface VisuallyHiddenProps extends HTMLAttributes<HTMLSpanElement> {
  /** Render a <div> for block content such as a live region that announces paragraphs. */
  as?: "span" | "div";
}

export const VisuallyHidden = ({ as: Tag = "span", className, ...props }: VisuallyHiddenProps) => (
  <Tag className={className ? `${styles.srOnly} ${className}` : styles.srOnly} {...props} />
);
