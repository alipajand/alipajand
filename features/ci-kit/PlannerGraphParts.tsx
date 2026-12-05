import type { ReactNode } from "react";

import diagramStyles from "components/hairline/ArchitectureDiagram/ArchitectureDiagram.module.css";
import {
  ArchitectureDiagramText,
  ArchitectureDrawing,
  type ArchitectureDrawingProps,
  ArchitectureLegend,
} from "components/hairline/ArchitectureDiagram/ArchitectureDrawing";
import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import styles from "features/ci-kit/CiPlanner.module.css";
import {
  CI_COMPONENT_STATE_LABELS,
  CI_PLANNER_COPY,
  CI_PLANNER_GRAPH,
  CI_PLANNER_UNMAPPED_NODE,
  ciPropagationStepText,
} from "data/ciKitSimulation";
import { ARCHITECTURE_CANVAS_LABEL, ARCHITECTURE_TEXT_SUMMARY } from "data/diagrams";
import { type DiagramLayout, layoutArchitectureDiagram } from "utils/architectureDiagram";
import { type ComponentState, type Plan, revealPlan } from "utils/ciPlanner";

/*
 * The parts of the planner graph that hold no state, shared by the server rendering (the whole
 * plan, no controls) and the lazy island (stepping, animation, selection).
 */

export const STATE_ORDER: readonly ComponentState[] = [
  "changed",
  "affected",
  "unaffected",
  "fallback",
];

export const StateMark = ({ state }: { state: string }) => (
  <span className={styles.mark} data-state={state} aria-hidden="true" />
);

export const graphNodeStates = (
  plan: Plan,
  through: number
): { states: Map<string, ComponentState>; edges: ReadonlySet<string> } => {
  const reveal = revealPlan(plan, through);
  const states = new Map(reveal.states);
  const unmapped = plan.causes.some((cause) => cause.kind === "unmapped");
  states.set(CI_PLANNER_UNMAPPED_NODE, unmapped && through >= 0 ? "changed" : "unaffected");
  return { states, edges: reveal.edges };
};

interface PlannerDrawingProps {
  layout: DiagramLayout;
  plan: Plan;
  through: number;
  /** Edges drawn by --progress while a step animates. */
  propagating?: ReadonlySet<string>;
  selected?: string | null;
  renderNode?: ArchitectureDrawingProps["renderNode"];
}

export const PlannerDrawing = ({
  layout,
  plan,
  through,
  propagating,
  selected = null,
  renderNode,
}: PlannerDrawingProps) => {
  const { states, edges } = graphNodeStates(plan, through);
  const lit = new Set([...states].filter(([, state]) => state !== "unaffected").map(([id]) => id));
  return (
    <ArchitectureDrawing
      idPrefix={CI_PLANNER_GRAPH.id}
      layout={layout}
      highlight={{ nodes: lit, edges }}
      nodeData={(node) => ({
        "data-plan-state": states.get(node.id),
        "data-selected": selected === node.id ? "" : undefined,
      })}
      nodeExtra={(node) => {
        const state = states.get(node.id) ?? "unaffected";
        return (
          <span className={styles.nodeState}>
            <VisuallyHidden>, </VisuallyHidden>
            <StateMark state={state} />
            {CI_COMPONENT_STATE_LABELS[state]}
          </span>
        );
      }}
      edgeOverlay={({ key, path }) =>
        propagating?.has(key) ? (
          <path className={styles.pulse} d={path} pathLength={1} data-propagating="" />
        ) : null
      }
      renderNode={renderNode}
    />
  );
};

export const stepText = (plan: Plan, through: number): string => {
  if (plan.steps.length === 0) return CI_PLANNER_COPY.noChange;
  const step = plan.steps[Math.min(through, plan.steps.length - 1)];
  return ciPropagationStepText(step, plan.mode, plan.causes);
};

interface PlannerFigureProps {
  /** The canvas (static or interactive), the toolbar and whatever sits under it. */
  children: ReactNode;
}

/** The figure around the graph: title, evidence label, legends, caption and text version. */
export const PlannerFigure = ({ children }: PlannerFigureProps) => {
  const titleId = `${CI_PLANNER_GRAPH.id}-title`;
  return (
    <figure className={`${diagramStyles.figure} ${styles.graph}`} aria-labelledby={titleId}>
      <div className={diagramStyles.head}>
        <span aria-hidden="true">[ {CI_PLANNER_COPY.graphLabel} ]</span>
        <EvidenceBadge kind={CI_PLANNER_GRAPH.evidence} />
      </div>
      <p id={titleId} className={diagramStyles.title}>
        {CI_PLANNER_GRAPH.title}
      </p>
      {children}
      <ul className={styles.stateLegend} aria-label={CI_PLANNER_COPY.stateLegendLabel}>
        {STATE_ORDER.map((state) => (
          <li key={state}>
            <StateMark state={state} />
            {CI_COMPONENT_STATE_LABELS[state]}
          </li>
        ))}
      </ul>
      <ArchitectureLegend spec={CI_PLANNER_GRAPH} />
      <figcaption className={diagramStyles.caption}>
        {CI_PLANNER_GRAPH.caption}
        {CI_PLANNER_GRAPH.note ? (
          <span className={diagramStyles.note}>{CI_PLANNER_GRAPH.note}</span>
        ) : null}
      </figcaption>
      <Disclosure summary={ARCHITECTURE_TEXT_SUMMARY} className={diagramStyles.disclosure}>
        <ArchitectureDiagramText spec={CI_PLANNER_GRAPH} />
      </Disclosure>
    </figure>
  );
};

/** The graph as the server renders it: the whole plan, no controls. */
export const StaticPlannerGraph = ({ plan }: { plan: Plan }) => {
  const last = Math.max(plan.steps.length - 1, 0);
  return (
    <PlannerFigure>
      <div className={diagramStyles.interactive}>
        {/* No buttons inside until the island loads, so the region itself takes focus to scroll. */}
        <div
          className={diagramStyles.scroller}
          role="region"
          tabIndex={0}
          aria-label={ARCHITECTURE_CANVAS_LABEL(CI_PLANNER_GRAPH.title)}
        >
          <PlannerDrawing
            layout={layoutArchitectureDiagram(CI_PLANNER_GRAPH)}
            plan={plan}
            through={last}
          />
        </div>
        <p className={styles.stepText}>{stepText(plan, last)}</p>
      </div>
    </PlannerFigure>
  );
};
