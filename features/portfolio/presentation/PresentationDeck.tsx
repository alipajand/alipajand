"use client";

import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { Button } from "components/hairline/Button/Button";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import styles from "features/portfolio/presentation/Presentation.module.css";
import {
  PRESENTATION_KEYS_HINT,
  PRESENTATION_NEXT_LABEL,
  PRESENTATION_PREVIOUS_LABEL,
  PRESENTATION_STEPS_LABEL,
  presentationStepAnnouncement,
  presentationStepStatus,
} from "data/projectsUi";
import {
  nextStepIndex,
  presentationStepAnchor,
  type PresentationStepId,
  stepIndexFromHash,
} from "utils/presentation";

interface PresentationDeckProps {
  steps: ReadonlyArray<{ id: PresentationStepId; title: string }>;
  children: ReactNode;
}

const noSubscription = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  );

const subscribeHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const readHash = () => window.location.hash;

const MOVE_KEYS = new Set(["ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"]);

const ignoresKeys = (target: EventTarget | null) =>
  target instanceof Element &&
  Boolean(
    target.closest(
      "input, textarea, select, [contenteditable='true'], [data-architecture-diagram], dialog"
    )
  );

/**
 * Without JavaScript every step stays on one scrolling page and the step list is a set of
 * anchors. Once hydrated, one step shows at a time; print shows them all again.
 */
export const PresentationDeck = ({ steps, children }: PresentationDeckProps) => {
  const hydrated = useHydrated();
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const rootRef = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const moved = useRef(false);
  const current =
    chosen ??
    stepIndexFromHash(
      hash,
      steps.map((step) => step.id)
    );

  const show = (index: number) => {
    if (index === current) return;
    moved.current = true;
    setChosen(index);
    setAnnouncement(presentationStepAnnouncement(index, steps.length, steps[index].title));
    window.history.replaceState(null, "", `#${presentationStepAnchor(steps[index].id)}`);
  };

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!MOVE_KEYS.has(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.shiftKey || ignoresKeys(event.target)) return;
    event.preventDefault();
    show(nextStepIndex(current, steps.length, event.key));
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  useEffect(() => {
    const sections = rootRef.current?.querySelectorAll<HTMLElement>("[data-step]") ?? [];
    sections.forEach((section, index) => {
      section.toggleAttribute("data-off", index !== current);
    });
    const section = sections[current];
    if (!moved.current || !section) return;
    if (section.getBoundingClientRect().top < 0) section.scrollIntoView({ block: "start" });
    section.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, [current]);

  return (
    <div ref={rootRef} className={styles.deck} data-deck={hydrated || undefined}>
      <nav className={styles.nav} aria-label={PRESENTATION_STEPS_LABEL}>
        <ol className={styles.stepList}>
          {steps.map((step, index) => (
            <li key={step.id}>
              <a
                href={`#${presentationStepAnchor(step.id)}`}
                className={styles.stepLink}
                aria-current={hydrated && index === current ? "step" : undefined}
                onClick={(event) => {
                  if (!hydrated) return;
                  event.preventDefault();
                  show(index);
                }}
              >
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                {step.title}
              </a>
            </li>
          ))}
        </ol>
        {hydrated ? (
          <div className={styles.controls}>
            <Button
              size="sm"
              variant="quiet"
              disabled={current === 0}
              onClick={() => show(current - 1)}
            >
              {PRESENTATION_PREVIOUS_LABEL}
            </Button>
            <span className={styles.status} aria-hidden="true">
              {presentationStepStatus(current, steps.length)}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={current === steps.length - 1}
              onClick={() => show(current + 1)}
            >
              {PRESENTATION_NEXT_LABEL}
            </Button>
          </div>
        ) : null}
      </nav>
      {hydrated ? <p className={styles.hint}>{PRESENTATION_KEYS_HINT}</p> : null}
      <div className={styles.steps}>{children}</div>
      <VisuallyHidden as="div" role="status" aria-live="polite">
        {announcement}
      </VisuallyHidden>
    </div>
  );
};
