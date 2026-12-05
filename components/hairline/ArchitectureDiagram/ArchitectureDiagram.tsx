"use client";

import { ArchitectureCanvas } from "components/hairline/ArchitectureDiagram/ArchitectureCanvas";
import styles from "components/hairline/ArchitectureDiagram/ArchitectureDiagram.module.css";
import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import {
  ARCHITECTURE_DIAGRAM_EYEBROW,
  ARCHITECTURE_EDGE_KIND_LABELS,
  ARCHITECTURE_GROUP_KIND_LABELS,
  ARCHITECTURE_LEGEND_EDGES,
  ARCHITECTURE_LEGEND_LABEL,
  ARCHITECTURE_NODE_KIND_LABELS,
  ARCHITECTURE_TEXT_BOTH_WAYS,
  ARCHITECTURE_TEXT_BOUNDARIES,
  ARCHITECTURE_TEXT_COMPONENTS,
  ARCHITECTURE_TEXT_CONNECTIONS,
  ARCHITECTURE_TEXT_SEQUENCE,
  ARCHITECTURE_TEXT_SUMMARY,
  ARCHITECTURE_TEXT_TO,
} from "data/diagrams";
import {
  type ArchitectureDiagramSpec,
  type ArchitectureEdgeKind,
  type ArchitectureGroupKind,
  readingOrder,
} from "utils/architectureDiagram";

export interface ArchitectureDiagramProps {
  spec: ArchitectureDiagramSpec;
  /**
   * disclosure: the text version sits in a closed <details> (case studies). open: it is shown
   * expanded, for print and presentation contexts where nobody will open it.
   */
  textVersion?: "disclosure" | "open";
}

const EDGE_ORDER: readonly ArchitectureEdgeKind[] = ["request", "data", "dependency", "event"];
const GROUP_ORDER: readonly ArchitectureGroupKind[] = ["trust", "service", "tenant", "layer"];

const Legend = ({ spec }: { spec: ArchitectureDiagramSpec }) => {
  const edges = EDGE_ORDER.filter((kind) => spec.edges.some((edge) => edge.kind === kind));
  const groups = GROUP_ORDER.filter((kind) => spec.groups?.some((group) => group.kind === kind));
  return (
    <ul className={styles.legend} aria-label={ARCHITECTURE_LEGEND_LABEL}>
      {edges.map((kind) => (
        <li key={kind}>
          <svg viewBox="0 0 28 10" aria-hidden="true" focusable="false">
            <path className={styles.edge} data-kind={kind} d="M1 5 H27" />
          </svg>
          {ARCHITECTURE_LEGEND_EDGES[kind]}
        </li>
      ))}
      {groups.map((kind) => (
        <li key={kind}>
          <svg viewBox="0 0 28 14" aria-hidden="true" focusable="false">
            <rect className={styles.group} data-kind={kind} x="1" y="1" width="26" height="12" />
          </svg>
          {ARCHITECTURE_GROUP_KIND_LABELS[kind]}
        </li>
      ))}
    </ul>
  );
};

/** The same information as the drawing, as lists: always in the DOM, readable without JS. */
export const ArchitectureDiagramText = ({ spec }: { spec: ArchitectureDiagramSpec }) => {
  const label = new Map(spec.nodes.map((node) => [node.id, node.label]));
  const id = (part: string) => `${spec.id}-text-${part}`;
  return (
    <div className={styles.text}>
      <p id={id("components")} className={styles.textLabel}>
        {ARCHITECTURE_TEXT_COMPONENTS}
      </p>
      <dl className={styles.textComponents} aria-labelledby={id("components")}>
        {readingOrder(spec).map((node) => (
          <div key={node.id}>
            <dt>
              {node.label} <span>({ARCHITECTURE_NODE_KIND_LABELS[node.kind]})</span>
            </dt>
            <dd>
              {node.detail}
              {node.children?.length ? (
                <ul>
                  {node.children.map((child, index) => (
                    <li key={index}>
                      {child.label}
                      {child.detail ? `: ${child.detail}` : ""}
                    </li>
                  ))}
                </ul>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
      <p id={id("connections")} className={styles.textLabel}>
        {ARCHITECTURE_TEXT_CONNECTIONS}
      </p>
      <ul className={styles.textList} aria-labelledby={id("connections")}>
        {spec.edges.map((edge, index) => (
          <li key={index}>
            {label.get(edge.from)} <span aria-hidden="true">→</span>
            <VisuallyHidden>{` ${ARCHITECTURE_TEXT_TO} `}</VisuallyHidden> {label.get(edge.to)}
            {edge.label ? `: ${edge.label}` : ""}{" "}
            <span className={styles.textKind}>
              ({ARCHITECTURE_EDGE_KIND_LABELS[edge.kind]}
              {edge.bidirectional ? `, ${ARCHITECTURE_TEXT_BOTH_WAYS}` : ""})
            </span>
          </li>
        ))}
      </ul>
      {spec.groups?.length ? (
        <>
          <p id={id("boundaries")} className={styles.textLabel}>
            {ARCHITECTURE_TEXT_BOUNDARIES}
          </p>
          <ul className={styles.textList} aria-labelledby={id("boundaries")}>
            {spec.groups.map((group) => (
              <li key={group.id}>
                {group.label}{" "}
                <span className={styles.textKind}>
                  ({ARCHITECTURE_GROUP_KIND_LABELS[group.kind]})
                </span>
                : {group.nodes.map((node) => label.get(node)).join(", ")}
                {group.detail ? `. ${group.detail}` : ""}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {spec.steps?.length ? (
        <>
          <p id={id("sequence")} className={styles.textLabel}>
            {ARCHITECTURE_TEXT_SEQUENCE}
          </p>
          <ol className={styles.textSteps} aria-labelledby={id("sequence")}>
            {spec.steps.map((step, index) => (
              <li key={index}>
                <b>{step.label}.</b> {step.detail}
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </div>
  );
};

/**
 * A data-driven architecture diagram with a text version that carries everything the drawing
 * shows. The whole figure is one client component so the page ships the spec once as props
 * instead of a second, server-rendered copy of the drawing and the text; it still renders in
 * full on the server and reads without JavaScript.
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
      <Legend spec={spec} />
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
