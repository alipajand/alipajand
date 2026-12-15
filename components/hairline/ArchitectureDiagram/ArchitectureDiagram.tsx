"use client";

import { ArchitectureCanvas } from "components/hairline/ArchitectureDiagram/ArchitectureCanvas";
import styles from "components/hairline/ArchitectureDiagram/ArchitectureDiagram.module.css";
import {
  ArchitectureDiagramText,
  ArchitectureLegend,
} from "components/hairline/ArchitectureDiagram/ArchitectureDrawing";
import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { ARCHITECTURE_DIAGRAM_EYEBROW, ARCHITECTURE_TEXT_SUMMARY } from "data/diagrams";
import type { ArchitectureDiagramSpec } from "utils/architectureDiagram";

export interface ArchitectureDiagramProps {
  spec: ArchitectureDiagramSpec;
  /**
   * disclosure: the text version sits in a closed <details> (case studies). open: it is shown
   * expanded, for print and presentation contexts where nobody will open it.
   */
  textVersion?: "disclosure" | "open";
}

/**
 * Keep the figure in one client component so the server sends the spec once, without
 * duplicating the drawing and text in the React payload.
 */
export const ArchitectureDiagram = ({
  spec,
  textVersion = "disclosure",
}: ArchitectureDiagramProps) => {
  const titleId = `${spec.id}-title`;
  return (
    <figure className={styles.figure} aria-labelledby={titleId} data-architecture-diagram>
      <div className={styles.head}>
        <span aria-hidden="true">[ {ARCHITECTURE_DIAGRAM_EYEBROW} ]</span>
        <EvidenceBadge kind={spec.evidence} />
      </div>
      <p id={titleId} className={styles.title}>
        {spec.title}
      </p>
      <ArchitectureCanvas spec={spec} />
      <ArchitectureLegend spec={spec} />
      <figcaption className={styles.caption}>
        {spec.caption}
        {spec.note ? <span className={styles.note}>{spec.note}</span> : null}
      </figcaption>
      {textVersion === "open" ? (
        <div className={styles.textOpen}>
          <p className={styles.textSummary}>{ARCHITECTURE_TEXT_SUMMARY}</p>
          <ArchitectureDiagramText spec={spec} />
        </div>
      ) : (
        <Disclosure summary={ARCHITECTURE_TEXT_SUMMARY} className={styles.disclosure}>
          <ArchitectureDiagramText spec={spec} />
        </Disclosure>
      )}
    </figure>
  );
};
