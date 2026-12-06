export type ThrashStrategy = "interleaved" | "batched";

export const THRASH_STRATEGIES: readonly ThrashStrategy[] = ["interleaved", "batched"];

export type LayoutOperation = { kind: "read" | "write"; index: number };

/** The order of DOM reads and writes each strategy performs on `count` elements. */
export const operationOrder = (strategy: ThrashStrategy, count: number): LayoutOperation[] => {
  const indexes = Array.from({ length: count }, (_, index) => index);
  return strategy === "interleaved"
    ? indexes.flatMap((index) => [
        { kind: "read" as const, index },
        { kind: "write" as const, index },
      ])
    : [
        ...indexes.map((index) => ({ kind: "read" as const, index })),
        ...indexes.map((index) => ({ kind: "write" as const, index })),
      ];
};

/**
 * Layouts the browser must run synchronously: every read that follows a write, since the write
 * made the stored geometry stale. The run starts with layout already dirty, so the first read
 * forces one too.
 */
export const forcedLayouts = (operations: readonly LayoutOperation[]): number => {
  let dirty = true;
  let forced = 0;
  for (const operation of operations) {
    if (operation.kind === "write") dirty = true;
    else if (dirty) {
      forced += 1;
      dirty = false;
    }
  }
  return forced;
};

export interface ThrashTarget {
  /** A geometry read, such as offsetWidth: it returns layout and forces it if stale. */
  read: (index: number) => number;
  /** A style write that changes geometry, such as setting width. */
  write: (index: number, value: number) => void;
}

export interface ThrashRun {
  completed: number;
  /** True when the run hit its time budget before touching every element. */
  stopped: boolean;
  elapsedMs: number;
}

/**
 * Runs one pass of reads and writes over `count` elements, checking the clock after each
 * element so a slow engine stops at the budget instead of freezing the tab. Each element's new
 * width depends on the width just read, so the work can't be skipped.
 */
export const runThrash = (
  strategy: ThrashStrategy,
  count: number,
  target: ThrashTarget,
  now: () => number,
  budgetMs: number
): ThrashRun => {
  const start = now();
  const next = (width: number, index: number) => 40 + ((width + index * 7) % 60);
  const overBudget = () => now() - start > budgetMs;

  if (strategy === "interleaved") {
    for (let index = 0; index < count; index += 1) {
      target.write(index, next(target.read(index), index));
      if (overBudget()) return { completed: index + 1, stopped: true, elapsedMs: now() - start };
    }
    return { completed: count, stopped: false, elapsedMs: now() - start };
  }

  const widths: number[] = [];
  for (let index = 0; index < count; index += 1) {
    widths.push(target.read(index));
    if (overBudget()) return { completed: 0, stopped: true, elapsedMs: now() - start };
  }
  for (let index = 0; index < count; index += 1) target.write(index, next(widths[index], index));
  return { completed: count, stopped: false, elapsedMs: now() - start };
};
