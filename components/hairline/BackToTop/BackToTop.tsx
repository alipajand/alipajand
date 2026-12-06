"use client";

import { type MouseEvent, useEffect, useRef } from "react";

import styles from "components/hairline/BackToTop/BackToTop.module.css";
import { BACK_TO_TOP_LABEL } from "data/pageChrome";
import {
  BACK_TO_TOP_GRACE_MS,
  type BackToTopScroll,
  initialBackToTopState,
  isAtPageEnd,
  nextBackToTopState,
  settleBackToTopState,
} from "utils/backToTop";
import { prefersReducedMotion } from "utils/motion/reducedMotion";
import { requestScrollFrame, subscribeScroll } from "utils/motion/scrollScheduler";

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
    let state = initialBackToTopState(window.scrollY);
    let settleTimer = 0;
    let lastScroll: BackToTopScroll = { y: window.scrollY, vh: window.innerHeight, max: 0 };

    const show = (visible: boolean) => dock.toggleAttribute("data-visible", visible);
    const settle = () => {
      settleTimer = 0;
      state = settleBackToTopState(lastScroll);
      show(state.visible);
    };

    const unsubscribe = subscribeScroll(({ y, vh, max }) => {
      const moved = y !== lastScroll.y;
      lastScroll = { y, vh, max };
      state = nextBackToTopState(state, lastScroll);
      show(state.visible);
      if (!state.visible || isAtPageEnd(lastScroll)) {
        window.clearTimeout(settleTimer);
        settleTimer = 0;
      } else if (moved || !settleTimer) {
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(settle, BACK_TO_TOP_GRACE_MS);
      }
    });
    // Islands that load as the reader scrolls change the page height without a scroll, which
    // can leave the link floating where the end of the page used to be.
    const pageSize = new ResizeObserver(() => requestScrollFrame());
    pageSize.observe(document.body);
    return () => {
      unsubscribe();
      pageSize.disconnect();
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
