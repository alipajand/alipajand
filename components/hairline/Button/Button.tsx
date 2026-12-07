import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";

import styles from "components/hairline/Button/Button.module.css";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { BUTTON_LOADING_LABEL } from "data/pageChrome";

export type ButtonVariant = "outline" | "solid" | "quiet";
export type ButtonSize = "sm" | "md";

interface ButtonStyleProps {
  /** outline: hairline box that inverts on hover. solid: the inverted fill. quiet: no box until hover. */
  variant?: ButtonVariant;
  /** sm: 24px tall, for toolbars and inline actions. md: 44px tall, for primary actions. */
  size?: ButtonSize;
  /** Stretch to the width of the container. */
  block?: boolean;
  className?: string;
  children: ReactNode;
}

export const buttonClassName = ({
  variant = "outline",
  size = "md",
  block = false,
  className,
}: Omit<ButtonStyleProps, "children">): string =>
  [styles.button, styles[variant], styles[size], block ? styles.block : "", className ?? ""]
    .filter(Boolean)
    .join(" ");

export interface ButtonProps
  extends
    ButtonStyleProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "disabled"> {
  /**
   * Unavailable, but still focusable and announced as dimmed (aria-disabled), so keyboard and
   * screen reader users can find it and learn why. Clicks are ignored.
   */
  disabled?: boolean;
  /** Work in progress: sets aria-busy, ignores clicks, and appends `loadingLabel` for screen readers. */
  loading?: boolean;
  loadingLabel?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** The kit's button. Defaults to type="button" so it never submits a form by accident. */
export const Button = ({
  variant,
  size,
  block,
  className,
  disabled = false,
  loading = false,
  loadingLabel = BUTTON_LOADING_LABEL,
  type = "button",
  onClick,
  children,
  ...props
}: ButtonProps) => {
  const inert = disabled || loading;
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (inert) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      {...props}
      type={type}
      className={buttonClassName({ variant, size, block, className })}
      aria-disabled={inert || undefined}
      aria-busy={loading || undefined}
      onClick={handleClick}
    >
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {children}
      {loading ? <VisuallyHidden>{` (${loadingLabel})`}</VisuallyHidden> : null}
    </button>
  );
};

export interface LinkButtonProps
  extends
    ButtonStyleProps,
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children" | "href"> {
  href: string;
  /** Opens in a new tab with rel="noopener noreferrer". Put the new-tab hint in the accessible name. */
  external?: boolean;
}

/** A link styled as a button. Internal paths use next/link; navigation stays a link. */
export const LinkButton = ({
  variant,
  size,
  block,
  className,
  href,
  external = false,
  children,
  ...props
}: LinkButtonProps) => {
  const classes = buttonClassName({ variant, size, block, className });
  if (external || /^(https?:|mailto:|tel:)/.test(href)) {
    return (
      <a
        {...props}
        href={href}
        className={classes}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  }
  return (
    <Link {...props} href={href} className={classes}>
      {children}
    </Link>
  );
};
