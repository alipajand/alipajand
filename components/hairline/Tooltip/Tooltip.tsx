"use client";

import {
  cloneElement,
  type FocusEvent,
  type ReactElement,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import styles from "components/hairline/Tooltip/Tooltip.module.css";

export interface TooltipProps {
  /** Supplementary text. Never put the only copy of essential information here. */
  content: string;
  /** One focusable element: a button or a link. It gets aria-describedby pointing at the text. */
  children: ReactElement<{ "aria-describedby"?: string }>;
  placement?: "top" | "bottom";
  /** Wait before showing on pointer hover, in ms. Focus shows it at once. */
  delay?: number;
}

/**
 * A short description shown on hover and on keyboard focus. Escape hides it without moving
 * focus, the pointer can move onto the text, and it stays until the pointer or focus leaves
 * (WCAG 1.4.13). The text is always in the DOM, so screen readers get it as the description.
 */
export const Tooltip = ({ content, children, placement = "top", delay = 300 }: TooltipProps) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clear, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const describedBy = [children.props["aria-describedby"], id].filter(Boolean).join(" ");

  return (
    <span
      className={styles.anchor}
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return;
        clear();
        timer.current = setTimeout(() => setOpen(true), delay);
      }}
      onPointerLeave={() => {
        clear();
        setOpen(false);
      }}
      onFocus={() => setOpen(true)}
      onBlur={(event: FocusEvent<HTMLSpanElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      {cloneElement(children, { "aria-describedby": describedBy })}
      <span
        id={id}
        role="tooltip"
        className={`${styles.tooltip} ${styles[placement]}`}
        hidden={!open}
      >
        {content}
      </span>
    </span>
  );
};
