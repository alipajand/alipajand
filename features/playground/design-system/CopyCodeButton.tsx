"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { LiveRegion, useAnnouncer } from "components/hairline/LiveRegion/LiveRegion";
import {
  COPY_CODE_DONE,
  COPY_CODE_LABEL,
  COPY_CODE_SELECTED,
  copyCodeAnnouncement,
  copyCodeSelectedAnnouncement,
} from "data/designSystem/lab";

const RESET_MS = 1600;

interface CopyCodeButtonProps {
  /** Component name, for the announcement. */
  name: string;
  code: string;
  /** The element holding the code, selected when the clipboard is unavailable. */
  targetId: string;
}

/**
 * Copies with the async clipboard API. Where that is missing or refused (an insecure context,
 * a denied permission), it selects the code instead and says how to copy it.
 */
export const CopyCodeButton = ({ name, code, targetId }: CopyCodeButtonProps) => {
  const [state, setState] = useState<"idle" | "copied" | "selected">("idle");
  const [message, announce] = useAnnouncer();
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const finish = (next: "copied" | "selected") => {
    setState(next);
    announce(next === "copied" ? copyCodeAnnouncement(name) : copyCodeSelectedAnnouncement(name));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), RESET_MS);
  };

  const select = () => {
    const target = document.getElementById(targetId);
    const selection = window.getSelection();
    if (target && selection) {
      const range = document.createRange();
      range.selectNodeContents(target);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    finish("selected");
  };

  const onClick = () => {
    if (!navigator.clipboard?.writeText) {
      select();
      return;
    }
    navigator.clipboard.writeText(code).then(() => finish("copied"), select);
  };

  return (
    <>
      <Button size="sm" onClick={onClick}>
        {state === "copied"
          ? COPY_CODE_DONE
          : state === "selected"
            ? COPY_CODE_SELECTED
            : COPY_CODE_LABEL}
      </Button>
      <LiveRegion visuallyHidden>{message}</LiveRegion>
    </>
  );
};
