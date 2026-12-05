"use client";

import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";

import diagramStyles from "components/hairline/ArchitectureDiagram/ArchitectureDiagram.module.css";
import { Button } from "components/hairline/Button/Button";
import styles from "features/ci-kit/CiPlanner.module.css";
import {
  graphNodeStates,
  PlannerDrawing,
  PlannerFigure,
  stepText,
} from "features/ci-kit/PlannerGraphParts";
import {
  CI_COMPONENT_STATE_LABELS,
  CI_JOB_STATE_LABELS,
  CI_PLANNER_COPY,
  CI_PLANNER_GRAPH,
  CI_PLANNER_JOBS,
  CI_PLANNER_MODEL,
  CI_PLANNER_UNMAPPED_NODE,
  ciComponentLabel,
  ciJobLabel,
} from "data/ciKitSimulation";
import { ARCHITECTURE_CANVAS_LABEL } from "data/diagrams";
import {
  ARROW_DIRECTIONS,
  layoutArchitectureDiagram,
  nodeInDirection,
  readingOrder,
} from "utils/architectureDiagram";
import type { Plan } from "utils/ciPlanner";
import { useMotionPaused } from "utils/motion/motionPreference";
import { useReducedMotion } from "utils/motion/reducedMotion";
import { DURATION } from "utils/motion/tokens";
import { tween } from "utils/motion/tween";

type Playback = "idle" | "playing" | "paused";

interface PlannerGraphProps {
  plan: Plan;
  /** Play the propagation on mount. Off for the first rendering, which shows the result. */
  autoplay: boolean;
  announce: (message: string) => void;
}

const ORDER = readingOrder(CI_PLANNER_GRAPH);

const NodeDetails = ({
  plan,
  id,
  state,
  onClose,
}: {
  plan: Plan;
  id: string;
  state: string;
  onClose: () => void;
}) => {
  const node = CI_PLANNER_GRAPH.nodes.find((candidate) => candidate.id === id)!;
  const component = CI_PLANNER_MODEL.components.find((candidate) => candidate.id === id);
  const files =
    id === CI_PLANNER_UNMAPPED_NODE
      ? plan.files.filter((file) => file.owner === null).map((file) => file.path)
      : (plan.components.find((candidate) => candidate.id === id)?.files ?? []);
  const dependents = CI_PLANNER_MODEL.components.filter((candidate) =>
    candidate.dependsOn.includes(id)
  );
  const jobs = CI_PLANNER_JOBS.filter((job) => job.components.includes(id));
  const names = (ids: readonly string[]) =>
    ids.length ? ids.map(ciComponentLabel).join(", ") : CI_PLANNER_COPY.detailNone;
  const panelTitle = `${CI_PLANNER_GRAPH.id}-panel-title`;
  return (
    <section
      id={`${CI_PLANNER_GRAPH.id}-panel`}
      className={diagramStyles.panel}
      aria-labelledby={panelTitle}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <div className={diagramStyles.panelHead}>
        <span className={diagramStyles.kind}>
          {CI_COMPONENT_STATE_LABELS[state as keyof typeof CI_COMPONENT_STATE_LABELS]}
        </span>
        <h4 id={panelTitle} className={diagramStyles.panelTitle}>
          {node.label}
        </h4>
        <Button size="sm" variant="quiet" onClick={onClose}>
          {CI_PLANNER_COPY.detailClose}
        </Button>
      </div>
      <p className={diagramStyles.panelDetail}>{node.detail}</p>
      <dl className={styles.facts}>
        <div>
          <dt>{CI_PLANNER_COPY.detailFiles}</dt>
          <dd>{files.length ? files.join(", ") : CI_PLANNER_COPY.detailNone}</dd>
        </div>
        {component ? (
          <>
            <div>
              <dt>{CI_PLANNER_COPY.detailDependsOn}</dt>
              <dd>{names(component.dependsOn)}</dd>
            </div>
            <div>
              <dt>{CI_PLANNER_COPY.detailDependents}</dt>
              <dd>{names(dependents.map((dependent) => dependent.id))}</dd>
            </div>
            <div>
              <dt>{CI_PLANNER_COPY.detailJobs}</dt>
              <dd>
                {jobs.length
                  ? jobs
                      .map((job) => {
                        const required = plan.jobs.find((j) => j.id === job.id)?.required;
                        return `${ciJobLabel(job.id)} (${
                          required ? CI_JOB_STATE_LABELS.required : CI_JOB_STATE_LABELS.skipped
                        })`;
                      })
                      .join(", ")
                  : CI_PLANNER_COPY.detailNone}
              </dd>
            </div>
          </>
        ) : null}
      </dl>
    </section>
  );
};

/**
 * The planner graph with its controls: a change travels along the edges one depth at a time
 * (a tween per step on the shared frame loop), and the visitor can pause, step and replay. With
 * reduced motion or motion paused, the result shows at once and stepping still works.
 */
