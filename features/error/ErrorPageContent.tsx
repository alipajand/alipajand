"use client";

import Link from "next/link";

import { Chev } from "components/hairline/Icons/Icons";
import { NotFoundMainFocus } from "components/NotFoundMainFocus/NotFoundMainFocus";
import styles from "features/error/ErrorPageContent.module.css";
import { NotFoundMessage } from "features/not-found/NotFoundMessage";
import pageStyles from "features/not-found/NotFoundPageContent.module.css";
import { NotFoundRoute } from "features/not-found/NotFoundRoute";
import waysStyles from "features/not-found/NotFoundWays.module.css";
import {
  ERROR_CODE,
  ERROR_DESCRIPTION,
  ERROR_HOME_LABEL,
  ERROR_RETRY_LABEL,
  ERROR_ROUTE_LABEL,
  ERROR_TITLE,
  ERROR_TITLE_ID,
} from "data/errorPage";
import { NOT_FOUND_KEYBOARD_TIP, NOT_FOUND_WAYS_ARIA_LABEL } from "data/notFound";

const WayIndex = ({ index }: { index: number }) => (
  <span className={waysStyles.wayIndex} aria-hidden="true">
    [ {String(index).padStart(2, "0")} ]
  </span>
);

export const ErrorPageContent = ({ onRetry }: { onRetry: () => void }) => (
  <>
    <NotFoundMainFocus />
    <NotFoundRoute code={ERROR_CODE} label={ERROR_ROUTE_LABEL} />
    <main
      id="main-content"
      tabIndex={-1}
      className={pageStyles.main}
      aria-labelledby={ERROR_TITLE_ID}
    >
      <NotFoundMessage
        code={ERROR_CODE}
        title={ERROR_TITLE}
        titleId={ERROR_TITLE_ID}
        description={ERROR_DESCRIPTION}
        tip={NOT_FOUND_KEYBOARD_TIP}
      />
      <nav className={waysStyles.ways} aria-label={NOT_FOUND_WAYS_ARIA_LABEL}>
        <button type="button" className={styles.retry} onClick={onRetry}>
          <WayIndex index={1} />
          <span className={waysStyles.wayLabel}>{ERROR_RETRY_LABEL}</span>
          <Chev className={waysStyles.wayChev} />
        </button>
        <Link href="/" className={waysStyles.way}>
          <WayIndex index={2} />
          <span className={waysStyles.wayLabel}>{ERROR_HOME_LABEL}</span>
          <Chev className={waysStyles.wayChev} />
        </Link>
      </nav>
    </main>
  </>
);
