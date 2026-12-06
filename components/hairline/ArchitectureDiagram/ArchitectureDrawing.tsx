import type { CSSProperties, ReactNode } from "react";

import styles from "components/hairline/ArchitectureDiagram/ArchitectureDiagram.module.css";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import {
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
  ARCHITECTURE_TEXT_TO,
} from "data/diagrams";
import {
  type ArchitectureDiagramSpec,
  type ArchitectureEdgeKind,
  type ArchitectureGroupKind,
  type ArchitectureNode,
  type Box,
  type DiagramLayout,
  type EdgeLayout,
  type Highlight,
  readingOrder,
} from "utils/architectureDiagram";

/*
 * The parts of a diagram that need no browser state. No "use client" here: a server component
 * can render them as plain HTML, and the client islands that add interaction import them too.
 */

type DataAttributes = Readonly<Record<`data-${string}`, string | undefined>>;

export interface DrawingNodeAttributes {
  id: string;
  className: string;
  "data-kind": ArchitectureNode["kind"];
  "data-lit": "on" | "off" | undefined;
  "data-expanded": true | undefined;
  style: CSSProperties;
}

export interface ArchitectureDrawingProps {
  /** Prefixes the DOM ids the drawing renders: the spec's id. */
  idPrefix: string;
  layout: DiagramLayout;
  highlight?: Highlight | null;
  expanded?: string | null;
  /** Data attributes added to a node after the kit's own, such as a planner state. */
  nodeData?: (node: ArchitectureNode) => DataAttributes | undefined;
  /** Content after the node's kind and label. */
  nodeExtra?: (node: ArchitectureNode) => ReactNode;
  /** Data attributes on an edge's group. */
  edgeData?: (edge: EdgeLayout) => DataAttributes | undefined;
  /** A second path drawn over an edge, such as a change travelling along it. */
  edgeOverlay?: (edge: EdgeLayout) => ReactNode;
  /** Renders a node's element; a static span by default. */
  renderNode?: (
    node: ArchitectureNode,
    attributes: DrawingNodeAttributes,
    content: ReactNode
  ) => ReactNode;
}

const percent = (value: number, total: number) => `${+((value / total) * 100).toFixed(2)}%`;

const placement = (box: Box, width: number, height: number): CSSProperties => ({
  left: percent(box.x, width),
  top: percent(box.y, height),
  width: percent(box.width, width),
  height: percent(box.height, height),
});

const litState = (highlight: Highlight | null | undefined, set: "nodes" | "edges", key: string) => {
  if (!highlight) return undefined;
  return highlight[set].has(key) ? "on" : "off";
};

export const arrowMarkerId = (idPrefix: string, state: string) => `${idPrefix}-arrow-${state}`;

export const diagramNodeId = (idPrefix: string, id: string) => `${idPrefix}-node-${id}`;

const staticNode = (
  node: ArchitectureNode,
  attributes: DrawingNodeAttributes,
  content: ReactNode
) => (
  <span key={node.id} {...attributes}>
    {content}
  </span>
);

/**
 * The drawing itself: boundaries and edges in SVG, components as positioned boxes whose text
 * scales with the canvas. Callers decide what a component is (a static box or a button) and may
 * add states on top; the geometry always comes from layoutArchitectureDiagram.
 */
export const ArchitectureDrawing = ({
  idPrefix,
  layout,
  highlight = null,
  expanded = null,
  nodeData,
  nodeExtra,
  edgeData,
  edgeOverlay,
  renderNode = staticNode,
}: ArchitectureDrawingProps) => {
  const style = { "--w": layout.width, aspectRatio: `${layout.width} / ${layout.height}` };
  return (
    <div className={styles.canvas} style={style as CSSProperties}>
      <svg
        className={styles.svg}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          {["base", "on", "off"].map((state) => (
            <marker
              key={state}
              id={arrowMarkerId(idPrefix, state)}
              className={styles.arrow}
              data-state={state}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="9"
              markerHeight="9"
              markerUnits="userSpaceOnUse"
              orient="auto-start-reverse"
            >
              <path d="M0 0 L10 5 L0 10 z" />
            </marker>
          ))}
        </defs>
        {layout.groups.map(({ group, box }) => (
          <rect
            key={group.id}
            className={styles.group}
            data-kind={group.kind}
            x={box.x}
            y={box.y}
            width={box.width}
            height={box.height}
          />
        ))}
        {layout.edges.map((edgeLayout) => {
          const { edge, key, path } = edgeLayout;
          const lit = litState(highlight, "edges", key);
          const marker = `url(#${arrowMarkerId(idPrefix, lit ?? "base")})`;
          return (
            <g key={key} data-lit={lit} {...edgeData?.(edgeLayout)}>
              <path
                className={styles.edge}
                data-kind={edge.kind}
                d={path}
                markerEnd={marker}
                markerStart={edge.bidirectional ? marker : undefined}
              />
              {edge.flow ? <path className={styles.flow} d={path} /> : null}
              {edgeOverlay?.(edgeLayout)}
            </g>
          );
        })}
      </svg>
      {layout.groups.map(({ group, box }) => (
        <span
          key={group.id}
          className={styles.groupLabel}
          data-kind={group.kind}
          style={{
            left: percent(box.x, layout.width),
            top: percent(box.y, layout.height),
            maxWidth: percent(box.width, layout.width),
          }}
          aria-hidden="true"
        >
          {group.label}
        </span>
      ))}
      {layout.edges.map(({ edge, key, label, labelFits, labelAlign }) =>
        edge.label ? (
          <span
            key={key}
            className={styles.edgeLabel}
            data-lit={litState(highlight, "edges", key)}
            data-fits={labelFits || undefined}
            data-align={labelAlign}
            style={{
              left: percent(label.x, layout.width),
              top: percent(label.y, layout.height),
            }}
            aria-hidden="true"
          >
            {edge.label}
          </span>
        ) : null
      )}
      {layout.nodes.map(({ node, box }) => {
        const content = (
          <>
            <span className={styles.kind}>
              {ARCHITECTURE_NODE_KIND_LABELS[node.kind]}
              <VisuallyHidden>: </VisuallyHidden>
            </span>
            <span className={styles.label}>{node.label}</span>
            {node.children?.length ? (
              <span className={styles.count} aria-hidden="true">
                +{node.children.length}
              </span>
            ) : null}
            {nodeExtra?.(node)}
          </>
        );
        const attributes: DrawingNodeAttributes = {
          id: diagramNodeId(idPrefix, node.id),
          className: styles.node,
          "data-kind": node.kind,
          "data-lit": litState(highlight, "nodes", node.id),
          "data-expanded": expanded === node.id || undefined,
          style: placement(box, layout.width, layout.height),
          ...nodeData?.(node),
        };
        return renderNode(node, attributes, content);
      })}
    </div>
  );
};

const EDGE_ORDER: readonly ArchitectureEdgeKind[] = [
  "request",
  "data",
  "dependency",
  "event",
  "impact",
];
const GROUP_ORDER: readonly ArchitectureGroupKind[] = ["trust", "service", "tenant", "layer"];

export const ArchitectureLegend = ({ spec }: { spec: ArchitectureDiagramSpec }) => {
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
