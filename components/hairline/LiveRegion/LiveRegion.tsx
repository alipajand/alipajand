"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";

export interface LiveRegionProps {
  children: ReactNode;
  /** Keeps the region for screen readers only. */
  visuallyHidden?: boolean;
  className?: string;
}

/**
 * A polite status region. Render it before anything changes: screen readers only announce
 * updates to a region that was already in the page.
 */
export const LiveRegion = ({ children, visuallyHidden = false, className }: LiveRegionProps) =>
  visuallyHidden ? (
    <VisuallyHidden as="div" role="status" className={className}>
      {children}
    </VisuallyHidden>
  ) : (
    <div role="status" className={className}>
      {children}
    </div>
  );

/**
 * One message at a time for a LiveRegion. Announcing the same text twice clears the region for
 * a frame first, so a repeated "Copied" is spoken again.
 */
export const useAnnouncer = (): [string, (message: string) => void] => {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );
  const announce = useCallback((next: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage("");
    timer.current = setTimeout(() => setMessage(next), 50);
  }, []);
  return [message, announce];
};
