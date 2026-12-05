import type { ReactNode } from "react";

import { EvidenceBadge } from "components/hairline/Badge/Badge";
import styles from "components/lab/Lab.module.css";
import type { EvidenceKind } from "data/evidence";
import { LAB_CONTROLS_LABEL, LAB_NOTES_HEADING, LAB_OUTPUT_LABEL } from "data/playground";

export interface ExperimentProps {
  id: string;
  title: string;
  evidence: EvidenceKind;
  /** How the output is produced, read after the evidence label. */
  evidenceSource?: string;
  summary?: string;
  /** Inputs, including the reset button. Leave out for an experiment with nothing to change. */
  controls?: ReactNode;
  /** Shown above the controls, such as the no-JavaScript or load-failure note. */
  notice?: ReactNode;
  children: ReactNode;
  /** Engineering notes: the decisions and trade-offs behind the output. */
  notes?: readonly string[];
  headingLevel?: 3 | 4;
}

/**
 * The frame every lab experiment shares: title and evidence label, a summary, the controls, the
 * output and the engineering notes. It has no state, so the server rendering and the
 * interactive island use the same markup.
 */
export const Experiment = ({
  id,
  title,
  evidence,
  evidenceSource,
  summary,
  controls,
  notice,
  children,
  notes,
  headingLevel = 3,
}: ExperimentProps) => {
  const Heading = `h${headingLevel}` as const;
  const Notes = `h${headingLevel + 1}` as "h4" | "h5";
  return (
    <section id={id} className={styles.experiment} aria-labelledby={`${id}-title`}>
      <div className={styles.experimentHead}>
        <Heading id={`${id}-title`} className={styles.experimentTitle}>
          {title}
        </Heading>
        <EvidenceBadge kind={evidence} source={evidenceSource} />
      </div>
      {summary ? <p className={styles.summary}>{summary}</p> : null}
      {notice}
      {controls ? (
        <div
          className={styles.controls}
          role="group"
          aria-label={`${title}: ${LAB_CONTROLS_LABEL}`}
        >
          {controls}
        </div>
      ) : null}
      <div className={styles.output} aria-label={`${title}: ${LAB_OUTPUT_LABEL}`} role="group">
        {children}
      </div>
      {notes?.length ? (
        <div className={styles.notes}>
          <Notes className={styles.notesTitle}>{LAB_NOTES_HEADING}</Notes>
          <ul>
            {notes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
};

/** The no-JavaScript note, shown only when scripting is off. */
export const LabNoScript = ({ children }: { children: ReactNode }) => (
  <p className={`${styles.notice} ${styles.noScript}`}>{children}</p>
);

export const labNoticeClassName = styles.notice;
