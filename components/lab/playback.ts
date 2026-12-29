"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const PLAYBACK_INTERVAL_MS = 650;

export interface Playback {
  /** Frames shown so far: 0 is the start, `length` is the end. */
  position: number;
  playing: boolean;
  atEnd: boolean;
  play: () => void;
  pause: () => void;
  step: () => void;
  restart: () => void;
  /** Jumps to the end, for a new trace that should be shown whole. */
  finish: () => void;
}

/** Frames are discrete, so reduced motion only switches off the CSS transitions between them. */
export const usePlayback = (length: number, initial: "start" | "end" = "end"): Playback => {
  const [position, setPosition] = useState(initial === "end" ? length : 0);
  const [playing, setPlaying] = useState(false);
  const lengthRef = useRef(length);
  const clamped = Math.min(position, length);
  const active = playing && clamped < length;

  useEffect(() => {
    lengthRef.current = length;
  }, [length]);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      setPosition((current) => Math.min(current + 1, lengthRef.current));
    }, PLAYBACK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [active]);

  return {
    position: clamped,
    playing: active,
    atEnd: clamped >= length,
    play: useCallback(() => {
      setPosition((current) => (current >= lengthRef.current ? 0 : current));
      setPlaying(true);
    }, []),
    pause: useCallback(() => setPlaying(false), []),
    step: useCallback(() => {
      setPlaying(false);
      setPosition((current) => Math.min(current + 1, lengthRef.current));
    }, []),
    restart: useCallback(() => {
      setPlaying(false);
      setPosition(0);
    }, []),
    finish: useCallback(() => {
      setPlaying(false);
      setPosition(Number.POSITIVE_INFINITY);
    }, []),
  };
};

/** The simulation only ever sees "advance by n ms", so it stays deterministic. */
export const useClock = (running: boolean, advance: (ms: number) => void, tickMs = 100) => {
  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  }, [advance]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => advanceRef.current(tickMs), tickMs);
    return () => window.clearInterval(timer);
  }, [running, tickMs]);
};

/** The simulation is mutable, so `act` re-reads the snapshot for React to render. */
export const useSimulation = <M extends { snapshot: () => unknown }>(create: () => M) => {
  type S = ReturnType<M["snapshot"]>;
  const createRef = useRef(create);
  const [model, setModel] = useState(create);
  const [snapshot, setSnapshot] = useState(() => model.snapshot() as S);
  const act = useCallback(
    (command: (model: M) => void) => {
      command(model);
      setSnapshot(model.snapshot() as S);
    },
    [model]
  );
  const reset = useCallback((next?: () => M) => {
    if (next) createRef.current = next;
    const fresh = createRef.current();
    setModel(() => fresh);
    setSnapshot(fresh.snapshot() as S);
  }, []);
  return { snapshot, act, reset };
};
