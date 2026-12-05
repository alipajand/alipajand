import type { ReactNode } from "react";

import styles from "components/hairline/StatePanel/StatePanel.module.css";
import { EMPTY_STATE_KIND, ERROR_STATE_KIND } from "data/pageChrome";

type HeadingLevel = 2 | 3 | 4;

interface StatePanelProps {
  title: string;
  description?: string;
  /** A Button or LinkButton that gets the visitor out of this state. */
  action?: ReactNode;
  /** Heading level that fits the surrounding outline. */
  headingLevel?: HeadingLevel;
  className?: string;
}

const Panel = ({
  kind,
  title,
  description,
  action,
  headingLevel = 3,
  className,
  error = false,
  announce = false,
}: StatePanelProps & { kind: string; error?: boolean; announce?: boolean }) => {
  const Heading = `h${headingLevel}` as const;
  return (
    <div
      className={[styles.panel, error ? styles.error : "", className ?? ""]
        .filter(Boolean)
        .join(" ")}
      role={announce ? "alert" : undefined}
    >
      <span className={styles.kind}>{kind}</span>
      <Heading className={styles.title}>{title}</Heading>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action}
    </div>
  );
};

export type EmptyStateProps = StatePanelProps;

/** No results or no data yet: say why and offer the next step, such as clearing filters. */
export const EmptyState = (props: EmptyStateProps) => <Panel {...props} kind={EMPTY_STATE_KIND} />;

export interface ErrorStateProps extends StatePanelProps {
  /** Announce it with role="alert", for an error that replaces content after an action. */
  announce?: boolean;
}

/** Something failed: say what, whether anything was lost, and offer a retry. */
export const ErrorState = ({ announce = false, ...props }: ErrorStateProps) => (
  <Panel {...props} kind={ERROR_STATE_KIND} error announce={announce} />
);
