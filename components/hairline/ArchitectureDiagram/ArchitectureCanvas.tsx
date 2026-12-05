"use client";

import { type KeyboardEvent, useMemo, useRef, useState, useSyncExternalStore } from "react";

import styles from "components/hairline/ArchitectureDiagram/ArchitectureDiagram.module.css";
import { ArchitectureDrawing } from "components/hairline/ArchitectureDiagram/ArchitectureDrawing";
import { Button } from "components/hairline/Button/Button";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import {
  ARCHITECTURE_ANNOUNCE_ALL,
  ARCHITECTURE_CANVAS_LABEL,
  ARCHITECTURE_EDGE_KIND_LABELS,
  ARCHITECTURE_GROUP_KIND_LABELS,
  ARCHITECTURE_HINT,
  ARCHITECTURE_NODE_KIND_LABELS,
  ARCHITECTURE_PANEL_CLOSE,
  ARCHITECTURE_PANEL_CONNECTIONS,
  ARCHITECTURE_PANEL_CONTAINS,
  ARCHITECTURE_PANEL_FROM,
  ARCHITECTURE_PANEL_INSIDE,
  ARCHITECTURE_PANEL_TO,
  ARCHITECTURE_STEP_NEXT,
  ARCHITECTURE_STEP_PREVIOUS,
  ARCHITECTURE_STEP_RESET,
  ARCHITECTURE_STEP_START,
  ARCHITECTURE_STEPS_LABEL,
  architectureAnnounceClose,
  architectureAnnounceOpen,
  architectureAnnounceStep,
  architecturePanelGoTo,
  architectureStepStatus,
} from "data/diagrams";
import {
  ARROW_DIRECTIONS,
  type ArchitectureDiagramSpec,
  connectionsOf,
  groupsOf,
  highlightForNode,
  highlightForStep,
  layoutArchitectureDiagram,
  nodeInDirection,
  readingOrder,
} from "utils/architectureDiagram";
import { useMotion } from "utils/motion/useMotion";

const noSubscription = () => () => {};
/** False during the server render and hydration, true after: controls only exist with JavaScript. */
const useHydrated = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  );

/**
 * The interactive part of an architecture diagram. Server-rendered as a static drawing (edges and
 * boundaries in SVG, components as positioned text); after hydration the components become a
 * roving-tabindex set of buttons: arrows move by position, Enter or Space opens a details panel,
 * Escape closes it. Data-flow dashes run only on screen, in a visible tab, with motion allowed.
 */
