"use client";

import { useSyncExternalStore } from "react";

let message = "";
let generation = 0;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

/**
 * One polite live region for the whole lab. Experiments call `announce` on a finished action,
 * never per frame; repeating the same text clears the region first so it is spoken again.
 */
export const announce = (next: string) => {
  generation += 1;
  const current = generation;
  message = "";
  emit();
  window.setTimeout(() => {
    if (current !== generation) return;
    message = next;
    emit();
  }, 50);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useAnnouncement = (): string =>
  useSyncExternalStore(
    subscribe,
    () => message,
    () => ""
  );
