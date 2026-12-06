"use client";

import { type MouseEvent, useEffect, useRef } from "react";

import styles from "components/hairline/BackToTop/BackToTop.module.css";
import { BACK_TO_TOP_LABEL } from "data/pageChrome";
import {
  BACK_TO_TOP_GRACE_MS,
  type BackToTopState,
  nextBackToTopState,
  settleBackToTopState,
} from "utils/backToTop";
import { prefersReducedMotion } from "utils/motion/reducedMotion";
import { subscribeScroll } from "utils/motion/scrollScheduler";

/**
 * A link to #top at the end of every page. Without JavaScript it is a plain link below the
 * footer; with it, the link also comes up while the reader scrolls back up from well down the
 * page, scrolls to the top and hands focus to the main landmark.
 */
export const BackToTop = () => {
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;
    let state: BackToTopState = { visible: false, turnY: window.scrollY };
    let settleTimer = 0;

    // Measured afresh when the timer fires: islands that load near the end can grow the page
    // after the last scroll, and the link must not stay up where the end used to be.
    const settle = () => {
      const { scrollY: y, innerHeight: vh } = window;
      state = settleBackToTopState({ y, vh, max: document.documentElement.scrollHeight - vh });
      dock.toggleAttribute("data-visible", state.visible);
    };

    const unsubscribe = subscribeScroll((frame) => {
      state = nextBackToTopState(state, frame);
      dock.toggleAttribute("data-visible", state.visible);
      window.clearTimeout(settleTimer);
      if (state.visible) settleTimer = window.setTimeout(settle, BACK_TO_TOP_GRACE_MS);
    });
    return () => {
      unsubscribe();
      window.clearTimeout(settleTimer);
    };
  }, []);

  const backToTop = (event: MouseEvent<HTMLAnchorElement>) => {
    const main = document.getElementById("main-content");
    if (!main) return;
    event.preventDefault();
    window.scrollTo({ top: 0, left: 0, behavior: prefersReducedMotion() ? "instant" : "smooth" });
    main.focus({ preventScroll: true });
  };

  return (
    <div ref={dockRef} className={styles.dock}>
      <a href="#top" className={styles.link} onClick={backToTop}>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className={styles.icon}>
          <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
        </svg>
        <span className={styles.label}>{BACK_TO_TOP_LABEL}</span>
      </a>
    </div>
  );
};