export const ArchitectureCanvas = ({ spec }: { spec: ArchitectureDiagramSpec }) => {
  const layout = useMemo(() => layoutArchitectureDiagram(spec), [spec]);
  const order = useMemo(() => readingOrder(spec), [spec]);
  const hydrated = useHydrated();
  const rootRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLElement>());

  const [active, setActive] = useState(order[0].id);
  const [preview, setPreview] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useMotion(rootRef, ({ element, idleMotion }) => {
    if (!idleMotion || !spec.edges.some((edge) => edge.flow)) return;
    return {
      onActiveChange: (on) => element.toggleAttribute("data-flowing", on),
      destroy: () => element.removeAttribute("data-flowing"),
    };
  });

  const steps = spec.steps ?? [];
  const focusId = expanded ?? preview;
  const highlight =
    step !== null ? highlightForStep(spec, step) : focusId ? highlightForNode(spec, focusId) : null;

  const ids = {
    panel: `${spec.id}-panel`,
    panelTitle: `${spec.id}-panel-title`,
    contains: `${spec.id}-panel-contains`,
    connections: `${spec.id}-panel-connections`,
  };

  const focusNode = (id: string) => {
    setActive(id);
    nodeRefs.current.get(id)?.focus();
  };

  const open = (id: string) => {
    setExpanded(id);
    setActive(id);
    const node = spec.nodes.find((candidate) => candidate.id === id)!;
    setAnnouncement(architectureAnnounceOpen(node.label, connectionsOf(spec, id).length));
  };

  const close = (returnFocus: boolean) => {
    if (!expanded) return;
    const node = spec.nodes.find((candidate) => candidate.id === expanded)!;
    setExpanded(null);
    setAnnouncement(architectureAnnounceClose(node.label));
    if (returnFocus) focusNode(expanded);
  };

  const goToStep = (index: number | null) => {
    setStep(index);
    if (index === null) {
      setAnnouncement(ARCHITECTURE_ANNOUNCE_ALL);
      return;
    }
    const { label, detail } = steps[index];
    setAnnouncement(architectureAnnounceStep(index, steps.length, label, detail));
  };

  const onNodeKeyDown = (event: KeyboardEvent<HTMLElement>, id: string) => {
    const direction = ARROW_DIRECTIONS[event.key];
    let target: string | undefined;
    if (direction) target = nodeInDirection(spec.nodes, id, direction);
    else if (event.key === "Home") target = order[0].id;
    else if (event.key === "End") target = order[order.length - 1].id;
    else if (event.key === "Escape") {
      if (expanded) {
        event.preventDefault();
        close(true);
      } else if (step !== null) {
        event.preventDefault();
        goToStep(null);
      }
      return;
    } else return;
    event.preventDefault();
    if (target) focusNode(target);
  };

  const expandedNode = expanded ? spec.nodes.find((node) => node.id === expanded) : undefined;

  return (
    <div
      ref={rootRef}
      className={styles.interactive}
      data-hydrated={hydrated || undefined}
      data-steps={steps.length > 0 || undefined}
    >
      <div
        className={styles.scroller}
        role="group"
        aria-label={ARCHITECTURE_CANVAS_LABEL(spec.title)}
      >
        <ArchitectureDrawing
          idPrefix={spec.id}
          layout={layout}
          highlight={highlight}
          expanded={expanded}
          renderNode={(node, attributes, content) =>
            hydrated ? (
              <button
                key={node.id}
                {...attributes}
                ref={(element) => {
                  if (element) nodeRefs.current.set(node.id, element);
                  else nodeRefs.current.delete(node.id);
                }}
                type="button"
                tabIndex={active === node.id ? 0 : -1}
                aria-expanded={expanded === node.id}
                aria-controls={expanded === node.id ? ids.panel : undefined}
                onClick={() => (expanded === node.id ? close(false) : open(node.id))}
                onKeyDown={(event) => onNodeKeyDown(event, node.id)}
                onFocus={() => {
                  setActive(node.id);
                  setPreview(node.id);
                }}
                onBlur={() => setPreview(null)}
                onMouseEnter={() => setPreview(node.id)}
                onMouseLeave={() => setPreview(null)}
              >
                {content}
              </button>
            ) : (
              <span key={node.id} {...attributes}>
                {content}
              </span>
            )
          }
        />
      </div>

      <div className={styles.toolbar}>
        {hydrated ? (
          <>
            <p className={styles.hint}>{ARCHITECTURE_HINT}</p>
            {steps.length > 0 ? (
              <div className={styles.steps} role="group" aria-label={ARCHITECTURE_STEPS_LABEL}>
                <Button
                  size="sm"
                  variant="quiet"
                  disabled={step === null || step === 0}
                  onClick={() => goToStep(step === null || step === 0 ? null : step - 1)}
                >
                  {ARCHITECTURE_STEP_PREVIOUS}
                </Button>
                <span className={styles.stepStatus} aria-hidden="true">
                  {step === null
                    ? ARCHITECTURE_STEPS_LABEL
                    : architectureStepStatus(step, steps.length)}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={step === steps.length - 1}
                  onClick={() => goToStep(step === null ? 0 : step + 1)}
                >
                  {step === null ? ARCHITECTURE_STEP_START : ARCHITECTURE_STEP_NEXT}
                </Button>
                <Button
                  size="sm"
                  variant="quiet"
                  disabled={step === null}
                  onClick={() => goToStep(null)}
                >
                  {ARCHITECTURE_STEP_RESET}
                </Button>
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {step !== null ? (
        <p className={styles.stepDetail}>
          <b>{steps[step].label}.</b> {steps[step].detail}
        </p>
      ) : null}

      {expandedNode ? (
        <section
          id={ids.panel}
          className={styles.panel}
          aria-labelledby={ids.panelTitle}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              close(true);
            }
          }}
        >
          <div className={styles.panelHead}>
            <span className={styles.kind}>{ARCHITECTURE_NODE_KIND_LABELS[expandedNode.kind]}</span>
            <h3 id={ids.panelTitle} className={styles.panelTitle}>
              {expandedNode.label}
            </h3>
            <Button size="sm" variant="quiet" onClick={() => close(true)}>
              {ARCHITECTURE_PANEL_CLOSE}
            </Button>
          </div>
          <p className={styles.panelDetail}>{expandedNode.detail}</p>
          {groupsOf(spec, expandedNode.id).map((group) => (
            <p key={group.id} className={styles.panelInside}>
              {ARCHITECTURE_PANEL_INSIDE}: {group.label} (
              {ARCHITECTURE_GROUP_KIND_LABELS[group.kind]}){group.detail ? `. ${group.detail}` : ""}
            </p>
          ))}
          {expandedNode.children?.length ? (
            <>
              <p id={ids.contains} className={styles.panelLabel}>
                {ARCHITECTURE_PANEL_CONTAINS}
              </p>
              <ul className={styles.panelList} aria-labelledby={ids.contains}>
                {expandedNode.children.map((child, index) => (
                  <li key={index}>
                    <b>{child.label}</b>
                    {child.detail ? ` ${child.detail}` : null}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <p id={ids.connections} className={styles.panelLabel}>
            {ARCHITECTURE_PANEL_CONNECTIONS}
          </p>
          <ul className={styles.panelList} aria-labelledby={ids.connections}>
            {connectionsOf(spec, expandedNode.id).map(({ direction, node, edge }, index) => (
              <li key={index} className={styles.connection}>
                <button
                  type="button"
                  className={styles.connectionLink}
                  aria-label={architecturePanelGoTo(
                    node.label,
                    direction === "out" ? ARCHITECTURE_PANEL_TO : ARCHITECTURE_PANEL_FROM
                  )}
                  onClick={() => {
                    open(node.id);
                    focusNode(node.id);
                  }}
                >
                  <span aria-hidden="true">{direction === "out" ? "→" : "←"}</span> {node.label}
                </button>
                <span className={styles.connectionNote}>
                  {edge.label ? `${edge.label} · ` : ""}
                  {ARCHITECTURE_EDGE_KIND_LABELS[edge.kind]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <VisuallyHidden as="div" role="status" aria-live="polite">
        {announcement}
      </VisuallyHidden>
    </div>
  );
};
