"use client";

import type { MouseEvent, ReactNode } from "react";

import { OPEN_SOURCE_TIMELINE_ID } from "data/openSourcePage";
import { EMPTY_FILTERS, serializeFilters } from "utils/contributionFilters";
import { pushLocationSearch } from "utils/locationSearch";
import { prefersReducedMotion } from "utils/motion/reducedMotion";

interface OpenSourceViewAllLinkProps {
  repository: string;
  className?: string;
  "aria-label": string;
  children: ReactNode;
}

const isPlainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Longer than a browser takes to animate one scroll. */
const SCROLL_SETTLE_MS = 3000;

/**
 * Back pressed while the page is still gliding would let the glide finish at the timeline, on a
 * URL that has already returned to the card. For as long as a glide can last, Back to the URL the
 * click left puts the page where the click happened, which is also where the browser restores it.
 * The end of the glide is timed, not read from scrollend: an earlier scroll can still report its
 * own end after the click.
 */
const returnOnBackWhileScrolling = (top: number) => {
  const from = window.location.href;
  const jump = () => window.scrollTo({ top, behavior: "instant" });
  const goBack = () => {
    if (window.location.href !== from) return;
    jump();
    // Again on the next frame: the glide can move the page once more before it is cancelled.
    window.requestAnimationFrame(jump);
  };
  window.addEventListener("popstate", goBack, { once: true });
  window.setTimeout(() => window.removeEventListener("popstate", goBack), SCROLL_SETTLE_MS);
};

/**
 * Jumps to the timeline with one repository selected. The href does the same without JavaScript,
 * by loading the page again; with it, the filter is set in place and the page scrolls there.
 */
export const OpenSourceViewAllLink = ({
  repository,
  className,
  children,
  ...rest
}: OpenSourceViewAllLinkProps) => {
  const search = serializeFilters({ ...EMPTY_FILTERS, repository });
  const hash = `#${OPEN_SOURCE_TIMELINE_ID}`;

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const timeline = document.getElementById(OPEN_SOURCE_TIMELINE_ID);
    if (!timeline || !isPlainClick(event)) return;
    event.preventDefault();
    const smooth = !prefersReducedMotion();
    if (smooth) returnOnBackWhileScrolling(window.scrollY);
    pushLocationSearch(search, hash);
    // Focus follows the jump, as it would for a plain link to the section.
    timeline.focus({ preventScroll: true });
    timeline.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  };

  return (
    <a {...rest} className={className} href={`${search}${hash}`} onClick={onClick}>
      {children}
    </a>
  );
};
