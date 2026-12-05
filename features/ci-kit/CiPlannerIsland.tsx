"use client";

import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";

interface CiPlannerIslandProps {
  /** The server rendering of the default change, shown until the simulator loads. */
  children: ReactNode;
  loadFailed: string;
  noteClassName?: string;
}

/**
 * Loads the simulator only when the section is close to the viewport, or when a visitor reaches
 * it with the keyboard or pointer first, so the rest of the case study ships no simulator code.
 * If the chunk fails to load, the static rendering stays.
 */
export const CiPlannerIsland = ({ children, loadFailed, noteClassName }: CiPlannerIslandProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [Simulator, setSimulator] = useState<ComponentType | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let observer: IntersectionObserver | null = null;

    const stop = () => {
      observer?.disconnect();
      root.removeEventListener("focusin", load);
      root.removeEventListener("pointerenter", load);
    };
    function load() {
      stop();
      import("features/ci-kit/CiPlannerSimulator").then(
        (module) => {
          if (!cancelled) setSimulator(() => module.default);
        },
        () => {
          if (!cancelled) setFailed(true);
        }
      );
    }

    root.addEventListener("focusin", load);
    root.addEventListener("pointerenter", load);
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) load();
        },
        { rootMargin: "400px 0px" }
      );
      observer.observe(root);
    } else {
      load();
    }
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  return (
    <div ref={rootRef} data-simulator={Simulator ? "interactive" : failed ? "failed" : "static"}>
      {failed ? (
        <p className={noteClassName} role="note">
          {loadFailed}
        </p>
      ) : null}
      {Simulator ? <Simulator /> : children}
    </div>
  );
};
