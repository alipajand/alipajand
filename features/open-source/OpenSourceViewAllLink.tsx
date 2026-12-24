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
    pushLocationSearch(search, hash);
    // Focus follows the jump, as it would for a plain link to the section.
    timeline.focus({ preventScroll: true });
    timeline.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <a {...rest} className={className} href={`${search}${hash}`} onClick={onClick}>
      {children}
    </a>
  );
};
