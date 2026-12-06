"use client";

import { Component, type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";

export type IslandState = "static" | "interactive" | "failed";

export interface LazyIslandProps<P extends object> {
  /** A dynamic import of the interactive version; called once. */
  load: () => Promise<{ default: ComponentType<P> }>;
  props?: P;
  /** The server rendering, shown until the interactive version arrives and if it fails. */
  children: ReactNode;
  failedMessage: string;
  noteClassName?: string;
  /** How close to the viewport the island starts loading. */
  rootMargin?: string;
}

class IslandBoundary extends Component<{ onError: () => void; children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Swaps server-rendered content for its interactive version once the visitor is near it: when
 * it comes within `rootMargin` of the viewport, or on focus or pointer entry if that comes
 * first. Until then the page ships none of the island's code. If the chunk fails to load, or
 * the interactive version throws while rendering, the static rendering comes back with a note.
 */
export const LazyIsland = <P extends object>({
  load,
  props,
  children,
  failedMessage,
  noteClassName,
  rootMargin = "400px 0px",
}: LazyIslandProps<P>) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const loadRef = useRef(load);
  const [Island, setIsland] = useState<ComponentType<P> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let observer: IntersectionObserver | null = null;

    const stop = () => {
      observer?.disconnect();
      root.removeEventListener("focusin", start);
      root.removeEventListener("pointerenter", start);
    };
    function start() {
      stop();
      loadRef.current().then(
        (module) => {
          if (!cancelled) setIsland(() => module.default);
        },
        () => {
          if (!cancelled) setFailed(true);
        }
      );
    }

    root.addEventListener("focusin", start);
    root.addEventListener("pointerenter", start);
    if (typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) start();
        },
        { rootMargin }
      );
      observer.observe(root);
    } else {
      start();
    }
    return () => {
      cancelled = true;
      stop();
    };
  }, [rootMargin]);

  const fail = () => {
    setIsland(null);
    setFailed(true);
  };

  const state: IslandState = Island ? "interactive" : failed ? "failed" : "static";
  return (
    <div ref={rootRef} data-island={state}>
      {failed ? (
        <p className={noteClassName} role="note">
          {failedMessage}
        </p>
      ) : null}
      {Island ? (
        <IslandBoundary onError={fail}>
          <Island {...(props ?? ({} as P))} />
        </IslandBoundary>
      ) : (
        children
      )}
    </div>
  );
};
