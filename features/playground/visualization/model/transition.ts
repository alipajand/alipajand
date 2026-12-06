import { keyedTransition, lerp } from "utils/motion/interpolate";

export interface KeyedMark {
  key: string;
}

/** Numbers move; anything else (series, kind, label) takes the target's value at once. */
export const interpolateMark =
  <M extends KeyedMark>(from: M, to: M) =>
  (t: number): M => {
    const next = { ...to } as Record<string, unknown>;
    for (const field of Object.keys(to)) {
      const a = (from as Record<string, unknown>)[field];
      const b = (to as Record<string, unknown>)[field];
      if (typeof a === "number" && typeof b === "number") next[field] = lerp(a, b, t);
    }
    return next as M;
  };

export interface MarkTransitionOptions<M> {
  /** Where an entering mark starts, such as its target with zero height. */
  enter: (mark: M) => M;
  /** Where an exiting mark ends before it is removed. */
  exit: (mark: M) => M;
}

/**
 * Enter, update and exit by key: marks in both lists move from their old values, new marks
 * grow from `enter`, removed marks shrink to `exit`. At t = 1 the result is exactly `to`, so
 * exiting marks are gone once the transition ends.
 */
export const interpolateMarks = <M extends KeyedMark>(
  from: readonly M[],
  to: readonly M[],
  { enter, exit }: MarkTransitionOptions<M>
) => {
  const { enter: entering, update, exit: exiting } = keyedTransition(from, to, (mark) => mark.key);
  const updates = new Map(update.map(({ from: a, to: b }) => [b.key, interpolateMark(a, b)]));
  const enters = new Map(entering.map((mark) => [mark.key, interpolateMark(enter(mark), mark)]));
  const exits = exiting.map((mark) => interpolateMark(mark, exit(mark)));
  return (t: number): M[] => {
    if (t >= 1) return [...to];
    const current = to.map((mark) => (updates.get(mark.key) ?? enters.get(mark.key)!)(t));
    return [...current, ...exits.map((step) => step(t))];
  };
};

export const interpolateNumbers =
  <T extends Record<string, number>>(from: T, to: T) =>
  (t: number): T => {
    const next = { ...to } as Record<string, number>;
    for (const field of Object.keys(to)) next[field] = lerp(from[field], to[field], t);
    return next as T;
  };