export const PlannerGraph = ({ plan, autoplay, announce }: PlannerGraphProps) => {
  const layout = useMemo(() => layoutArchitectureDiagram(CI_PLANNER_GRAPH), []);
  const reducedMotion = useReducedMotion();
  const motionPaused = useMotionPaused();
  const still = reducedMotion || motionPaused;
  const last = Math.max(plan.steps.length - 1, 0);

  const rootRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const nodeRefs = useRef(new Map<string, HTMLButtonElement>());

  const [through, setThrough] = useState(() => (still || !autoplay ? last : 0));
  const [playback, setPlayback] = useState<Playback>(() =>
    still || !autoplay || last === 0 ? "idle" : "playing"
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [active, setActive] = useState(ORDER[0].id);

  const animating = playback === "playing" && through < last;
  const pending = (playback === "playing" || playback === "paused") && through < last;

  /** The share of the current step drawn so far, kept on the root as --progress for the CSS. */
  const setProgress = (value: number) => {
    progress.current = value;
    rootRef.current?.style.setProperty("--progress", String(value));
  };

  useEffect(() => {
    if (!animating) return;
    const element = rootRef.current;
    const from = progress.current;
    const handle = tween({
      duration: DURATION.viz * (1 - from),
      easing: "standard",
      reducedMotion: still,
      onUpdate: (eased) => {
        progress.current = from + (1 - from) * eased;
        element?.style.setProperty("--progress", String(progress.current));
      },
      onComplete: () => {
        progress.current = 0;
        element?.style.setProperty("--progress", "0");
        setThrough((value) => value + 1);
      },
    });
    return () => handle.cancel();
  }, [animating, through, still]);

  const goTo = (index: number) => {
    setProgress(0);
    setPlayback("idle");
    setThrough(index);
    announce(`${CI_PLANNER_COPY.stepStatus(index, last + 1)}: ${stepText(plan, index)}`);
  };

  const play = () => {
    if (through >= last) {
      setProgress(0);
      if (still) {
        goTo(last);
        return;
      }
      setThrough(0);
      setPlayback("playing");
      return;
    }
    if (still) {
      goTo(last);
      return;
    }
    setPlayback("playing");
  };

  const { states } = graphNodeStates(plan, through);
  const propagating = new Set(pending ? (plan.steps[through + 1]?.edges ?? []) : []);

  const focusNode = (id: string) => {
    setActive(id);
    nodeRefs.current.get(id)?.focus();
  };

  const onNodeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const direction = ARROW_DIRECTIONS[event.key];
    let target: string | undefined;
    if (direction) target = nodeInDirection(CI_PLANNER_GRAPH.nodes, id, direction);
    else if (event.key === "Home") target = ORDER[0].id;
    else if (event.key === "End") target = ORDER[ORDER.length - 1].id;
    else if (event.key === "Escape" && selected) {
      event.preventDefault();
      setSelected(null);
      return;
    } else return;
    event.preventDefault();
    if (target) focusNode(target);
  };

  const closeDetails = () => {
    const id = selected;
    setSelected(null);
    if (id) focusNode(id);
  };

  const playLabel = animating
    ? CI_PLANNER_COPY.pause
    : through >= last && plan.steps.length > 1
      ? CI_PLANNER_COPY.replay
      : CI_PLANNER_COPY.play;

  return (
    <PlannerFigure>
      <div
        ref={rootRef}
        className={diagramStyles.interactive}
        data-playback={playback}
        data-through={through}
      >
        <div
          className={diagramStyles.scroller}
          role="group"
          aria-label={ARCHITECTURE_CANVAS_LABEL(CI_PLANNER_GRAPH.title)}
        >
          <PlannerDrawing
            layout={layout}
            plan={plan}
            through={through}
            propagating={propagating}
            selected={selected}
            renderNode={(node, attributes, content) => (
              <button
                key={node.id}
                {...attributes}
                ref={(element) => {
                  if (element) nodeRefs.current.set(node.id, element);
                  else nodeRefs.current.delete(node.id);
                }}
                type="button"
                tabIndex={active === node.id ? 0 : -1}
                aria-expanded={selected === node.id}
                aria-controls={selected === node.id ? `${CI_PLANNER_GRAPH.id}-panel` : undefined}
                onClick={() => setSelected(selected === node.id ? null : node.id)}
                onFocus={() => setActive(node.id)}
                onKeyDown={(event) => onNodeKeyDown(event, node.id)}
              >
                {content}
              </button>
            )}
          />
        </div>
        <div className={diagramStyles.toolbar}>
          <p className={diagramStyles.hint}>{CI_PLANNER_COPY.graphHint}</p>
          <div className={styles.controls} role="group" aria-label={CI_PLANNER_COPY.stepsLabel}>
            <Button
              size="sm"
              variant="outline"
              disabled={plan.steps.length < 2}
              onClick={animating ? () => setPlayback("paused") : play}
            >
              {playLabel}
            </Button>
            <Button
              size="sm"
              variant="quiet"
              disabled={through <= 0}
              onClick={() => goTo(through - 1)}
            >
              {CI_PLANNER_COPY.stepBack}
            </Button>
            <span className={diagramStyles.stepStatus} aria-hidden="true">
              {plan.steps.length
                ? CI_PLANNER_COPY.stepStatus(through, last + 1)
                : CI_PLANNER_COPY.stepAll}
            </span>
            <Button
              size="sm"
              variant="quiet"
              disabled={through >= last}
              onClick={() => goTo(through + 1)}
            >
              {CI_PLANNER_COPY.stepForward}
            </Button>
            <Button size="sm" variant="quiet" disabled={through >= last} onClick={() => goTo(last)}>
              {CI_PLANNER_COPY.showAll}
            </Button>
          </div>
        </div>
        <p className={styles.stepText}>{stepText(plan, through)}</p>
        {selected ? (
          <NodeDetails
            plan={plan}
            id={selected}
            state={states.get(selected) ?? "unaffected"}
            onClose={closeDetails}
          />
        ) : null}
      </div>
    </PlannerFigure>
  );
};
