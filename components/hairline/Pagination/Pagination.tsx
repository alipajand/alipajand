import Link from "next/link";
import type { ReactNode } from "react";

import { Button, buttonClassName } from "components/hairline/Button/Button";
import styles from "components/hairline/Pagination/Pagination.module.css";
import { paginationRange } from "components/hairline/Pagination/paginationRange";
import {
  PAGINATION_LABEL,
  PAGINATION_NEXT_LABEL,
  PAGINATION_PREVIOUS_LABEL,
  paginationPageLabel,
} from "data/pageChrome";

export interface PaginationProps {
  page: number;
  pageCount: number;
  /** Renders buttons and is called with the page to show. */
  onPageChange?: (page: number) => void;
  /** Renders links instead, which work without JavaScript: `(page) => \`?page=${page}\``. */
  hrefForPage?: (page: number) => string;
  /** Pages shown on each side of the current one. */
  siblings?: number;
  label?: string;
  className?: string;
}

interface PageControlProps {
  href?: string;
  label?: string;
  current?: boolean;
  disabled?: boolean;
  className?: string;
  onSelect?: () => void;
  children: ReactNode;
}

const PageControl = ({
  href,
  label,
  current = false,
  disabled = false,
  className,
  onSelect,
  children,
}: PageControlProps) =>
  href && !disabled ? (
    <Link
      href={href}
      className={buttonClassName({ size: "sm", className })}
      aria-label={label}
      aria-current={current ? "page" : undefined}
    >
      {children}
    </Link>
  ) : (
    <Button
      size="sm"
      className={className}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      disabled={disabled}
      onClick={current ? undefined : onSelect}
    >
      {children}
    </Button>
  );

/**
 * Page navigation in a labelled nav landmark. The current page is marked aria-current="page";
 * Previous and Next stay in place on the first and last page, announced as unavailable, and
 * their arrows turn round in right-to-left text.
 */
export const Pagination = ({
  page,
  pageCount,
  onPageChange,
  hrefForPage,
  siblings = 1,
  label = PAGINATION_LABEL,
  className,
}: PaginationProps) => {
  if (pageCount <= 1) return null;
  const current = Math.min(Math.max(1, Math.round(page)), pageCount);
  const go = (target: number) => ({
    href: hrefForPage?.(target),
    onSelect: () => onPageChange?.(target),
  });

  return (
    <nav aria-label={label} className={className}>
      <ul className={styles.list}>
        <li>
          <PageControl {...go(current - 1)} disabled={current === 1}>
            <span className={styles.arrow} aria-hidden="true">
              ←
            </span>
            {PAGINATION_PREVIOUS_LABEL}
          </PageControl>
        </li>
        {paginationRange(current, pageCount, siblings).map((slot, index) =>
          slot === "gap" ? (
            <li key={`gap-${index}`} className={styles.gap} aria-hidden="true">
              …
            </li>
          ) : (
            <li key={slot}>
              <PageControl
                {...go(slot)}
                className={styles.page}
                label={paginationPageLabel(slot)}
                current={slot === current}
              >
                {slot}
              </PageControl>
            </li>
          )
        )}
        <li>
          <PageControl {...go(current + 1)} disabled={current === pageCount}>
            {PAGINATION_NEXT_LABEL}
            <span className={styles.arrow} aria-hidden="true">
              →
            </span>
          </PageControl>
        </li>
      </ul>
    </nav>
  );
};
