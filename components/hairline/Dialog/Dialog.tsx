"use client";

import { type ReactNode, type RefObject, useEffect, useRef } from "react";

import { Button } from "components/hairline/Button/Button";
import styles from "components/hairline/Dialog/Dialog.module.css";
import { DIALOG_CLOSE_LABEL } from "data/pageChrome";

export interface DialogProps {
  open: boolean;
  /** Called for every close: the close button, Escape, a backdrop click or `open` going false. */
  onClose: () => void;
  /** Accessible name of the dialog; also shown in the bar. */
  title: string;
  closeLabel?: string;
  /** modal: centred window. drawer: full-height panel against the inline end. */
  variant?: "modal" | "drawer";
  /** Modal width. md: up to 720px, for text and forms. wide: up to 1600px, for images. */
  size?: "md" | "wide";
  /** Where focus goes after closing. Defaults to whatever had focus when the dialog opened. */
  returnFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
  children: ReactNode;
}

/**
 * A modal dialog on native <dialog>.showModal(): the browser makes the page behind it inert,
 * traps focus, closes it on Escape and exposes dialog semantics. This component adds the title
 * bar and close button, closing on a backdrop click, scroll lock without layout shift, focus
 * restoration, and the enter and exit motion (CSS, off with reduced motion).
 */
export const Dialog = ({
  open,
  onClose,
  title,
  closeLabel = DIALOG_CLOSE_LABEL,
  variant = "modal",
  size = "md",
  returnFocusRef,
  className,
  children,
}: DialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      restoreRef.current =
        returnFocusRef?.current ??
        (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      const root = document.documentElement;
      root.style.setProperty("--scroll-lock-gap", `${window.innerWidth - root.clientWidth}px`);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, returnFocusRef]);

  const handleClose = () => {
    const target = returnFocusRef?.current ?? restoreRef.current;
    restoreRef.current = null;
    target?.focus({ preventScroll: true });
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className={[
        styles.dialog,
        variant === "drawer" ? styles.drawer : styles[size],
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={title}
      onClose={handleClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
    >
      <div className={styles.bar}>
        <span>{title}</span>
        <Button size="sm" className={styles.close} onClick={() => dialogRef.current?.close()}>
          {closeLabel}
        </Button>
      </div>
      {children}
    </dialog>
  );
};
