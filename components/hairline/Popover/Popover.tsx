import { type CSSProperties, type ReactNode, useId } from "react";

import {
  type ButtonSize,
  buttonClassName,
  type ButtonVariant,
} from "components/hairline/Button/Button";
import styles from "components/hairline/Popover/Popover.module.css";

export interface PopoverProps {
  /** Text of the button that opens it. */
  trigger: string;
  /** Heading inside the popover; also its accessible name. */
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const anchorName = (id: string) => `--popover-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;

/**
 * Non-modal content on the native popover attribute: the button toggles it with no script,
 * Escape and a click outside close it, and focus returns to the button. It sits next to the
 * button where CSS anchor positioning is supported.
 */
export const Popover = ({
  trigger,
  title,
  variant = "outline",
  size = "md",
  children,
}: PopoverProps) => {
  const id = useId();
  const popoverId = `${id}-popover`;
  const anchor = { "--popover-anchor": anchorName(id) } as CSSProperties;
  return (
    <>
      <button
        type="button"
        className={`${buttonClassName({ variant, size })} ${styles.trigger}`}
        style={anchor}
        popoverTarget={popoverId}
      >
        {trigger}
      </button>
      <div
        id={popoverId}
        popover="auto"
        role="dialog"
        aria-labelledby={`${id}-title`}
        className={styles.popover}
        style={anchor}
      >
        <p id={`${id}-title`} className={styles.title}>
          {title}
        </p>
        {children}
      </div>
    </>
  );
};
