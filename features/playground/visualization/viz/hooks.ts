"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

import { DEFAULT_WIDTH } from "features/playground/visualization/viz/constants";
import { useMotionPaused } from "utils/motion/motionPreference";
import { useReducedMotion } from "utils/motion/reducedMotion";
import { DURATION } from "utils/motion/tokens";
import { type Tween, tween } from "utils/motion/tween";

/**
 * The width of a chart's container, so scales are recomputed for the space there is instead of
 * the drawing being stretched; text in the chart stays at its set size. Starts from the width
 * the server rendered with.
 */
export const useChartWidth = (
  ref: RefObject<HTMLElement | null>,
  fallback = DEFAULT_WIDTH
): number => {
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
};

/** True when transitions should be skipped: reduced motion, or the visitor paused motion. */
export const useStillMotion = (): boolean => {
  const reduced = useReducedMotion();
  const paused = useMotionPaused();
  return reduced || paused;
};

/**
 * Animates from what is on screen to `target` whenever `target` changes. A change mid-way starts
 * from the current in-between state, so nothing jumps. With reduced motion or paused motion the
 * target shows at once, and so does a change made with `instant`, such as a drag, where the
 * drawing has to follow the pointer.
 */
export const useTransition = <T>(
  target: T,
  interpolate: (from: T, to: T) => (t: number) => T,
  duration: number = DURATION.layout,
  instant = false
): T => {
  const still = useStillMotion();
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);
  const targetRef = useRef(target);
  const running = useRef<Tween | null>(null);

  useEffect(() => {
    if (targetRef.current === target) return;
    targetRef.current = target;
    running.current?.cancel();
    const show = (value: T) => {
      shownRef.current = value;
      setShown(value);
    };
    if (still || instant) {
      show(target);
      return;
    }
    const step = interpolate(shownRef.current, target);
    running.current = tween({
      duration,
      easing: "standard",
      onUpdate: (eased) => show(step(eased)),
    });
  }, [target, interpolate, duration, still, instant]);

  useEffect(() => () => running.current?.cancel(), []);
  return shown;
};

/**
 * Ctrl or Command with the wheel (and a trackpad pinch, which browsers report the same way)
 * zooms around the pointer. A plain wheel keeps scrolling the page, so a chart never traps it.
 */
export const useWheelZoom = (
  ref: RefObject<HTMLElement | null>,
  onZoom: (factor: number, anchor: number) => void
) => {
  const handler = useRef(onZoom);
  useEffect(() => {
    handler.current = onZoom;
  });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const listener = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const box = element.getBoundingClientRect();
      const anchor = box.width ? (event.clientX - box.left) / box.width : 0.5;
      handler.current(Math.exp(Math.max(-1, Math.min(1, event.deltaY / 200))), anchor);
    };
    element.addEventListener("wheel", listener, { passive: false });
    return () => element.removeEventListener("wheel", listener);
  }, [ref]);
};

/**
 * Drags across an element: reports the horizontal movement since the press as a fraction of
 * the element's width, then calls `onEnd`.
 */
export const startDrag = (
  event: React.PointerEvent<HTMLElement>,
  onMove: (delta: number) => void,
  onEnd?: () => void
) => {
  if (event.button !== 0) return;
  const target = event.currentTarget;
  const width = target.getBoundingClientRect().width || 1;
  const origin = event.clientX;
  target.setPointerCapture?.(event.pointerId);
  const move = (next: PointerEvent) => onMove((next.clientX - origin) / width);
  const up = () => {
    target.removeEventListener("pointermove", move);
    target.removeEventListener("pointerup", up);
    target.removeEventListener("pointercancel", up);
    onEnd?.();
  };
  target.addEventListener("pointermove", move);
  target.addEventListener("pointerup", up);
  target.addEventListener("pointercancel", up);
};
