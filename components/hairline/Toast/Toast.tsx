"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import styles from "components/hairline/Toast/Toast.module.css";
import { TOAST_DISMISS_LABEL, TOAST_REGION_LABEL } from "data/pageChrome";

export type ToastTone = "info" | "success" | "error";

export interface ToastAction {
  label: string;
  onAction: () => void;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: ToastTone;
  /** Toasts with an action stay until dismissed, so there is time to use it. */
  action?: ToastAction;
  /** Milliseconds before it closes itself; null keeps it until dismissed. */
  duration?: number | null;
}

export const TOAST_TONE_LABELS: Record<ToastTone, string> = {
  info: "Note",
  success: "Done",
  error: "Problem",
};

export const DEFAULT_TOAST_DURATION = 6000;

interface ToastItemProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

const ToastItem = ({ toast, onDismiss }: ToastItemProps) => {
  const [held, setHeld] = useState(false);
  const duration = toast.action ? null : (toast.duration ?? DEFAULT_TOAST_DURATION);

  useEffect(() => {
    if (duration === null || held) return;
    const timer = setTimeout(() => onDismiss(toast.id), duration);
    return () => clearTimeout(timer);
  }, [duration, held, onDismiss, toast.id]);

  const tone = toast.tone ?? "info";
  return (
    <li
      className={styles.toast}
      data-tone={tone}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false);
      }}
    >
      <div>
        <span className={styles.tone}>{TOAST_TONE_LABELS[tone]}</span>
        <p className={styles.message}>{toast.message}</p>
      </div>
      <div className={styles.actions}>
        {toast.action ? (
          <Button
            size="sm"
            variant="solid"
            onClick={() => {
              toast.action?.onAction();
              onDismiss(toast.id);
            }}
          >
            {toast.action.label}
          </Button>
        ) : null}
        <Button size="sm" variant="quiet" onClick={() => onDismiss(toast.id)}>
          {TOAST_DISMISS_LABEL}
        </Button>
      </div>
    </li>
  );
};

export interface ToastRegionProps {
  toasts: readonly ToastMessage[];
  onDismiss: (id: string) => void;
  label?: string;
  /** fixed: the corner of the window. inline: in the flow, for previews and docs. */
  placement?: "fixed" | "inline";
}

/**
 * The region toasts appear in: a labelled, polite live region that is always in the page, so a
 * new toast is announced once without moving focus. Timers pause while a toast is hovered or
 * focused (WCAG 2.2.1).
 */
export const ToastRegion = ({
  toasts,
  onDismiss,
  label = TOAST_REGION_LABEL,
  placement = "fixed",
}: ToastRegionProps) => (
  <section
    className={placement === "inline" ? `${styles.region} ${styles.inline}` : styles.region}
    aria-label={label}
    data-toast-region={placement}
  >
    <div role="status" aria-live="polite">
      <ol className={styles.list}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </ol>
    </div>
  </section>
);

/** Local toast state for one region. */
export const useToasts = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const counter = useRef(0);
  const push = useCallback((toast: Omit<ToastMessage, "id">) => {
    counter.current += 1;
    const id = `toast-${counter.current}`;
    setToasts((current) => [...current, { ...toast, id }]);
    return id;
  }, []);
  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);
  const clear = useCallback(() => setToasts([]), []);
  return { toasts, push, dismiss, clear };
};
